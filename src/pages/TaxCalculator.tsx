import { For, Show, createMemo, createSignal, onSettled } from "solid-js";
import { SimpleToolLayout } from "../components/SimpleToolLayout";
import { usePageI18n } from "../i18n/index";
import { playPageEntrance } from "../utils/animations";
import {
    calculateBatchTax,
    calculateTax,
    clampYenAmount,
    type TaxLineItem,
    type TaxMode,
    type TaxRate,
    type TaxRounding,
} from "../utils/taxCalculator";

function formatYen(amount: number): string {
    return `${Math.round(amount).toLocaleString("ja-JP")} 円`;
}

export default function TaxCalculator() {
    const { title, description } = usePageI18n("/tax-calculator", {
        defaultTitle: "消費税（税込・税抜・軽減税率）計算機",
        defaultDescription:
            "標準税率10%と軽減税率8%に対応し、税込・税抜の相互計算、端数処理（切捨/四捨五入/切上）、複数行の混在リスト一括計算をブラウザ内で即座に行える無料ツールです。",
    });

    let containerRef: HTMLDivElement | undefined;
    let copyTimer: ReturnType<typeof setTimeout> | undefined;
    let itemSeq = 2;

    const [mode, setMode] = createSignal<TaxMode>("exclude-to-include");
    const [rate, setRate] = createSignal<TaxRate>(10);
    const [rounding, setRounding] = createSignal<TaxRounding>("floor");
    const [amount, setAmount] = createSignal<number>(1000);
    const [copied, setCopied] = createSignal(false);

    const [tab, setTab] = createSignal<"single" | "batch">("single");
    const [items, setItems] = createSignal<TaxLineItem[]>([
        { id: 1, label: "商品A (標準10%)", amount: 1000, rate: 10 },
        { id: 2, label: "食品B (軽減8%)", amount: 500, rate: 8 },
    ]);

    onSettled(() => {
        if (containerRef) playPageEntrance(containerRef, ".ba-card");
        return () => {
            if (copyTimer) clearTimeout(copyTimer);
        };
    });

    const singleResult = createMemo(() =>
        calculateTax(amount(), rate(), mode(), rounding()),
    );
    const batchResult = createMemo(() =>
        calculateBatchTax(items(), mode(), rounding()),
    );

    const addLineItem = () => {
        itemSeq += 1;
        setItems((prev) => [
            ...prev,
            { id: itemSeq, label: `品目${itemSeq}`, amount: 0, rate: rate() },
        ]);
    };

    const removeLineItem = (id: number) => {
        setItems((prev) => prev.filter((item) => item.id !== id));
    };

    const updateLineItem = <K extends keyof TaxLineItem>(
        id: number,
        key: K,
        value: TaxLineItem[K],
    ) => {
        setItems((prev) =>
            prev.map((item) => (item.id === id ? { ...item, [key]: value } : item)),
        );
    };

    const copyResult = async () => {
        const text =
            tab() === "single"
                ? [
                      `税抜価格: ${formatYen(singleResult().amountExcludingTax)}`,
                      `消費税 (${rate()}%): ${formatYen(singleResult().taxAmount)}`,
                      `税込価格: ${formatYen(singleResult().amountIncludingTax)}`,
                  ].join("\n")
                : [
                      `税抜合計: ${formatYen(batchResult().totalExcludingTax)}`,
                      `10%対象税額: ${formatYen(batchResult().tax10)}`,
                      `8%対象税額: ${formatYen(batchResult().tax8)}`,
                      `消費税合計: ${formatYen(batchResult().totalTax)}`,
                      `税込合計: ${formatYen(batchResult().totalIncludingTax)}`,
                  ].join("\n");
        try {
            if (navigator.clipboard?.writeText) {
                await navigator.clipboard.writeText(text);
            }
            setCopied(true);
            if (copyTimer) clearTimeout(copyTimer);
            copyTimer = setTimeout(() => setCopied(false), 2200);
        } catch {
            // Clipboard unavailable
        }
    };

    return (
        <SimpleToolLayout
            widePreview
            mobileOrder="controls-first"
            containerRef={(el) => {
                containerRef = el;
            }}
            title={title()}
            description={description()}
            toolPath="/tax-calculator"
            nextActionsLabel="関連計算ツール:"
            nextActions={[
                { label: "年収・月収 手取り計算シミュレーター", href: "/salary-calculator/" },
                { label: "時給・日給・月給・年収 換算ツール", href: "/wage-converter/" },
                { label: "割引・ポイント・単価比較計算機", href: "/price-compare/" },
            ]}
            preview={
                <section class="ba-card" aria-label="消費税計算結果">
                    <div class="ba-card-body ba-stack-4">
                        <div class="ba-tabs ba-w-full" style={{ display: "grid", "grid-template-columns": "repeat(2, minmax(0, 1fr))" }}>
                            <button
                                type="button"
                                class={`ba-tab ${tab() === "single" ? "is-active" : ""}`}
                                onClick={() => setTab("single")}
                            >
                                単体計算
                            </button>
                            <button
                                type="button"
                                class={`ba-tab ${tab() === "batch" ? "is-active" : ""}`}
                                onClick={() => setTab("batch")}
                            >
                                複数行・混在計算
                            </button>
                        </div>

                        <Show when={tab() === "single"}>
                            <div class="ba-stack-3">
                                <div style={{ display: "grid", "grid-template-columns": "repeat(auto-fit, minmax(145px, 1fr))", gap: "0.65rem" }}>
                                    <div
                                        class="ba-text-center"
                                        style={{
                                            padding: "1rem",
                                            "border-radius": "var(--ba-radius)",
                                            "background-color": "var(--ba-primary-soft)",
                                            border: "1px solid var(--ba-primary)",
                                        }}
                                    >
                                        <div class="ba-text-xs ba-font-bold ba-text-primary">税込価格</div>
                                        <div class="ba-mono ba-font-black ba-text-primary" style={{ "font-size": "1.35rem", "margin-top": "0.2rem" }}>
                                            {formatYen(singleResult().amountIncludingTax)}
                                        </div>
                                    </div>
                                    <div class="ba-panel ba-text-center" style={{ padding: "1rem" }}>
                                        <div class="ba-text-xs ba-font-bold ba-text-muted">税抜価格</div>
                                        <div class="ba-mono ba-font-black" style={{ "font-size": "1.35rem", "margin-top": "0.2rem" }}>
                                            {formatYen(singleResult().amountExcludingTax)}
                                        </div>
                                    </div>
                                    <div class="ba-panel ba-text-center" style={{ padding: "1rem" }}>
                                        <div class="ba-text-xs ba-font-bold ba-text-muted">消費税 ({rate()}%)</div>
                                        <div class="ba-mono ba-font-black" style={{ "font-size": "1.35rem", "margin-top": "0.2rem" }}>
                                            {formatYen(singleResult().taxAmount)}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </Show>

                        <Show when={tab() === "batch"}>
                            <div class="ba-stack-3">
                                <div class="ba-stack-2">
                                    <For each={items()}>
                                        {(item) => (
                                            <div
                                                style={{
                                                    display: "flex",
                                                    "flex-wrap": "wrap",
                                                    gap: "0.4rem",
                                                    "align-items": "center",
                                                }}
                                            >
                                                <input
                                                    type="text"
                                                    class="ba-input"
                                                    style={{ flex: "2 1 120px", "min-width": "0" }}
                                                    aria-label="品目名"
                                                    value={item.label}
                                                    onInput={(e) =>
                                                        updateLineItem(item.id, "label", e.currentTarget.value)
                                                    }
                                                />
                                                <input
                                                    type="number"
                                                    min={0}
                                                    max={999999999}
                                                    class="ba-input ba-mono"
                                                    style={{ flex: "1 1 100px", "min-width": "0" }}
                                                    aria-label={`${item.label || "品目"}の金額`}
                                                    value={item.amount}
                                                    onInput={(e) => {
                                                        const v = Number(e.currentTarget.value);
                                                        if (Number.isFinite(v)) {
                                                            updateLineItem(item.id, "amount", clampYenAmount(v));
                                                        }
                                                    }}
                                                />
                                                <button
                                                    type="button"
                                                    class={`ba-btn ba-btn--xs ba-mono ${item.rate === 10 ? "ba-btn--primary" : "ba-btn--outline"}`}
                                                    onClick={() => updateLineItem(item.id, "rate", 10)}
                                                >
                                                    10%
                                                </button>
                                                <button
                                                    type="button"
                                                    class={`ba-btn ba-btn--xs ba-mono ${item.rate === 8 ? "ba-btn--primary" : "ba-btn--outline"}`}
                                                    onClick={() => updateLineItem(item.id, "rate", 8)}
                                                >
                                                    8%
                                                </button>
                                                <button
                                                    type="button"
                                                    class="ba-btn ba-btn--ghost ba-btn--xs"
                                                    aria-label={`${item.label || "品目"}を削除`}
                                                    onClick={() => removeLineItem(item.id)}
                                                >
                                                    削除
                                                </button>
                                            </div>
                                        )}
                                    </For>
                                </div>
                                <button
                                    type="button"
                                    class="ba-btn ba-btn--outline ba-btn--sm"
                                    onClick={addLineItem}
                                >
                                    + 品目を追加
                                </button>
                                <div class="ba-panel ba-stack-2 ba-text-xs">
                                    <div class="ba-flex ba-items-center ba-justify-between">
                                        <span class="ba-text-muted">10%対象（税抜 / 税額）</span>
                                        <span class="ba-mono">{formatYen(batchResult().subtotal10)} / {formatYen(batchResult().tax10)}</span>
                                    </div>
                                    <div class="ba-flex ba-items-center ba-justify-between">
                                        <span class="ba-text-muted">8%対象（税抜 / 税額）</span>
                                        <span class="ba-mono">{formatYen(batchResult().subtotal8)} / {formatYen(batchResult().tax8)}</span>
                                    </div>
                                    <div class="ba-flex ba-items-center ba-justify-between ba-font-bold" style={{ "padding-top": "0.35rem", "border-top": "1px solid var(--ba-border)" }}>
                                        <span>税込合計（内消費税 {formatYen(batchResult().totalTax)}）</span>
                                        <span class="ba-mono ba-text-primary" style={{ "font-size": "1rem" }}>
                                            {formatYen(batchResult().totalIncludingTax)}
                                        </span>
                                    </div>
                                </div>
                            </div>
                        </Show>

                        <div style={{ display: "flex", "justify-content": "flex-end" }}>
                            <button
                                type="button"
                                class="ba-btn ba-btn--outline ba-btn--sm"
                                onClick={() => void copyResult()}
                                aria-live="polite"
                            >
                                {copied() ? "コピーしました" : "結果をコピー"}
                            </button>
                        </div>
                    </div>
                </section>
            }
            controls={
                <section class="ba-card" aria-label="税率・端数設定">
                    <div class="ba-card-body ba-stack-4">
                        <div class="ba-stack-2">
                            <span class="ba-text-xs ba-font-bold ba-text-muted">計算方向</span>
                            <div style={{ display: "grid", "grid-template-columns": "repeat(2, minmax(0, 1fr))", gap: "0.4rem" }}>
                                <button
                                    type="button"
                                    class={`ba-btn ba-btn--sm ${mode() === "exclude-to-include" ? "ba-btn--primary" : "ba-btn--outline"}`}
                                    onClick={() => setMode("exclude-to-include")}
                                >
                                    税抜 → 税込
                                </button>
                                <button
                                    type="button"
                                    class={`ba-btn ba-btn--sm ${mode() === "include-to-exclude" ? "ba-btn--primary" : "ba-btn--outline"}`}
                                    onClick={() => setMode("include-to-exclude")}
                                >
                                    税込 → 税抜
                                </button>
                            </div>
                        </div>

                        <Show when={tab() === "single"}>
                            <div class="ba-stack-2">
                                <label for="tax-amount-input" class="ba-text-xs ba-font-bold ba-text-muted">
                                    金額（円）
                                </label>
                                <input
                                    id="tax-amount-input"
                                    type="number"
                                    min={0}
                                    max={999999999}
                                    value={amount()}
                                    onInput={(e) => {
                                        const v = Number(e.currentTarget.value);
                                        if (Number.isFinite(v)) setAmount(clampYenAmount(v));
                                    }}
                                    class="ba-input ba-mono"
                                />
                                <div style={{ display: "grid", "grid-template-columns": "repeat(3, minmax(0, 1fr))", gap: "0.35rem" }}>
                                    {[1000, 5000, 10000].map((v) => (
                                        <button
                                            type="button"
                                            class="ba-btn ba-btn--xs ba-btn--outline ba-mono"
                                            onClick={() => setAmount(v)}
                                        >
                                            {v.toLocaleString()}円
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div class="ba-stack-2">
                                <span class="ba-text-xs ba-font-bold ba-text-muted">税率</span>
                                <div style={{ display: "grid", "grid-template-columns": "repeat(2, minmax(0, 1fr))", gap: "0.4rem" }}>
                                    <button
                                        type="button"
                                        class={`ba-btn ba-btn--sm ${rate() === 10 ? "ba-btn--primary" : "ba-btn--outline"}`}
                                        onClick={() => setRate(10)}
                                    >
                                        10% (標準)
                                    </button>
                                    <button
                                        type="button"
                                        class={`ba-btn ba-btn--sm ${rate() === 8 ? "ba-btn--primary" : "ba-btn--outline"}`}
                                        onClick={() => setRate(8)}
                                    >
                                        8% (軽減)
                                    </button>
                                </div>
                            </div>
                        </Show>

                        <div class="ba-stack-2">
                            <span class="ba-text-xs ba-font-bold ba-text-muted">端数処理</span>
                            <div style={{ display: "grid", "grid-template-columns": "repeat(3, minmax(0, 1fr))", gap: "0.35rem" }}>
                                <button
                                    type="button"
                                    class={`ba-btn ba-btn--xs ${rounding() === "floor" ? "ba-btn--primary" : "ba-btn--outline"}`}
                                    onClick={() => setRounding("floor")}
                                >
                                    切り捨て
                                </button>
                                <button
                                    type="button"
                                    class={`ba-btn ba-btn--xs ${rounding() === "round" ? "ba-btn--primary" : "ba-btn--outline"}`}
                                    onClick={() => setRounding("round")}
                                >
                                    四捨五入
                                </button>
                                <button
                                    type="button"
                                    class={`ba-btn ba-btn--xs ${rounding() === "ceil" ? "ba-btn--primary" : "ba-btn--outline"}`}
                                    onClick={() => setRounding("ceil")}
                                >
                                    切り上げ
                                </button>
                            </div>
                        </div>
                    </div>
                </section>
            }
        />
    );
}
