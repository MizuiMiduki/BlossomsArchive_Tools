import { For, Show, createMemo, createSignal, onSettled } from "solid-js";
import { SimpleToolLayout } from "../components/SimpleToolLayout";
import { usePageI18n } from "../i18n/index";
import { playPageEntrance } from "../utils/animations";
import {
    MAP_HEIGHT,
    MAP_WIDTH,
    WORLD_TIMEZONES,
    addDateOffset,
    calculateDateDiff,
    convertEpochToTimezones,
    formatIsoDateUTC,
    searchTimezoneCities,
} from "../utils/dateTimezoneCalculator";

const WORLD_CONTINENT_PATHS = [
    // North America
    "M30 50 L140 40 L240 70 L210 100 L198 128 L166 130 L180 148 L202 162 L150 140 L124 112 L110 84 L80 60 Z",
    // South America
    "M208 160 L236 160 L290 192 L274 226 L226 288 L214 270 L198 190 Z",
    // Europe
    "M342 106 L356 84 L370 60 L416 40 L470 50 L436 90 L406 104 L390 104 L350 108 Z",
    // UK
    "M348 80 L356 64 L362 76 Z",
    // Africa
    "M342 112 L380 108 L424 118 L462 156 L440 200 L400 248 L388 224 L376 172 L326 150 Z",
    // Asia
    "M430 108 L460 96 L470 50 L570 30 L710 48 L684 68 L616 104 L602 118 L568 176 L514 164 L476 136 Z",
    // Japan
    "M620 116 L638 108 L648 92 L640 98 L624 112 Z",
    // Australia
    "M588 224 L620 204 L644 202 L666 234 L656 256 L620 244 L590 248 Z",
    // New Zealand
    "M708 252 L716 256 L696 272 L702 262 Z",
];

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
    const [activeCityIds, setActiveCityIds] = createSignal<string[]>(
        WORLD_TIMEZONES.map((z) => z.id),
    );
    const [selectedTzId, setSelectedTzId] = createSignal<string>("Asia/Tokyo");
    const [citySearchQuery, setCitySearchQuery] = createSignal("");

    onSettled(() => {
        if (containerRef) playPageEntrance(containerRef, ".ba-card");
    });

    const diffResult = createMemo(() => calculateDateDiff(startDate(), endDate()));
    const offsetResult = createMemo(() => addDateOffset(startDate(), offsetAmount(), offsetUnit()));
    const timezoneList = createMemo(() => {
        const parsed = Date.parse(dateTimeLocal());
        return convertEpochToTimezones(
            Number.isFinite(parsed) ? parsed : Date.now(),
            activeCityIds().map((id) => ({ id })),
        );
    });
    const selectedTimezone = createMemo(
        () => timezoneList().find((t) => t.id === selectedTzId()) ?? timezoneList()[0] ?? null,
    );
    const citySearchCandidates = createMemo(() =>
        searchTimezoneCities(citySearchQuery(), activeCityIds(), 8),
    );

    const addCity = (id: string) => {
        if (!activeCityIds().includes(id)) {
            setActiveCityIds((prev) => [...prev, id]);
        }
        setSelectedTzId(id);
    };

    const removeCity = (id: string) => {
        if (activeCityIds().length <= 1) return;
        setActiveCityIds((prev) => prev.filter((x) => x !== id));
        if (selectedTzId() === id) {
            const next = activeCityIds().find((x) => x !== id);
            if (next) setSelectedTzId(next);
        }
    };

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
                            <div
                                style={{
                                    display: "flex",
                                    "flex-direction": "column",
                                    gap: "0.75rem",
                                }}
                            >
                                <div
                                    style={{
                                        "border-radius": "var(--ba-radius)",
                                        "background-color": "var(--ba-surface-2)",
                                        border: "1px solid var(--ba-border)",
                                        padding: "0.5rem",
                                        overflow: "hidden",
                                    }}
                                >
                                    <svg
                                        viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`}
                                        role="img"
                                        aria-label="世界タイムゾーン地図"
                                        style={{
                                            width: "100%",
                                            height: "auto",
                                            display: "block",
                                            "border-radius": "var(--ba-radius-sm)",
                                            "background-color": "var(--ba-surface)",
                                        }}
                                    >
                                        <line x1="0" y1="180" x2="720" y2="180" stroke="var(--ba-border)" stroke-width="1" stroke-dasharray="4 4" />
                                        <line x1="360" y1="0" x2="360" y2="360" stroke="var(--ba-border)" stroke-width="1" stroke-dasharray="4 4" />
                                        <For each={WORLD_CONTINENT_PATHS}>
                                            {(d) => (
                                                <path
                                                    d={d}
                                                    fill="var(--ba-surface-3)"
                                                    stroke="var(--ba-border-strong)"
                                                    stroke-width="1.2"
                                                />
                                            )}
                                        </For>
                                        <For each={timezoneList()}>
                                            {(tz) => {
                                                const isSelected = () => selectedTimezone()?.id === tz.id;
                                                return (
                                                    <g
                                                        style={{ cursor: "pointer" }}
                                                        onClick={() => setSelectedTzId(tz.id)}
                                                    >
                                                        <circle
                                                            cx={tz.mapX}
                                                            cy={tz.mapY}
                                                            r={isSelected() ? 8 : 5}
                                                            fill={isSelected() ? "var(--ba-primary)" : "var(--ba-text)"}
                                                            stroke="var(--ba-surface)"
                                                            stroke-width="2"
                                                        />
                                                        <text
                                                            x={tz.mapX}
                                                            y={Math.max(16, tz.mapY - 10)}
                                                            text-anchor="middle"
                                                            font-size="11"
                                                            font-weight="700"
                                                            fill="var(--ba-text)"
                                                        >
                                                            {tz.shortTime}
                                                        </text>
                                                    </g>
                                                );
                                            }}
                                        </For>
                                    </svg>
                                </div>

                                <Show when={selectedTimezone()}>
                                    {(sel) => (
                                        <div
                                            style={{
                                                padding: "0.75rem 0.9rem",
                                                "border-radius": "var(--ba-radius-sm)",
                                                "background-color": "var(--ba-surface-2)",
                                                border: "1px solid var(--ba-primary)",
                                                display: "flex",
                                                "align-items": "center",
                                                "justify-content": "space-between",
                                                gap: "0.5rem",
                                            }}
                                        >
                                            <div>
                                                <div class="text-xs font-bold">{sel().label}</div>
                                                <div class="text-xs" style={{ color: "var(--ba-text-muted)" }}>
                                                    {sel().id} ({sel().offsetLabel})
                                                </div>
                                            </div>
                                            <div class="font-mono text-sm font-black">{sel().formatted}</div>
                                        </div>
                                    )}
                                </Show>

                                <div style={{ display: "flex", "flex-direction": "column", gap: "0.45rem" }}>
                                    <For each={timezoneList()}>
                                        {(tz) => (
                                            <div
                                                style={{
                                                    display: "flex",
                                                    "align-items": "center",
                                                    "justify-content": "space-between",
                                                    gap: "0.5rem",
                                                    padding: "0.5rem 0.7rem",
                                                    "border-radius": "var(--ba-radius-sm)",
                                                    "background-color": "var(--ba-surface-2)",
                                                    border:
                                                        selectedTimezone()?.id === tz.id
                                                            ? "1px solid var(--ba-primary)"
                                                            : "1px solid var(--ba-border)",
                                                }}
                                            >
                                                <button
                                                    type="button"
                                                    class="text-left flex-1 min-w-0"
                                                    style={{
                                                        background: "transparent",
                                                        border: "none",
                                                        padding: 0,
                                                        cursor: "pointer",
                                                        color: "inherit",
                                                    }}
                                                    onClick={() => setSelectedTzId(tz.id)}
                                                >
                                                    <span class="text-xs font-semibold">{tz.label}</span>
                                                </button>
                                                <span class="font-mono text-xs font-bold">{tz.formatted}</span>
                                                <Show when={timezoneList().length > 1}>
                                                    <button
                                                        type="button"
                                                        class="ba-btn ba-btn--xs ba-btn--outline"
                                                        aria-label={`${tz.label}を削除`}
                                                        onClick={() => removeCity(tz.id)}
                                                    >
                                                        ×
                                                    </button>
                                                </Show>
                                            </div>
                                        )}
                                    </For>
                                </div>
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

                            <div class="ba-field">
                                <label class="ba-label" for="tz-city-search">
                                    <span>任意都市を追加（都市名 / IANAタイムゾーン）</span>
                                </label>
                                <input
                                    id="tz-city-search"
                                    type="search"
                                    class="ba-input"
                                    placeholder="例: バンコク, Berlin, Dubai, Honolulu"
                                    value={citySearchQuery()}
                                    onInput={(e) => setCitySearchQuery(e.currentTarget.value)}
                                />
                                <div class="ba-flex ba-flex-wrap ba-gap-1.5 mt-2" role="group" aria-label="追加可能な都市候補">
                                    <For each={citySearchCandidates()}>
                                        {(city) => (
                                            <button
                                                type="button"
                                                class="ba-btn ba-btn--xs ba-btn--outline"
                                                onClick={() => addCity(city.id)}
                                            >
                                                + {city.label}
                                            </button>
                                        )}
                                    </For>
                                </div>
                            </div>

                            <div>
                                <button
                                    type="button"
                                    class="ba-btn ba-btn--xs ba-btn--outline"
                                    onClick={() => {
                                        setActiveCityIds(WORLD_TIMEZONES.map((z) => z.id));
                                        setSelectedTzId("Asia/Tokyo");
                                    }}
                                >
                                    初期都市リストに戻す
                                </button>
                            </div>
                        </Show>
                    </div>
                </section>
            }
        />
    );
}
