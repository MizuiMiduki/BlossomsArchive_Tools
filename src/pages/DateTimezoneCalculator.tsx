import { For, Show, createMemo, createSignal, onSettled } from "solid-js";
import { SimpleToolLayout } from "../components/SimpleToolLayout";
import { usePageI18n } from "../i18n/index";
import { playPageEntrance } from "../utils/animations";
import {
    addDateOffset,
    calculateDateDiff,
    convertEpochToTimezones,
    formatIsoDateUTC,
} from "../utils/dateTimezoneCalculator";

type DateToolMode = "diff" | "offset" | "timezone";

export default function DateTimezoneCalculator() {
    const { title, description } = usePageI18n("/date-timezone-calculator", {
        defaultTitle: "日数・タイムゾーン計算",
        defaultDescription:
            "2つの日付の日数差・何週間後かの計算・前後日数の加算減算・東京/UTC/米国/欧州など世界のタイムゾーン時差変換をシンプルに計算できる無料ツールです。",
    });

    let containerRef: HTMLDivElement | undefined;
    const todayIso = formatIsoDateUTC(new Date());

    const [mode, setMode] = createSignal<DateToolMode>("diff");
    const [startDate, setStartDate] = createSignal(todayIso);
    const [endDate, setEndDate] = createSignal(
        addDateOffset(todayIso, 30, "days")?.iso || todayIso,
    );
    const [offsetAmount, setOffsetAmount] = createSignal(30);
    const [offsetUnit, setOffsetUnit] = createSignal<"days" | "weeks" | "months" | "years">("days");
    const [dateTimeLocal, setDateTimeLocal] = createSignal(() => {
        const now = new Date();
        const pad = (n: number) => String(n).padStart(2, "0");
        return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}T${pad(now.getHours())}:${pad(now.getMinutes())}`;
    });

    onSettled(() => {
        if (containerRef) playPageEntrance(containerRef, ".ba-card");
    });

    const diffResult = createMemo(() => calculateDateDiff(startDate(), endDate()));
    const offsetResult = createMemo(() => addDateOffset(startDate(), offsetAmount(), offsetUnit()));
    const timezoneList = createMemo(() => {
        const parsed = Date.parse(dateTimeLocal());
        return convertEpochToTimezones(Number.isFinite(parsed) ? parsed : Date.now());
    });

    return (
        <SimpleToolLayout
            containerRef={(el) => {
                containerRef = el;
            }}
            title={title()}
            description={description()}
            preview={
                <section class="ba-card" aria-label="計算結果">
                    <div class="ba-card-body" style={{ display: "flex", "flex-direction": "column", gap: "0.9rem" }}>
                        <h2 class="ba-text-base ba-font-semibold">計算結果</h2>

                        <Show when={mode() === "diff"}>
                            <Show
                                when={diffResult()}
                                fallback={<p class="ba-text-sm">有効な日付を入力してください。</p>}
                            >
                                {(res) => (
                                    <div
                                        style={{
                                            padding: "1.25rem",
                                            "border-radius": "var(--ba-radius)",
                                            "background-color": "var(--ba-surface-2)",
                                            border: "1px solid var(--ba-border)",
                                            display: "flex",
                                            "flex-direction": "column",
                                            gap: "0.5rem",
                                        }}
                                    >
                                        <div class="text-3xl font-black font-mono">
                                            {res().totalDays} 日
                                        </div>
                                        <div class="text-sm">
                                            {res().weeks} 週間 ＋ {res().remainingDays} 日（{res().hours.toLocaleString()} 時間）
                                        </div>
                                    </div>
                                )}
                            </Show>
                        </Show>

                        <Show when={mode() === "offset"}>
                            <Show
                                when={offsetResult()}
                                fallback={<p class="ba-text-sm">有効な日付を入力してください。</p>}
                            >
                                {(res) => (
                                    <div
                                        style={{
                                            padding: "1.25rem",
                                            "border-radius": "var(--ba-radius)",
                                            "background-color": "var(--ba-surface-2)",
                                            border: "1px solid var(--ba-border)",
                                        }}
                                    >
                                        <div class="text-2xl font-black font-mono">
                                            {res().iso} ({res().weekday})
                                        </div>
                                    </div>
                                )}
                            </Show>
                        </Show>

                        <Show when={mode() === "timezone"}>
                            <div style={{ display: "flex", "flex-direction": "column", gap: "0.5rem" }}>
                                <For each={timezoneList()}>
                                    {(tz) => (
                                        <div
                                            style={{
                                                display: "flex",
                                                "align-items": "center",
                                                "justify-content": "space-between",
                                                gap: "0.5rem",
                                                padding: "0.55rem 0.75rem",
                                                "border-radius": "var(--ba-radius-sm)",
                                                "background-color": "var(--ba-surface-2)",
                                                border: "1px solid var(--ba-border)",
                                            }}
                                        >
                                            <span class="text-xs font-semibold">{tz.label}</span>
                                            <span class="font-mono text-xs font-bold">{tz.formatted}</span>
                                        </div>
                                    )}
                                </For>
                            </div>
                        </Show>
                    </div>
                </section>
            }
            controls={
                <section class="ba-card" aria-label="入力設定">
                    <div class="ba-card-body" style={{ display: "flex", "flex-direction": "column", gap: "1.1rem" }}>
                        <div class="ba-tabs w-full" role="group" aria-label="計算モード">
                            <button
                                type="button"
                                class={`ba-tab flex-1 ${mode() === "diff" ? "is-active" : ""}`}
                                onClick={() => setMode("diff")}
                            >
                                日数差
                            </button>
                            <button
                                type="button"
                                class={`ba-tab flex-1 ${mode() === "offset" ? "is-active" : ""}`}
                                onClick={() => setMode("offset")}
                            >
                                〇日後/前
                            </button>
                            <button
                                type="button"
                                class={`ba-tab flex-1 ${mode() === "timezone" ? "is-active" : ""}`}
                                onClick={() => setMode("timezone")}
                            >
                                時差変換
                            </button>
                        </div>

                        <Show when={mode() === "diff"}>
                            <div class="ba-field">
                                <label class="ba-label" for="date-start-input">
                                    <span>開始日</span>
                                </label>
                                <input
                                    id="date-start-input"
                                    type="date"
                                    class="ba-input"
                                    value={startDate()}
                                    onInput={(e) => setStartDate(e.currentTarget.value)}
                                />
                            </div>
                            <div class="ba-field">
                                <label class="ba-label" for="date-end-input">
                                    <span>終了日</span>
                                </label>
                                <input
                                    id="date-end-input"
                                    type="date"
                                    class="ba-input"
                                    value={endDate()}
                                    onInput={(e) => setEndDate(e.currentTarget.value)}
                                />
                            </div>
                        </Show>

                        <Show when={mode() === "offset"}>
                            <div class="ba-field">
                                <label class="ba-label" for="date-base-input">
                                    <span>基準日</span>
                                </label>
                                <input
                                    id="date-base-input"
                                    type="date"
                                    class="ba-input"
                                    value={startDate()}
                                    onInput={(e) => setStartDate(e.currentTarget.value)}
                                />
                            </div>
                            <div class="ba-field">
                                <label class="ba-label" for="date-offset-amount">
                                    <span>加算/減算する数（マイナスで過去）</span>
                                </label>
                                <input
                                    id="date-offset-amount"
                                    type="number"
                                    class="ba-input font-mono"
                                    value={offsetAmount()}
                                    onInput={(e) => {
                                        const v = Number(e.currentTarget.value);
                                        setOffsetAmount(Number.isFinite(v) ? v : 0);
                                    }}
                                />
                            </div>
                            <div class="ba-flex ba-flex-wrap ba-gap-1.5" role="group" aria-label="期間の単位">
                                {(
                                    [
                                        { id: "days", label: "日" },
                                        { id: "weeks", label: "週間" },
                                        { id: "months", label: "ヶ月" },
                                        { id: "years", label: "年" },
                                    ] as const
                                ).map((u) => (
                                    <button
                                        type="button"
                                        class={`ba-btn ba-btn--sm ${offsetUnit() === u.id ? "ba-btn--primary" : "ba-btn--outline"}`}
                                        onClick={() => setOffsetUnit(u.id)}
                                    >
                                        {u.label}
                                    </button>
                                ))}
                            </div>
                        </Show>

                        <Show when={mode() === "timezone"}>
                            <div class="ba-field">
                                <label class="ba-label" for="tz-datetime-input">
                                    <span>基準日時（ローカル時刻）</span>
                                </label>
                                <input
                                    id="tz-datetime-input"
                                    type="datetime-local"
                                    class="ba-input"
                                    value={dateTimeLocal()}
                                    onInput={(e) => setDateTimeLocal(e.currentTarget.value)}
                                />
                            </div>
                        </Show>
                    </div>
                </section>
            }
        />
    );
}
