import { getPathWithoutLocale } from "../i18n/index";

const RECENT_TOOLS_KEY = "ba_recent_tools_v1";
const MAX_RECENT_TOOLS = 6;
const IGNORED_PATHS = new Set(["/", "/privacy", "/credits", "/404"]);

export function normalizeToolPath(rawPath: string): string {
    const clean = getPathWithoutLocale(rawPath.split("?")[0].split("#")[0] || "/");
    if (clean.length > 1 && clean.endsWith("/")) {
        return clean.slice(0, -1);
    }
    return clean || "/";
}

export function getRecentToolPaths(): string[] {
    if (typeof window === "undefined" || typeof window.localStorage === "undefined") {
        return [];
    }
    try {
        const raw = window.localStorage.getItem(RECENT_TOOLS_KEY);
        if (!raw) return [];
        const parsed: unknown = JSON.parse(raw);
        if (!Array.isArray(parsed)) return [];
        return parsed
            .filter((item): item is string => typeof item === "string" && item.startsWith("/"))
            .map(normalizeToolPath)
            .filter((p) => !IGNORED_PATHS.has(p))
            .slice(0, MAX_RECENT_TOOLS);
    } catch {
        return [];
    }
}

export function recordRecentToolPath(rawPath: string): string[] {
    const normalized = normalizeToolPath(rawPath);
    if (IGNORED_PATHS.has(normalized)) {
        return getRecentToolPaths();
    }
    const existing = getRecentToolPaths().filter((p) => p !== normalized);
    const next = [normalized, ...existing].slice(0, MAX_RECENT_TOOLS);
    if (typeof window !== "undefined" && typeof window.localStorage !== "undefined") {
        try {
            window.localStorage.setItem(RECENT_TOOLS_KEY, JSON.stringify(next));
        } catch {
            // ストレージ容量制限時は無視
        }
    }
    return next;
}
