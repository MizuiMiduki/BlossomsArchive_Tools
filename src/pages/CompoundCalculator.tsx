import { createSignal, createMemo, onSettled, Show, For } from "solid-js";
import { SimpleToolLayout, SnsShareIconBar } from "../components/SimpleToolLayout";
import { playPageEntrance } from "../utils/animations";
import { usePageI18n } from "../i18n/index";
import { buildSnsShareLinks } from "../utils/snsShare";
import {
    calculateCompoundSavings,
    calculateLoanRepayment,
    clampFinite,
} from "../utils/compoundCalculator";

type CalcMode = "compound" | "loan";

const SAVINGS_PRESETS = [
    { label: "月3万円 / 5% / 20年", initial: 0, monthly: 30000, rate: 5, years: 20 },
    { label: "月5万円 / 4% / 15年", initial: 500000, monthly: 50000, rate: 4, years: 15 },
    { label: "100万円 / 3% / 10年", initial: 1000000, monthly: 0, rate: 3, years: 10 },
];

const LOAN_PRESETS = [
    { label: "3,000万円 / 0.5% / 35年", amount: 30000000, rate: 0.5, years: 35 },
    { label: "200万円 / 2.5% / 5年", amount: 2000000, rate: 2.5, years: 5 },
    { label: "50万円 / 15% / 2年", amount: 500000, rate: 15, years: 2 },
];

export default function CompoundCalculator() {
    const { title, description } = usePageI18n("/compound-calculator", {
        defaultTitle: "複利・積立・ローン返済計算機",
        defaultDescription:
            "初期元本・毎月積立額・年利・運用年数から複利運用の最終金額と年次推移を計算したり、借入額・金利・返済期間から毎月のローン返済額（元利均等）と総利息を即座にシミュレーションできる無料ツールです。",
    });

    let containerRef: HTMLDivElement | undefined;

    const [mode, setMode] = createSignal<CalcMode>("compound");
    const [initialAmount, setInitialAmount] = createSignal<number>(0);
    const [monthlyAmount, setMonthlyAmount] = createSignal<number>(30000);
    const [annualRate, setAnnualRate] = createSignal<number>(5);
    const [years, setYears] = createSignal<number>(20);

    const [loanAmount, setLoanAmount] = createSignal<number>(30000000);
    const [loanRate, setLoanRate] = createSignal<number>(0.5);
    const [loanYears, setLoanYears] = createSignal<number>(35);

    const savingsResult = createMemo(() =>
        calculateCompoundSavings({
            initialAmount: initialAmount(),
            monthlyAmount: monthlyAmount(),
            annualRatePercent: annualRate(),
            years: years(),
        }),
    );

    const loanResult = createMemo(() =>
        calculateLoanRepayment({
            loanAmount: loanAmount(),
            annualRatePercent: loanRate(),
            years: loanYears(),
        }),
    );

    const shareLinks = createMemo(() =>
        buildSnsShareLinks(`${title()} | BlossomsArchive Tools`, "/compound-calculator/"),
    );

    onSettled(() => {
        if (containerRef) playPageEntrance(containerRef, ".ba-card");
        return () => {};
    });

    return (
        <SimpleToolLayout
            mobileOrder="controls-first"
            containerRef={(el) => {
                containerRef = el;
            }}
            title={title()}
            description={description()}
            toolPath="/compound-calculator"
            nextActions={[
                { label: "割引・単価比較計算機", href: "/price-compare/" },
                { label: "割り勘・精算ツール", href: "/split-bill/" },
            ]}
            preview={
                <div class="ba-card">
                    <div class="ba-card-body ba-stack-4">
                        <Show
                            when={mode() === "compound"}
                            fallback={
                                <div class="ba-stack-3">
                                    <div
                                        style={{
                                            display: "grid",
                                            "grid-template-columns": "repeat(3, minmax(0, 1fr))",
                                            gap: "0.5rem",
                                            padding: "0.85rem",
                                            "border-radius": "var(--ba-radius-sm)",
                                            "background-color": "var(--ba-surface-2)",
                                            border: "1px solid var(--ba-border)",
                                        }}
                                    >
                                        <div>
                                            <div class="ba-text-xs" style={{ color: "var(--ba-text-muted)" }}>
                                                毎月返済額
                                            </div>
                                            <div class="ba-text-base ba-font-semibold" style={{ color: "var(--ba-primary)" }}>
                                                {loanResult().monthlyPayment.toLocaleString()}円
                                            </div>
                                        </div>
                                        <div>
                                            <div class="ba-text-xs" style={{ color: "var(--ba-text-muted)" }}>
                                                総返済額
                                            </div>
                                            <div class="ba-text-sm ba-font-semibold">
                                                {loanResult().totalPayment.toLocaleString()}円
                                            </div>
                                        </div>
                                        <div>
                                            <div class="ba-text-xs" style={{ color: "var(--ba-text-muted)" }}>
                                                うち総利息
                                            </div>
                                            <div class="ba-text-sm ba-font-semibold">
                                                {loanResult().totalInterest.toLocaleString()}円
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            }
                        >
                            <div class="ba-stack-3">
                                <div
                                    style={{
                                        display: "grid",
                                        "grid-template-columns": "repeat(3, minmax(0, 1fr))",
                                        gap: "0.5rem",
                                        padding: "0.85rem",
                                        "border-radius": "var(--ba-radius-sm)",
                                        "background-color": "var(--ba-surface-2)",
                                        border: "1px solid var(--ba-border)",
                                    }}
                                >
                                    <div>
                                        <div class="ba-text-xs" style={{ color: "var(--ba-text-muted)" }}>
                                            最終評価額
                                        </div>
                                        <div class="ba-text-base ba-font-semibold" style={{ color: "var(--ba-primary)" }}>
                                            {savingsResult().finalBalance.toLocaleString()}円
                                        </div>
                                    </div>
                                    <div>
                                        <div class="ba-text-xs" style={{ color: "var(--ba-text-muted)" }}>
                                            元本合計
                                        </div>
                                        <div class="ba-text-sm ba-font-semibold">
                                            {savingsResult().totalPrincipal.toLocaleString()}円
                                        </div>
                                    </div>
                                    <div>
                                        <div class="ba-text-xs" style={{ color: "var(--ba-text-muted)" }}>
                                            複利収益
                                        </div>
                                        <div class="ba-text-sm ba-font-semibold">
                                            +{savingsResult().totalInterest.toLocaleString()}円
                                        </div>
                                    </div>
                                </div>

                                <div style={{ "max-height": "220px", overflow: "auto" }}>
                                    <table class="ba-table ba-text-xs" style={{ width: "100%" }}>
                                        <thead>
                                            <tr>
                                                <th>経過</th>
                                                <th>元本累計</th>
                                                <th>運用益</th>
                                                <th>資産残高</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            <For each={savingsResult().yearlyRows}>
                                                {(row) => (
                                                    <tr>
                                                        <td>{row.year}年目</td>
                                                        <td>{row.principalTotal.toLocaleString()}円</td>
                                                        <td>+{row.interestTotal.toLocaleString()}円</td>
                                                        <td class="ba-font-semibold">{row.balance.toLocaleString()}円</td>
                                                    </tr>
                                                )}
                                            </For>
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        </Show>

                        <p class="ba-text-xs" style={{ color: "var(--ba-text-muted)", margin: 0 }}>
                            ※税金・手数料を考慮しない純粋な月次複利・元利均等数式による概算シミュレーションです。
                        </p>

                        <div style={{ display: "flex", "justify-content": "flex-end" }}>
                            <SnsShareIconBar links={shareLinks()} />
                        </div>
                    </div>
                </div>
            }
            controls={
                <form
                    {...({
                        toolname: "calculate_compound_interest_or_loan",
                        tooldescription: "複利積立シミュレーションまたは元利均等ローンの毎月返済額を計算する",
                    } as Record<string, string>)}
                    onSubmit={(e) => e.preventDefault()}
                    class="ba-card"
                >
                    <div class="ba-card-body ba-stack-4">
                        <div class="ba-tabs ba-w-full" role="group" aria-label="計算モード">
                            <button
                                type="button"
                                class={`ba-tab flex-1 ${mode() === "compound" ? "is-active" : ""}`}
                                onClick={() => setMode("compound")}
                            >
                                複利・積立計算
                            </button>
                            <button
                                type="button"
                                class={`ba-tab flex-1 ${mode() === "loan" ? "is-active" : ""}`}
                                onClick={() => setMode("loan")}
                            >
                                ローン返済計算
                            </button>
                        </div>

                        <Show
                            when={mode() === "compound"}
                            fallback={
                                <div class="ba-stack-3">
                                    <div class="ba-stack-1">
                                        <h2 class="ba-text-xs ba-font-semibold">プリセット</h2>
                                        <div style={{ display: "flex", "flex-wrap": "wrap", gap: "0.4rem" }}>
                                            <For each={LOAN_PRESETS}>
                                                {(p) => (
                                                    <button
                                                        type="button"
                                                        class="ba-btn ba-btn--xs ba-btn--outline"
                                                        onClick={() => {
                                                            setLoanAmount(p.amount);
                                                            setLoanRate(p.rate);
                                                            setLoanYears(p.years);
                                                        }}
                                                    >
                                                        {p.label}
                                                    </button>
                                                )}
                                            </For>
                                        </div>
                                    </div>
                                    <div>
                                        <label for="loan-amount" class="ba-text-xs ba-font-semibold">
                                            借入金額（円）
                                        </label>
                                        <input
                                            id="loan-amount"
                                            type="number"
                                            min={0}
                                            max={1000000000}
                                            step={100000}
                                            value={loanAmount()}
                                            onInput={(e) =>
                                                setLoanAmount(clampFinite(Number(e.currentTarget.value), 0, 1000000000, 0))
                                            }
                                            class="ba-input ba-w-full"
                                        />
                                    </div>
                                    <div>
                                        <label for="loan-rate" class="ba-text-xs ba-font-semibold">
                                            年利（%）
                                        </label>
                                        <input
                                            id="loan-rate"
                                            type="number"
                                            min={0}
                                            max={100}
                                            step={0.1}
                                            value={loanRate()}
                                            onInput={(e) =>
                                                setLoanRate(clampFinite(Number(e.currentTarget.value), 0, 100, 0))
                                            }
                                            class="ba-input ba-w-full"
                                        />
                                    </div>
                                    <div>
                                        <label for="loan-years" class="ba-text-xs ba-font-semibold">
                                            返済期間（年）
                                        </label>
                                        <input
                                            id="loan-years"
                                            type="number"
                                            min={1}
                                            max={50}
                                            value={loanYears()}
                                            onInput={(e) =>
                                                setLoanYears(clampFinite(Number(e.currentTarget.value), 1, 50, 1))
                                            }
                                            class="ba-input ba-w-full"
                                        />
                                    </div>
                                </div>
                            }
                        >
                            <div class="ba-stack-3">
                                <div class="ba-stack-1">
                                    <h2 class="ba-text-xs ba-font-semibold">プリセット</h2>
                                    <div style={{ display: "flex", "flex-wrap": "wrap", gap: "0.4rem" }}>
                                        <For each={SAVINGS_PRESETS}>
                                            {(p) => (
                                                <button
                                                    type="button"
                                                    class="ba-btn ba-btn--xs ba-btn--outline"
                                                    onClick={() => {
                                                        setInitialAmount(p.initial);
                                                        setMonthlyAmount(p.monthly);
                                                        setAnnualRate(p.rate);
                                                        setYears(p.years);
                                                    }}
                                                >
                                                    {p.label}
                                                </button>
                                            )}
                                        </For>
                                    </div>
                                </div>
                                <div>
                                    <label for="compound-initial" class="ba-text-xs ba-font-semibold">
                                        初期元本（円）
                                    </label>
                                    <input
                                        id="compound-initial"
                                        type="number"
                                        min={0}
                                        max={1000000000}
                                        step={10000}
                                        value={initialAmount()}
                                        onInput={(e) =>
                                            setInitialAmount(clampFinite(Number(e.currentTarget.value), 0, 1000000000, 0))
                                        }
                                        class="ba-input ba-w-full"
                                    />
                                </div>
                                <div>
                                    <label for="compound-monthly" class="ba-text-xs ba-font-semibold">
                                        毎月の積立額（円）
                                    </label>
                                    <input
                                        id="compound-monthly"
                                        type="number"
                                        min={0}
                                        max={100000000}
                                        step={1000}
                                        value={monthlyAmount()}
                                        onInput={(e) =>
                                            setMonthlyAmount(clampFinite(Number(e.currentTarget.value), 0, 100000000, 0))
                                        }
                                        class="ba-input ba-w-full"
                                    />
                                </div>
                                <div>
                                    <label for="compound-rate" class="ba-text-xs ba-font-semibold">
                                        想定年利（%）
                                    </label>
                                    <input
                                        id="compound-rate"
                                        type="number"
                                        min={0}
                                        max={100}
                                        step={0.1}
                                        value={annualRate()}
                                        onInput={(e) =>
                                            setAnnualRate(clampFinite(Number(e.currentTarget.value), 0, 100, 0))
                                        }
                                        class="ba-input ba-w-full"
                                    />
                                </div>
                                <div>
                                    <label for="compound-years" class="ba-text-xs ba-font-semibold">
                                        運用期間（年）
                                    </label>
                                    <input
                                        id="compound-years"
                                        type="number"
                                        min={1}
                                        max={60}
                                        value={years()}
                                        onInput={(e) =>
                                            setYears(clampFinite(Number(e.currentTarget.value), 1, 60, 1))
                                        }
                                        class="ba-input ba-w-full"
                                    />
                                </div>
                            </div>
                        </Show>
                    </div>
                </form>
            }
        />
    );
}
