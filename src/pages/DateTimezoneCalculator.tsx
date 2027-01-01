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
    // North & Central America
    "M28 60 L30 50 L48 38 L64 40 L88 42 L140 36 L196 44 L172 60 L196 76 L204 56 L240 64 L248 76 L240 88 L226 90 L220 96 L212 100 L208 106 L209 110 L200 130 L195 124 L182 120 L166 128 L168 142 L180 138 L186 138 L184 148 L192 150 L204 164 L200 164 L190 160 L176 152 L160 146 L140 134 L130 118 L124 112 L115 104 L112 94 L114 84 L100 72 L88 64 L58 60 L36 70 Z",
    // Greenland
    "M272 60 L256 44 L224 26 L270 14 L320 18 L324 36 L288 50 Z",
    // Cuba & Hispaniola
    "M192 136 L202 134 L212 140 L204 140 Z",
    "M214 142 L223 143 L218 144 Z",
    // South America
    "M206 162 L212 158 L228 159 L240 162 L264 182 L290 192 L284 206 L274 226 L254 248 L244 250 L236 258 L228 274 L226 290 L214 286 L212 268 L217 246 L220 216 L206 204 L198 188 L202 176 Z",
    // Eurasia (Iberia, Europe, Scandinavia, Mediterranean, Arabia, India, SE Asia, China, Siberia)
    "M349 108 L341 102 L342 94 L354 93 L351 84 L360 81 L370 74 L377 66 L381 61 L370 59 L380 52 L398 41 L412 38 L428 42 L444 48 L480 42 L500 36 L568 26 L620 36 L680 40 L716 48 L684 66 L673.4 78 L662 61 L642 74 L624 94 L618 110 L612 106 L604 106 L596 102 L603 117.6 L588.4 135.4 L576.4 148 L570 162.8 L561 153 L567.6 177.4 L552 147 L536.6 136 L520.6 154 L515 163.8 L505.6 142 L494 130.4 L473 127 L460 122 L479 135 L446 154.8 L430 126 L425 120 L432 108 L422 106.4 L418 98 L407.4 104 L392 93 L385 89.2 L396.8 100 L392 104 L386 98 L378 91.2 L370.8 93.4 L364 97 L360 101 Z",
    // UK & Ireland & Iceland
    "M349 80 L352 70 L350 63 L356 65 L363.4 75 L362.6 77.6 Z",
    "M340 76 L342 71 L348 70 L348 76 Z",
    "M312 50 L332 48 L330 52 L314 52 Z",
    // Africa
    "M348.4 108.4 L380.4 106.4 L386.4 114.2 L420 117.6 L425 120 L434.4 140.8 L446 156.8 L462.4 156.2 L450.6 176 L439.4 188 L441 210 L422 240 L396.8 248.8 L389 226 L386.4 198 L378.8 179.2 L366.8 167.2 L352 169.4 L338 167 L325 150.6 L340.8 119.2 Z",
    // Madagascar
    "M458.6 204 L460 212 L454 230 L448 230 L448 216 Z",
    // Japan
    "M620 117 L622 112 L631 111 L639.6 108.8 L642 104 L642 98 L650 93.4 L644 89.2 L640 96 L634 106 L624 111 Z",
    // Taiwan, Philippines, Sumatra, Java, Borneo, New Guinea
    "M600.4 136 L603.8 130 L602 135 Z",
    "M600 152 L604 144 L612 166 L604 166 Z",
    "M550.6 169 L571 191.6 L564 188 Z",
    "M571 193 L589 197 L588 195 L572 192 Z",
    "M578 177 L594 167 L596 187 L582 186 Z",
    "M622 183 L642 185 L661 201 L646 197 L626 188 Z",
    // Australia & New Zealand
    "M588 224 L604 214 L621.6 204.8 L633.6 204.4 L632 210 L643 210 L645 201.4 L658 220 L667 236 L660 255 L649.6 256.8 L637 250 L622 244 L604 248 L590 248.6 Z",
    "M705.4 248.8 L717 255.4 L710 263 L693 272.4 L700 264 Z",
];

const MAP_MERIDIANS = [-150, -120, -90, -60, -30, 0, 30, 60, 90, 120, 150];
const MAP_PARALLELS = [60, 30, 0, -30, -60];

type DateToolMode = "diff" | "offset" | "timezone";

export default function DateTimezoneCalculator() {
    const { title, description } = usePageI18n("/date-timezone-calculator", {
        defaultTitle: "日数・タイムゾーン計算",
        defaultDescription:
            "2つの日付の日数差・〇日後/前の加減算・世界地図や任意都市でのタイムゾーン時差変換を行える無料ツールです。",
    });

    let containerRef: HTMLDivElement | undefined;
    let mapDialogRef: HTMLDialogElement | undefined;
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
    const [mapModalOpen, setMapModalOpen] = createSignal(false);
    const [mapZoomPercent, setMapZoomPercent] = createSignal(100);

    const openMapModal = () => {
        setMapZoomPercent(150);
        setMapModalOpen(true);
        if (mapDialogRef && typeof mapDialogRef.showModal === "function" && !mapDialogRef.open) {
            mapDialogRef.showModal();
        }
    };

    const closeMapModal = () => {
        setMapModalOpen(false);
        if (mapDialogRef?.open && typeof mapDialogRef.close === "function") {
            mapDialogRef.close();
        }
    };

    onSettled(() => {
        if (containerRef) playPageEntrance(containerRef, ".ba-card");
    });

    const diffResult = createMemo(() => calculateDateDiff(startDate(), endDate()));
    const offsetResult = createMemo(() => addDateOffset(startDate(), offsetAmount(), offsetUnit()));
    const timezoneList = createMemo(() => {
        if (mode() !== "timezone") return [];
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
        mode() !== "timezone" ? [] : searchTimezoneCities(citySearchQuery(), activeCityIds(), 60),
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

    const renderWorldMapSvg = (ariaLabel: string, widthStyle: string) => (
        <svg
            viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`}
            role="img"
            aria-label={ariaLabel}
            style={{
                width: widthStyle,
                height: "auto",
                display: "block",
                "border-radius": "var(--ba-radius-sm)",
                "background-color": "var(--ba-surface)",
            }}
        >
            {/* Parallels (Latitude lines) */}
            <For each={MAP_PARALLELS}>
                {(lat) => {
                    const y = ((90 - lat) / 180) * MAP_HEIGHT;
                    const isEq = lat === 0;
                    return (
                        <line
                            x1="0"
                            y1={y}
                            x2={MAP_WIDTH}
                            y2={y}
                            stroke={isEq ? "var(--ba-border-strong)" : "var(--ba-border)"}
                            stroke-width={isEq ? "1.1" : "0.7"}
                            stroke-dasharray={isEq ? "5 3" : "2 4"}
                        />
                    );
                }}
            </For>
            {/* Meridians (Longitude lines) */}
            <For each={MAP_MERIDIANS}>
                {(lon) => {
                    const x = ((lon + 180) / 360) * MAP_WIDTH;
                    const isPrime = lon === 0;
                    const label = lon === 0 ? "0°" : lon > 0 ? `${lon}°E` : `${Math.abs(lon)}°W`;
                    return (
                        <g>
                            <line
                                x1={x}
                                y1="0"
                                x2={x}
                                y2={MAP_HEIGHT}
                                stroke={isPrime ? "var(--ba-primary)" : "var(--ba-border)"}
                                stroke-width={isPrime ? "1.3" : "0.7"}
                                stroke-dasharray={isPrime ? "5 3" : "2 4"}
                            />
                            <text
                                x={x}
                                y={MAP_HEIGHT - 5}
                                text-anchor="middle"
                                font-size="9"
                                font-weight={isPrime ? "700" : "500"}
                                fill={isPrime ? "var(--ba-primary)" : "var(--ba-text-muted)"}
                            >
                                {label}
                            </text>
                        </g>
                    );
                }}
            </For>
            {/* Japan Standard Meridian (135°E) & Date Line (±180°) */}
            <line
                x1="630"
                y1="0"
                x2="630"
                y2={MAP_HEIGHT}
                stroke="var(--ba-primary)"
                stroke-width="1"
                stroke-dasharray="3 3"
                opacity="0.7"
            />
            <text x="630" y="11" text-anchor="middle" font-size="8.5" font-weight="700" fill="var(--ba-primary)">
                135°E
            </text>
            <line x1="2" y1="0" x2="2" y2={MAP_HEIGHT} stroke="var(--ba-border-strong)" stroke-width="1" stroke-dasharray="4 4" />
            <line x1="718" y1="0" x2="718" y2={MAP_HEIGHT} stroke="var(--ba-border-strong)" stroke-width="1" stroke-dasharray="4 4" />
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
                            onClick={(e) => {
                                e.stopPropagation();
                                setSelectedTzId(tz.id);
                            }}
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
    );

    return (
        <SimpleToolLayout
            containerRef={(el) => {
                containerRef = el;
            }}
            title={title()}
            description={description()}
            mobileOrder="controls-first"
            toolPath="/date-timezone-calculator"
            nextActions={[
                { label: "年号・西暦・年齢早見表", href: "/age-era-table/" },
                { label: "時間計算・〇〇分後／時間後", href: "/time-calculator/" },
                { label: "タイマー・ストップウォッチ", href: "/timer/" },
            ]}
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
                                        <div class="text-3xl font-black ba-mono">
                                            {res().totalDays} 日
                                        </div>
                                        <div class="ba-text-sm">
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
                                        <div class="ba-text-2xl font-black ba-mono">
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
                                        cursor: "zoom-in",
                                    }}
                                    onClick={openMapModal}
                                >
                                    <div
                                        style={{
                                            display: "flex",
                                            "align-items": "center",
                                            "justify-content": "space-between",
                                            "margin-bottom": "0.35rem",
                                            "padding-inline": "0.25rem",
                                        }}
                                    >
                                        <span class="ba-text-xs" style={{ color: "var(--ba-text-muted)" }}>
                                            地図タップで拡大 / ピン選択で時刻表示
                                        </span>
                                        <button
                                            type="button"
                                            class="ba-btn ba-btn--xs ba-btn--outline"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                openMapModal();
                                            }}
                                        >
                                            地図を拡大
                                        </button>
                                    </div>
                                    {renderWorldMapSvg("世界タイムゾーン地図", "100%")}
                                </div>

                                <dialog
                                    ref={mapDialogRef}
                                    aria-label="世界タイムゾーン地図の拡大表示"
                                    open={mapModalOpen()}
                                    onClose={() => setMapModalOpen(false)}
                                    onClick={(e) => {
                                        if (e.target === mapDialogRef) closeMapModal();
                                    }}
                                    style={{
                                        margin: "auto",
                                        width: "min(96vw, 1120px)",
                                        "max-width": "96vw",
                                        "border-radius": "var(--ba-radius)",
                                        border: "1px solid var(--ba-border-strong)",
                                        "background-color": "var(--ba-surface)",
                                        color: "var(--ba-text)",
                                        padding: "1rem",
                                    }}
                                >
                                    <div style={{ display: "flex", "flex-direction": "column", gap: "0.75rem" }}>
                                        <div
                                            style={{
                                                display: "flex",
                                                "align-items": "center",
                                                "justify-content": "space-between",
                                                "flex-wrap": "wrap",
                                                gap: "0.5rem",
                                            }}
                                        >
                                            <span class="ba-text-sm ba-font-bold">世界タイムゾーン地図</span>
                                            <div class="ba-flex ba-items-center ba-gap-1.5" role="group" aria-label="地図拡大倍率">
                                                {[100, 150, 200].map((pct) => (
                                                    <button
                                                        type="button"
                                                        class={`ba-btn ba-btn--xs ${mapZoomPercent() === pct ? "ba-btn--primary" : "ba-btn--outline"}`}
                                                        onClick={() => setMapZoomPercent(pct)}
                                                    >
                                                        {pct / 100}x
                                                    </button>
                                                ))}
                                                <button
                                                    type="button"
                                                    class="ba-btn ba-btn--xs ba-btn--outline"
                                                    onClick={closeMapModal}
                                                >
                                                    閉じる
                                                </button>
                                            </div>
                                        </div>
                                        <div
                                            style={{
                                                overflow: "auto",
                                                "max-height": "72vh",
                                                "border-radius": "var(--ba-radius-sm)",
                                                border: "1px solid var(--ba-border)",
                                            }}
                                        >
                                            {renderWorldMapSvg("拡大世界タイムゾーン地図", `${mapZoomPercent()}%`)}
                                        </div>
                                        <Show when={selectedTimezone()}>
                                            {(sel) => (
                                                <div
                                                    style={{
                                                        padding: "0.6rem 0.8rem",
                                                        "border-radius": "var(--ba-radius-sm)",
                                                        "background-color": "var(--ba-surface-2)",
                                                        border: "1px solid var(--ba-primary)",
                                                        display: "flex",
                                                        "align-items": "center",
                                                        "justify-content": "space-between",
                                                        gap: "0.5rem",
                                                    }}
                                                >
                                                    <span class="ba-text-xs ba-font-bold">{sel().label} ({sel().offsetLabel})</span>
                                                    <span class="ba-mono ba-text-xs font-black">{sel().formatted}</span>
                                                </div>
                                            )}
                                        </Show>
                                    </div>
                                </dialog>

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
                                                <div class="ba-text-xs ba-font-bold">{sel().label}</div>
                                                <div class="ba-text-xs" style={{ color: "var(--ba-text-muted)" }}>
                                                    {sel().id} ({sel().offsetLabel})
                                                </div>
                                            </div>
                                            <div class="ba-mono ba-text-sm font-black">{sel().formatted}</div>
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
                                                    class="ba-text-left flex-1 ba-min-w-0"
                                                    style={{
                                                        background: "transparent",
                                                        border: "none",
                                                        padding: 0,
                                                        cursor: "pointer",
                                                        color: "inherit",
                                                    }}
                                                    onClick={() => setSelectedTzId(tz.id)}
                                                >
                                                    <span class="ba-text-xs ba-font-semibold">{tz.label}</span>
                                                </button>
                                                <span class="ba-mono ba-text-xs ba-font-bold">{tz.formatted}</span>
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
                        <div class="ba-tabs ba-w-full" role="group" aria-label="計算モード" style={{ display: "flex" }}>
                            <button
                                type="button"
                                class={`ba-tab ba-flex-1 ${mode() === "diff" ? "is-active" : ""}`}
                                onClick={() => setMode("diff")}
                            >
                                日数差
                            </button>
                            <button
                                type="button"
                                class={`ba-tab ba-flex-1 ${mode() === "offset" ? "is-active" : ""}`}
                                onClick={() => setMode("offset")}
                            >
                                〇日後/前
                            </button>
                            <button
                                type="button"
                                class={`ba-tab ba-flex-1 ${mode() === "timezone" ? "is-active" : ""}`}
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
                                    class="ba-input ba-mono"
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
                                    <span>任意都市を追加（検索＋プルダウン）</span>
                                </label>
                                <input
                                    id="tz-city-search"
                                    type="search"
                                    class="ba-input"
                                    placeholder="都市名や地域で絞り込み（例: バンコク, Nairobi, Berlin）"
                                    value={citySearchQuery()}
                                    onInput={(e) => setCitySearchQuery(e.currentTarget.value)}
                                />
                                <select
                                    id="tz-city-select"
                                    aria-label="追加する都市を選択"
                                    class="ba-select ba-mt-2"
                                    value=""
                                    onChange={(e) => {
                                        const val = e.currentTarget.value;
                                        if (val) {
                                            addCity(val);
                                            e.currentTarget.value = "";
                                        }
                                    }}
                                >
                                    <option value="">
                                        {`-- 都市を選択して追加（${citySearchCandidates().length}件）--`}
                                    </option>
                                    <For each={citySearchCandidates()}>
                                        {(city) => (
                                            <option value={city.id}>
                                                {`${city.label} [${city.id}]`}
                                            </option>
                                        )}
                                    </For>
                                </select>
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
