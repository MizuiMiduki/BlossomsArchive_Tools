import { createMemo, createSignal, For, onSettled } from "solid-js";
import { SimpleToolLayout, SnsShareIconBar } from "../components/SimpleToolLayout";
import { usePageI18n } from "../i18n/index";
import { trackEvent } from "../utils/analytics";
import { playPageEntrance } from "../utils/animations";
import { calculateElectricityCost, clampNonNegative } from "../utils/electricityCalculator";
import { buildSnsShareLinks } from "../utils/snsShare";

const APPLIANCE_PRESETS = [
    { label: "LED照明 (30W)", watts: "30" },
    { label: "デスクトップPC (150W)", watts: "150" },
    { label: "エアコン (500W)", watts: "500" },
    { label: "ゲーミングPC (350W)", watts: "350" },
    { label: "電気ストーブ (1200W)", watts: "1200" },
];

export default function ElectricityCalculator() {
    let containerRef: HTMLDivElement | undefined;

    const { title, description } = usePageI18n("/electricity-calculator", {
        defaultTitle: "電気代・消費電力コスト計算機",
        defaultDescription:
            "家電の消費電力（W）と1日の使用時間・電気料金単価（円/kWh）から、1時間・1日・1ヶ月・1年間の電気代を即座に計算できる無料電気代シミュレーターです。",
    });

    const [wattsInput, setWattsInput] = createSignal("500");
    const [hoursInput, setHoursInput] = createSignal("8");
    const [rateInput, setRateInput] = createSignal("31");
    const [daysInput, setDaysInput] = createSignal("30");
    const [copied, setCopied] = createSignal(false);

    onSettled(() => {
        if (containerRef) playPageEntrance(containerRef);
    });

    const watts = createMemo(() => {
        const raw = wattsInput().trim();
        return raw === "" ? 0 : clampNonNegative(Number(raw), 1_000_000);
    });
    const hours = createMemo(() => {
        const raw = hoursInput().trim();
        return raw === "" ? 0 : clampNonNegative(Number(raw), 24);
    });
    const rate = createMemo(() => {
        const raw = rateInput().trim();
        return raw === "" ? 0 : clampNonNegative(Number(raw), 1000);
    });
    const days = createMemo(() => {
        const raw = daysInput().trim();
        return raw === "" ? 0 : clampNonNegative(Number(raw), 31);
    });

    const result = createMemo(() =>
        calculateElectricityCost(watts(), hours(), rate(), days()),
    );

    const shareLinks = createMemo(() =>
        buildSnsShareLinks(`${title()} | BlossomsArchive Tools`, "/electricity-calculator/"),
    );

    const handleCopy = async () => {
        const r = result();
        const text = `${watts()}W × ${hours()}時間/日 (単価 ${rate()}円/kWh) → 1日 ${Math.round(r.costPerDay).toLocaleString()}円 / 1ヶ月 ${Math.round(r.costPerMonth).toLocaleString()}円 / 1年 ${Math.round(r.costPerYear).toLocaleString()}円`;
        try {
            await navigator.clipboard.writeText(text);
            setCopied(true);
            trackEvent("tool_copy", { tool: "electricity-calculator" });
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
            toolPath="/electricity-calculator"
            nextActions={[
                { label: "消費電力・価格比較計算", href: "/price-compare/" },
                { label: "経過時間・勤務時間計算機", href: "/work-hours-calculator/" },
                { label: "パーセント・割合計算機", href: "/percentage-calculator/" },
            ]}
            title={title()}
            description={description()}
            preview={
                <section class="ba-card" aria-label="電気代計算結果">
                    <div class="ba-card-body ba-stack-4">
                        <div class="ba-surface-muted ba-stack-1" style={{ padding: "1.1rem", "border-radius": "var(--ba-radius-sm)" }}>
                            <div class="ba-text-xs ba-text-muted">1ヶ月の電気代目安（{days()}日）</div>
                            <div class="ba-mono ba-font-black ba-text-primary" style={{ "font-size": "2rem" }} data-testid="elec-month">
                                ¥{Math.round(result().costPerMonth).toLocaleString()}
                            </div>
                            <div class="ba-text-xs ba-text-muted ba-mono" data-testid="elec-year">
                                1年間目安: ¥{Math.round(result().costPerYear).toLocaleString()}（1日 {result().kwhPerDay.toFixed(2)} kWh）
                            </div>
                        </div>

                        <div class="ba-grid-2 ba-gap-2">
                            <div class="ba-panel" style={{ padding: "0.75rem" }}>
                                <div class="ba-text-xs ba-text-muted">1日あたり</div>
                                <div class="ba-mono ba-font-bold ba-text-sm" data-testid="elec-day">
                                    ¥{result().costPerDay.toFixed(1)}
                                </div>
                            </div>
                            <div class="ba-panel" style={{ padding: "0.75rem" }}>
                                <div class="ba-text-xs ba-text-muted">1時間あたり</div>
                                <div class="ba-mono ba-font-bold ba-text-sm" data-testid="elec-hour">
                                    ¥{result().costPerHour.toFixed(1)}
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
                            <SnsShareIconBar links={shareLinks()} />
                        </div>
                    </div>
                </section>
            }
            controls={
                <section class="ba-card" aria-label="消費電力と使用時間">
                    <div class="ba-card-body ba-stack-4">
                        <div class="ba-stack-1">
                            <label class="ba-label" for="elec-watts">
                                消費電力 (W)
                            </label>
                            <input
                                id="elec-watts"
                                type="number"
                                min="0"
                                class="ba-input ba-mono"
                                value={wattsInput()}
                                onInput={(e) => setWattsInput(e.currentTarget.value)}
                            />
                            <div class="ba-flex ba-flex-wrap ba-gap-1">
                                <For each={APPLIANCE_PRESETS}>
                                    {(preset) => (
                                        <button
                                            type="button"
                                            class={`ba-btn ba-btn--xs ${wattsInput() === preset.watts ? "ba-btn--primary" : "ba-btn--outline"}`}
                                            onClick={() => setWattsInput(preset.watts)}
                                        >
                                            {preset.label}
                                        </button>
                                    )}
                                </For>
                            </div>
                        </div>

                        <div class="ba-stack-1">
                            <label class="ba-label" for="elec-hours">
                                1日の使用時間 (時間)
                            </label>
                            <input
                                id="elec-hours"
                                type="number"
                                min="0"
                                max="24"
                                step="0.5"
                                class="ba-input ba-mono"
                                value={hoursInput()}
                                onInput={(e) => setHoursInput(e.currentTarget.value)}
                            />
                            <div class="ba-flex ba-flex-wrap ba-gap-1">
                                <For each={[1, 3, 8, 12, 24]}>
                                    {(h) => (
                                        <button
                                            type="button"
                                            class={`ba-btn ba-btn--xs ${hours() === h ? "ba-btn--primary" : "ba-btn--outline"}`}
                                            onClick={() => setHoursInput(String(h))}
                                        >
                                            {h}時間
                                        </button>
                                    )}
                                </For>
                            </div>
                        </div>

                        <details class="ba-details">
                            <summary>詳細設定（電気料金単価・月間日数）</summary>
                            <div class="ba-stack-3" style={{ "padding-top": "0.75rem" }}>
                                <div class="ba-stack-1">
                                    <label class="ba-label" for="elec-rate">
                                        電気料金単価 (円/kWh)
                                    </label>
                                    <input
                                        id="elec-rate"
                                        type="number"
                                        min="0"
                                        step="0.5"
                                        class="ba-input ba-mono"
                                        value={rateInput()}
                                        onInput={(e) => setRateInput(e.currentTarget.value)}
                                    />
                                </div>
                                <div class="ba-stack-1">
                                    <label class="ba-label" for="elec-days">
                                        1ヶ月の稼働日数 (日)
                                    </label>
                                    <input
                                        id="elec-days"
                                        type="number"
                                        min="0"
                                        max="31"
                                        class="ba-input ba-mono"
                                        value={daysInput()}
                                        onInput={(e) => setDaysInput(e.currentTarget.value)}
                                    />
                                </div>
                            </div>
                        </details>
                    </div>
                </section>
            }
        />
    );
}
