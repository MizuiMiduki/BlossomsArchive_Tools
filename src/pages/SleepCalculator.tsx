import { createMemo, createSignal, For, onSettled } from "solid-js";
import { SimpleToolLayout, SnsShareIconBar } from "../components/SimpleToolLayout";
import { usePageI18n } from "../i18n/index";
import { trackEvent } from "../utils/analytics";
import { playPageEntrance } from "../utils/animations";
import {
    calculateSleepCycles,
    clampLatencyMinutes,
    type SleepCalcMode,
} from "../utils/sleepCalculator";
import { buildSnsShareLinks } from "../utils/snsShare";

export default function SleepCalculator() {
    let containerRef: HTMLDivElement | undefined;

    const { title, description } = usePageI18n("/sleep-calculator", {
        defaultTitle: "睡眠時間・起床時刻シミュレーター",
        defaultDescription:
            "90分の睡眠サイクルと入眠時間をもとに、すっきり起きられる就寝時刻・起床時刻を逆算・シミュレーションできる無料睡眠計算ツールです。",
    });

    const [mode, setMode] = createSignal<SleepCalcMode>("wake");
    const [targetTime, setTargetTime] = createSignal("07:00");
    const [latencyInput, setLatencyInput] = createSignal("15");
    const [copied, setCopied] = createSignal(false);

    onSettled(() => {
        if (containerRef) playPageEntrance(containerRef);
    });

    const latencyMinutes = createMemo(() => {
        const raw = latencyInput().trim();
        return raw === "" ? 0 : clampLatencyMinutes(Number(raw));
    });

    const options = createMemo(() =>
        calculateSleepCycles(mode(), targetTime(), latencyMinutes()),
    );

    const shareLinks = createMemo(() =>
        buildSnsShareLinks(`${title()} | BlossomsArchive Tools`, "/sleep-calculator/"),
    );

    const setNowBedtime = () => {
        const now = new Date();
        const hh = String(now.getHours()).padStart(2, "0");
        const mm = String(now.getMinutes()).padStart(2, "0");
        setMode("bed");
        setTargetTime(`${hh}:${mm}`);
    };

    const handleCopy = async () => {
        const header =
            mode() === "wake"
                ? `起床 ${targetTime()} のおすすめ就寝時刻（入眠 ${latencyMinutes()}分）:`
                : `就寝 ${targetTime()} のおすすめ起床時刻（入眠 ${latencyMinutes()}分）:`;
        const lines = options().map(
            (opt) => `${opt.timeText} (${opt.cycles}サイクル / ${opt.sleepHoursText})`,
        );
        try {
            await navigator.clipboard.writeText(`${header}\n${lines.join("\n")}`);
            setCopied(true);
            trackEvent("tool_copy", { tool: "sleep-calculator" });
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
            toolPath="/sleep-calculator"
            nextActions={[
                { label: "時間計算・〇〇分後／時間後", href: "/time-calculator/" },
                { label: "経過時間・勤務時間計算機", href: "/work-hours-calculator/" },
                { label: "タイマー・ストップウォッチ", href: "/timer/" },
            ]}
            title={title()}
            description={description()}
            preview={
                <section class="ba-card" aria-label="睡眠サイクル計算結果">
                    <div class="ba-card-body ba-stack-4">
                        <div class="ba-flex ba-justify-between ba-items-center">
                            <span class="ba-text-sm ba-font-bold">
                                {mode() === "wake" ? "おすすめの就寝時刻" : "おすすめの起床時刻"}
                            </span>
                            <span class="ba-text-xs ba-text-muted">入眠目安 {latencyMinutes()}分</span>
                        </div>

                        <div class="ba-grid-2 ba-gap-2" data-testid="sleep-options">
                            <For each={options()}>
                                {(opt) => (
                                    <div
                                        class={opt.recommended ? "ba-surface-muted ba-stack-1" : "ba-panel ba-stack-1"}
                                        style={{ padding: "0.85rem", "border-radius": "var(--ba-radius-sm)" }}
                                        data-testid={`sleep-cycle-${opt.cycles}`}
                                    >
                                        <div class="ba-flex ba-justify-between ba-items-center">
                                            <span class="ba-text-xs ba-text-muted">
                                                {opt.cycles}サイクル ({opt.sleepHoursText})
                                            </span>
                                            {opt.recommended && (
                                                <span class="ba-badge ba-badge--primary ba-text-xs">おすすめ</span>
                                            )}
                                        </div>
                                        <div class="ba-mono ba-font-black ba-text-primary" style={{ "font-size": "1.65rem" }}>
                                            {opt.timeText}
                                        </div>
                                        <div class="ba-text-xs ba-text-muted">
                                            {opt.dayOffsetLabel}
                                        </div>
                                    </div>
                                )}
                            </For>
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
                <section class="ba-card" aria-label="睡眠時間設定">
                    <div class="ba-card-body ba-stack-4">
                        <div class="ba-stack-1">
                            <span class="ba-label">計算モード</span>
                            <div class="ba-grid-2 ba-gap-2">
                                <button
                                    type="button"
                                    class={`ba-btn ba-btn--sm ${mode() === "wake" ? "ba-btn--primary" : "ba-btn--outline"}`}
                                    onClick={() => setMode("wake")}
                                >
                                    起きる時間から逆算
                                </button>
                                <button
                                    type="button"
                                    class={`ba-btn ba-btn--sm ${mode() === "bed" ? "ba-btn--primary" : "ba-btn--outline"}`}
                                    onClick={() => setMode("bed")}
                                >
                                    寝る時間から計算
                                </button>
                            </div>
                        </div>

                        <div class="ba-stack-1">
                            <label class="ba-label" for="sleep-target-time">
                                {mode() === "wake" ? "起きたい時刻" : "寝る時刻"}
                            </label>
                            <input
                                id="sleep-target-time"
                                type="time"
                                class="ba-input ba-mono"
                                value={targetTime()}
                                onInput={(e) => setTargetTime(e.currentTarget.value)}
                            />
                            <div class="ba-flex ba-flex-wrap ba-gap-1">
                                <For each={mode() === "wake" ? ["06:00", "06:30", "07:00", "07:30", "08:00"] : ["22:30", "23:00", "23:30", "00:00", "01:00"]}>
                                    {(preset) => (
                                        <button
                                            type="button"
                                            class={`ba-btn ba-btn--xs ${targetTime() === preset ? "ba-btn--primary" : "ba-btn--outline"}`}
                                            onClick={() => setTargetTime(preset)}
                                        >
                                            {preset}
                                        </button>
                                    )}
                                </For>
                                <button
                                    type="button"
                                    class="ba-btn ba-btn--xs ba-btn--outline"
                                    onClick={setNowBedtime}
                                >
                                    今から寝る
                                </button>
                            </div>
                        </div>

                        <details class="ba-details">
                            <summary>詳細設定（入眠にかかる時間）</summary>
                            <div class="ba-stack-2" style={{ "padding-top": "0.75rem" }}>
                                <label class="ba-label" for="sleep-latency">
                                    寝つくまでの時間 (分)
                                </label>
                                <input
                                    id="sleep-latency"
                                    type="number"
                                    min="0"
                                    max="120"
                                    class="ba-input ba-mono"
                                    value={latencyInput()}
                                    onInput={(e) => setLatencyInput(e.currentTarget.value)}
                                />
                                <div class="ba-flex ba-flex-wrap ba-gap-1">
                                    <For each={[0, 10, 15, 20, 30]}>
                                        {(mins) => (
                                            <button
                                                type="button"
                                                class={`ba-btn ba-btn--xs ${latencyMinutes() === mins ? "ba-btn--primary" : "ba-btn--outline"}`}
                                                onClick={() => setLatencyInput(String(mins))}
                                            >
                                                {mins}分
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
