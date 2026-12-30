import { createEffect, createMemo, createSignal, For, onSettled } from "solid-js";
import { SimpleToolLayout, SnsShareIconBar } from "../components/SimpleToolLayout";
import { usePageI18n } from "../i18n/index";
import { trackEvent } from "../utils/analytics";
import { playPageEntrance } from "../utils/animations";
import {
    calculateInvoiceTotals,
    clampNonNegativeInt,
    getDocTitleLabel,
    type InvoiceDocType,
    type InvoiceLineItem,
} from "../utils/invoiceMaker";
import { buildSnsShareLinks } from "../utils/snsShare";

export default function InvoiceMaker() {
    let containerRef: HTMLDivElement | undefined;

    const { title, description } = usePageI18n("/invoice-maker", {
        defaultTitle: "請求書・見積書・領収書 PDF作成",
        defaultDescription:
            "インボイス制度（適格請求書・登録番号・10%/8%軽減税率別集計）に対応した請求書・見積書・領収書をブラウザだけで作成し、そのまま印刷・PDF保存できる無料ツールです。",
    });

    const todayStr = new Date().toISOString().slice(0, 10);
    const [docType, setDocType] = createSignal<InvoiceDocType>("invoice");
    const [docNumber, setDocNumber] = createSignal("INV-2026-001");
    const [issueDate, setIssueDate] = createSignal(todayStr);
    const [dueDate, setDueDate] = createSignal("");
    const [clientName, setClientName] = createSignal("株式会社サンプル 御中");
    const [issuerName, setIssuerName] = createSignal("BlossomsArchive デザイン事務所");
    const [issuerRegNo, setIssuerRegNo] = createSignal("T1234567890123");
    const [issuerAddress, setIssuerAddress] = createSignal("東京都渋谷区〇〇 1-2-3");
    const [notes, setNotes] = createSignal("お振込手数料はご負担をお願いいたします。");
    const [items, setItems] = createSignal<InvoiceLineItem[]>([
        { id: "1", name: "Webデザイン・コーディング制作", qty: 1, unitPrice: 80000, taxRate: 10 },
        { id: "2", name: "サーバー・ドメイン初期設定", qty: 1, unitPrice: 15000, taxRate: 10 },
    ]);

    const ISSUER_PREF_KEY = "ba_invoice_issuer_v1";
    let issuerLoaded = false;

    onSettled(() => {
        try {
            const raw = window.localStorage.getItem(ISSUER_PREF_KEY);
            if (raw) {
                const p = JSON.parse(raw) as {
                    issuerName?: string;
                    issuerRegNo?: string;
                    issuerAddress?: string;
                    notes?: string;
                };
                if (typeof p.issuerName === "string") setIssuerName(p.issuerName);
                if (typeof p.issuerRegNo === "string") setIssuerRegNo(p.issuerRegNo);
                if (typeof p.issuerAddress === "string") setIssuerAddress(p.issuerAddress);
                if (typeof p.notes === "string") setNotes(p.notes);
            }
        } catch {
            // ignore storage errors
        }
        issuerLoaded = true;
        if (containerRef) playPageEntrance(containerRef);
    });

    createEffect(
        () => ({
            issuerName: issuerName(),
            issuerRegNo: issuerRegNo(),
            issuerAddress: issuerAddress(),
            notes: notes(),
        }),
        (snap) => {
            if (!issuerLoaded || typeof window === "undefined") return;
            try {
                window.localStorage.setItem(ISSUER_PREF_KEY, JSON.stringify(snap));
            } catch {
                // ignore quota errors
            }
        },
    );

    const totals = createMemo(() => calculateInvoiceTotals(items()));
    const shareLinks = createMemo(() =>
        buildSnsShareLinks(`${title()} | BlossomsArchive Tools`, "/invoice-maker/"),
    );

    const addItem = () => {
        setItems((prev) => [
            ...prev,
            { id: String(Date.now() + prev.length), name: "新規項目", qty: 1, unitPrice: 10000, taxRate: 10 },
        ]);
    };

    const updateItem = <K extends keyof InvoiceLineItem>(id: string, key: K, val: InvoiceLineItem[K]) => {
        setItems((prev) => prev.map((it) => (it.id === id ? { ...it, [key]: val } : it)));
    };

    const removeItem = (id: string) => {
        setItems((prev) => (prev.length > 1 ? prev.filter((it) => it.id !== id) : prev));
    };

    const handlePrint = () => {
        trackEvent("tool_download", { tool: "invoice-maker", format: "pdf_print" });
        window.print();
    };

    return (
        <SimpleToolLayout
            containerRef={(el) => {
                containerRef = el;
            }}
            toolPath="/invoice-maker"
            nextActions={[
                { label: "履歴書作成 (JIS・PDF)", href: "/resume-builder/" },
                { label: "消費税・割引計算機", href: "/tax-calculator/" },
                { label: "手取り・給与計算機", href: "/salary-calculator/" },
            ]}
            title={title()}
            description={description()}
            preview={
                <section class="ba-card" aria-label="帳票プレビュー">
                    <div class="ba-card-body ba-stack-4">
                        <div
                            class="ba-surface-muted ba-stack-3"
                            style={{
                                padding: "1.25rem",
                                "border-radius": "var(--ba-radius-sm)",
                                border: "1px solid var(--ba-border)",
                            }}
                        >
                            <div class="ba-flex ba-justify-between ba-items-start ba-gap-2">
                                <h2 class="ba-text-lg ba-font-black" style={{ margin: 0 }} data-testid="doc-heading">
                                    {getDocTitleLabel(docType())}
                                </h2>
                                <div class="ba-text-xs ba-text-muted ba-text-right ba-mono">
                                    <div>No. {docNumber()}</div>
                                    <div>発行日: {issueDate()}</div>
                                    {dueDate() && <div>支払期限: {dueDate()}</div>}
                                </div>
                            </div>

                            <div class="ba-flex ba-flex-wrap ba-justify-between ba-gap-3" style={{ "font-size": "0.8rem" }}>
                                <div class="ba-font-bold" style={{ "border-bottom": "1px solid var(--ba-border-strong)", "padding-bottom": "0.25rem" }}>
                                    {clientName()}
                                </div>
                                <div class="ba-text-xs ba-text-muted">
                                    <div class="ba-font-bold" style={{ color: "var(--ba-text)" }}>{issuerName()}</div>
                                    {issuerRegNo() && <div>登録番号: {issuerRegNo()}</div>}
                                    {issuerAddress() && <div>{issuerAddress()}</div>}
                                </div>
                            </div>

                            <div class="ba-panel" style={{ padding: "0.75rem" }}>
                                <div class="ba-text-xs ba-text-muted">合計金額（税込）</div>
                                <div class="ba-mono ba-font-black ba-text-primary" style={{ "font-size": "1.6rem" }} data-testid="invoice-grand-total">
                                    ¥{totals().grandTotal.toLocaleString()}
                                </div>
                            </div>

                            <table class="ba-table ba-text-xs" style={{ width: "100%" }}>
                                <thead>
                                    <tr>
                                        <th>品目</th>
                                        <th>数量</th>
                                        <th>単価</th>
                                        <th>税率</th>
                                        <th>小計</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    <For each={items()}>
                                        {(item) => (
                                            <tr>
                                                <td>{item.name}</td>
                                                <td class="ba-mono">{item.qty}</td>
                                                <td class="ba-mono">¥{item.unitPrice.toLocaleString()}</td>
                                                <td class="ba-mono">{item.taxRate}%</td>
                                                <td class="ba-mono">¥{(item.qty * item.unitPrice).toLocaleString()}</td>
                                            </tr>
                                        )}
                                    </For>
                                </tbody>
                            </table>

                            <div class="ba-text-xs ba-text-muted ba-stack-1" style={{ "text-align": "right" }}>
                                <div>小計（税抜）: ¥{totals().subtotal.toLocaleString()}</div>
                                {totals().tax10Base > 0 && (
                                    <div>10%対象 (¥{totals().tax10Base.toLocaleString()}): 消費税 ¥{totals().tax10Amount.toLocaleString()}</div>
                                )}
                                {totals().tax8Base > 0 && (
                                    <div>8%軽減対象 (¥{totals().tax8Base.toLocaleString()}): 消費税 ¥{totals().tax8Amount.toLocaleString()}</div>
                                )}
                            </div>

                            {notes() && (
                                <div class="ba-text-xs ba-text-muted" style={{ "border-top": "1px solid var(--ba-border)", "padding-top": "0.5rem" }}>
                                    備考: {notes()}
                                </div>
                            )}
                        </div>

                        <button
                            type="button"
                            class="ba-btn ba-btn--primary ba-w-full"
                            onClick={handlePrint}
                        >
                            印刷 / PDFとして保存
                        </button>
                        <SnsShareIconBar links={shareLinks()} />
                    </div>
                </section>
            }
            controls={
                <section class="ba-card" aria-label="帳票入力フォーム">
                    <div class="ba-card-body ba-stack-4">
                        <div class="ba-flex ba-flex-wrap ba-gap-1.5" role="group" aria-label="書類種別">
                            <For
                                each={[
                                    { id: "invoice", label: "請求書" },
                                    { id: "estimate", label: "見積書" },
                                    { id: "receipt", label: "領収書" },
                                ] as const}
                            >
                                {(t) => (
                                    <button
                                        type="button"
                                        class={`ba-btn ba-btn--sm ${docType() === t.id ? "ba-btn--primary" : "ba-btn--outline"}`}
                                        onClick={() => setDocType(t.id)}
                                    >
                                        {t.label}
                                    </button>
                                )}
                            </For>
                        </div>

                        <div class="ba-grid-2 ba-gap-2">
                            <div class="ba-stack-1">
                                <label for="inv-client" class="ba-text-xs ba-font-semibold">宛名</label>
                                <input id="inv-client" type="text" class="ba-input ba-input--sm" value={clientName()} onInput={(e) => setClientName(e.currentTarget.value)} />
                            </div>
                            <div class="ba-stack-1">
                                <label for="inv-num" class="ba-text-xs ba-font-semibold">書類番号</label>
                                <input id="inv-num" type="text" class="ba-input ba-input--sm" value={docNumber()} onInput={(e) => setDocNumber(e.currentTarget.value)} />
                            </div>
                            <div class="ba-stack-1">
                                <label for="inv-issue" class="ba-text-xs ba-font-semibold">発行日</label>
                                <input id="inv-issue" type="date" class="ba-input ba-input--sm" value={issueDate()} onInput={(e) => setIssueDate(e.currentTarget.value)} />
                            </div>
                            <div class="ba-stack-1">
                                <label for="inv-due" class="ba-text-xs ba-font-semibold">支払期限（任意）</label>
                                <input id="inv-due" type="date" class="ba-input ba-input--sm" value={dueDate()} onInput={(e) => setDueDate(e.currentTarget.value)} />
                            </div>
                        </div>

                        <div class="ba-stack-2">
                            <div class="ba-flex ba-justify-between ba-items-center">
                                <span class="ba-text-xs ba-font-bold">明細項目</span>
                                <button type="button" class="ba-btn ba-btn--xs ba-btn--secondary" onClick={addItem}>
                                    + 行を追加
                                </button>
                            </div>
                            <For each={items()}>
                                {(item) => (
                                    <div class="ba-panel ba-stack-2" style={{ padding: "0.6rem" }}>
                                        <div class="ba-flex ba-gap-2">
                                            <input
                                                type="text"
                                                aria-label="品目名"
                                                class="ba-input ba-input--xs ba-flex-1"
                                                value={item.name}
                                                onInput={(e) => updateItem(item.id, "name", e.currentTarget.value)}
                                            />
                                            <button
                                                type="button"
                                                class="ba-btn ba-btn--ghost ba-btn--xs"
                                                aria-label={`${item.name} を削除`}
                                                onClick={() => removeItem(item.id)}
                                            >
                                                削除
                                            </button>
                                        </div>
                                        <div class="ba-flex ba-flex-wrap ba-gap-2">
                                            <input
                                                type="number"
                                                aria-label="数量"
                                                min={0}
                                                class="ba-input ba-input--xs"
                                                style={{ width: "4.5rem" }}
                                                value={item.qty}
                                                onInput={(e) => updateItem(item.id, "qty", clampNonNegativeInt(Number(e.currentTarget.value), 100000))}
                                            />
                                            <input
                                                type="number"
                                                aria-label="単価"
                                                min={0}
                                                class="ba-input ba-input--xs ba-flex-1"
                                                value={item.unitPrice}
                                                onInput={(e) => updateItem(item.id, "unitPrice", clampNonNegativeInt(Number(e.currentTarget.value)))}
                                            />
                                            <select
                                                aria-label="税率"
                                                class="ba-input ba-input--xs"
                                                value={item.taxRate}
                                                onChange={(e) => {
                                                    const r = Number(e.currentTarget.value);
                                                    updateItem(item.id, "taxRate", r === 8 ? 8 : r === 0 ? 0 : 10);
                                                }}
                                            >
                                                <option value={10}>10%</option>
                                                <option value={8}>8% (軽減)</option>
                                                <option value={0}>0% (非課税)</option>
                                            </select>
                                        </div>
                                    </div>
                                )}
                            </For>
                        </div>

                        <details class="ba-details">
                            <summary class="ba-text-xs ba-font-bold">発行者情報・インボイス番号・備考</summary>
                            <div class="ba-stack-2" style={{ "margin-top": "0.6rem" }}>
                                <input type="text" aria-label="発行者名" class="ba-input ba-input--xs" value={issuerName()} onInput={(e) => setIssuerName(e.currentTarget.value)} placeholder="発行者名" />
                                <input type="text" aria-label="登録番号" class="ba-input ba-input--xs" value={issuerRegNo()} onInput={(e) => setIssuerRegNo(e.currentTarget.value)} placeholder="インボイス登録番号 (T...)" />
                                <input type="text" aria-label="住所" class="ba-input ba-input--xs" value={issuerAddress()} onInput={(e) => setIssuerAddress(e.currentTarget.value)} placeholder="住所" />
                                <textarea aria-label="備考" rows={2} class="ba-input ba-input--xs" value={notes()} onInput={(e) => setNotes(e.currentTarget.value)} />
                            </div>
                        </details>
                    </div>
                </section>
            }
        />
    );
}
