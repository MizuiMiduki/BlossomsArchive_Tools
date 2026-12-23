import { routes, type Route } from "../routes";
import type { ToolIconName } from "../components/ToolIcon";

export type ToolCategoryId = "all" | "camera" | "utility" | "developer" | "audio";

export interface CategoryDefinition {
    id: ToolCategoryId;
    name: string;
    icon: ToolIconName;
    badgeClass: string;
}

export const CATEGORIES: CategoryDefinition[] = [
    { id: "all", name: "すべて", icon: "grid", badgeClass: "ba-badge ba-badge--neutral" },
    { id: "camera", name: "写真・カメラ", icon: "camera", badgeClass: "ba-badge ba-badge--camera" },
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
    "/word-counter": { category: "utility", icon: "text" },
    "/tier-maker": { category: "utility", icon: "trophy" },
    "/timer": { category: "utility", icon: "timer" },
    "/sns-profile-maker": { category: "utility", icon: "layout" },
    "/sns-announcement-maker": { category: "utility", icon: "frame" },
    "/pdf-studio": { category: "utility", icon: "file-text" },
    "/split-bill": { category: "utility", icon: "calculator" },
    "/price-compare": { category: "utility", icon: "calculator" },
    "/age-era-table": { category: "utility", icon: "clock" },
    "/obs-overlay": { category: "utility", icon: "monitor" },
    "/sns-style-analyzer": { category: "utility", icon: "text" },
    "/sns-wrapped": { category: "utility", icon: "frame" },
    "/unit-converter": { category: "utility", icon: "ruler" },
    "/date-timezone-calculator": { category: "utility", icon: "clock" },
    "/gif-maker": { category: "camera", icon: "image" },
    "/signature-pad": { category: "utility", icon: "file-text" },
    "/audio-device-test": { category: "audio", icon: "headphones" },
    "/regex-tester": { category: "developer", icon: "code" },
    "/font-preview": { category: "developer", icon: "type" },
    "/contrast-checker": { category: "developer", icon: "sliders" },
    "/screen-test": { category: "utility", icon: "monitor" },
    "/pdf-compressor": { category: "utility", icon: "file-text" },
    "/compound-calculator": { category: "utility", icon: "calculator" },
    "/resume-builder": { category: "utility", icon: "file-text" },
    "/encoder-decoder": { category: "developer", icon: "code" },

    // 写真・カメラ・メディア
    "/ar-camera": { category: "camera", icon: "camera" },
    "/photo-composite": { category: "camera", icon: "image" },
    "/exif-frame": { category: "camera", icon: "frame" },
    "/exposure-calculator": { category: "camera", icon: "camera" },
    "/timelapse-calculator": { category: "camera", icon: "hourglass" },
    "/hyperfocal": { category: "camera", icon: "ruler" },
    "/image-compressor": { category: "camera", icon: "image" },
    "/psd-converter": { category: "camera", icon: "image" },
    "/id-photo-maker": { category: "camera", icon: "camera" },
    "/image-editor": { category: "camera", icon: "image" },
    "/video-compressor": { category: "camera", icon: "video" },
    "/screen-recorder": { category: "camera", icon: "video" },
    "/mosaic-art": { category: "camera", icon: "grid" },
    "/sns-avatar-checker": { category: "camera", icon: "image" },
    "/best-shots-collage": { category: "camera", icon: "grid" },
    "/youtube-thumbnail": { category: "camera", icon: "video" },
    "/video-editor": { category: "camera", icon: "video" },
    "/image-padding": { category: "camera", icon: "frame" },
    "/emoji-generator": { category: "camera", icon: "image" },
    "/screenshot-mockup": { category: "camera", icon: "monitor" },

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
