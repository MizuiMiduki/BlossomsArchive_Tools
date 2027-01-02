import { createMemo, createSignal, For, onSettled } from "solid-js";
import { SimpleToolLayout, SnsShareIconBar } from "../components/SimpleToolLayout";
import { usePageI18n } from "../i18n/index";
import { trackEvent } from "../utils/analytics";
import { playPageEntrance } from "../utils/animations";
import {
    buildScheduleMessage,
    getUpcomingDateOptions,
    TIME_RANGE_PRESETS,
    type ScheduleSlotItem,
    type ScheduleStyleId,
} from "../utils/scheduleText";
import { buildSnsShareLinks } from "../utils/snsShare";

export default function ScheduleText() {
    let containerRef: HTMLDivElement | undefined;

    const { title, description } = usePageI18n("/schedule-text", {
        defaultTitle: "日程調整テキスト一括生成ツール",
        defaultDescription:
            "直近のカレンダー日付と時間帯をタップするだけで、ビジネス敬語・カジュアル・配信コラボ向けの「◯月◯日(火) 19:00〜21:00」候補リストを一括生成・コピーできる無料ツールです。",
    });

    const dateOptions = getUpcomingDateOptions(14);
    const [selectedDates, setSelectedDates] = createSignal<string[]>(
        dateOptions.slice(1, 4).map((d) => d.dateStr),
    );
    const [timePreset, setTimePreset] = createSignal(TIME_RANGE_PRESETS[3]);
    const [style, setStyle] = createSignal<ScheduleStyleId>("business");
    const [durationNote, setDurationNote] = createSignal("1時間程度");
    const [copied, setCopied] = createSignal(false);

    onSettled(() => {
        if (containerRef) playPageEntrance(containerRef);
    });

    const slots = createMemo<ScheduleSlotItem[]>(() =>
        selectedDates().map((dateStr) => ({
            dateStr,
            timeText: timePreset(),
        })),
    );

    const outputText = createMemo(() =>
        buildScheduleMessage(slots(), style(), durationNote()),
    );

    const shareLinks = createMemo(() =>
        buildSnsShareLinks(`${title()} | BlossomsArchive Tools`, "/schedule-text/"),
    );

    const toggleDate = (dateStr: string) => {
        setSelectedDates((prev) =>
            prev.includes(dateStr) ? prev.filter((d) => d !== dateStr) : [...prev, dateStr],
        );
    };

    const handleCopy = async () => {
        try {
            await navigator.clipboard.writeText(outputText());
            setCopied(true);
            trackEvent("tool_copy", { tool: "schedule-text" });
            window.setTimeout(() => setCopied(false), 1800);
        } catch {
            // ignore clipboard error
        }
    };

    return (
        <SimpleToolLayout
            containerRef={(el) => {
                containerRef = el;
            }}
            toolPath="/schedule-text"
            nextActions={[
                { label: "日付・時差計算機", href: "/date-timezone/" },
                { label: "SNS投稿文字数チェック", href: "/sns-post-checker/" },
                { label: "時間加算・逆算ツール", href: "/time-calculator/" },
            ]}
            title={title()}
            description={description()}
            preview={
                <section class="ba-card" aria-label="生成された日程調整テキスト">
                    <div class="ba-card-body ba-stack-4">
                        <label class="ba-field">
                            <span class="ba-label">日程調整メッセージ（そのまま編集可）</span>
                            <textarea
                                class="ba-textarea"
                                rows={10}
                                aria-label="生成されたメッセージ"
                                value={outputText()}
                                readonly
                            />
                        </label>
                        <div class="ba-flex ba-flex-wrap ba-items-center ba-justify-between ba-gap-2">
                            <button type="button" class="ba-btn ba-btn--sm ba-btn--primary" onClick={handleCopy}>
                                {copied() ? "コピーしました" : "メッセージをコピー"}
                            </button>
                            <SnsShareIconBar links={shareLinks()} />
                        </div>
                    </div>
                </section>
            }
            controls={
                <section class="ba-card" aria-label="候補日・文体設定">
                    <div class="ba-card-body ba-stack-4">
                        <div class="ba-stack-2">
                            <div class="ba-text-xs ba-font-bold">候補日をタップして選択</div>
                            <div class="ba-flex ba-flex-wrap ba-gap-1.5" role="group" aria-label="候補日選択">
                                <For each={dateOptions}>
                                    {(d) => (
                                        <button
                                            type="button"
                                            class={`ba-btn ba-btn--xs ${selectedDates().includes(d.dateStr) ? "ba-btn--primary" : "ba-btn--outline"}`}
                                            onClick={() => toggleDate(d.dateStr)}
                                        >
                                            {d.label}
                                        </button>
                                    )}
                                </For>
                            </div>
                        </div>

                        <div class="ba-stack-2">
                            <div class="ba-text-xs ba-font-bold">時間帯</div>
                            <div class="ba-flex ba-flex-wrap ba-gap-1.5" role="group" aria-label="時間帯選択">
                                <For each={TIME_RANGE_PRESETS}>
                                    {(tr) => (
                                        <button
                                            type="button"
                                            class={`ba-btn ba-btn--xs ${timePreset() === tr ? "ba-btn--primary" : "ba-btn--outline"}`}
                                            onClick={() => setTimePreset(tr)}
                                        >
                                            {tr}
                                        </button>
                                    )}
                                </For>
                            </div>
                        </div>

                        <div class="ba-stack-2">
                            <div class="ba-text-xs ba-font-bold">文体・用途</div>
                            <div class="ba-flex ba-flex-wrap ba-gap-1.5" role="group" aria-label="文体選択">
                                <button
                                    type="button"
                                    class={`ba-btn ba-btn--xs ${style() === "business" ? "ba-btn--primary" : "ba-btn--outline"}`}
                                    onClick={() => setStyle("business")}
                                >
                                    ビジネス敬語
                                </button>
                                <button
                                    type="button"
                                    class={`ba-btn ba-btn--xs ${style() === "casual" ? "ba-btn--primary" : "ba-btn--outline"}`}
                                    onClick={() => setStyle("casual")}
                                >
                                    カジュアル
                                </button>
                                <button
                                    type="button"
                                    class={`ba-btn ba-btn--xs ${style() === "stream" ? "ba-btn--primary" : "ba-btn--outline"}`}
                                    onClick={() => setStyle("stream")}
                                >
                                    配信・コラボ
                                </button>
                            </div>
                        </div>

                        <label class="ba-field">
                            <span class="ba-label">所要時間メモ（任意）</span>
                            <input
                                type="text"
                                class="ba-input"
                                aria-label="所要時間メモ"
                                value={durationNote()}
                                onInput={(e) => setDurationNote(e.currentTarget.value)}
                            />
                        </label>
                    </div>
                </section>
            }
        />
    );
}
