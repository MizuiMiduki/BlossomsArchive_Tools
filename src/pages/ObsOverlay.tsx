import { createSignal, createMemo, onSettled, For, Show } from "solid-js";
import AdSense from "../components/AdSense";
import BudouX from "../components/BudouX";
import ToolIcon from "../components/ToolIcon";
import { playPageEntrance } from "../utils/animations";
import { usePageI18n } from "../i18n/index";
import { clampFinite } from "../utils/snsCardCanvas";
import {
    type ObsOverlayConfig,
    type ObsWidgetItemId,
    type ObsWidgetMode,
    type ObsFontFamilyId,
    ALL_OBS_WIDGETS,
    DEFAULT_OBS_CONFIG,
    OBS_FONT_OPTIONS,
    parseObsOverlayParams,
    buildObsOverlayUrl,
    formatClockStrings,
    formatCountdownMMSS,
    buildOverlayPanelStyle,
} from "../utils/obsOverlay";

export default function ObsOverlay() {
    const { title: pageTitle, description } = usePageI18n("/obs-overlay", {
        defaultTitle: "OBS配信用時計・タイマー・枠",
        defaultDescription:
            "色・フォント・透過度をURLパラメータで自由にカスタマイズし、そのままOBS Studioのブラウザソースに貼って使えるサーバー不要の配信用時計・カウントダウン・コメント枠ツールです。",
    });

    let containerRef: HTMLDivElement | undefined;

    const initialConfig =
        typeof window !== "undefined"
            ? parseObsOverlayParams(window.location.search)
            : DEFAULT_OBS_CONFIG;

    const [config, setConfig] = createSignal<ObsOverlayConfig>(initialConfig);
    const [nowDate, setNowDate] = createSignal<Date>(new Date());
    const [remainingSeconds, setRemainingSeconds] = createSignal<number>(
        initialConfig.timerMinutes * 60,
    );
    const [timerRunning, setTimerRunning] = createSignal<boolean>(initialConfig.obsMode);
    const [previewBackdrop, setPreviewBackdrop] = createSignal<"dark" | "chroma" | "light">("dark");
    const [statusMessage, setStatusMessage] = createSignal<string>("");

    onSettled(() => {
        if (containerRef && !config().obsMode) {
            playPageEntrance(containerRef, ".ba-card");
        }
        const timerId = window.setInterval(() => {
            setNowDate(new Date());
            if (timerRunning()) {
                setRemainingSeconds((prev) => (prev > 0 ? prev - 1 : 0));
            }
        }, 1000);

        return () => {
            window.clearInterval(timerId);
        };
    });

    const updateConfig = <K extends keyof ObsOverlayConfig>(
        key: K,
        value: ObsOverlayConfig[K],
    ) => {
        setConfig((prev) => {
            const next = { ...prev, [key]: value };
            if (key === "mode") {
                next.widgets =
                    value === "all"
                        ? [...ALL_OBS_WIDGETS]
                        : [value as ObsWidgetItemId];
            }
            if (key === "widgets" && Array.isArray(value)) {
                next.mode = value.length === 1 ? value[0] : "all";
            }
            return next;
        });
        if (key === "timerMinutes" && typeof value === "number") {
            setRemainingSeconds(Math.round(value) * 60);
        }
    };

    const toggleWidgetVisible = (id: ObsWidgetItemId) => {
        const cur = config().widgets;
        const next = cur.includes(id)
            ? cur.filter((w) => w !== id)
            : [...cur, id];
        updateConfig("widgets", next);
    };

    const moveWidgetOrder = (id: ObsWidgetItemId, dir: -1 | 1) => {
        const cur = [...config().widgets];
        const idx = cur.indexOf(id);
        if (idx === -1) return;
        const targetIdx = idx + dir;
        if (targetIdx < 0 || targetIdx >= cur.length) return;
        [cur[idx], cur[targetIdx]] = [cur[targetIdx], cur[idx]];
        updateConfig("widgets", cur);
    };

    const WIDGET_LABELS: Record<ObsWidgetItemId, string> = {
        clock: "デジタル時計",
        timer: "カウントダウンタイマー",
        comment: "配信コメント枠",
    };

    const obsBrowserUrl = createMemo(() => {
        const base =
            typeof window !== "undefined"
                ? `${window.location.origin}${window.location.pathname}`
                : "https://tools.blossomsarchive.com/obs-overlay";
        return buildObsOverlayUrl(base, config(), true);
    });

    const clockStrings = createMemo(() =>
        formatClockStrings(nowDate(), config().showSeconds),
    );

    const panelStyle = createMemo(() => buildOverlayPanelStyle(config()));

    const handleCopyObsUrl = async () => {
        try {
            if (navigator.clipboard?.writeText) {
                await navigator.clipboard.writeText(obsBrowserUrl());
                setStatusMessage("OBSブラウザソース用URLをコピーしました。");
            } else {
                setStatusMessage("クリップボードコピーに非対応の環境です。");
            }
        } catch {
            setStatusMessage("コピーに失敗しました。");
        }
    };

    const renderSingleWidget = (id: ObsWidgetItemId) => {
        const cfg = config();
        if (id === "clock") {
            return (
                <div style={{ ...panelStyle(), padding: "1rem 1.35rem" }}>
                    <Show when={cfg.showDate}>
                        <div
                            style={{
                                "font-size": "0.95rem",
                                "font-weight": "700",
                                color: cfg.accentColor,
                                "margin-bottom": "0.15rem",
                            }}
                        >
                            {clockStrings().dateLabel}
                        </div>
                    </Show>
                    <div
                        style={{
                            "font-size": "2.5rem",
                            "font-weight": "900",
                            "line-height": "1.1",
                            "letter-spacing": "0.04em",
                        }}
                    >
                        {clockStrings().timeLabel}
                    </div>
                </div>
            );
        }
        if (id === "timer") {
            return (
                <div style={{ ...panelStyle(), padding: "1rem 1.35rem" }}>
                    <div
                        style={{
                            "font-size": "0.85rem",
                            "font-weight": "700",
                            color: cfg.accentColor,
                            "margin-bottom": "0.2rem",
                        }}
                    >
                        COUNTDOWN
                    </div>
                    <Show
                        when={remainingSeconds() > 0}
                        fallback={
                            <div style={{ "font-size": "1.6rem", "font-weight": "800" }}>
                                {cfg.timerEndText}
                            </div>
                        }
                    >
                        <div
                            style={{
                                "font-size": "2.4rem",
                                "font-weight": "900",
                                "line-height": "1.1",
                            }}
                        >
                            {formatCountdownMMSS(remainingSeconds())}
                        </div>
                    </Show>
                </div>
            );
        }
        return (
            <div
                style={{
                    ...panelStyle(),
                    padding: "1rem 1.25rem",
                    "min-height": "180px",
                    display: "flex",
                    "flex-direction": "column",
                    "justify-content": "space-between",
                }}
            >
                <div
                    style={{
                        "font-size": "0.9rem",
                        "font-weight": "800",
                        color: cfg.accentColor,
                        "border-bottom": `1px solid ${cfg.accentColor}`,
                        "padding-bottom": "0.4rem",
                    }}
                >
                    {cfg.commentTitle || "COMMENT"}
                </div>
                <div
                    style={{
                        "font-size": "0.9rem",
                        opacity: 0.78,
                        "padding-top": "0.75rem",
                    }}
                >
                    {cfg.obsMode
                        ? "ここに配信コメント・チャットを重ねて配置してください"
                        : "サンプル表示: こんにちは！配信楽しみにしていました！"}
                </div>
            </div>
        );
    };

    const renderWidgets = () => (
        <div class="ba-stack-4" style={{ width: "100%" }}>
            <For each={config().widgets}>
                {(widgetId) => renderSingleWidget(widgetId)}
            </For>
        </div>
    );

    return (
        <Show
            when={!config().obsMode}
            fallback={
                <div
                    style={{
                        position: "fixed",
                        inset: "0",
                        "z-index": "9999",
                        background: "transparent",
                        padding: "1.5rem",
                        display: "flex",
                        "flex-direction": "column",
                        "align-items": "flex-start",
                        "justify-content": "flex-start",
                    }}
                >
                    <h1 class="ba-sr-only">{pageTitle()}</h1>
                    <div style={{ "max-width": "460px", width: "100%" }}>{renderWidgets()}</div>
                </div>
            }
        >
            <div ref={containerRef} class="ba-container ba-stack-6">
                <header class="ba-card ba-stack-2">
                    <div class="ba-flex ba-items-center ba-gap-3">
                        <div class="ba-icon-box ba-icon-box--primary">
                            <ToolIcon name="monitor" class="ba-icon-md" />
                        </div>
                        <div>
                            <h1 class="ba-title-xl">{pageTitle()}</h1>
                            <p class="ba-text-muted ba-text-sm">
                                <BudouX text={description()} />
                            </p>
                        </div>
                    </div>
                </header>

                <div class="ba-grid ba-grid--cols-1 ba-grid--lg-12 ba-gap-6">
                    {/* 設定パネル */}
                    <section class="ba-card ba-lg-col-span-6 ba-stack-4">
                        <h2 class="ba-title-md">1. オーバーレイ設定（URLに自動反映）</h2>

                        <div class="ba-stack-2">
                            <span class="ba-label">表示ウィジェット</span>
                            <div class="ba-flex ba-flex-wrap ba-gap-2">
                                <For
                                    each={[
                                        { id: "all", label: "すべて表示" },
                                        { id: "clock", label: "時計のみ" },
                                        { id: "timer", label: "タイマーのみ" },
                                        { id: "comment", label: "コメント枠のみ" },
                                    ] as const}
                                >
                                    {(m) => (
                                        <button
                                            type="button"
                                            class={`ba-btn ba-btn--sm ${
                                                config().mode === m.id
                                                    ? "ba-btn--primary"
                                                    : "ba-btn--outline"
                                            }`}
                                            onClick={() => updateConfig("mode", m.id as ObsWidgetMode)}
                                            aria-pressed={config().mode === m.id ? "true" : "false"}
                                        >
                                            {m.label}
                                        </button>
                                    )}
                                </For>
                            </div>

                            <div class="ba-stack-2" style={{ "padding-top": "0.35rem" }}>
                                <span class="ba-label">表示内容・並び順（自由選択）</span>
                                <div class="ba-stack-2">
                                    <For each={config().widgets}>
                                        {(wid, idx) => (
                                            <div
                                                class="ba-flex ba-items-center ba-justify-between ba-gap-2"
                                                style={{
                                                    padding: "0.45rem 0.65rem",
                                                    "border-radius": "0.5rem",
                                                    background: "var(--ba-surface-2)",
                                                    border: "1px solid var(--ba-border)",
                                                }}
                                            >
                                                <label class="ba-flex ba-items-center ba-gap-2 ba-text-xs ba-font-semibold">
                                                    <input
                                                        type="checkbox"
                                                        class="ba-checkbox ba-checkbox--sm"
                                                        checked={true}
                                                        onChange={() => toggleWidgetVisible(wid)}
                                                    />
                                                    <span>
                                                        {idx() + 1}. {WIDGET_LABELS[wid]}
                                                    </span>
                                                </label>
                                                <div class="ba-flex ba-gap-1">
                                                    <button
                                                        type="button"
                                                        class="ba-btn ba-btn--xs ba-btn--outline"
                                                        disabled={idx() === 0}
                                                        onClick={() => moveWidgetOrder(wid, -1)}
                                                        aria-label={`${WIDGET_LABELS[wid]}を上へ`}
                                                    >
                                                        ↑
                                                    </button>
                                                    <button
                                                        type="button"
                                                        class="ba-btn ba-btn--xs ba-btn--outline"
                                                        disabled={idx() === config().widgets.length - 1}
                                                        onClick={() => moveWidgetOrder(wid, 1)}
                                                        aria-label={`${WIDGET_LABELS[wid]}を下へ`}
                                                    >
                                                        ↓
                                                    </button>
                                                </div>
                                            </div>
                                        )}
                                    </For>
                                    <For each={ALL_OBS_WIDGETS.filter((w) => !config().widgets.includes(w))}>
                                        {(wid) => (
                                            <label
                                                class="ba-flex ba-items-center ba-gap-2 ba-text-xs ba-text-muted"
                                                style={{ padding: "0.35rem 0.65rem" }}
                                            >
                                                <input
                                                    type="checkbox"
                                                    class="ba-checkbox ba-checkbox--sm"
                                                    checked={false}
                                                    onChange={() => toggleWidgetVisible(wid)}
                                                />
                                                <span>{WIDGET_LABELS[wid]}（非表示）</span>
                                            </label>
                                        )}
                                    </For>
                                </div>
                            </div>
                        </div>

                        <div class="ba-grid ba-grid--cols-1 ba-grid--sm-2 ba-gap-3">
                            <label class="ba-field">
                                <span class="ba-label">フォント</span>
                                <select
                                    class="ba-select ba-select--sm"
                                    value={config().font}
                                    onChange={(e) =>
                                        updateConfig("font", e.currentTarget.value as ObsFontFamilyId)
                                    }
                                    aria-label="フォント選択"
                                >
                                    <For each={OBS_FONT_OPTIONS}>
                                        {(f) => <option value={f.id}>{f.label}</option>}
                                    </For>
                                </select>
                            </label>

                            <label class="ba-field">
                                <span class="ba-label">
                                    背景不透明度 ({config().bgAlphaPercent}%)
                                </span>
                                <input
                                    type="range"
                                    min="0"
                                    max="100"
                                    step="5"
                                    class="ba-range"
                                    value={config().bgAlphaPercent}
                                    onInput={(e) =>
                                        updateConfig(
                                            "bgAlphaPercent",
                                            clampFinite(
                                                Number.parseFloat(e.currentTarget.value),
                                                0,
                                                100,
                                                80,
                                            ),
                                        )
                                    }
                                    aria-label="背景不透明度"
                                />
                            </label>
                        </div>

                        <div class="ba-grid ba-grid--cols-3 ba-gap-3">
                            <label class="ba-field">
                                <span class="ba-label">枠・アクセント色</span>
                                <input
                                    type="color"
                                    class="ba-input"
                                    style={{ height: "2.4rem", padding: "0.2rem" }}
                                    value={config().accentColor}
                                    onInput={(e) =>
                                        updateConfig("accentColor", e.currentTarget.value)
                                    }
                                    aria-label="アクセント色"
                                />
                            </label>
                            <label class="ba-field">
                                <span class="ba-label">背景色</span>
                                <input
                                    type="color"
                                    class="ba-input"
                                    style={{ height: "2.4rem", padding: "0.2rem" }}
                                    value={config().bgColor}
                                    onInput={(e) => updateConfig("bgColor", e.currentTarget.value)}
                                    aria-label="背景色"
                                />
                            </label>
                            <label class="ba-field">
                                <span class="ba-label">文字色</span>
                                <input
                                    type="color"
                                    class="ba-input"
                                    style={{ height: "2.4rem", padding: "0.2rem" }}
                                    value={config().textColor}
                                    onInput={(e) =>
                                        updateConfig("textColor", e.currentTarget.value)
                                    }
                                    aria-label="文字色"
                                />
                            </label>
                        </div>

                        <div class="ba-grid ba-grid--cols-2 ba-gap-3">
                            <label class="ba-field">
                                <span class="ba-label">コメント枠見出し</span>
                                <input
                                    type="text"
                                    class="ba-input ba-input--sm"
                                    value={config().commentTitle}
                                    onInput={(e) =>
                                        updateConfig("commentTitle", e.currentTarget.value)
                                    }
                                    aria-label="コメント枠見出し"
                                />
                            </label>
                            <label class="ba-field">
                                <span class="ba-label">タイマー分数</span>
                                <input
                                    type="number"
                                    min="1"
                                    max="180"
                                    class="ba-input ba-input--sm"
                                    value={config().timerMinutes}
                                    onInput={(e) =>
                                        updateConfig(
                                            "timerMinutes",
                                            clampFinite(
                                                Number.parseFloat(e.currentTarget.value),
                                                1,
                                                180,
                                                5,
                                            ),
                                        )
                                    }
                                    aria-label="タイマー分数"
                                />
                            </label>
                        </div>

                        <label class="ba-field">
                            <span class="ba-label">タイマー終了時テキスト</span>
                            <input
                                type="text"
                                class="ba-input ba-input--sm"
                                value={config().timerEndText}
                                onInput={(e) => updateConfig("timerEndText", e.currentTarget.value)}
                                aria-label="タイマー終了時テキスト"
                            />
                        </label>

                        <div class="ba-flex ba-flex-wrap ba-gap-4">
                            <label class="ba-flex ba-items-center ba-gap-2">
                                <input
                                    type="checkbox"
                                    class="ba-toggle ba-toggle--sm"
                                    checked={config().showDate}
                                    onChange={(e) =>
                                        updateConfig("showDate", e.currentTarget.checked)
                                    }
                                />
                                <span class="ba-text-xs">日付を表示</span>
                            </label>
                            <label class="ba-flex ba-items-center ba-gap-2">
                                <input
                                    type="checkbox"
                                    class="ba-toggle ba-toggle--sm"
                                    checked={config().showSeconds}
                                    onChange={(e) =>
                                        updateConfig("showSeconds", e.currentTarget.checked)
                                    }
                                />
                                <span class="ba-text-xs">秒を表示</span>
                            </label>
                        </div>

                        <div class="ba-flex ba-gap-2">
                            <button
                                type="button"
                                class="ba-btn ba-btn--sm ba-btn--secondary"
                                onClick={() => setTimerRunning((v) => !v)}
                            >
                                {timerRunning() ? "タイマー一時停止" : "タイマーテスト開始"}
                            </button>
                            <button
                                type="button"
                                class="ba-btn ba-btn--sm ba-btn--outline"
                                onClick={() => {
                                    setTimerRunning(false);
                                    setRemainingSeconds(config().timerMinutes * 60);
                                }}
                            >
                                タイマーリセット
                            </button>
                        </div>
                    </section>

                    {/* プレビュー＆OBS用URL */}
                    <section class="ba-card ba-lg-col-span-6 ba-stack-4">
                        <div class="ba-flex ba-flex-wrap ba-items-center ba-justify-between ba-gap-2">
                            <h2 class="ba-title-md">2. プレビュー＆OBS用URL</h2>
                            <div class="ba-flex ba-gap-1">
                                <button
                                    type="button"
                                    class={`ba-btn ba-btn--xs ${
                                        previewBackdrop() === "dark"
                                            ? "ba-btn--primary"
                                            : "ba-btn--outline"
                                    }`}
                                    onClick={() => setPreviewBackdrop("dark")}
                                >
                                    ダーク
                                </button>
                                <button
                                    type="button"
                                    class={`ba-btn ba-btn--xs ${
                                        previewBackdrop() === "chroma"
                                            ? "ba-btn--primary"
                                            : "ba-btn--outline"
                                    }`}
                                    onClick={() => setPreviewBackdrop("chroma")}
                                >
                                    緑クロマキー
                                </button>
                                <button
                                    type="button"
                                    class={`ba-btn ba-btn--xs ${
                                        previewBackdrop() === "light"
                                            ? "ba-btn--primary"
                                            : "ba-btn--outline"
                                    }`}
                                    onClick={() => setPreviewBackdrop("light")}
                                >
                                    ライト
                                </button>
                            </div>
                        </div>

                        <div
                            style={{
                                padding: "1.25rem",
                                "border-radius": "0.75rem",
                                "background-color":
                                    previewBackdrop() === "chroma"
                                        ? "#00b140"
                                        : previewBackdrop() === "light"
                                          ? "#e2e8f0"
                                          : "#111827",
                            }}
                        >
                            {renderWidgets()}
                        </div>

                        <div class="ba-stack-2">
                            <label class="ba-field">
                                <span class="ba-label">OBS ブラウザソース用 URL</span>
                                <input
                                    type="text"
                                    readonly
                                    class="ba-input ba-input--sm ba-mono"
                                    value={obsBrowserUrl()}
                                    aria-label="OBSブラウザソース用URL"
                                />
                            </label>
                            <div class="ba-flex ba-flex-wrap ba-gap-2">
                                <button
                                    type="button"
                                    class="ba-btn ba-btn--primary ba-btn--sm"
                                    onClick={() => void handleCopyObsUrl()}
                                >
                                    OBS用URLをコピー
                                </button>
                                <a
                                    href={obsBrowserUrl()}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    class="ba-btn ba-btn--outline ba-btn--sm"
                                >
                                    OBS表示モードを別タブで確認
                                </a>
                            </div>
                        </div>

                        <Show when={statusMessage()}>
                            <p class="ba-text-xs ba-font-semibold" role="status">
                                {statusMessage()}
                            </p>
                        </Show>
                    </section>
                </div>

                <AdSense />
            </div>
        </Show>
    );
}
