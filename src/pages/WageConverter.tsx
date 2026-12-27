import { createMemo, createSignal, onSettled } from "solid-js";
import { SimpleToolLayout } from "../components/SimpleToolLayout";
import { usePageI18n } from "../i18n/index";
import { playPageEntrance } from "../utils/animations";
import {
    clampDaysPerWeek,
    clampHoursPerDay,
    clampWageAmount,
    clampWageBonusMonths,
    convertWages,
    type WageUnit,
} from "../utils/wageConverter";

function formatYen(amount: number): string {
    return `${Math.round(amount).toLocaleString("ja-JP")} 円`;
}

export default function WageConverter() {
    const { title, description } = usePageI18n("/wage-converter", {
        defaultTitle: "時給・日給・月給・年収 換算ツール",
        defaultDescription:
            "時給・日給・月給・年収のいずれかを入力するだけで、1日の労働時間・週勤務日数・賞与月数に応じてすべて相互換算できる無料ツールです。",
    });

    let containerRef: HTMLDivElement | undefined;
    let copyTimer: ReturnType<typeof setTimeout> | undefined;

    const [baseUnit, setBaseUnit] = createSignal<WageUnit>("hourly");
    const [amount, setAmount] = createSignal<number>(1500);
    const [hoursPerDay, setHoursPerDay] = createSignal<number>(8);
    const [daysPerWeek, setDaysPerWeek] = createSignal<number>(5);
    const [bonusMonths, setBonusMonths] = createSignal<number>(0);
    const [copied, setCopied] = createSignal(false);

    onSettled(() => {
        if (containerRef) playPageEntrance(containerRef, ".ba-card");
        return () => {
            if (copyTimer) clearTimeout(copyTimer);
        };
    });

    const result = createMemo(() =>
        convertWages({
            baseUnit: baseUnit(),
            amount: amount(),
            hoursPerDay: hoursPerDay(),
            daysPerWeek: daysPerWeek(),
            bonusMonths: bonusMonths(),
        }),
    );

    const copySummary = async () => {
        const r = result();
        const text = [
            `時給換算: ${formatYen(r.hourly)}`,
            `日給換算: ${formatYen(r.daily)}`,
            `月給換算: ${formatYen(r.monthly)}`,
            `年収換算: ${formatYen(r.annual)}`,
            `(条件: 1日${hoursPerDay()}h / 週${daysPerWeek()}日 / 賞与${bonusMonths()}ヶ月)`,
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

    const unitButtons: ReadonlyArray<{ id: WageUnit; label: string; defaultVal: number }> = [
        { id: "hourly", label: "時給", defaultVal: 1500 },
        { id: "daily", label: "日給", defaultVal: 12000 },
        { id: "monthly", label: "月給", defaultVal: 280000 },
        { id: "annual", label: "年収", defaultVal: 4500000 },
    ];

    return (
        <SimpleToolLayout
            widePreview
            mobileOrder="controls-first"
            containerRef={(el) => {
                containerRef = el;
            }}
            title={title()}
            description={description()}
            toolPath="/wage-converter"
            nextActionsLabel="関連計算ツール:"
            nextActions={[
                { label: "年収・月収 手取り計算シミュレーター", href: "/salary-calculator/" },
                { label: "消費税（税込・税抜・軽減税率）計算機", href: "/tax-calculator/" },
                { label: "複利・積立・ローン返済計算機", href: "/compound-calculator/" },
            ]}
            preview={
                <section class="ba-card" aria-label="給与換算結果">
                    <div class="ba-card-body ba-stack-4">
                        <div class="ba-flex ba-items-center ba-justify-between" style={{ gap: "0.5rem" }}>
                            <h2 class="ba-text-sm ba-font-semibold" style={{ margin: 0 }}>
                                換算結果（額面目安）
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

                        <div style={{ display: "grid", "grid-template-columns": "repeat(2, minmax(0, 1fr))", gap: "0.65rem" }}>
                            <div class={baseUnit() === "hourly" ? "ba-panel ba-text-center" : "ba-panel ba-text-center"} style={{ padding: "0.9rem", border: baseUnit() === "hourly" ? "1.5px solid var(--ba-primary)" : undefined, "background-color": baseUnit() === "hourly" ? "var(--ba-primary-soft)" : undefined }}>
                                <div class="ba-text-xs ba-font-bold ba-text-muted">時給</div>
                                <div class="ba-mono ba-font-black" style={{ "font-size": "1.25rem", "margin-top": "0.2rem" }}>
                                    {formatYen(result().hourly)}
                                </div>
                            </div>
                            <div class="ba-panel ba-text-center" style={{ padding: "0.9rem", border: baseUnit() === "daily" ? "1.5px solid var(--ba-primary)" : undefined, "background-color": baseUnit() === "daily" ? "var(--ba-primary-soft)" : undefined }}>
                                <div class="ba-text-xs ba-font-bold ba-text-muted">日給</div>
                                <div class="ba-mono ba-font-black" style={{ "font-size": "1.25rem", "margin-top": "0.2rem" }}>
                                    {formatYen(result().daily)}
                                </div>
                            </div>
                            <div class="ba-panel ba-text-center" style={{ padding: "0.9rem", border: baseUnit() === "monthly" ? "1.5px solid var(--ba-primary)" : undefined, "background-color": baseUnit() === "monthly" ? "var(--ba-primary-soft)" : undefined }}>
                                <div class="ba-text-xs ba-font-bold ba-text-muted">月給（賞与除く）</div>
                                <div class="ba-mono ba-font-black" style={{ "font-size": "1.25rem", "margin-top": "0.2rem" }}>
                                    {formatYen(result().monthly)}
                                </div>
                            </div>
                            <div class="ba-panel ba-text-center" style={{ padding: "0.9rem", border: baseUnit() === "annual" ? "1.5px solid var(--ba-primary)" : undefined, "background-color": baseUnit() === "annual" ? "var(--ba-primary-soft)" : undefined }}>
                                <div class="ba-text-xs ba-font-bold ba-text-muted">年収（賞与込み）</div>
                                <div class="ba-mono ba-font-black" style={{ "font-size": "1.25rem", "margin-top": "0.2rem" }}>
                                    {formatYen(result().annual)}
                                </div>
                            </div>
                        </div>

                        <div class="ba-panel ba-flex ba-flex-wrap ba-items-center ba-justify-between ba-gap-2 ba-text-xs ba-text-muted ba-mono">
                            <span>月間労働時間: 約 {result().monthlyHours} 時間</span>
                            <span>年間労働時間: 約 {result().annualHours.toLocaleString()} 時間</span>
                            <span>週収目安: {formatYen(result().weekly)}</span>
                        </div>
                    </div>
                </section>
            }
            controls={
                <section class="ba-card" aria-label="勤務条件設定">
                    <div class="ba-card-body ba-stack-4">
                        <div class="ba-stack-2">
                            <span class="ba-text-xs ba-font-bold ba-text-muted">基準にする単位</span>
                            <div style={{ display: "grid", "grid-template-columns": "repeat(2, minmax(0, 1fr))", gap: "0.4rem" }}>
                                {unitButtons.map((u) => (
                                    <button
                                        type="button"
                                        class={`ba-btn ba-btn--sm ${baseUnit() === u.id ? "ba-btn--primary" : "ba-btn--outline"}`}
                                        onClick={() => {
                                            setBaseUnit(u.id);
                                            setAmount(u.defaultVal);
                                        }}
                                    >
                                        {u.label}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div class="ba-stack-2">
                            <label for="wage-amount-input" class="ba-text-xs ba-font-bold ba-text-muted">
                                金額（円）
                            </label>
                            <input
                                id="wage-amount-input"
                                type="number"
                                min={0}
                                max={1000000000}
                                value={amount()}
                                onInput={(e) => {
                                    const v = Number(e.currentTarget.value);
                                    if (Number.isFinite(v)) setAmount(clampWageAmount(v));
                                }}
                                class="ba-input ba-mono"
                            />
                        </div>

                        <div class="ba-stack-2">
                            <label for="wage-hours-input" class="ba-text-xs ba-text-muted">
                                1日の労働時間: <strong class="ba-mono">{hoursPerDay()} 時間</strong>
                            </label>
                            <input
                                id="wage-hours-input"
                                type="range"
                                min={1}
                                max={12}
                                step={0.5}
                                value={hoursPerDay()}
                                onInput={(e) => {
                                    const v = Number(e.currentTarget.value);
                                    if (Number.isFinite(v)) setHoursPerDay(clampHoursPerDay(v));
                                }}
                            />
                        </div>

                        <div class="ba-stack-2">
                            <label for="wage-days-input" class="ba-text-xs ba-text-muted">
                                週の勤務日数: <strong class="ba-mono">{daysPerWeek()} 日</strong>
                            </label>
                            <input
                                id="wage-days-input"
                                type="range"
                                min={1}
                                max={7}
                                step={0.5}
                                value={daysPerWeek()}
                                onInput={(e) => {
                                    const v = Number(e.currentTarget.value);
                                    if (Number.isFinite(v)) setDaysPerWeek(clampDaysPerWeek(v));
                                }}
                            />
                        </div>

                        <div class="ba-stack-2">
                            <span class="ba-text-xs ba-font-bold ba-text-muted">賞与（ボーナス）</span>
                            <div style={{ display: "grid", "grid-template-columns": "repeat(3, minmax(0, 1fr))", gap: "0.35rem" }}>
                                {[0, 2, 4].map((m) => (
                                    <button
                                        type="button"
                                        class={`ba-btn ba-btn--xs ${bonusMonths() === m ? "ba-btn--primary" : "ba-btn--outline"}`}
                                        onClick={() => setBonusMonths(clampWageBonusMonths(m))}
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
