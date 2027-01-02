import { createMemo, createSignal, For, onSettled } from "solid-js";
import { SimpleToolLayout, SnsShareIconBar } from "../components/SimpleToolLayout";
import { usePageI18n } from "../i18n/index";
import { trackEvent } from "../utils/analytics";
import { playPageEntrance } from "../utils/animations";
import {
    calculateDividendPlan,
    clampDividendAmount,
    clampTaxPercent,
    clampYieldPercent,
    type DividendMode,
} from "../utils/dividendCalculator";
import { buildSnsShareLinks } from "../utils/snsShare";
import {
    buildToolShareUrl,
    getCurrentSearchParams,
    readQueryEnum,
    readQueryNumberString,
} from "../utils/urlState";

export default function DividendCalculator() {
    let containerRef: HTMLDivElement | undefined;

    const { title, description } = usePageI18n("/dividend-calculator", {
        defaultTitle: "配当金・目標利回り 必要資金シミュレーター",
        defaultDescription:
            "「毎月〇万円の配当金を得るために必要な投資元本」や「保有資産からの年間・月間配当額」を想定利回りと税率設定から即座に計算できる無料シミュレーターです。",
    });

    const initialParams = getCurrentSearchParams();
    const [mode, setMode] = createSignal<DividendMode>(
        readQueryEnum(initialParams, "mode", ["from-goal", "from-capital"] as const, "from-goal"),
    );
    const [amountInput, setAmountInput] = createSignal(
        readQueryNumberString(initialParams, "amount", "50000", 0, 1000000000),
    );
    const [yieldInput, setYieldInput] = createSignal(
        readQueryNumberString(initialParams, "yield", "4", 0, 100),
    );
    const [taxInput, setTaxInput] = createSignal(
        readQueryNumberString(initialParams, "tax", "0", 0, 100),
    );
    const [copied, setCopied] = createSignal(false);
    const [urlCopied, setUrlCopied] = createSignal(false);

    onSettled(() => {
        if (containerRef) playPageEntrance(containerRef);
    });

    const amountYen = createMemo(() => {
        const raw = amountInput().trim();
        return raw === "" ? 0 : clampDividendAmount(Number(raw));
    });
    const yieldPercent = createMemo(() => {
        const raw = yieldInput().trim();
        return raw === "" ? 0 : clampYieldPercent(Number(raw));
    });
    const taxPercent = createMemo(() => {
        const raw = taxInput().trim();
        return raw === "" ? 0 : clampTaxPercent(Number(raw));
    });

    const result = createMemo(() =>
        calculateDividendPlan(mode(), amountYen(), yieldPercent(), taxPercent()),
    );

    const shareLinks = createMemo(() =>
        buildSnsShareLinks(`${title()} | BlossomsArchive Tools`, "/dividend-calculator/"),
    );

    const handleCopy = async () => {
        const r = result();
        const text = `必要元本 ¥${r.requiredCapital.toLocaleString()} (利回り ${yieldPercent()}% / 税率 ${taxPercent()}%) → 年間手取 ¥${r.annualNetDividend.toLocaleString()} / 月平均 ¥${r.monthlyNetDividend.toLocaleString()}`;
        try {
            await navigator.clipboard.writeText(text);
            setCopied(true);
            trackEvent("tool_copy", { tool: "dividend-calculator" });
            window.setTimeout(() => setCopied(false), 1800);
        } catch {
            // ignore clipboard errors
        }
    };

    const handleCopyShareUrl = async () => {
        const shareUrl = buildToolShareUrl("/dividend-calculator/", {
            mode: mode(),
            amount: amountYen(),
            yield: yieldPercent(),
            tax: taxPercent(),
        });
        try {
            await navigator.clipboard.writeText(shareUrl);
            setUrlCopied(true);
            trackEvent("tool_share_url_copy", { tool: "dividend-calculator" });
            window.setTimeout(() => setUrlCopied(false), 1800);
        } catch {
            // ignore clipboard errors
        }
    };

    return (
        <SimpleToolLayout
            containerRef={(el) => {
                containerRef = el;
            }}
            toolPath="/dividend-calculator"
            nextActions={[
                { label: "複利・積立・ローン返済計算機", href: "/compound-calculator/" },
                { label: "パーセント・割合計算機", href: "/percentage-calculator/" },
                { label: "ローン返済・金利シミュレーター", href: "/loan-calculator/" },
            ]}
            title={title()}
            description={description()}
            preview={
                <section class="ba-card" aria-label="配当シミュレーション結果">
                    <div class="ba-card-body ba-stack-4">
                        <div class="ba-surface-muted ba-stack-1" style={{ padding: "1.1rem", "border-radius": "var(--ba-radius-sm)" }}>
                            <div class="ba-text-xs ba-text-muted">
                                {mode() === "from-goal" ? "必要な投資元本" : "月あたりの配当目安"}
                            </div>
                            <div class="ba-mono ba-font-black ba-text-primary" style={{ "font-size": "1.9rem" }} data-testid="div-primary">
                                ¥{(mode() === "from-goal" ? result().requiredCapital : result().monthlyNetDividend).toLocaleString()}
                            </div>
                            <div class="ba-text-xs ba-text-muted ba-mono" data-testid="div-annual">
                                年間配当（税引後）: ¥{result().annualNetDividend.toLocaleString()}（実質利回り {result().effectiveNetYieldPercent.toFixed(2)}%）
                            </div>
                        </div>

                        <div class="ba-grid-2 ba-gap-2">
                            <div class="ba-panel" style={{ padding: "0.75rem" }}>
                                <div class="ba-text-xs ba-text-muted">月平均配当</div>
                                <div class="ba-mono ba-font-bold ba-text-sm">
                                    ¥{result().monthlyNetDividend.toLocaleString()}
                                </div>
                            </div>
                            <div class="ba-panel" style={{ padding: "0.75rem" }}>
                                <div class="ba-text-xs ba-text-muted">年間配当（税引前）</div>
                                <div class="ba-mono ba-font-bold ba-text-sm">
                                    ¥{result().annualGrossDividend.toLocaleString()}
                                </div>
                            </div>
                        </div>

                        <div class="ba-flex ba-flex-wrap ba-gap-2 ba-items-center">
                            <button
                                type="button"
                                class="ba-btn ba-btn--primary ba-btn--sm"
                                onClick={handleCopy}
                            >
                                {copied() ? "コピーしました" : "結果をコピー"}
                            </button>
                            <button
                                type="button"
                                class="ba-btn ba-btn--outline ba-btn--sm"
                                onClick={handleCopyShareUrl}
                            >
                                {urlCopied() ? "URLコピー済" : "条件URLをコピー"}
                            </button>
                            <SnsShareIconBar links={shareLinks()} />
                        </div>
                    </div>
                </section>
            }
            controls={
                <section class="ba-card" aria-label="配当条件設定">
                    <div class="ba-card-body ba-stack-4">
                        <div class="ba-stack-1">
                            <span class="ba-label">計算モード</span>
                            <div class="ba-grid-2 ba-gap-2">
                                <button
                                    type="button"
                                    class={`ba-btn ba-btn--sm ${mode() === "from-goal" ? "ba-btn--primary" : "ba-btn--outline"}`}
                                    onClick={() => {
                                        setMode("from-goal");
                                        setAmountInput("50000");
                                    }}
                                >
                                    目標月収から元本逆算
                                </button>
                                <button
                                    type="button"
                                    class={`ba-btn ba-btn--sm ${mode() === "from-capital" ? "ba-btn--primary" : "ba-btn--outline"}`}
                                    onClick={() => {
                                        setMode("from-capital");
                                        setAmountInput("10000000");
                                    }}
                                >
                                    投資元本から配当試算
                                </button>
                            </div>
                        </div>

                        <div class="ba-stack-1">
                            <label class="ba-label" for="div-amount">
                                {mode() === "from-goal" ? "目標の月間配当額 (円)" : "投資元本 (円)"}
                            </label>
                            <input
                                id="div-amount"
                                type="number"
                                min="0"
                                class="ba-input ba-mono"
                                value={amountInput()}
                                onInput={(e) => setAmountInput(e.currentTarget.value)}
                            />
                            <div class="ba-flex ba-flex-wrap ba-gap-1">
                                <For each={mode() === "from-goal"
                                    ? [
                                        { label: "月1万円", val: "10000" },
                                        { label: "月3万円", val: "30000" },
                                        { label: "月5万円", val: "50000" },
                                        { label: "月10万円", val: "100000" },
                                    ]
                                    : [
                                        { label: "100万円", val: "1000000" },
                                        { label: "500万円", val: "5000000" },
                                        { label: "1000万円", val: "10000000" },
                                        { label: "3000万円", val: "30000000" },
                                    ]}>
                                    {(preset) => (
                                        <button
                                            type="button"
                                            class={`ba-btn ba-btn--xs ${amountInput() === preset.val ? "ba-btn--primary" : "ba-btn--outline"}`}
                                            onClick={() => setAmountInput(preset.val)}
                                        >
                                            {preset.label}
                                        </button>
                                    )}
                                </For>
                            </div>
                        </div>

                        <div class="ba-stack-1">
                            <label class="ba-label" for="div-yield">
                                想定配当利回り (%)
                            </label>
                            <input
                                id="div-yield"
                                type="number"
                                min="0"
                                max="30"
                                step="0.1"
                                class="ba-input ba-mono"
                                value={yieldInput()}
                                onInput={(e) => setYieldInput(e.currentTarget.value)}
                            />
                            <div class="ba-flex ba-flex-wrap ba-gap-1">
                                <For each={[2, 3, 4, 5, 6]}>
                                    {(y) => (
                                        <button
                                            type="button"
                                            class={`ba-btn ba-btn--xs ${yieldPercent() === y ? "ba-btn--primary" : "ba-btn--outline"}`}
                                            onClick={() => setYieldInput(String(y))}
                                        >
                                            {y}%
                                        </button>
                                    )}
                                </For>
                            </div>
                        </div>

                        <details class="ba-details">
                            <summary>詳細設定（課税・非課税の税率指定）</summary>
                            <div class="ba-stack-2" style={{ "padding-top": "0.75rem" }}>
                                <label class="ba-label" for="div-tax">
                                    税率 (%) — 非課税枠は 0%
                                </label>
                                <input
                                    id="div-tax"
                                    type="number"
                                    min="0"
                                    max="60"
                                    step="0.001"
                                    class="ba-input ba-mono"
                                    value={taxInput()}
                                    onInput={(e) => setTaxInput(e.currentTarget.value)}
                                />
                                <div class="ba-flex ba-flex-wrap ba-gap-1">
                                    <button
                                        type="button"
                                        class={`ba-btn ba-btn--xs ${taxPercent() === 0 ? "ba-btn--primary" : "ba-btn--outline"}`}
                                        onClick={() => setTaxInput("0")}
                                    >
                                        非課税 (0%)
                                    </button>
                                    <button
                                        type="button"
                                        class={`ba-btn ba-btn--xs ${taxInput() === "20.315" ? "ba-btn--primary" : "ba-btn--outline"}`}
                                        onClick={() => setTaxInput("20.315")}
                                    >
                                        20.315%
                                    </button>
                                </div>
                            </div>
                        </details>
                    </div>
                </section>
            }
        />
    );
}
