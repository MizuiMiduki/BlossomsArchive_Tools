import { createMemo, createSignal, For, onSettled, Show } from "solid-js";
import { SimpleToolLayout, SnsShareIconBar } from "../components/SimpleToolLayout";
import { usePageI18n } from "../i18n/index";
import { trackEvent } from "../utils/analytics";
import { playPageEntrance } from "../utils/animations";
import { buildSnsShareLinks } from "../utils/snsShare";
import {
    calculateOffsetTime,
    clampOffsetHours,
    clampOffsetMinutes,
    formatTimeHm,
    formatTimeHms,
    parseTimeInputOnDate,
    QUICK_TIME_PRESETS,
    type TimeDirection,
} from "../utils/timeCalculator";

export default function TimeCalculator() {
    let containerRef: HTMLDivElement | undefined;

    const { title, description } = usePageI18n("/time-calculator", {
        defaultTitle: "時間計算・〇〇分後／時間後",
        defaultDescription:
            "現在時刻や指定した時刻から〇〇分後・〇〇時間後（または前）が何時何分か、翌日・前日の日付またぎも含めて即座に計算できる無料時間計算ツールです。",
    });

    const [baseMode, setBaseMode] = createSignal<"now" | "custom">("now");
    const [nowDate, setNowDate] = createSignal(new Date());
    const [customTimeStr, setCustomTimeStr] = createSignal(formatTimeHm(new Date()));
    const [direction, setDirection] = createSignal<TimeDirection>("after");
    const [hoursInput, setHoursInput] = createSignal("0");
    const [minutesInput, setMinutesInput] = createSignal("30");
    const [copied, setCopied] = createSignal(false);

    const offsetHours = createMemo(() => {
        const raw = hoursInput().trim();
        return raw === "" ? 0 : clampOffsetHours(Number(raw));
    });
    const offsetMinutes = createMemo(() => {
        const raw = minutesInput().trim();
        return raw === "" ? 0 : clampOffsetMinutes(Number(raw));
    });

    onSettled(() => {
        if (containerRef) playPageEntrance(containerRef);
        const timer = window.setInterval(() => {
            setNowDate(new Date());
        }, 1000);
        return () => window.clearInterval(timer);
    });

    const baseDate = createMemo(() =>
        baseMode() === "now" ? nowDate() : parseTimeInputOnDate(nowDate(), customTimeStr()),
    );

    const result = createMemo(() =>
        calculateOffsetTime(baseDate(), offsetHours(), offsetMinutes(), direction()),
    );

    const shareLinks = createMemo(() =>
        buildSnsShareLinks(`${title()} | BlossomsArchive Tools`, "/time-calculator/"),
    );

    const handleCopy = async () => {
        const r = result();
        const baseStr = baseMode() === "now" ? formatTimeHms(baseDate()) : formatTimeHm(baseDate());
        const dirText = direction() === "after" ? "後" : "前";
        const text = `${baseStr} の ${offsetHours()}時間${offsetMinutes()}分${dirText} → ${r.dateLabel} ${r.timeHm} (${r.dayDiffLabel})`;
        try {
            await navigator.clipboard.writeText(text);
            setCopied(true);
            trackEvent("tool_copy", { tool: "time-calculator" });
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
            toolPath="/time-calculator"
            nextActions={[
                { label: "経過時間・勤務時間計算機", href: "/work-hours-calculator/" },
                { label: "タイマー・ストップウォッチ", href: "/timer/" },
                { label: "日数・タイムゾーン計算", href: "/date-timezone-calculator/" },
            ]}
            title={title()}
            description={description()}
            preview={
                <section class="ba-card" aria-label="計算結果時刻">
                    <div class="ba-card-body ba-stack-4">
                        <div class="ba-surface-muted ba-stack-2" style={{ padding: "1.1rem", "border-radius": "var(--ba-radius-sm)" }}>
                            <div class="ba-flex ba-justify-between ba-items-center">
                                <span class="ba-text-xs ba-text-muted">
                                    基準: {baseMode() === "now" ? `現在時刻 (${formatTimeHms(baseDate())})` : `指定 (${formatTimeHm(baseDate())})`}
                                </span>
                                <span class="ba-badge ba-badge--neutral ba-text-xs" data-testid="time-day-diff">
                                    {result().dayDiffLabel}
                                </span>
                            </div>
                            <div class="ba-mono ba-font-black ba-text-primary" style={{ "font-size": "2.4rem", "line-height": 1.1 }} data-testid="time-result">
                                {baseMode() === "now" ? result().timeHms : result().timeHm}
                            </div>
                            <div class="ba-text-xs ba-text-muted ba-mono">
                                {result().dateLabel}
                            </div>
                        </div>

                        <button
                            type="button"
                            class="ba-btn ba-btn--primary ba-w-full"
                            onClick={() => void handleCopy()}
                        >
                            {copied() ? "コピーしました" : "計算結果をコピー"}
                        </button>
                        <SnsShareIconBar links={shareLinks()} />
                    </div>
                </section>
            }
            controls={
                <section class="ba-card" aria-label="時刻と加算・減算設定">
                    <div class="ba-card-body ba-stack-4">
                        <div class="ba-stack-2">
                            <div class="ba-text-xs ba-font-bold">基準時刻</div>
                            <div class="ba-flex ba-gap-2" role="group" aria-label="基準時刻モード">
                                <button
                                    type="button"
                                    class={`ba-btn ba-btn--sm ba-flex-1 ${baseMode() === "now" ? "ba-btn--primary" : "ba-btn--outline"}`}
                                    onClick={() => setBaseMode("now")}
                                >
                                    現在時刻（自動更新）
                                </button>
                                <button
                                    type="button"
                                    class={`ba-btn ba-btn--sm ba-flex-1 ${baseMode() === "custom" ? "ba-btn--primary" : "ba-btn--outline"}`}
                                    onClick={() => {
                                        setCustomTimeStr(formatTimeHm(nowDate()));
                                        setBaseMode("custom");
                                    }}
                                >
                                    時刻を指定する
                                </button>
                            </div>
                            <Show when={baseMode() === "custom"}>
                                <div class="ba-flex ba-items-center ba-gap-2" style={{ "margin-top": "0.35rem" }}>
                                    <label for="tc-custom-time" class="ba-text-xs ba-font-semibold">
                                        指定時刻:
                                    </label>
                                    <input
                                        id="tc-custom-time"
                                        type="time"
                                        class="ba-input ba-input--sm ba-mono"
                                        value={customTimeStr()}
                                        onInput={(e) => setCustomTimeStr(e.currentTarget.value)}
                                    />
                                    <button
                                        type="button"
                                        class="ba-btn ba-btn--xs ba-btn--outline"
                                        onClick={() => setCustomTimeStr(formatTimeHm(new Date()))}
                                    >
                                        今をセット
                                    </button>
                                </div>
                            </Show>
                        </div>

                        <div class="ba-stack-2">
                            <div class="ba-text-xs ba-font-bold">ワンタッププリセット</div>
                            <div class="ba-flex ba-flex-wrap ba-gap-1.5">
                                <For each={QUICK_TIME_PRESETS}>
                                    {(preset) => (
                                        <button
                                            type="button"
                                            class={`ba-btn ba-btn--xs ${
                                                offsetHours() === preset.hours &&
                                                offsetMinutes() === preset.minutes &&
                                                direction() === preset.direction
                                                    ? "ba-btn--primary"
                                                    : "ba-btn--outline"
                                            }`}
                                            onClick={() => {
                                                setHoursInput(String(preset.hours));
                                                setMinutesInput(String(preset.minutes));
                                                setDirection(preset.direction);
                                            }}
                                        >
                                            {preset.label}
                                        </button>
                                    )}
                                </For>
                            </div>
                        </div>

                        <div class="ba-grid-2 ba-gap-3">
                            <div class="ba-stack-1">
                                <label for="tc-hours" class="ba-text-xs ba-font-semibold">時間 (時間)</label>
                                <input
                                    id="tc-hours"
                                    type="number"
                                    min={0}
                                    max={999}
                                    class="ba-input ba-input--sm"
                                    value={hoursInput()}
                                    onInput={(e) => {
                                        const raw = e.currentTarget.value;
                                        if (raw.trim() === "") {
                                            setHoursInput("");
                                            return;
                                        }
                                        const v = Number(raw);
                                        if (Number.isFinite(v) && v >= 0) {
                                            setHoursInput(String(clampOffsetHours(v)));
                                        }
                                    }}
                                />
                            </div>
                            <div class="ba-stack-1">
                                <label for="tc-minutes" class="ba-text-xs ba-font-semibold">分 (分)</label>
                                <input
                                    id="tc-minutes"
                                    type="number"
                                    min={0}
                                    max={9999}
                                    class="ba-input ba-input--sm"
                                    value={minutesInput()}
                                    onInput={(e) => {
                                        const raw = e.currentTarget.value;
                                        if (raw.trim() === "") {
                                            setMinutesInput("");
                                            return;
                                        }
                                        const v = Number(raw);
                                        if (Number.isFinite(v) && v >= 0) {
                                            setMinutesInput(String(clampOffsetMinutes(v)));
                                        }
                                    }}
                                />
                            </div>
                        </div>

                        <div class="ba-flex ba-gap-2" role="group" aria-label="計算方向">
                            <button
                                type="button"
                                class={`ba-btn ba-btn--sm ba-flex-1 ${direction() === "after" ? "ba-btn--primary" : "ba-btn--outline"}`}
                                onClick={() => setDirection("after")}
                            >
                                後（足す）
                            </button>
                            <button
                                type="button"
                                class={`ba-btn ba-btn--sm ba-flex-1 ${direction() === "before" ? "ba-btn--primary" : "ba-btn--outline"}`}
                                onClick={() => setDirection("before")}
                            >
                                前（引く）
                            </button>
                        </div>
                    </div>
                </section>
            }
        />
    );
}
