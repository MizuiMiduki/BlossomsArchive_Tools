export interface SplitMember {
    id: string;
    name: string;
}

export interface SplitExpense {
    id: string;
    title: string;
    amount: number;
    payerId: string;
    participantIds: string[];
}

export interface MemberBalance {
    memberId: string;
    name: string;
    paid: number;
    owed: number;
    net: number; // > 0: 受け取る側, < 0: 支払う側
}

export interface SettlementTransfer {
    fromId: string;
    fromName: string;
    toId: string;
    toName: string;
    amount: number;
}

export interface SplitBillState {
    eventTitle: string;
    members: SplitMember[];
    expenses: SplitExpense[];
}

export interface SplitCalculationResult {
    totalAmount: number;
    balances: MemberBalance[];
    transfers: SettlementTransfer[];
}

export function sanitizeAmount(value: number): number {
    if (!Number.isFinite(value)) return 0;
    return Math.max(0, Math.min(100_000_000, Math.round(value)));
}

export function calculateSplitSettlement(
    members: SplitMember[],
    expenses: SplitExpense[],
): SplitCalculationResult {
    const memberIds = new Set(members.map((m) => m.id));
    const paidMap = new Map<string, number>();
    const owedMap = new Map<string, number>();

    for (const m of members) {
        paidMap.set(m.id, 0);
        owedMap.set(m.id, 0);
    }

    let totalAmount = 0;

    for (const exp of expenses) {
        const amount = sanitizeAmount(exp.amount);
        if (amount <= 0 || !memberIds.has(exp.payerId)) continue;

        const validParticipants = exp.participantIds.filter((id) => memberIds.has(id));
        if (validParticipants.length === 0) continue;

        totalAmount += amount;
        paidMap.set(exp.payerId, (paidMap.get(exp.payerId) || 0) + amount);

        const baseShare = Math.floor(amount / validParticipants.length);
        const remainder = amount - baseShare * validParticipants.length;

        validParticipants.forEach((pid, idx) => {
            const share = baseShare + (idx < remainder ? 1 : 0);
            owedMap.set(pid, (owedMap.get(pid) || 0) + share);
        });
    }

    const balances: MemberBalance[] = members.map((m) => {
        const paid = paidMap.get(m.id) || 0;
        const owed = owedMap.get(m.id) || 0;
        return {
            memberId: m.id,
            name: m.name,
            paid,
            owed,
            net: paid - owed,
        };
    });

    // 最小送金回数（貪欲法）で精算ルートを算出
    const creditors = balances
        .filter((b) => b.net > 0)
        .map((b) => ({ id: b.memberId, name: b.name, amount: b.net }))
        .sort((a, b) => b.amount - a.amount);

    const debtors = balances
        .filter((b) => b.net < 0)
        .map((b) => ({ id: b.memberId, name: b.name, amount: -b.net }))
        .sort((a, b) => b.amount - a.amount);

    const transfers: SettlementTransfer[] = [];
    let ci = 0;
    let di = 0;

    while (ci < creditors.length && di < debtors.length) {
        const creditor = creditors[ci];
        const debtor = debtors[di];
        const pay = Math.min(creditor.amount, debtor.amount);

        if (pay > 0) {
            transfers.push({
                fromId: debtor.id,
                fromName: debtor.name,
                toId: creditor.id,
                toName: creditor.name,
                amount: pay,
            });
        }

        creditor.amount -= pay;
        debtor.amount -= pay;
        if (creditor.amount <= 0) ci++;
        if (debtor.amount <= 0) di++;
    }

    return { totalAmount, balances, transfers };
}

function uint8ToBase64Url(bytes: Uint8Array): string {
    let binary = "";
    for (let i = 0; i < bytes.length; i++) {
        binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function base64UrlToUint8(str: string): Uint8Array {
    const padded = str.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (str.length % 4)) % 4);
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
}

async function deflateBytes(input: Uint8Array): Promise<Uint8Array | null> {
    if (typeof CompressionStream === "undefined") return null;
    try {
        const cs = new CompressionStream("deflate-raw");
        const writer = cs.writable.getWriter();
        await writer.write(new Uint8Array(input));
        await writer.close();
        const buf = await new Response(cs.readable).arrayBuffer();
        return new Uint8Array(buf);
    } catch {
        return null;
    }
}

async function inflateBytes(input: Uint8Array): Promise<Uint8Array | null> {
    if (typeof DecompressionStream === "undefined") return null;
    try {
        const ds = new DecompressionStream("deflate-raw");
        const writer = ds.writable.getWriter();
        await writer.write(new Uint8Array(input));
        await writer.close();
        const buf = await new Response(ds.readable).arrayBuffer();
        return new Uint8Array(buf);
    } catch {
        return null;
    }
}

interface CompactPayload {
    t: string;
    m: string[];
    e: Array<[string, number, number, number[]]>;
}

export async function encodeSplitStateToFragment(state: SplitBillState): Promise<string> {
    const memberIndexMap = new Map<string, number>();
    const compactMembers = state.members.slice(0, 50).map((m, idx) => {
        memberIndexMap.set(m.id, idx);
        return m.name.slice(0, 40);
    });

    const compactExpenses: CompactPayload["e"] = [];
    for (const exp of state.expenses.slice(0, 100)) {
        const payerIdx = memberIndexMap.get(exp.payerId);
        if (payerIdx === undefined) continue;
        const pIndices = exp.participantIds
            .map((id) => memberIndexMap.get(id))
            .filter((idx): idx is number => idx !== undefined);
        compactExpenses.push([
            exp.title.slice(0, 60),
            sanitizeAmount(exp.amount),
            payerIdx,
            pIndices,
        ]);
    }

    const payload: CompactPayload = {
        t: state.eventTitle.slice(0, 80),
        m: compactMembers,
        e: compactExpenses,
    };

    const jsonBytes = new TextEncoder().encode(JSON.stringify(payload));
    const compressed = await deflateBytes(jsonBytes);
    if (compressed && compressed.length < jsonBytes.length) {
        return `d1.${uint8ToBase64Url(compressed)}`;
    }
    return `r1.${uint8ToBase64Url(jsonBytes)}`;
}

export async function decodeSplitStateFromFragment(
    rawHash: string,
): Promise<SplitBillState | null> {
    const cleaned = rawHash.replace(/^#/, "").trim();
    if (!cleaned) return null;
    const token = cleaned.startsWith("d=") ? cleaned.slice(2) : cleaned;
    if (!token || token.length > 32_000) return null;

    let jsonStr = "";
    try {
        if (token.startsWith("d1.")) {
            const raw = base64UrlToUint8(token.slice(3));
            const inflated = await inflateBytes(raw);
            if (!inflated) return null;
            jsonStr = new TextDecoder().decode(inflated);
        } else if (token.startsWith("r1.")) {
            const raw = base64UrlToUint8(token.slice(3));
            jsonStr = new TextDecoder().decode(raw);
        } else {
            return null;
        }

        const parsed = JSON.parse(jsonStr) as Partial<CompactPayload>;
        if (
            typeof parsed !== "object" ||
            parsed === null ||
            !Array.isArray(parsed.m) ||
            !Array.isArray(parsed.e)
        ) {
            return null;
        }

        const members: SplitMember[] = parsed.m
            .slice(0, 50)
            .map((name, idx) => ({
                id: `m-${idx + 1}`,
                name: typeof name === "string" && name.trim() ? name.trim().slice(0, 40) : `メンバー${idx + 1}`,
            }));

        const expenses: SplitExpense[] = [];
        parsed.e.slice(0, 100).forEach((row, idx) => {
            if (!Array.isArray(row) || row.length < 4) return;
            const [title, amount, payerIdx, pIndices] = row;
            if (
                typeof payerIdx !== "number" ||
                payerIdx < 0 ||
                payerIdx >= members.length
            ) {
                return;
            }
            const participantIds = Array.isArray(pIndices)
                ? pIndices
                      .filter(
                          (pi): pi is number =>
                              typeof pi === "number" && pi >= 0 && pi < members.length,
                      )
                      .map((pi) => members[pi].id)
                : [];
            expenses.push({
                id: `e-${idx + 1}`,
                title: typeof title === "string" ? title.slice(0, 60) : "立て替え",
                amount: sanitizeAmount(typeof amount === "number" ? amount : 0),
                payerId: members[payerIdx].id,
                participantIds,
            });
        });

        return {
            eventTitle:
                typeof parsed.t === "string" && parsed.t.trim()
                    ? parsed.t.trim().slice(0, 80)
                    : "イベント精算",
            members,
            expenses,
        };
    } catch {
        return null;
    }
}

export function formatSettlementSummaryText(
    eventTitle: string,
    result: SplitCalculationResult,
    shareUrl?: string,
): string {
    const lines: string[] = [
        `【${eventTitle || "イベント精算"}】`,
        `合計金額: ${result.totalAmount.toLocaleString()}円`,
        "",
    ];

    if (result.transfers.length === 0) {
        lines.push("精算は不要です（全員同額または立て替えなし）。");
    } else {
        lines.push("▼ 精算方法");
        for (const tr of result.transfers) {
            lines.push(`・${tr.fromName} → ${tr.toName}: ${tr.amount.toLocaleString()}円`);
        }
    }

    if (shareUrl) {
        lines.push("", `明細リンク: ${shareUrl}`);
    }
    return lines.join("\n");
}
