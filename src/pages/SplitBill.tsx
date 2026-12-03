import { createSignal, createMemo, createEffect, onSettled, For, Show } from "solid-js";
import AdSense from "../components/AdSense";
import BudouX from "../components/BudouX";
import ToolIcon from "../components/ToolIcon";
import { playPageEntrance } from "../utils/animations";
import { usePageI18n } from "../i18n/index";
import {
    type SplitMember,
    type SplitExpense,
    sanitizeAmount,
    calculateSplitSettlement,
    encodeSplitStateToFragment,
    decodeSplitStateFromFragment,
    formatSettlementSummaryText,
} from "../utils/splitBill";

export default function SplitBill() {
    const { title: pageTitle, description } = usePageI18n("/split-bill", {
        defaultTitle: "割り勘・イベント精算ツール",
        defaultDescription:
            "旅行や飲み会の立て替え分を入力すると最小送金回数で精算額を自動計算し、圧縮データをURLフラグメント(#)に保存してLINEなどでそのまま共有できる無料ツールです。",
    });

    let containerRef: HTMLDivElement | undefined;
    let memberSeq = 10;
    let expenseSeq = 10;

    const [eventTitle, setEventTitle] = createSignal<string>("");
    const [members, setMembers] = createSignal<SplitMember[]>([]);
    const [expenses, setExpenses] = createSignal<SplitExpense[]>([]);

    const [newMemberName, setNewMemberName] = createSignal<string>("");
    const [expTitle, setExpTitle] = createSignal<string>("");
    const [expAmount, setExpAmount] = createSignal<string>("");
    const [expPayerId, setExpPayerId] = createSignal<string>("");
    const [expParticipantIds, setExpParticipantIds] = createSignal<string[]>([]);

    const [shareUrl, setShareUrl] = createSignal<string>("");
    const [statusMessage, setStatusMessage] = createSignal<string>("");

    const memberIds = createMemo(() => members().map((m) => m.id));

    const calculation = createMemo(() =>
        calculateSplitSettlement(members(), expenses()),
    );

    const refreshShareUrl = async (state?: {
        eventTitle: string;
        members: SplitMember[];
        expenses: SplitExpense[];
    }) => {
        const payload = state ?? {
            eventTitle: eventTitle(),
            members: members(),
            expenses: expenses(),
        };
        const encoded = await encodeSplitStateToFragment(payload);
        if (typeof window !== "undefined") {
            const base = `${window.location.origin}${window.location.pathname}`;
            const fullUrl = `${base}#d=${encoded}`;
            setShareUrl(fullUrl);
            try {
                window.history.replaceState(null, "", `#d=${encoded}`);
            } catch {
                // ignore history errors in restricted contexts
            }
            return fullUrl;
        }
        return "";
    };

    createEffect(
        () => ({
            eventTitle: eventTitle(),
            members: members(),
            expenses: expenses(),
        }),
        (state) => {
            void refreshShareUrl(state);
        },
    );

    onSettled(() => {
        if (containerRef) playPageEntrance(containerRef, ".ba-card");
        if (typeof window !== "undefined" && window.location.hash) {
            void decodeSplitStateFromFragment(window.location.hash).then((restored) => {
                if (!restored) return;
                setEventTitle(restored.eventTitle);
                setMembers(restored.members);
                setExpenses(restored.expenses);
                if (restored.members.length > 0) {
                    setExpPayerId(restored.members[0].id);
                    setExpParticipantIds(restored.members.map((m) => m.id));
                }
                setStatusMessage("共有リンクから精算データを復元しました。");
            });
        } else {
            void refreshShareUrl();
        }
    });

    const handleAddMember = () => {
        const trimmed = newMemberName().trim();
        if (!trimmed) return;
        memberSeq += 1;
        const newId = `m-${memberSeq}`;
        setMembers((prev) => [...prev, { id: newId, name: trimmed }]);
        if (!expPayerId()) {
            setExpPayerId(newId);
        }
        setExpParticipantIds((prev) => [...prev, newId]);
        setNewMemberName("");
    };

    const handleRenameMember = (id: string, name: string) => {
        setMembers((prev) => prev.map((m) => (m.id === id ? { ...m, name } : m)));
    };

    const handleRemoveMember = (id: string) => {
        if (members().length <= 1) {
            setStatusMessage("メンバーは1名以上必要です。");
            return;
        }
        const nextMembers = members().filter((m) => m.id !== id);
        setMembers(nextMembers);
        setExpenses((prev) =>
            prev
                .filter((e) => e.payerId !== id)
                .map((e) => ({
                    ...e,
                    participantIds: e.participantIds.filter((pid) => pid !== id),
                })),
        );
        setExpParticipantIds((prev) => prev.filter((pid) => pid !== id));
        if (expPayerId() === id && nextMembers.length > 0) {
            setExpPayerId(nextMembers[0].id);
        }
    };

    const toggleNewExpenseParticipant = (id: string) => {
        setExpParticipantIds((prev) =>
            prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id],
        );
    };

    const handleAddExpense = () => {
        const amountNum = sanitizeAmount(Number.parseFloat(expAmount()));
        if (amountNum <= 0) {
            setStatusMessage("金額は1円以上の数値を入力してください。");
            return;
        }
        const participants = expParticipantIds().filter((id) =>
            members().some((m) => m.id === id),
        );
        if (participants.length === 0) {
            setStatusMessage("割り勘対象のメンバーを1名以上選択してください。");
            return;
        }
        expenseSeq += 1;
        setExpenses((prev) => [
            ...prev,
            {
                id: `e-${expenseSeq}`,
                title: expTitle().trim() || "立て替え",
                amount: amountNum,
                payerId: expPayerId(),
                participantIds: participants,
            },
        ]);
        setExpTitle("");
        setExpAmount("");
        setStatusMessage("立て替え明細を追加しました。");
    };

    const handleRemoveExpense = (id: string) => {
        setExpenses((prev) => prev.filter((e) => e.id !== id));
    };

    const copyText = async (text: string, msg: string) => {
        try {
            if (navigator.clipboard?.writeText) {
                await navigator.clipboard.writeText(text);
                setStatusMessage(msg);
            } else {
                setStatusMessage("クリップボードコピー非対応の環境です。URL欄からコピーしてください。");
            }
        } catch {
            setStatusMessage("コピーに失敗しました。");
        }
    };

    const handleCopyShareUrl = async () => {
        const url = await refreshShareUrl();
        if (url) {
            await copyText(url, "圧縮データ付き共有リンクをコピーしました。");
        }
    };

    const handleCopySummaryText = async () => {
        const url = shareUrl() || (await refreshShareUrl());
        const summary = formatSettlementSummaryText(eventTitle(), calculation(), url);
        await copyText(summary, "精算結果テキストをコピーしました。");
    };

    const lineShareHref = createMemo(() => {
        const summary = formatSettlementSummaryText(
            eventTitle(),
            calculation(),
            shareUrl(),
        );
        return `https://line.me/R/share?text=${encodeURIComponent(summary)}`;
    });

    const getMemberName = (id: string) =>
        members().find((m) => m.id === id)?.name || "不明";

    return (
        <div ref={containerRef} class="ba-container ba-stack-6">
            <header class="ba-card ba-stack-2">
                <div class="ba-flex ba-items-center ba-gap-3">
                    <div class="ba-icon-box ba-icon-box--primary">
                        <ToolIcon name="calculator" class="ba-icon-md" />
                    </div>
                    <div>
                        <h1 class="ba-title-xl">{pageTitle()}</h1>
                        <p class="ba-text-muted ba-text-sm">
                            <BudouX text={description()} />
                        </p>
                    </div>
                </div>
            </header>

            <div class="ba-grid ba-grid--cols-1 ba-grid--lg-12 ba-gap-6">
                {/* 左側：イベント・メンバー・立て替え入力 */}
                <div class="ba-lg-col-span-7 ba-stack-5">
                    <section class="ba-card ba-stack-4">
                        <h2 class="ba-title-md">1. イベント名・メンバー設定</h2>
                        <label class="ba-field">
                            <span class="ba-label">イベント・旅行名</span>
                            <input
                                type="text"
                                class="ba-input ba-input--sm"
                                placeholder="例: 温泉旅行 精算"
                                value={eventTitle()}
                                onInput={(e) => setEventTitle(e.currentTarget.value)}
                                aria-label="イベント・旅行名"
                            />
                        </label>

                        <div class="ba-stack-2">
                            <span class="ba-label">参加メンバー（{members().length}名）</span>
                            <div class="ba-flex ba-flex-wrap ba-gap-2">
                                <For each={memberIds()}>
                                    {(memberId, idx) => {
                                        const member = createMemo(() =>
                                            members().find((m) => m.id === memberId),
                                        );
                                        return (
                                            <div class="ba-flex ba-items-center ba-gap-1">
                                                <input
                                                    type="text"
                                                    class="ba-input ba-input--sm"
                                                    style={{ "max-width": "120px" }}
                                                    value={member()?.name ?? ""}
                                                    onInput={(e) =>
                                                        handleRenameMember(
                                                            memberId,
                                                            e.currentTarget.value,
                                                        )
                                                    }
                                                    aria-label={`メンバー名 ${idx() + 1}`}
                                                />
                                                <button
                                                    type="button"
                                                    class="ba-btn ba-btn--xs ba-btn--ghost"
                                                    onClick={() => handleRemoveMember(memberId)}
                                                    aria-label={`${member()?.name ?? ""} を削除`}
                                                >
                                                    ×
                                                </button>
                                            </div>
                                        );
                                    }}
                                </For>
                            </div>

                            <div class="ba-flex ba-gap-2">
                                <input
                                    type="text"
                                    class="ba-input ba-input--sm"
                                    style={{ "max-width": "220px" }}
                                    placeholder="新しいメンバー名"
                                    value={newMemberName()}
                                    onInput={(e) => setNewMemberName(e.currentTarget.value)}
                                    onKeyDown={(e) => {
                                        if (e.key === "Enter") {
                                            e.preventDefault();
                                            handleAddMember();
                                        }
                                    }}
                                    aria-label="新しいメンバー名"
                                />
                                <button
                                    type="button"
                                    class="ba-btn ba-btn--sm ba-btn--secondary"
                                    onClick={handleAddMember}
                                >
                                    メンバー追加
                                </button>
                            </div>
                        </div>
                    </section>

                    <section class="ba-card ba-stack-4">
                        <h2 class="ba-title-md">2. 立て替え明細を追加</h2>
                        <div class="ba-grid ba-grid--cols-1 ba-grid--sm-3 ba-gap-3">
                            <label class="ba-field">
                                <span class="ba-label">項目名</span>
                                <input
                                    type="text"
                                    class="ba-input ba-input--sm"
                                    placeholder="例: レンタカー代"
                                    value={expTitle()}
                                    onInput={(e) => setExpTitle(e.currentTarget.value)}
                                    aria-label="立て替え項目名"
                                />
                            </label>
                            <label class="ba-field">
                                <span class="ba-label">金額（円）</span>
                                <input
                                    type="number"
                                    min="1"
                                    step="1"
                                    class="ba-input ba-input--sm"
                                    placeholder="例: 12000"
                                    value={expAmount()}
                                    onInput={(e) => setExpAmount(e.currentTarget.value)}
                                    aria-label="立て替え金額"
                                />
                            </label>
                            <label class="ba-field">
                                <span class="ba-label">立て替えた人</span>
                                <select
                                    class="ba-select ba-select--sm"
                                    value={expPayerId()}
                                    onChange={(e) => setExpPayerId(e.currentTarget.value)}
                                    aria-label="立て替えた人"
                                >
                                    <For each={members()}>
                                        {(m) => <option value={m.id}>{m.name}</option>}
                                    </For>
                                </select>
                            </label>
                        </div>

                        <div class="ba-stack-2">
                            <span class="ba-label">割り勘対象メンバー</span>
                            <div class="ba-flex ba-flex-wrap ba-gap-2">
                                <For each={members()}>
                                    {(m) => {
                                        const checked = () => expParticipantIds().includes(m.id);
                                        return (
                                            <button
                                                type="button"
                                                class={`ba-btn ba-btn--xs ${
                                                    checked()
                                                        ? "ba-btn--primary"
                                                        : "ba-btn--outline"
                                                }`}
                                                onClick={() => toggleNewExpenseParticipant(m.id)}
                                                aria-pressed={checked() ? "true" : "false"}
                                            >
                                                {m.name}
                                            </button>
                                        );
                                    }}
                                </For>
                            </div>
                        </div>

                        <button
                            type="button"
                            class="ba-btn ba-btn--primary ba-btn--sm"
                            onClick={handleAddExpense}
                        >
                            + 立て替えを追加
                        </button>

                        <Show when={expenses().length > 0}>
                            <div class="ba-stack-2" style={{ "margin-top": "0.5rem" }}>
                                <h3 class="ba-title-sm">登録済みの明細（{expenses().length}件）</h3>
                                <For each={expenses()}>
                                    {(exp) => (
                                        <div class="ba-panel ba-flex ba-items-center ba-justify-between ba-gap-3">
                                            <div class="ba-min-w-0">
                                                <div class="ba-text-sm ba-font-bold">
                                                    {exp.title} — {exp.amount.toLocaleString()}円
                                                </div>
                                                <div class="ba-text-xs ba-text-muted">
                                                    支払: {getMemberName(exp.payerId)} ／ 対象:{" "}
                                                    {exp.participantIds
                                                        .map((pid) => getMemberName(pid))
                                                        .join(", ")}
                                                </div>
                                            </div>
                                            <button
                                                type="button"
                                                class="ba-btn ba-btn--xs ba-btn--ghost"
                                                onClick={() => handleRemoveExpense(exp.id)}
                                                aria-label={`${exp.title} を削除`}
                                            >
                                                ×
                                            </button>
                                        </div>
                                    )}
                                </For>
                            </div>
                        </Show>
                    </section>
                </div>

                {/* 右側：精算結果 & 共有 */}
                <div class="ba-lg-col-span-5 ba-stack-5">
                    <section class="ba-card ba-stack-4">
                        <div class="ba-flex ba-items-center ba-justify-between">
                            <h2 class="ba-title-md">3. 精算結果（最小送金回数）</h2>
                            <span class="ba-badge ba-badge--neutral">
                                合計 {calculation().totalAmount.toLocaleString()}円
                            </span>
                        </div>

                        <Show
                            when={calculation().transfers.length > 0}
                            fallback={
                                <p class="ba-text-sm ba-text-muted">
                                    精算のやり取りはありません。
                                </p>
                            }
                        >
                            <div class="ba-stack-2">
                                <For each={calculation().transfers}>
                                    {(tr) => (
                                        <div
                                            class="ba-panel ba-flex ba-items-center ba-justify-between ba-gap-2"
                                            style={{
                                                "border-left": "4px solid var(--ba-primary)",
                                            }}
                                        >
                                            <span class="ba-text-sm ba-font-semibold">
                                                {tr.fromName} → {tr.toName}
                                            </span>
                                            <span class="ba-text-base ba-font-black ba-text-primary">
                                                {tr.amount.toLocaleString()}円
                                            </span>
                                        </div>
                                    )}
                                </For>
                            </div>
                        </Show>

                        <div class="ba-stack-2">
                            <h3 class="ba-title-sm">メンバー別収支</h3>
                            <div class="ba-stack-1">
                                <For each={calculation().balances}>
                                    {(bal) => (
                                        <div class="ba-flex ba-items-center ba-justify-between ba-text-xs">
                                            <span>
                                                {bal.name}（立替 {bal.paid.toLocaleString()}円 / 負担{" "}
                                                {bal.owed.toLocaleString()}円）
                                            </span>
                                            <span class="ba-font-bold">
                                                {bal.net >= 0
                                                    ? `+${bal.net.toLocaleString()}円`
                                                    : `${bal.net.toLocaleString()}円`}
                                            </span>
                                        </div>
                                    )}
                                </For>
                            </div>
                        </div>
                    </section>

                    <section class="ba-card ba-stack-3">
                        <h2 class="ba-title-md">4. URLフラグメント(#)でLINE等に共有</h2>
                        <p class="ba-text-xs ba-text-muted">
                            精算データを圧縮してURLの「#」以降に埋め込むため、サーバーにデータを保存せず安全にリンク共有できます。
                        </p>
                        <input
                            type="text"
                            readonly
                            class="ba-input ba-input--sm"
                            value={shareUrl()}
                            aria-label="共有用URL"
                        />
                        <div class="ba-flex ba-flex-wrap ba-gap-2">
                            <button
                                type="button"
                                class="ba-btn ba-btn--primary ba-btn--sm"
                                onClick={() => void handleCopyShareUrl()}
                            >
                                共有リンクをコピー
                            </button>
                            <button
                                type="button"
                                class="ba-btn ba-btn--secondary ba-btn--sm"
                                onClick={() => void handleCopySummaryText()}
                            >
                                精算結果をテキストコピー
                            </button>
                            <a
                                href={lineShareHref()}
                                target="_blank"
                                rel="noopener noreferrer"
                                class="ba-btn ba-btn--success ba-btn--sm"
                            >
                                LINEで共有する
                            </a>
                        </div>
                        <Show when={statusMessage()}>
                            <p class="ba-text-xs ba-font-semibold" role="status">
                                {statusMessage()}
                            </p>
                        </Show>
                    </section>
                </div>
            </div>

            <AdSense />
        </div>
    );
}
