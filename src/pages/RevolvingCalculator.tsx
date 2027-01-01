import { createMemo, createSignal, For, onSettled, Show } from "solid-js";
import { SimpleToolLayout, SnsShareIconBar } from "../components/SimpleToolLayout";
import { usePageI18n } from "../i18n/index";
import { trackEvent } from "../utils/analytics";
import { playPageEntrance } from "../utils/animations";
import {
    calculateRevolvingPayoff,
    clampAprPercent,
    clampMonthlyAmount,
    clampRevolvingBalance,
    type RevolvingMethod,
} from "../utils/revolvingCalculator";
import { buildSnsShareLinks } from "../utils/snsShare";

export default function RevolvingCalculator() {
    let containerRef: HTMLDivElement | undefined;

    const { title, description } = usePageI18n("/revolving-calculator", {
        defaultTitle: "リボ払い・分割払い 利息シミュレーター",
        defaultDescription:
            "リボ払いの利用残高・実質年率・毎月の支払額から、完済まで何ヶ月かかるか、総支払額と支払利息がいくらになるかを即座に試算できる無料シミュレーターです。",
    });

    const [balanceInput, setBalanceInput] = createSignal("300000");
    const [aprInput, setAprInput] = createSignal("15");
    const [monthlyInput, setMonthlyInput] = createSignal("10000");
    const [method, setMethod] = createSignal<RevolvingMethod>("payment-fixed");
    const [copied, setCopied] = createSignal(false);

    onSettled(() => {
        if (containerRef) playPageEntrance(containerRef);
    });

    const balance = createMemo(() => {
        const raw = balanceInput().trim();
        return raw === "" ? 0 : clampRevolvingBalance(Number(raw));
    });
    const apr = createMemo(() => {
        const raw = aprInput().trim();
        return raw === "" ? 0 : clampAprPercent(Number(raw));
    });
    const monthly = createMemo(() => {
        const raw = monthlyInput().trim();
        return raw === "" ? 0 : clampMonthlyAmount(Number(raw));
    });

    const result = createMemo(() =>
        calculateRevolvingPayoff(balance(), apr(), monthly(), method()),
    );

    const shareLinks = createMemo(() =>
        buildSnsShareLinks(`${title()} | BlossomsArchive Tools`, "/revolving-calculator/"),
    );

    const handleCopy = async () => {
        const r = result();
        const text = r.cannotPayoff
            ? `残高 ${balance().toLocaleString()}円 / 年率 ${apr()}% / 月 ${monthly().toLocaleString()}円 → 利息が支払額を上回るため完済不可`
            : `残高 ${balance().toLocaleString()}円 / 年率 ${apr()}% / 月 ${monthly().toLocaleString()}円 → 完済 ${r.months}ヶ月 / 総支払 ${r.totalPayment.toLocaleString()}円（うち利息 ${r.totalInterest.toLocaleString()}円）`;
        try {
            await navigator.clipboard.writeText(text);
            setCopied(true);
            trackEvent("tool_copy", { tool: "revolving-calculator" });
            window.setTimeout(() => setCopied(false), 1800);
        } catch {
            // ignore clipboard errors
        }
    };

    return (
        <SimpleToolLayout
            containerRef={(el) => {
                containerRef = el;
            }}
            toolPath="/revolving-calculator"
            nextActions={[
                { label: "ローン返済・金利シミュレーター", href: "/loan-calculator/" },
                { label: "複利・積立・ローン返済計算機", href: "/compound-calculator/" },
                { label: "パーセント・割合計算機", href: "/percentage-calculator/" },
            ]}
            title={title()}
            description={description()}
            preview={
                <section class="ba-card" aria-label="リボ払い試算結果">
                    <div class="ba-card-body ba-stack-4">
                        <Show
                            when={!result().cannotPayoff}
                            fallback={
                                <div class="ba-surface-muted ba-stack-1" style={{ padding: "1.1rem", "border-radius": "var(--ba-radius-sm)" }} data-testid="rev-warning">
                                    <div class="ba-text-sm ba-font-bold ba-text-error">
                                        毎月の支払額が初月利息以下、または0円のため完済できません
                                    </div>
                                    <div class="ba-text-xs ba-text-muted">
                                        毎月の支払額を増やすか、元金定額方式に切り替えて試算してください。
                                    </div>
                                </div>
                            }
                        >
                            <div class="ba-surface-muted ba-stack-1" style={{ padding: "1.1rem", "border-radius": "var(--ba-radius-sm)" }}>
                                <div class="ba-text-xs ba-text-muted">完済までの期間 / 支払利息合計</div>
                                <div class="ba-mono ba-font-black ba-text-primary" style={{ "font-size": "1.9rem" }} data-testid="rev-months">
                                    {result().months}ヶ月（{Math.floor(result().months / 12)}年{result().months % 12}ヶ月）
                                </div>
                                <div class="ba-text-sm ba-mono ba-font-bold" data-testid="rev-interest">
                                    支払利息合計: ¥{result().totalInterest.toLocaleString()}
                                </div>
                            </div>

                            <div class="ba-grid-2 ba-gap-2">
                                <div class="ba-panel" style={{ padding: "0.75rem" }}>
                                    <div class="ba-text-xs ba-text-muted">総支払額</div>
                                    <div class="ba-mono ba-font-bold ba-text-sm" data-testid="rev-total">
                                        ¥{result().totalPayment.toLocaleString()}
                                    </div>
                                </div>
                                <div class="ba-panel" style={{ padding: "0.75rem" }}>
                                    <div class="ba-text-xs ba-text-muted">初回の支払額</div>
                                    <div class="ba-mono ba-font-bold ba-text-sm">
                                        ¥{result().firstMonthPayment.toLocaleString()}
                                    </div>
                                </div>
                            </div>
                        </Show>

                        <div class="ba-flex ba-flex-wrap ba-gap-2 ba-items-center">
                            <button
                                type="button"
                                class="ba-btn ba-btn--primary ba-btn--sm"
                                onClick={handleCopy}
                            >
                                {copied() ? "コピーしました" : "試算結果をコピー"}
                            </button>
                            <SnsShareIconBar links={shareLinks()} />
                        </div>
                    </div>
                </section>
            }
            controls={
                <section class="ba-card" aria-label="リボ払い条件設定">
                    <div class="ba-card-body ba-stack-4">
                        <div class="ba-stack-1">
                            <span class="ba-label">返済方式</span>
                            <div class="ba-grid-2 ba-gap-2">
                                <button
                                    type="button"
                                    class={`ba-btn ba-btn--sm ${method() === "payment-fixed" ? "ba-btn--primary" : "ba-btn--outline"}`}
                                    onClick={() => setMethod("payment-fixed")}
                                >
                                    元利定額（毎月一定額）
                                </button>
                                <button
                                    type="button"
                                    class={`ba-btn ba-btn--sm ${method() === "principal-fixed" ? "ba-btn--primary" : "ba-btn--outline"}`}
                                    onClick={() => setMethod("principal-fixed")}
                                >
                                    元金定額（元金＋利息）
                                </button>
                            </div>
                        </div>

                        <div class="ba-stack-1">
                            <label class="ba-label" for="rev-balance">
                                利用残高 (円)
                            </label>
                            <input
                                id="rev-balance"
                                type="number"
                                min="0"
                                step="10000"
                                class="ba-input ba-mono"
                                value={balanceInput()}
                                onInput={(e) => setBalanceInput(e.currentTarget.value)}
                            />
                            <div class="ba-flex ba-flex-wrap ba-gap-1">
                                <For each={[100000, 300000, 500000, 1000000]}>
                                    {(val) => (
                                        <button
                                            type="button"
                                            class={`ba-btn ba-btn--xs ${balance() === val ? "ba-btn--primary" : "ba-btn--outline"}`}
                                            onClick={() => setBalanceInput(String(val))}
                                        >
                                            {(val / 10000).toLocaleString()}万円
                                        </button>
                                    )}
                                </For>
                            </div>
                        </div>

                        <div class="ba-stack-1">
                            <label class="ba-label" for="rev-monthly">
                                毎月の支払額 (円)
                            </label>
                            <input
                                id="rev-monthly"
                                type="number"
                                min="0"
                                step="1000"
                                class="ba-input ba-mono"
                                value={monthlyInput()}
                                onInput={(e) => setMonthlyInput(e.currentTarget.value)}
                            />
                            <div class="ba-flex ba-flex-wrap ba-gap-1">
                                <For each={[5000, 10000, 20000, 30000, 50000]}>
                                    {(val) => (
                                        <button
                                            type="button"
                                            class={`ba-btn ba-btn--xs ${monthly() === val ? "ba-btn--primary" : "ba-btn--outline"}`}
                                            onClick={() => setMonthlyInput(String(val))}
                                        >
                                            {val.toLocaleString()}円
                                        </button>
                                    )}
                                </For>
                            </div>
                        </div>

                        <details class="ba-details">
                            <summary>詳細設定（実質年率）</summary>
                            <div class="ba-stack-2" style={{ "padding-top": "0.75rem" }}>
                                <label class="ba-label" for="rev-apr">
                                    実質年率 (%)
                                </label>
                                <input
                                    id="rev-apr"
                                    type="number"
                                    min="0"
                                    max="50"
                                    step="0.5"
                                    class="ba-input ba-mono"
                                    value={aprInput()}
                                    onInput={(e) => setAprInput(e.currentTarget.value)}
                                />
                                <div class="ba-flex ba-flex-wrap ba-gap-1">
                                    <For each={[12, 15, 18]}>
                                        {(rate) => (
                                            <button
                                                type="button"
                                                class={`ba-btn ba-btn--xs ${apr() === rate ? "ba-btn--primary" : "ba-btn--outline"}`}
                                                onClick={() => setAprInput(String(rate))}
                                            >
                                                {rate}%
                                            </button>
                                        )}
                                    </For>
                                </div>
                            </div>
                        </details>
                    </div>
                </section>
            }
        />
    );
}
