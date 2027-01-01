import { createMemo, createSignal, For, onSettled } from "solid-js";
import { SimpleToolLayout, SnsShareIconBar } from "../components/SimpleToolLayout";
import { usePageI18n } from "../i18n/index";
import { trackEvent } from "../utils/analytics";
import { playPageEntrance } from "../utils/animations";
import {
    calculateDownloadTime,
    clampEfficiency,
    clampNonNegativeFinite,
    type FileSizeUnit,
    type SpeedUnit,
} from "../utils/downloadTimeCalculator";
import { buildSnsShareLinks } from "../utils/snsShare";

const COMPARISON_SPEEDS_MBPS = [10, 50, 100, 300, 1000];

export default function DownloadTimeCalculator() {
    let containerRef: HTMLDivElement | undefined;

    const { title, description } = usePageI18n("/download-time-calculator", {
        defaultTitle: "ダウンロード時間・転送時間計算機",
        defaultDescription:
            "ファイルサイズ（GB/MB）と回線速度（Mbps/Gbps/MB/s）からダウンロード・ファイル転送の所要時間を即座に計算できる無料ツールです。",
    });

    const [sizeInput, setSizeInput] = createSignal("10");
    const [sizeUnit, setSizeUnit] = createSignal<FileSizeUnit>("GB");
    const [speedInput, setSpeedInput] = createSignal("100");
    const [speedUnit, setSpeedUnit] = createSignal<SpeedUnit>("Mbps");
    const [efficiencyInput, setEfficiencyInput] = createSignal("100");
    const [copied, setCopied] = createSignal(false);

    onSettled(() => {
        if (containerRef) playPageEntrance(containerRef);
    });

    const sizeValue = createMemo(() => {
        const raw = sizeInput().trim();
        return raw === "" ? 0 : clampNonNegativeFinite(Number(raw));
    });

    const speedValue = createMemo(() => {
        const raw = speedInput().trim();
        return raw === "" ? 0 : clampNonNegativeFinite(Number(raw));
    });

    const efficiencyValue = createMemo(() => {
        const raw = efficiencyInput().trim();
        return raw === "" ? 100 : clampEfficiency(Number(raw));
    });

    const result = createMemo(() =>
        calculateDownloadTime(
            sizeValue(),
            sizeUnit(),
            speedValue(),
            speedUnit(),
            efficiencyValue(),
        ),
    );

    const comparisonRows = createMemo(() =>
        COMPARISON_SPEEDS_MBPS.map((mbps) => ({
            label: mbps >= 1000 ? `${mbps / 1000} Gbps` : `${mbps} Mbps`,
            duration: calculateDownloadTime(
                sizeValue(),
                sizeUnit(),
                mbps,
                "Mbps",
                efficiencyValue(),
            ).formattedDuration,
        })),
    );

    const shareLinks = createMemo(() =>
        buildSnsShareLinks(`${title()} | BlossomsArchive Tools`, "/download-time-calculator/"),
    );

    const handleCopy = async () => {
        const r = result();
        const text = `${sizeValue()} ${sizeUnit()} @ ${speedValue()} ${speedUnit()} (効率 ${efficiencyValue()}%) → ${r.formattedDuration} (${r.effectiveMBps.toFixed(2)} MB/s)`;
        try {
            await navigator.clipboard.writeText(text);
            setCopied(true);
            trackEvent("tool_copy", { tool: "download-time-calculator" });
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
            toolPath="/download-time-calculator"
            nextActions={[
                { label: "パーセント・割合計算機", href: "/percentage-calculator/" },
                { label: "時間計算・〇〇分後／時間後", href: "/time-calculator/" },
                { label: "経過時間・勤務時間計算機", href: "/work-hours-calculator/" },
            ]}
            title={title()}
            description={description()}
            preview={
                <section class="ba-card" aria-label="転送時間計算結果">
                    <div class="ba-card-body ba-stack-4">
                        <div class="ba-surface-muted ba-stack-1" style={{ padding: "1.1rem", "border-radius": "var(--ba-radius-sm)" }}>
                            <div class="ba-text-xs ba-text-muted">推定所要時間</div>
                            <div class="ba-mono ba-font-black ba-text-primary" style={{ "font-size": "2rem" }} data-testid="dl-duration">
                                {result().formattedDuration}
                            </div>
                            <div class="ba-text-xs ba-text-muted ba-mono" data-testid="dl-rate">
                                実効速度: {result().effectiveMBps.toFixed(2)} MB/s ({result().effectiveMbps.toFixed(1)} Mbps)
                            </div>
                        </div>

                        <div class="ba-stack-1">
                            <span class="ba-text-xs ba-text-muted">回線速度別の目安（同じファイルサイズ）</span>
                            <div class="ba-stack-1">
                                <For each={comparisonRows()}>
                                    {(row) => (
                                        <div class="ba-panel ba-flex ba-justify-between ba-items-center" style={{ padding: "0.45rem 0.75rem" }}>
                                            <span class="ba-text-xs ba-mono">{row.label}</span>
                                            <span class="ba-text-xs ba-mono ba-font-bold">{row.duration}</span>
                                        </div>
                                    )}
                                </For>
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
                <section class="ba-card" aria-label="ファイルサイズと回線速度">
                    <div class="ba-card-body ba-stack-4">
                        <div class="ba-stack-2">
                            <label class="ba-label" for="dl-size-input">
                                ファイルサイズ
                            </label>
                            <div class="ba-flex ba-gap-2">
                                <input
                                    id="dl-size-input"
                                    type="number"
                                    min="0"
                                    step="any"
                                    class="ba-input ba-mono"
                                    value={sizeInput()}
                                    onInput={(e) => setSizeInput(e.currentTarget.value)}
                                />
                            </div>
                            <div class="ba-flex ba-flex-wrap ba-gap-1">
                                <For each={["KB", "MB", "GB", "TB"] as FileSizeUnit[]}>
                                    {(unit) => (
                                        <button
                                            type="button"
                                            class={`ba-btn ba-btn--xs ${sizeUnit() === unit ? "ba-btn--primary" : "ba-btn--outline"}`}
                                            onClick={() => setSizeUnit(unit)}
                                        >
                                            {unit}
                                        </button>
                                    )}
                                </For>
                            </div>
                            <div class="ba-flex ba-flex-wrap ba-gap-1">
                                <For each={[
                                    { label: "500MB", val: "500", unit: "MB" as FileSizeUnit },
                                    { label: "1GB", val: "1", unit: "GB" as FileSizeUnit },
                                    { label: "10GB", val: "10", unit: "GB" as FileSizeUnit },
                                    { label: "50GB", val: "50", unit: "GB" as FileSizeUnit },
                                    { label: "100GB", val: "100", unit: "GB" as FileSizeUnit },
                                ]}>
                                    {(preset) => (
                                        <button
                                            type="button"
                                            class="ba-btn ba-btn--xs ba-btn--outline"
                                            onClick={() => {
                                                setSizeInput(preset.val);
                                                setSizeUnit(preset.unit);
                                            }}
                                        >
                                            {preset.label}
                                        </button>
                                    )}
                                </For>
                            </div>
                        </div>

                        <div class="ba-stack-2">
                            <label class="ba-label" for="dl-speed-input">
                                回線速度
                            </label>
                            <input
                                id="dl-speed-input"
                                type="number"
                                min="0"
                                step="any"
                                class="ba-input ba-mono"
                                value={speedInput()}
                                onInput={(e) => setSpeedInput(e.currentTarget.value)}
                            />
                            <div class="ba-flex ba-flex-wrap ba-gap-1">
                                <For each={["Kbps", "Mbps", "Gbps", "MB/s"] as SpeedUnit[]}>
                                    {(unit) => (
                                        <button
                                            type="button"
                                            class={`ba-btn ba-btn--xs ${speedUnit() === unit ? "ba-btn--primary" : "ba-btn--outline"}`}
                                            onClick={() => setSpeedUnit(unit)}
                                        >
                                            {unit}
                                        </button>
                                    )}
                                </For>
                            </div>
                            <div class="ba-flex ba-flex-wrap ba-gap-1">
                                <For each={[
                                    { label: "20Mbps", val: "20", unit: "Mbps" as SpeedUnit },
                                    { label: "100Mbps", val: "100", unit: "Mbps" as SpeedUnit },
                                    { label: "500Mbps", val: "500", unit: "Mbps" as SpeedUnit },
                                    { label: "1Gbps", val: "1", unit: "Gbps" as SpeedUnit },
                                ]}>
                                    {(preset) => (
                                        <button
                                            type="button"
                                            class="ba-btn ba-btn--xs ba-btn--outline"
                                            onClick={() => {
                                                setSpeedInput(preset.val);
                                                setSpeedUnit(preset.unit);
                                            }}
                                        >
                                            {preset.label}
                                        </button>
                                    )}
                                </For>
                            </div>
                        </div>

                        <details class="ba-details">
                            <summary>詳細設定（プロトコル実効効率）</summary>
                            <div class="ba-stack-2" style={{ "padding-top": "0.75rem" }}>
                                <label class="ba-label" for="dl-efficiency">
                                    実効効率 (%)
                                </label>
                                <input
                                    id="dl-efficiency"
                                    type="number"
                                    min="10"
                                    max="100"
                                    class="ba-input ba-mono"
                                    value={efficiencyInput()}
                                    onInput={(e) => setEfficiencyInput(e.currentTarget.value)}
                                />
                                <div class="ba-flex ba-flex-wrap ba-gap-1">
                                    <For each={[100, 90, 80, 70]}>
                                        {(pct) => (
                                            <button
                                                type="button"
                                                class={`ba-btn ba-btn--xs ${efficiencyValue() === pct ? "ba-btn--primary" : "ba-btn--outline"}`}
                                                onClick={() => setEfficiencyInput(String(pct))}
                                            >
                                                {pct}%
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
