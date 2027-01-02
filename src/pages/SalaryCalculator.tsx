import { For, createMemo, createSignal, onSettled } from "solid-js";
import { SimpleToolLayout } from "../components/SimpleToolLayout";
import { usePageI18n } from "../i18n/index";
import { playPageEntrance } from "../utils/animations";
import {
    SALARY_PRESETS_MAN,
    calculateSalaryTakeHome,
    clampAnnualMan,
    clampBonusMonths,
} from "../utils/salaryCalculator";

function formatYen(amount: number): string {
    return `${Math.round(amount).toLocaleString("ja-JP")} 円`;
}

export default function SalaryCalculator() {
    const { title, description } = usePageI18n("/salary-calculator", {
        defaultTitle: "年収・月収 手取り計算シミュレーター",
        defaultDescription:
            "額面年収から手取り年収・月収の目安、健康保険・介護保険・厚生年金・雇用保険・所得税・住民税の内訳をリアルタイムに概算シミュレーションできる無料ツールです。",
    });

    let containerRef: HTMLDivElement | undefined;
    let copyTimer: ReturnType<typeof setTimeout> | undefined;

    const [annualMan, setAnnualMan] = createSignal(450);
    const [isOver40, setIsOver40] = createSignal(false);
    const [bonusMonths, setBonusMonths] = createSignal(2);
    const [copied, setCopied] = createSignal(false);

    onSettled(() => {
        if (containerRef) playPageEntrance(containerRef, ".ba-card");
        return () => {
            if (copyTimer) clearTimeout(copyTimer);
        };
    });

    const result = createMemo(() =>
        calculateSalaryTakeHome({
            annualIncomeMan: annualMan(),
            isOver40: isOver40(),
            bonusMonths: bonusMonths(),
        }),
    );

    const pct = (part: number) => {
        const gross = result().annualGross;
        if (gross <= 0) return 0;
        return Math.max(0, Math.min(100, (part / gross) * 100));
    };

    const copySummary = async () => {
        const r = result();
        const text = [
            `額面年収: ${formatYen(r.annualGross)}`,
            `手取り年収（概算）: ${formatYen(r.annualTakeHome)} (${r.takeHomeRatePct}%)`,
            `月間手取り目安: ${formatYen(r.monthlyTakeHomeNoBonus)}`,
            `社会保険料計: ${formatYen(r.socialInsuranceTotal)}`,
            `所得税（概算）: ${formatYen(r.incomeTax)}`,
            `住民税（概算）: ${formatYen(r.residentTax)}`,
        ].join("\n");
        try {
            if (navigator.clipboard?.writeText) {
                await navigator.clipboard.writeText(text);
            }
            setCopied(true);
            if (copyTimer) clearTimeout(copyTimer);
            copyTimer = setTimeout(() => setCopied(false), 2200);
        } catch {
            // Clipboard API not available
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
            toolPath="/salary-calculator"
            nextActionsLabel="関連計算ツール:"
            nextActions={[
                { label: "引っ越し初期費用・適正家賃", href: "/moving-cost-calculator/" },
                { label: "複利・積立・ローン返済計算機", href: "/compound-calculator/" },
                { label: "割引・ポイント・単価比較計算機", href: "/price-compare/" },
                { label: "割り勘・イベント精算ツール", href: "/split-bill/" },
            ]}
            preview={
                <section class="ba-card" aria-label="手取り試算結果">
                    <div class="ba-card-body ba-stack-4">
                        <div class="ba-flex ba-items-center ba-justify-between" style={{ gap: "0.5rem" }}>
                            <h2 class="ba-text-sm ba-font-semibold" style={{ margin: 0 }}>
                                手取り概算結果
                            </h2>
                            <button
                                type="button"
                                class="ba-btn ba-btn--outline ba-btn--xs"
                                onClick={() => void copySummary()}
                                aria-live="polite"
                            >
                                {copied() ? "コピーしました" : "結果をコピー"}
                            </button>
                        </div>

                        {/* 主要KPI */}
                        <div style={{ display: "grid", "grid-template-columns": "repeat(auto-fit, minmax(150px, 1fr))", gap: "0.65rem" }}>
                            <div
                                class="ba-text-center"
                                style={{
                                    padding: "0.9rem",
                                    "border-radius": "var(--ba-radius)",
                                    "background-color": "var(--ba-primary-soft)",
                                    border: "1px solid var(--ba-primary)",
                                }}
                            >
                                <div class="ba-text-xs ba-font-bold ba-text-primary">年間手取り目安</div>
                                <div class="ba-mono ba-font-black ba-text-primary" style={{ "font-size": "1.25rem", "margin-top": "0.2rem" }}>
                                    {formatYen(result().annualTakeHome)}
                                </div>
                                <div class="ba-mono ba-text-xs ba-text-muted">
                                    手取り率 {result().takeHomeRatePct}%
                                </div>
                            </div>

                            <div class="ba-panel ba-text-center" style={{ padding: "0.9rem" }}>
                                <div class="ba-text-xs ba-font-bold ba-text-muted">月間手取り目安</div>
                                <div class="ba-mono ba-font-black" style={{ "font-size": "1.25rem", "margin-top": "0.2rem" }}>
                                    {formatYen(result().monthlyTakeHomeNoBonus)}
                                </div>
                                <div class="ba-mono ba-text-xs ba-text-muted">
                                    賞与除く概算
                                </div>
                            </div>
                        </div>

                        {/* 構成バー */}
                        <div class="ba-stack-2">
                            <div
                                role="img"
                                aria-label="額面年収に対する手取り・社会保険料・所得税・住民税の割合バー"
                                style={{
                                    display: "flex",
                                    height: "14px",
                                    "border-radius": "9999px",
                                    overflow: "hidden",
                                    "background-color": "var(--ba-surface-3)",
                                }}
                            >
                                <div style={{ width: `${pct(result().annualTakeHome)}%`, "background-color": "var(--ba-primary)" }} />
                                <div style={{ width: `${pct(result().socialInsuranceTotal)}%`, "background-color": "#0ea5e9" }} />
                                <div style={{ width: `${pct(result().incomeTax)}%`, "background-color": "#f59e0b" }} />
                                <div style={{ width: `${pct(result().residentTax)}%`, "background-color": "#ef4444" }} />
                            </div>
                            <div class="ba-flex ba-flex-wrap ba-text-xs ba-text-muted" style={{ gap: "0.4rem 0.9rem" }}>
                                <span style={{ display: "inline-flex", "align-items": "center", gap: "0.3rem" }}>
                                    <span aria-hidden="true" style={{ width: "0.6rem", height: "0.6rem", "border-radius": "2px", "background-color": "var(--ba-primary)", display: "inline-block" }} />
                                    手取り {pct(result().annualTakeHome).toFixed(1)}%
                                </span>
                                <span style={{ display: "inline-flex", "align-items": "center", gap: "0.3rem" }}>
                                    <span aria-hidden="true" style={{ width: "0.6rem", height: "0.6rem", "border-radius": "2px", "background-color": "#0ea5e9", display: "inline-block" }} />
                                    社会保険 {pct(result().socialInsuranceTotal).toFixed(1)}%
                                </span>
                                <span style={{ display: "inline-flex", "align-items": "center", gap: "0.3rem" }}>
                                    <span aria-hidden="true" style={{ width: "0.6rem", height: "0.6rem", "border-radius": "2px", "background-color": "#f59e0b", display: "inline-block" }} />
                                    所得税 {pct(result().incomeTax).toFixed(1)}%
                                </span>
                                <span style={{ display: "inline-flex", "align-items": "center", gap: "0.3rem" }}>
                                    <span aria-hidden="true" style={{ width: "0.6rem", height: "0.6rem", "border-radius": "2px", "background-color": "#ef4444", display: "inline-block" }} />
                                    住民税 {pct(result().residentTax).toFixed(1)}%
                                </span>
                            </div>
                        </div>

                        {/* 内訳テーブル */}
                        <div class="ba-panel ba-stack-2 ba-text-xs">
                            <div class="ba-flex ba-items-center ba-justify-between" style={{ "padding-bottom": "0.35rem", "border-bottom": "1px solid var(--ba-border)" }}>
                                <span class="ba-text-muted">健康保険料</span>
                                <span class="ba-mono ba-font-semibold">{formatYen(result().healthInsurance)}</span>
                            </div>
                            <div class="ba-flex ba-items-center ba-justify-between" style={{ "padding-bottom": "0.35rem", "border-bottom": "1px solid var(--ba-border)" }}>
                                <span class="ba-text-muted">介護保険料 (40〜64歳)</span>
                                <span class="ba-mono ba-font-semibold">{formatYen(result().nursingInsurance)}</span>
                            </div>
                            <div class="ba-flex ba-items-center ba-justify-between" style={{ "padding-bottom": "0.35rem", "border-bottom": "1px solid var(--ba-border)" }}>
                                <span class="ba-text-muted">厚生年金保険料</span>
                                <span class="ba-mono ba-font-semibold">{formatYen(result().pensionInsurance)}</span>
                            </div>
                            <div class="ba-flex ba-items-center ba-justify-between" style={{ "padding-bottom": "0.35rem", "border-bottom": "1px solid var(--ba-border)" }}>
                                <span class="ba-text-muted">雇用保険料</span>
                                <span class="ba-mono ba-font-semibold">{formatYen(result().employmentInsurance)}</span>
                            </div>
                            <div class="ba-flex ba-items-center ba-justify-between" style={{ "padding-bottom": "0.35rem", "border-bottom": "1px solid var(--ba-border)" }}>
                                <span class="ba-text-muted">所得税 (復興特別所得税含む)</span>
                                <span class="ba-mono ba-font-semibold">{formatYen(result().incomeTax)}</span>
                            </div>
                            <div class="ba-flex ba-items-center ba-justify-between" style={{ "padding-bottom": "0.35rem", "border-bottom": "1px solid var(--ba-border)" }}>
                                <span class="ba-text-muted">住民税 (概算)</span>
                                <span class="ba-mono ba-font-semibold">{formatYen(result().residentTax)}</span>
                            </div>
                            <div class="ba-flex ba-items-center ba-justify-between ba-font-bold">
                                <span>控除合計</span>
                                <span class="ba-mono">{formatYen(result().totalDeduction)}</span>
                            </div>
                        </div>

                        <p class="ba-text-xs ba-text-muted" style={{ margin: 0, "line-height": 1.55 }}>
                            ※ 東京都・協会けんぽ料率・扶養控除なし・基礎控除のみを前提とした一般的な概算です。実際の税額・社会保険料は自治体・健保組合・各種控除により異なります。
                        </p>
                    </div>
                </section>
            }
            controls={
                <section class="ba-card" aria-label="試算条件">
                    <div class="ba-card-body ba-stack-4">
                        <div class="ba-stack-2">
                            <label for="salary-annual-man" class="ba-text-sm ba-font-semibold">
                                額面年収: <span class="ba-mono">{annualMan()} 万円</span>
                            </label>
                            <input
                                id="salary-annual-man"
                                type="number"
                                min={100}
                                max={3000}
                                step={10}
                                value={annualMan()}
                                onInput={(e) => {
                                    const v = Number(e.currentTarget.value);
                                    if (Number.isFinite(v)) setAnnualMan(clampAnnualMan(v));
                                }}
                                class="ba-input ba-mono"
                            />
                            <div style={{ display: "grid", "grid-template-columns": "repeat(3, minmax(0, 1fr))", gap: "0.35rem" }}>
                                <For each={SALARY_PRESETS_MAN}>
                                    {(preset) => (
                                        <button
                                            type="button"
                                            class={`ba-btn ba-btn--xs ba-mono ${annualMan() === preset ? "ba-btn--primary" : "ba-btn--outline"}`}
                                            onClick={() => setAnnualMan(preset)}
                                        >
                                            {preset}万
                                        </button>
                                    )}
                                </For>
                            </div>
                        </div>

                        <div class="ba-stack-2">
                            <span class="ba-text-xs ba-font-bold ba-text-muted">年齢区分（介護保険）</span>
                            <div style={{ display: "grid", "grid-template-columns": "repeat(2, minmax(0, 1fr))", gap: "0.4rem" }}>
                                <button
                                    type="button"
                                    class={`ba-btn ba-btn--sm ${!isOver40() ? "ba-btn--primary" : "ba-btn--outline"}`}
                                    onClick={() => setIsOver40(false)}
                                >
                                    40歳未満
                                </button>
                                <button
                                    type="button"
                                    class={`ba-btn ba-btn--sm ${isOver40() ? "ba-btn--primary" : "ba-btn--outline"}`}
                                    onClick={() => setIsOver40(true)}
                                >
                                    40〜64歳
                                </button>
                            </div>
                        </div>

                        <div class="ba-stack-2">
                            <span class="ba-text-xs ba-font-bold ba-text-muted">賞与（ボーナス）目安</span>
                            <div style={{ display: "grid", "grid-template-columns": "repeat(3, minmax(0, 1fr))", gap: "0.35rem" }}>
                                {[0, 2, 4].map((m) => (
                                    <button
                                        type="button"
                                        class={`ba-btn ba-btn--xs ${bonusMonths() === m ? "ba-btn--primary" : "ba-btn--outline"}`}
                                        onClick={() => setBonusMonths(clampBonusMonths(m))}
                                    >
                                        {m === 0 ? "なし" : `${m}ヶ月`}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>
                </section>
            }
        />
    );
}
