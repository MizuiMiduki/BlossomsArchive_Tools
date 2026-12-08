export type YouTubeThumbnailQuality = "maxresdefault" | "sddefault" | "hqdefault" | "mqdefault";

export interface YouTubeQualityOption {
    id: YouTubeThumbnailQuality;
    label: string;
    shortLabel: string;
    width: number;
    height: number;
}

export const YOUTUBE_THUMBNAIL_QUALITIES: readonly YouTubeQualityOption[] = [
    { id: "maxresdefault", label: "最高画質 (1280×720)", shortLabel: "HD 1280×720", width: 1280, height: 720 },
    { id: "sddefault", label: "標準HD (640×480)", shortLabel: "SD 640×480", width: 640, height: 480 },
    { id: "hqdefault", label: "高画質 (480×360)", shortLabel: "HQ 480×360", width: 480, height: 360 },
    { id: "mqdefault", label: "中画質 (320×180)", shortLabel: "MQ 320×180", width: 320, height: 180 },
];

const YOUTUBE_VIDEO_ID_RE = /^[A-Za-z0-9_-]{11}$/;

const ALLOWED_YOUTUBE_HOSTS = new Set<string>([
    "youtube.com",
    "www.youtube.com",
    "m.youtube.com",
    "music.youtube.com",
    "youtube-nocookie.com",
    "www.youtube-nocookie.com",
]);

const ALLOWED_SHORT_HOSTS = new Set<string>(["youtu.be", "www.youtu.be"]);

/**
 * Extracts a validated 11-character YouTube video ID from a URL or raw ID string.
 */
export function extractYouTubeVideoId(rawInput: string): string | null {
    const trimmed = rawInput.trim();
    if (!trimmed) return null;

    if (YOUTUBE_VIDEO_ID_RE.test(trimmed)) {
        return trimmed;
    }

    let parsed: URL;
    try {
        const withScheme = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
        parsed = new URL(withScheme);
    } catch {
        return null;
    }

    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
        return null;
    }

    const host = parsed.hostname.toLowerCase();
    const segments = parsed.pathname.split("/").filter(Boolean);

    if (ALLOWED_SHORT_HOSTS.has(host)) {
        const candidate = segments[0] ?? "";
        return YOUTUBE_VIDEO_ID_RE.test(candidate) ? candidate : null;
    }

    if (!ALLOWED_YOUTUBE_HOSTS.has(host)) {
        return null;
    }

    const vParam = parsed.searchParams.get("v");
    if (vParam && YOUTUBE_VIDEO_ID_RE.test(vParam)) {
        return vParam;
    }

    if (segments.length >= 2 && (segments[0] === "shorts" || segments[0] === "live" || segments[0] === "embed" || segments[0] === "v")) {
        const candidate = segments[1] ?? "";
        return YOUTUBE_VIDEO_ID_RE.test(candidate) ? candidate : null;
    }

    return null;
}

export function buildYouTubeThumbnailUrl(videoId: string, quality: YouTubeThumbnailQuality): string {
    if (!YOUTUBE_VIDEO_ID_RE.test(videoId)) {
        return "";
    }
    return `https://i.ytimg.com/vi/${videoId}/${quality}.jpg`;
}

export function buildYouTubeWatchUrl(videoId: string): string {
    if (!YOUTUBE_VIDEO_ID_RE.test(videoId)) {
        return "https://www.youtube.com/";
    }
    return `https://www.youtube.com/watch?v=${videoId}`;
}

export function getFallbackThumbnailQuality(current: YouTubeThumbnailQuality): YouTubeThumbnailQuality | null {
    if (current === "maxresdefault") return "sddefault";
    if (current === "sddefault") return "hqdefault";
    if (current === "hqdefault") return "mqdefault";
    return null;
}

export function clampLightboxZoom(value: number, min = 1, max = 5): number {
    if (!Number.isFinite(value)) return min;
    return Math.min(max, Math.max(min, Math.round(value * 100) / 100));
}

export function computeNextZoomFromWheel(currentZoom: number, deltaY: number, min = 1, max = 5): number {
    const safeCurrent = clampLightboxZoom(currentZoom, min, max);
    if (!Number.isFinite(deltaY) || deltaY === 0) return safeCurrent;
    const step = deltaY < 0 ? 0.2 : -0.2;
    return clampLightboxZoom(safeCurrent + step, min, max);
}

export function computePinchZoom(
    startZoom: number,
    startDist: number,
    currentDist: number,
    min = 1,
    max = 5,
): number {
    const safeStart = clampLightboxZoom(startZoom, min, max);
    if (!Number.isFinite(startDist) || !Number.isFinite(currentDist) || startDist <= 0 || currentDist <= 0) {
        return safeStart;
    }
    return clampLightboxZoom(safeStart * (currentDist / startDist), min, max);
}
