import { routes, type Route } from "../routes";
import type { ToolIconName } from "../components/ToolIcon";

export type ToolCategoryId =
    | "all"
    | "camera"
    | "sns"
    | "document"
    | "utility"
    | "developer"
    | "audio";

export interface CategoryDefinition {
    id: ToolCategoryId;
    name: string;
    icon: ToolIconName;
    badgeClass: string;
}

export const CATEGORIES: CategoryDefinition[] = [
    { id: "all", name: "すべて", icon: "grid", badgeClass: "ba-badge ba-badge--neutral" },
    { id: "camera", name: "写真・カメラ", icon: "camera", badgeClass: "ba-badge ba-badge--camera" },
    { id: "sns", name: "SNS・配信", icon: "frame", badgeClass: "ba-badge ba-badge--sns" },
    { id: "document", name: "PDF・書類", icon: "file-text", badgeClass: "ba-badge ba-badge--document" },
    { id: "utility", name: "日常・便利", icon: "wrench", badgeClass: "ba-badge ba-badge--utility" },
    { id: "developer", name: "開発者・Web", icon: "code", badgeClass: "ba-badge ba-badge--developer" },
    { id: "audio", name: "音響・オーディオ", icon: "music", badgeClass: "ba-badge ba-badge--audio" },
];

export const TOOL_CATEGORIES_CONFIG: Record<string, { category: ToolCategoryId; icon: ToolIconName }> = {
    // 日常・便利ツール
    "/calculator": { category: "utility", icon: "calculator" },
    "/qr_code": { category: "utility", icon: "qr" },
    "/password-generator": { category: "utility", icon: "key" },
    "/lottery": { category: "utility", icon: "shuffle" },
    "/word-counter": { category: "document", icon: "text" },
    "/tier-maker": { category: "utility", icon: "trophy" },
    "/timer": { category: "utility", icon: "timer" },
    "/sns-profile-maker": { category: "sns", icon: "layout" },
    "/sns-announcement-maker": { category: "sns", icon: "frame" },
    "/pdf-studio": { category: "document", icon: "file-text" },
    "/split-bill": { category: "utility", icon: "calculator" },
    "/price-compare": { category: "utility", icon: "calculator" },
    "/age-era-table": { category: "document", icon: "clock" },
    "/obs-overlay": { category: "sns", icon: "monitor" },
    "/sns-style-analyzer": { category: "sns", icon: "text" },
    "/sns-wrapped": { category: "sns", icon: "frame" },
    "/unit-converter": { category: "utility", icon: "ruler" },
    "/date-timezone-calculator": { category: "utility", icon: "clock" },
    "/gif-maker": { category: "camera", icon: "image" },
    "/signature-pad": { category: "document", icon: "file-text" },
    "/audio-device-test": { category: "audio", icon: "headphones" },
    "/regex-tester": { category: "developer", icon: "code" },
    "/font-preview": { category: "developer", icon: "type" },
    "/contrast-checker": { category: "developer", icon: "sliders" },
    "/screen-test": { category: "utility", icon: "monitor" },
    "/keyboard-mouse-test": { category: "utility", icon: "keyboard" },
    "/fps-test": { category: "utility", icon: "monitor" },
    "/gamepad-test": { category: "utility", icon: "sliders" },
    "/salary-calculator": { category: "utility", icon: "calculator" },
    "/tax-calculator": { category: "utility", icon: "calculator" },
    "/reaction-test": { category: "utility", icon: "clock" },
    "/wage-converter": { category: "utility", icon: "calculator" },
    "/loan-calculator": { category: "utility", icon: "calculator" },
    "/bmi-calculator": { category: "utility", icon: "calculator" },
    "/text-list-tools": { category: "utility", icon: "file-text" },
    "/time-calculator": { category: "utility", icon: "clock" },
    "/work-hours-calculator": { category: "utility", icon: "clock" },
    "/percentage-calculator": { category: "utility", icon: "calculator" },
    "/sleep-calculator": { category: "utility", icon: "clock" },
    "/download-time-calculator": { category: "utility", icon: "calculator" },
    "/revolving-calculator": { category: "utility", icon: "calculator" },
    "/dividend-calculator": { category: "utility", icon: "calculator" },
    "/electricity-calculator": { category: "utility", icon: "calculator" },
    "/split-bill-calculator": { category: "utility", icon: "calculator" },
    "/image-cropper": { category: "camera", icon: "image" },
    "/audio-cutter": { category: "audio", icon: "music" },
    "/fuel-calculator": { category: "utility", icon: "calculator" },
    "/uuid-generator": { category: "developer", icon: "code" },
    "/gacha-probability": { category: "utility", icon: "calculator" },
    "/exif-remover": { category: "camera", icon: "image" },
    "/utm-builder": { category: "developer", icon: "code" },
    "/css-generator": { category: "developer", icon: "code" },
    "/complete-calculator": { category: "utility", icon: "calculator" },
    "/resignation-calculator": { category: "utility", icon: "clock" },
    "/point-calculator": { category: "utility", icon: "calculator" },
    "/subscription-calculator": { category: "utility", icon: "calculator" },
    "/room-size-calculator": { category: "utility", icon: "calculator" },
    "/moving-cost-calculator": { category: "utility", icon: "calculator" },
    "/sns-post-checker": { category: "sns", icon: "file-text" },
    "/thumbnail-maker": { category: "sns", icon: "image" },
    "/wareki-converter": { category: "utility", icon: "clock" },
    "/schedule-text": { category: "utility", icon: "clock" },
    "/watermark-maker": { category: "camera", icon: "image" },
    "/pii-masker": { category: "developer", icon: "code" },
    "/days-calculator": { category: "utility", icon: "clock" },
    "/color-picker": { category: "sns", icon: "image" },
    "/serp-preview": { category: "developer", icon: "code" },
    "/team-divider": { category: "utility", icon: "calculator" },
    "/data-uri": { category: "developer", icon: "code" },
    "/pdf-compressor": { category: "document", icon: "file-text" },
    "/compound-calculator": { category: "utility", icon: "calculator" },
    "/resume-builder": { category: "document", icon: "file-text" },
    "/invoice-maker": { category: "document", icon: "file-text" },
    "/encoder-decoder": { category: "developer", icon: "code" },
    "/cron-builder": { category: "developer", icon: "code" },
    "/sql-formatter": { category: "developer", icon: "code" },
    "/markdown-editor": { category: "developer", icon: "file-text" },

    // 写真・カメラ・メディア
    "/ar-camera": { category: "camera", icon: "camera" },
    "/photo-composite": { category: "camera", icon: "image" },
    "/exif-frame": { category: "camera", icon: "frame" },
    "/exif-editor": { category: "camera", icon: "camera" },
    "/transparent-bg": { category: "camera", icon: "image" },
    "/exposure-calculator": { category: "camera", icon: "camera" },
    "/timelapse-calculator": { category: "camera", icon: "hourglass" },
    "/hyperfocal": { category: "camera", icon: "ruler" },
    "/image-compressor": { category: "camera", icon: "image" },
    "/image-converter": { category: "camera", icon: "image" },
    "/image-resize": { category: "camera", icon: "image" },
    "/svg-converter": { category: "camera", icon: "image" },
    "/image-blur": { category: "camera", icon: "image" },
    "/psd-converter": { category: "camera", icon: "image" },
    "/id-photo-maker": { category: "camera", icon: "camera" },
    "/image-editor": { category: "camera", icon: "image" },
    "/video-compressor": { category: "camera", icon: "video" },
    "/screen-recorder": { category: "camera", icon: "video" },
    "/mosaic-art": { category: "camera", icon: "grid" },
    "/sns-avatar-checker": { category: "sns", icon: "image" },
    "/best-shots-collage": { category: "camera", icon: "grid" },
    "/youtube-thumbnail": { category: "sns", icon: "video" },
    "/video-editor": { category: "camera", icon: "video" },
    "/image-padding": { category: "camera", icon: "frame" },
    "/emoji-generator": { category: "sns", icon: "image" },
    "/screenshot-mockup": { category: "sns", icon: "monitor" },

    // 開発者・Web制作
    "/json-formatter": { category: "developer", icon: "code" },
    "/sitemap-visualizer": { category: "developer", icon: "sitemap" },
    "/charset-converter": { category: "developer", icon: "type" },
    "/text-converter": { category: "developer", icon: "file-text" },
    "/table-converter": { category: "developer", icon: "code" },
    "/text-diff": { category: "developer", icon: "file-text" },
    "/ogp-checker": { category: "developer", icon: "globe" },
    "/seo-checker": { category: "developer", icon: "search" },
    "/access-info": { category: "developer", icon: "radio" },
    "/rss-checker": { category: "developer", icon: "radio" },
    "/color-palette": { category: "developer", icon: "layers" },
    "/color-converter": { category: "developer", icon: "layers" },
    "/favicon-generator": { category: "developer", icon: "globe" },

    // 音響・オーディオ
    "/bpm-calculator": { category: "audio", icon: "music" },
    "/headphone-driveability": { category: "audio", icon: "headphones" },
    "/healing-sound": { category: "audio", icon: "music" },
    "/video-to-audio": { category: "audio", icon: "music" },
};

export function getToolIcon(path: string): ToolIconName {
    return TOOL_CATEGORIES_CONFIG[path]?.icon || "wrench";
}

export function getToolCategory(path: string): CategoryDefinition {
    const catId = TOOL_CATEGORIES_CONFIG[path]?.category || "utility";
    return CATEGORIES.find((c) => c.id === catId) || CATEGORIES[1];
}

export function getRoutesByCategory(routesList: Route[], categoryId: ToolCategoryId): Route[] {
    if (categoryId === "all") return routesList;
    return routesList.filter((r) => TOOL_CATEGORIES_CONFIG[r.path]?.category === categoryId);
}

const POPULAR_TOOL_ORDER: ReadonlyArray<string> = [
    "/image-compressor",
    "/pdf-compressor",
    "/id-photo-maker",
    "/resume-builder",
    "/calculator",
    "/qr_code",
    "/psd-converter",
    "/password-generator",
    "/screen-recorder",
    "/video-compressor",
    "/image-editor",
    "/video-editor",
    "/exif-frame",
    "/exif-editor",
    "/transparent-bg",
    "/pdf-studio",
    "/sns-profile-maker",
    "/word-counter",
    "/encoder-decoder",
    "/lottery",
    "/timer",
    "/compound-calculator",
    "/emoji-generator",
    "/screenshot-mockup",
    "/split-bill",
    "/json-formatter",
    "/color-palette",
];

const POPULAR_RANK = new Map<string, number>(POPULAR_TOOL_ORDER.map((p, i) => [p, i]));

/**
 * Sorts tool routes so high-demand everyday tools appear first, preserving original order for the rest.
 */
export function sortRoutesByPopularity(routesList: Route[]): Route[] {
    return [...routesList].sort((a, b) => {
        const ra = POPULAR_RANK.get(a.path) ?? Number.MAX_SAFE_INTEGER;
        const rb = POPULAR_RANK.get(b.path) ?? Number.MAX_SAFE_INTEGER;
        return ra - rb;
    });
}
