import { clampFinite, normalizeHexColor, rgba } from "./snsCardCanvas";

export type ObsWidgetMode = "clock" | "timer" | "comment" | "all";
export type ObsFontFamilyId = "sans" | "serif" | "mono" | "rounded";

export interface ObsOverlayConfig {
    obsMode: boolean;
    mode: ObsWidgetMode;
    font: ObsFontFamilyId;
    accentColor: string;
    bgColor: string;
    textColor: string;
    bgAlphaPercent: number;
    borderRadiusPx: number;
    borderWidthPx: number;
    commentTitle: string;
    timerMinutes: number;
    timerEndText: string;
    showSeconds: boolean;
    showDate: boolean;
}

export const DEFAULT_OBS_CONFIG: ObsOverlayConfig = {
    obsMode: false,
    mode: "all",
    font: "sans",
    accentColor: "#38bdf8",
    bgColor: "#0f172a",
    textColor: "#f8fafc",
    bgAlphaPercent: 80,
    borderRadiusPx: 18,
    borderWidthPx: 2,
    commentTitle: "COMMENT",
    timerMinutes: 5,
    timerEndText: "まもなく配信スタート！",
    showSeconds: true,
    showDate: true,
};

export const OBS_FONT_OPTIONS: Array<{ id: ObsFontFamilyId; label: string; css: string }> = [
    {
        id: "sans",
        label: "ゴシック体 (Sans)",
        css: '"Noto Sans JP", "Hiragino Sans", "Yu Gothic", sans-serif',
    },
    {
        id: "rounded",
        label: "丸ゴシック体 (Rounded)",
        css: '"Hiragino Maru Gothic ProN", "M PLUS Rounded 1c", "Yu Gothic", sans-serif',
    },
    {
        id: "serif",
        label: "明朝体 (Serif)",
        css: '"Hiragino Mincho ProN", "Yu Mincho", Georgia, serif',
    },
    {
        id: "mono",
        label: "等幅デジタル (Mono)",
        css: '"SFMono-Regular", Consolas, "Liberation Mono", Menlo, monospace',
    },
];

export function getObsFontCss(font: ObsFontFamilyId): string {
    return OBS_FONT_OPTIONS.find((f) => f.id === font)?.css || OBS_FONT_OPTIONS[0].css;
}

export function parseObsOverlayParams(search: string): ObsOverlayConfig {
    const params = new URLSearchParams(search.startsWith("?") ? search : `?${search}`);

    const rawMode = params.get("mode");
    const mode: ObsWidgetMode =
        rawMode === "clock" || rawMode === "timer" || rawMode === "comment" || rawMode === "all"
            ? rawMode
            : DEFAULT_OBS_CONFIG.mode;

    const rawFont = params.get("font");
    const font: ObsFontFamilyId =
        rawFont === "sans" || rawFont === "serif" || rawFont === "mono" || rawFont === "rounded"
            ? rawFont
            : DEFAULT_OBS_CONFIG.font;

    return {
        obsMode: params.get("obs") === "1",
        mode,
        font,
        accentColor: normalizeHexColor(
            params.get("accent") || "",
            DEFAULT_OBS_CONFIG.accentColor,
        ),
        bgColor: normalizeHexColor(params.get("bg") || "", DEFAULT_OBS_CONFIG.bgColor),
        textColor: normalizeHexColor(params.get("text") || "", DEFAULT_OBS_CONFIG.textColor),
        bgAlphaPercent: clampFinite(
            Number.parseFloat(params.get("bgAlpha") || ""),
            0,
            100,
            DEFAULT_OBS_CONFIG.bgAlphaPercent,
        ),
        borderRadiusPx: clampFinite(
            Number.parseFloat(params.get("radius") || ""),
            0,
            48,
            DEFAULT_OBS_CONFIG.borderRadiusPx,
        ),
        borderWidthPx: clampFinite(
            Number.parseFloat(params.get("border") || ""),
            0,
            10,
            DEFAULT_OBS_CONFIG.borderWidthPx,
        ),
        commentTitle: (params.get("title") || DEFAULT_OBS_CONFIG.commentTitle).slice(0, 40),
        timerMinutes: clampFinite(
            Number.parseFloat(params.get("minutes") || ""),
            1,
            180,
            DEFAULT_OBS_CONFIG.timerMinutes,
        ),
        timerEndText: (params.get("endText") || DEFAULT_OBS_CONFIG.timerEndText).slice(0, 60),
        showSeconds: params.get("showSeconds") !== "0",
        showDate: params.get("showDate") !== "0",
    };
}

export function buildObsOverlayUrl(
    baseUrl: string,
    config: ObsOverlayConfig,
    forObsBrowserSource = true,
): string {
    const params = new URLSearchParams();
    if (forObsBrowserSource) params.set("obs", "1");
    params.set("mode", config.mode);
    params.set("font", config.font);
    params.set("accent", config.accentColor);
    params.set("bg", config.bgColor);
    params.set("text", config.textColor);
    params.set("bgAlpha", String(Math.round(config.bgAlphaPercent)));
    params.set("radius", String(Math.round(config.borderRadiusPx)));
    params.set("border", String(Math.round(config.borderWidthPx)));
    params.set("title", config.commentTitle);
    params.set("minutes", String(Math.round(config.timerMinutes)));
    params.set("endText", config.timerEndText);
    params.set("showSeconds", config.showSeconds ? "1" : "0");
    params.set("showDate", config.showDate ? "1" : "0");

    const cleanBase = baseUrl.split("?")[0].split("#")[0];
    return `${cleanBase}?${params.toString()}`;
}

export function formatClockStrings(date: Date, showSeconds: boolean): {
    dateLabel: string;
    timeLabel: string;
} {
    const weekdays = ["日", "月", "火", "水", "木", "金", "土"];
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
    const w = weekdays[date.getDay()];

    const hh = String(date.getHours()).padStart(2, "0");
    const mm = String(date.getMinutes()).padStart(2, "0");
    const ss = String(date.getSeconds()).padStart(2, "0");

    return {
        dateLabel: `${y}/${m}/${d} (${w})`,
        timeLabel: showSeconds ? `${hh}:${mm}:${ss}` : `${hh}:${mm}`,
    };
}

export function formatCountdownMMSS(remainingSeconds: number): string {
    const safe = Math.max(0, Math.floor(remainingSeconds));
    const mins = Math.floor(safe / 60);
    const secs = safe % 60;
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function buildOverlayPanelStyle(config: ObsOverlayConfig) {
    return {
        "font-family": getObsFontCss(config.font),
        "background-color": rgba(config.bgColor, config.bgAlphaPercent / 100),
        color: config.textColor,
        "border-radius": `${config.borderRadiusPx}px`,
        border:
            config.borderWidthPx > 0
                ? `${config.borderWidthPx}px solid ${config.accentColor}`
                : "none",
    };
}
