import { createMemo, createSignal, For, onSettled } from "solid-js";
import { SimpleToolLayout, SnsShareIconBar } from "../components/SimpleToolLayout";
import { usePageI18n } from "../i18n/index";
import { trackEvent } from "../utils/analytics";
import { playPageEntrance } from "../utils/animations";
import { buildSnsShareLinks } from "../utils/snsShare";
import { calculateWorkHours, clampBreakMinutes } from "../utils/workHoursCalculator";

export default function WorkHoursCalculator() {
    let containerRef: HTMLDivElement | undefined;

    const { title, description } = usePageI18n("/work-hours-calculator", {
        defaultTitle: "経過時間・勤務時間計算機",
        defaultDescription:
            "開始時刻と終了時刻・休憩時間から実働時間（〇〇時間〇〇分・小数時間）を即座に計算できる無料ツールです。日またぎの夜勤シフトにも対応しています。",
    });

    const [startTime, setStartTime] = createSignal("09:00");
    const [endTime, setEndTime] = createSignal("18:00");
    const [breakInput, setBreakInput] = createSignal("60");
    const [copied, setCopied] = createSignal(false);

    onSettled(() => {
        if (containerRef) playPageEntrance(containerRef);
    });

    const breakMinutes = createMemo(() => {
        const raw = breakInput().trim();
        return raw === "" ? 0 : clampBreakMinutes(Number(raw));
    });

    const result = createMemo(() =>
        calculateWorkHours(startTime(), endTime(), breakMinutes()),
    );

    const shareLinks = createMemo(() =>
        buildSnsShareLinks(`${title()} | BlossomsArchive Tools`, "/work-hours-calculator/"),
    );

    const handleCopy = async () => {
        const r = result();
        const text = `${startTime()} 〜 ${endTime()} (休憩 ${r.breakMinutes}分) → 実働 ${r.hoursPart}時間${r.minutesPart}分 (${r.decimalHours.toFixed(2)}h)`;
        try {
            await navigator.clipboard.writeText(text);
            setCopied(true);
            trackEvent("tool_copy", { tool: "work-hours-calculator" });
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
            toolPath="/work-hours-calculator"
            nextActions={[
                { label: "時給・月給・年収換算", href: "/wage-converter/" },
                { label: "時間計算・〇〇分後／時間後", href: "/time-calculator/" },
                { label: "タイマー・ストップウォッチ", href: "/timer/" },
            ]}
            title={title()}
            description={description()}
            preview={
                <section class="ba-card" aria-label="勤務・経過時間結果">
                    <div class="ba-card-body ba-stack-4">
                        <div class="ba-surface-muted ba-stack-1" style={{ padding: "1.1rem", "border-radius": "var(--ba-radius-sm)" }}>
                            <div class="ba-flex ba-justify-between ba-items-center">
                                <span class="ba-text-xs ba-text-muted">実働時間（休憩差引後）</span>
                                {result().crossedMidnight && (
                                    <span class="ba-badge ba-badge--neutral ba-text-xs">翌日またぎ</span>
                                )}
                            </div>
                            <div class="ba-mono ba-font-black ba-text-primary" style={{ "font-size": "2rem" }} data-testid="wh-net">
                                {result().hoursPart}時間{result().minutesPart}分
                            </div>
                            <div class="ba-text-xs ba-text-muted ba-mono" data-testid="wh-decimal">
                                小数表記: {result().decimalHours.toFixed(2)} 時間（合計 {result().netMinutes} 分）
                            </div>
                        </div>

                        <div class="ba-grid-2 ba-gap-2">
                            <div class="ba-panel" style={{ padding: "0.75rem" }}>
                                <div class="ba-text-xs ba-text-muted">拘束時間</div>
                                <div class="ba-mono ba-font-bold ba-text-sm">
                                    {Math.floor(result().grossMinutes / 60)}時間{result().grossMinutes % 60}分
                                </div>
                            </div>
                            <div class="ba-panel" style={{ padding: "0.75rem" }}>
                                <div class="ba-text-xs ba-text-muted">休憩時間</div>
                                <div class="ba-mono ba-font-bold ba-text-sm">
                                    {result().breakMinutes} 分
                                </div>
                            </div>
                        </div>

                        <button
                            type="button"
                            class="ba-btn ba-btn--primary ba-w-full"
                            onClick={() => void handleCopy()}
                        >
                            {copied() ? "コピーしました" : "結果をコピー"}
                        </button>
                        <SnsShareIconBar links={shareLinks()} />
                    </div>
                </section>
            }
            controls={
                <section class="ba-card" aria-label="勤務時刻設定">
                    <div class="ba-card-body ba-stack-4">
                        <div class="ba-grid-2 ba-gap-3">
                            <div class="ba-stack-1">
                                <label for="wh-start" class="ba-text-xs ba-font-semibold">開始時刻</label>
                                <input id="wh-start" type="time" class="ba-input ba-input--sm ba-mono" value={startTime()} onInput={(e) => setStartTime(e.currentTarget.value)} />
                            </div>
                            <div class="ba-stack-1">
                                <label for="wh-end" class="ba-text-xs ba-font-semibold">終了時刻</label>
                                <input id="wh-end" type="time" class="ba-input ba-input--sm ba-mono" value={endTime()} onInput={(e) => setEndTime(e.currentTarget.value)} />
                            </div>
                        </div>

                        <div class="ba-stack-2">
                            <label for="wh-break" class="ba-text-xs ba-font-semibold">休憩時間 (分)</label>
                            <input
                                id="wh-break"
                                type="number"
                                min={0}
                                max={720}
                                class="ba-input ba-input--sm"
                                value={breakInput()}
                                onInput={(e) => {
                                    const raw = e.currentTarget.value;
                                    if (raw.trim() === "") {
                                        setBreakInput("");
                                        return;
                                    }
                                    const v = Number(raw);
                                    if (Number.isFinite(v) && v >= 0) setBreakInput(String(clampBreakMinutes(v)));
                                }}
                            />
                            <div class="ba-flex flex-wrap ba-gap-1.5">
                                <For each={[0, 30, 45, 60, 90]}>
                                    {(b) => (
                                        <button
                                            type="button"
                                            class={`ba-btn ba-btn--xs ${breakMinutes() === b ? "ba-btn--primary" : "ba-btn--outline"}`}
                                            onClick={() => setBreakInput(String(b))}
                                        >
                                            {b}分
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
