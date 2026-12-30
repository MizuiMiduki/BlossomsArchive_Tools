import { createMemo, createSignal, For, onSettled } from "solid-js";
import { SimpleToolLayout, SnsShareIconBar } from "../components/SimpleToolLayout";
import { usePageI18n } from "../i18n/index";
import { playPageEntrance } from "../utils/animations";
import {
    calculateBmiAndBmr,
    clampAge,
    clampHeightCm,
    clampWeightKg,
    type GenderForBmr,
} from "../utils/bmiCalculator";
import { buildSnsShareLinks } from "../utils/snsShare";

export default function BmiCalculator() {
    let containerRef: HTMLDivElement | undefined;

    const { title, description } = usePageI18n("/bmi-calculator", {
        defaultTitle: "BMI・適正体重・基礎代謝計算",
        defaultDescription:
            "身長と体重・年齢を入力するだけでBMI値、肥満度判定（日本肥満学会基準）、標準体重・美容体重、基礎代謝量・消費カロリー目安を即座に計算できる無料ツールです。",
    });

    const [heightCm, setHeightCm] = createSignal(170);
    const [weightKg, setWeightKg] = createSignal(62);
    const [age, setAge] = createSignal(30);
    const [gender, setGender] = createSignal<GenderForBmr>("male");
    const [copied, setCopied] = createSignal(false);

    onSettled(() => {
        if (containerRef) playPageEntrance(containerRef);
    });

    const result = createMemo(() =>
        calculateBmiAndBmr(heightCm(), weightKg(), age(), gender()),
    );

    const shareLinks = createMemo(() =>
        buildSnsShareLinks(`${title()} | BlossomsArchive Tools`, "/bmi-calculator/"),
    );

    const handleCopy = async () => {
        const r = result();
        const text = `身長 ${heightCm()}cm / 体重 ${weightKg()}kg\nBMI: ${r.bmi} (${r.category})\n適正体重(BMI22): ${r.standardWeightKg}kg / 基礎代謝: ${r.bmrKcal}kcal`;
        try {
            await navigator.clipboard.writeText(text);
            setCopied(true);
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
            toolPath="/bmi-calculator"
            nextActions={[
                { label: "年号・西暦・年齢早見表", href: "/age-era-table/" },
                { label: "単位一括換算", href: "/unit-converter/" },
                { label: "電卓ツール", href: "/calculator/" },
            ]}
            title={title()}
            description={description()}
            preview={
                <section class="ba-card" aria-label="BMI・基礎代謝計算結果">
                    <div class="ba-card-body ba-stack-4">
                        <div class="ba-surface-muted ba-stack-1" style={{ padding: "1rem", "border-radius": "var(--ba-radius-sm)" }}>
                            <div class="ba-text-xs ba-text-muted">BMI 値・判定</div>
                            <div class="ba-mono ba-font-black ba-text-primary" style={{ "font-size": "2rem" }} data-testid="bmi-value">
                                {result().bmi.toFixed(1)}
                            </div>
                            <div class="ba-text-sm ba-font-bold" data-testid="bmi-category">
                                {result().category}
                            </div>
                        </div>

                        <div class="ba-grid-2 ba-gap-2">
                            <div class="ba-panel" style={{ padding: "0.75rem" }}>
                                <div class="ba-text-xs ba-text-muted">適正体重 (BMI 22)</div>
                                <div class="ba-mono ba-font-bold ba-text-base" data-testid="bmi-standard-weight">
                                    {result().standardWeightKg.toFixed(1)} kg
                                </div>
                                <div class="ba-text-xs ba-text-muted">
                                    差: {result().diffFromStandardKg >= 0 ? `+${result().diffFromStandardKg.toFixed(1)}` : result().diffFromStandardKg.toFixed(1)} kg
                                </div>
                            </div>
                            <div class="ba-panel" style={{ padding: "0.75rem" }}>
                                <div class="ba-text-xs ba-text-muted">基礎代謝量 (目安)</div>
                                <div class="ba-mono ba-font-bold ba-text-base" data-testid="bmi-bmr">
                                    {result().bmrKcal.toLocaleString()} kcal
                                </div>
                                <div class="ba-text-xs ba-text-muted">
                                    標準活動消費: {result().tdeeModerateKcal.toLocaleString()} kcal/日
                                </div>
                            </div>
                        </div>

                        <button
                            type="button"
                            class="ba-btn ba-btn--outline ba-btn--sm ba-w-full"
                            onClick={() => void handleCopy()}
                        >
                            {copied() ? "結果をコピーしました" : "計算結果をコピー"}
                        </button>
                        <SnsShareIconBar links={shareLinks()} />
                    </div>
                </section>
            }
            controls={
                <section class="ba-card" aria-label="身長・体重入力">
                    <div class="ba-card-body ba-stack-4">
                        <div class="ba-stack-2">
                            <label for="bmi-height" class="ba-text-xs ba-font-semibold">
                                身長 (cm)
                            </label>
                            <input
                                id="bmi-height"
                                type="number"
                                min={80}
                                max={250}
                                step="0.5"
                                class="ba-input ba-input--sm"
                                value={heightCm()}
                                onInput={(e) => {
                                    const v = Number(e.currentTarget.value);
                                    if (Number.isFinite(v) && v >= 80) setHeightCm(clampHeightCm(v));
                                }}
                            />
                            <div class="ba-flex ba-flex-wrap ba-gap-1.5">
                                <For each={[155, 160, 165, 170, 175, 180]}>
                                    {(h) => (
                                        <button
                                            type="button"
                                            class={`ba-btn ba-btn--xs ${heightCm() === h ? "ba-btn--primary" : "ba-btn--outline"}`}
                                            onClick={() => setHeightCm(h)}
                                        >
                                            {h}cm
                                        </button>
                                    )}
                                </For>
                            </div>
                        </div>

                        <div class="ba-stack-2">
                            <label for="bmi-weight" class="ba-text-xs ba-font-semibold">
                                体重 (kg)
                            </label>
                            <input
                                id="bmi-weight"
                                type="number"
                                min={20}
                                max={300}
                                step="0.5"
                                class="ba-input ba-input--sm"
                                value={weightKg()}
                                onInput={(e) => {
                                    const v = Number(e.currentTarget.value);
                                    if (Number.isFinite(v) && v >= 20) setWeightKg(clampWeightKg(v));
                                }}
                            />
                        </div>

                        <div class="ba-grid-2 ba-gap-3">
                            <div class="ba-stack-1">
                                <label for="bmi-age" class="ba-text-xs ba-font-semibold">
                                    年齢
                                </label>
                                <input
                                    id="bmi-age"
                                    type="number"
                                    min={10}
                                    max={120}
                                    class="ba-input ba-input--sm"
                                    value={age()}
                                    onInput={(e) => {
                                        const v = Number(e.currentTarget.value);
                                        if (Number.isFinite(v) && v >= 10) setAge(clampAge(v));
                                    }}
                                />
                            </div>
                            <div class="ba-stack-1">
                                <div class="ba-text-xs ba-font-semibold">性別（基礎代謝用）</div>
                                <div class="ba-flex ba-gap-1.5">
                                    <button
                                        type="button"
                                        class={`ba-btn ba-btn--sm ba-flex-1 ${gender() === "male" ? "ba-btn--primary" : "ba-btn--outline"}`}
                                        onClick={() => setGender("male")}
                                    >
                                        男性
                                    </button>
                                    <button
                                        type="button"
                                        class={`ba-btn ba-btn--sm ba-flex-1 ${gender() === "female" ? "ba-btn--primary" : "ba-btn--outline"}`}
                                        onClick={() => setGender("female")}
                                    >
                                        女性
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>
            }
        />
    );
}
