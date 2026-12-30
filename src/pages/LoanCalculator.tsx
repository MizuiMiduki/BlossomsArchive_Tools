import { createMemo, createSignal, For, onSettled } from "solid-js";
import { SimpleToolLayout, SnsShareIconBar } from "../components/SimpleToolLayout";
import { usePageI18n } from "../i18n/index";
import { playPageEntrance } from "../utils/animations";
import {
    calculateLoanSimulation,
    clampLoanPrincipalMan,
    clampLoanRatePercent,
    clampLoanYears,
    type RepaymentMethod,
} from "../utils/loanCalculator";
import { buildSnsShareLinks } from "../utils/snsShare";

export default function LoanCalculator() {
    let containerRef: HTMLDivElement | undefined;

    const { title, description } = usePageI18n("/loan-calculator", {
        defaultTitle: "ローン返済・金利シミュレーター",
        defaultDescription:
            "借入金額・金利・返済期間から毎月の返済額・総返済額・利息総額を元利均等・元金均等で即座に計算できる無料ローンシミュレーターです。",
    });

    const [principalMan, setPrincipalMan] = createSignal(3000);
    const [annualRate, setAnnualRate] = createSignal(0.8);
    const [years, setYears] = createSignal(35);
    const [method, setMethod] = createSignal<RepaymentMethod>("equal_payment");
    const [copied, setCopied] = createSignal(false);

    onSettled(() => {
        if (containerRef) playPageEntrance(containerRef);
    });

    const summary = createMemo(() =>
        calculateLoanSimulation({
            principalManYen: principalMan(),
            annualRatePercent: annualRate(),
            years: years(),
            method: method(),
        }),
    );

    const shareLinks = createMemo(() =>
        buildSnsShareLinks(`${title()} | BlossomsArchive Tools`, "/loan-calculator/"),
    );

    const handleCopy = async () => {
        const s = summary();
        const text = `借入 ${principalMan()}万円 / 年利 ${annualRate()}% / ${years()}年\n初回月額: ${s.firstMonthPaymentYen.toLocaleString()}円\n総返済額: ${s.totalPaymentYen.toLocaleString()}円（うち利息 ${s.totalInterestYen.toLocaleString()}円）`;
        try {
            await navigator.clipboard.writeText(text);
            setCopied(true);
            window.setTimeout(() => setCopied(false), 2000);
        } catch {
            // ignore clipboard errors
        }
    };

    return (
        <SimpleToolLayout
            containerRef={(el) => {
                containerRef = el;
            }}
            toolPath="/loan-calculator"
            nextActions={[
                { label: "複利・積立シミュレーター", href: "/compound-calculator/" },
                { label: "手取り・給与計算機", href: "/salary-calculator/" },
                { label: "消費税・割引計算機", href: "/tax-calculator/" },
            ]}
            title={title()}
            description={description()}
            preview={
                <section class="ba-card" aria-label="シミュレーション結果">
                    <div class="ba-card-body ba-stack-4">
                        <div class="ba-surface-muted ba-stack-1" style={{ padding: "1rem", "border-radius": "var(--ba-radius-sm)" }}>
                            <div class="ba-text-xs ba-text-muted">
                                {method() === "equal_payment" ? "毎月の返済額" : "初回の毎月返済額"}
                            </div>
                            <div class="ba-mono ba-font-black ba-text-primary" style={{ "font-size": "1.9rem" }} data-testid="loan-monthly">
                                {summary().firstMonthPaymentYen.toLocaleString()} 円
                            </div>
                            {method() === "equal_principal" && (
                                <div class="ba-text-xs ba-text-muted">
                                    最終回月額: {summary().lastMonthPaymentYen.toLocaleString()} 円
                                </div>
                            )}
                        </div>

                        <div class="ba-grid-2 ba-gap-2">
                            <div class="ba-panel" style={{ padding: "0.75rem" }}>
                                <div class="ba-text-xs ba-text-muted">総返済額</div>
                                <div class="ba-mono ba-font-bold ba-text-base" data-testid="loan-total">
                                    {summary().totalPaymentYen.toLocaleString()} 円
                                </div>
                            </div>
                            <div class="ba-panel" style={{ padding: "0.75rem" }}>
                                <div class="ba-text-xs ba-text-muted">利息総額</div>
                                <div class="ba-mono ba-font-bold ba-text-base" data-testid="loan-interest">
                                    {summary().totalInterestYen.toLocaleString()} 円
                                </div>
                            </div>
                        </div>

                        <div class="ba-stack-1">
                            <div class="ba-flex ba-justify-between ba-text-xs ba-text-muted">
                                <span>
                                    元金 {Math.round((summary().principalYen / Math.max(1, summary().totalPaymentYen)) * 100)}%
                                </span>
                                <span>
                                    利息 {Math.round((summary().totalInterestYen / Math.max(1, summary().totalPaymentYen)) * 100)}%
                                </span>
                            </div>
                            <div
                                style={{
                                    height: "8px",
                                    "border-radius": "999px",
                                    overflow: "hidden",
                                    display: "flex",
                                    background: "var(--ba-surface-muted)",
                                }}
                                aria-hidden="true"
                            >
                                <div
                                    style={{
                                        width: `${Math.round((summary().principalYen / Math.max(1, summary().totalPaymentYen)) * 100)}%`,
                                        background: "var(--ba-primary)",
                                    }}
                                />
                                <div
                                    style={{
                                        width: `${Math.round((summary().totalInterestYen / Math.max(1, summary().totalPaymentYen)) * 100)}%`,
                                        background: "#f59e0b",
                                    }}
                                />
                            </div>
                        </div>

                        <button
                            type="button"
                            class="ba-btn ba-btn--outline ba-btn--sm ba-w-full"
                            onClick={() => void handleCopy()}
                        >
                            {copied() ? "結果をコピーしました" : "計算結果をコピー"}
                        </button>

                        <details class="ba-details">
                            <summary class="ba-text-xs ba-font-bold">年別返済推移（抜粋）</summary>
                            <div style={{ "max-height": "220px", overflow: "auto", "margin-top": "0.5rem" }}>
                                <table class="ba-table ba-text-xs" style={{ width: "100%" }}>
                                    <thead>
                                        <tr>
                                            <th>年目</th>
                                            <th>年間返済額</th>
                                            <th>残高</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        <For each={summary().yearlySchedule}>
                                            {(row) => (
                                                <tr>
                                                    <td class="ba-mono">{row.year}年目</td>
                                                    <td class="ba-mono">{row.yearlyPaymentYen.toLocaleString()}円</td>
                                                    <td class="ba-mono">{row.remainingBalanceYen.toLocaleString()}円</td>
                                                </tr>
                                            )}
                                        </For>
                                    </tbody>
                                </table>
                            </div>
                        </details>

                        <SnsShareIconBar links={shareLinks()} />
                    </div>
                </section>
            }
            controls={
                <section class="ba-card" aria-label="ローン条件設定">
                    <div class="ba-card-body ba-stack-4">
                        <div class="ba-stack-2">
                            <div class="ba-text-xs ba-font-bold">返済方式</div>
                            <div class="ba-flex ba-gap-2" role="group" aria-label="返済方式">
                                <button
                                    type="button"
                                    class={`ba-btn ba-btn--sm ${method() === "equal_payment" ? "ba-btn--primary" : "ba-btn--outline"}`}
                                    onClick={() => setMethod("equal_payment")}
                                >
                                    元利均等
                                </button>
                                <button
                                    type="button"
                                    class={`ba-btn ba-btn--sm ${method() === "equal_principal" ? "ba-btn--primary" : "ba-btn--outline"}`}
                                    onClick={() => setMethod("equal_principal")}
                                >
                                    元金均等
                                </button>
                            </div>
                        </div>

                        <div class="ba-stack-2">
                            <label for="loan-principal" class="ba-text-xs ba-font-semibold">
                                借入金額（万円）
                            </label>
                            <input
                                id="loan-principal"
                                type="number"
                                min={1}
                                max={50000}
                                value={principalMan()}
                                class="ba-input ba-input--sm"
                                onInput={(e) => {
                                    const v = Number(e.currentTarget.value);
                                    if (Number.isFinite(v) && v > 0) setPrincipalMan(clampLoanPrincipalMan(v));
                                }}
                            />
                            <div class="ba-flex ba-flex-wrap ba-gap-1.5">
                                <For each={[500, 1500, 3000, 5000]}>
                                    {(preset) => (
                                        <button
                                            type="button"
                                            class={`ba-btn ba-btn--xs ${principalMan() === preset ? "ba-btn--primary" : "ba-btn--outline"}`}
                                            onClick={() => setPrincipalMan(preset)}
                                        >
                                            {preset}万円
                                        </button>
                                    )}
                                </For>
                            </div>
                        </div>

                        <div class="ba-stack-2">
                            <label for="loan-rate" class="ba-text-xs ba-font-semibold">
                                金利（年率 %）
                            </label>
                            <input
                                id="loan-rate"
                                type="number"
                                step="0.05"
                                min={0}
                                max={25}
                                value={annualRate()}
                                class="ba-input ba-input--sm"
                                onInput={(e) => {
                                    const v = Number(e.currentTarget.value);
                                    if (Number.isFinite(v) && v >= 0) setAnnualRate(clampLoanRatePercent(v));
                                }}
                            />
                            <div class="ba-flex ba-flex-wrap ba-gap-1.5">
                                <For each={[0.5, 0.8, 1.5, 3.0]}>
                                    {(r) => (
                                        <button
                                            type="button"
                                            class={`ba-btn ba-btn--xs ${annualRate() === r ? "ba-btn--primary" : "ba-btn--outline"}`}
                                            onClick={() => setAnnualRate(r)}
                                        >
                                            {r}%
                                        </button>
                                    )}
                                </For>
                            </div>
                        </div>

                        <div class="ba-stack-2">
                            <label for="loan-years" class="ba-text-xs ba-font-semibold">
                                返済期間（年）
                            </label>
                            <input
                                id="loan-years"
                                type="number"
                                min={1}
                                max={50}
                                value={years()}
                                class="ba-input ba-input--sm"
                                onInput={(e) => {
                                    const v = Number(e.currentTarget.value);
                                    if (Number.isFinite(v) && v >= 1) setYears(clampLoanYears(v));
                                }}
                            />
                            <div class="ba-flex ba-flex-wrap ba-gap-1.5">
                                <For each={[5, 10, 20, 35]}>
                                    {(y) => (
                                        <button
                                            type="button"
                                            class={`ba-btn ba-btn--xs ${years() === y ? "ba-btn--primary" : "ba-btn--outline"}`}
                                            onClick={() => setYears(y)}
                                        >
                                            {y}年
                                        </button>
                                    )}
                                </For>
                            </div>
                        </div>
                    </div>
                </section>
            }
        />
    );
}
