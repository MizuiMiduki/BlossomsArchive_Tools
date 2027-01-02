export function getCurrentSearchParams(): URLSearchParams {
    if (typeof window === "undefined") return new URLSearchParams();
    return new URLSearchParams(window.location.search);
}

export function readQueryNumberString(
    params: URLSearchParams,
    key: string,
    fallback: string,
    min: number,
    max: number,
): string {
    const raw = params.get(key);
    if (raw === null || raw.trim() === "") return fallback;
    const num = Number(raw);
    if (!Number.isFinite(num)) return fallback;
    const clamped = Math.min(max, Math.max(min, num));
    return String(clamped);
}

export function readQueryEnum<T extends string>(
    params: URLSearchParams,
    key: string,
    allowed: readonly T[],
    fallback: T,
): T {
    const raw = params.get(key);
    if (!raw) return fallback;
    return (allowed as readonly string[]).includes(raw) ? (raw as T) : fallback;
}

export function buildToolShareUrl(
    fallbackPath: string,
    query: Record<string, string | number | undefined>,
): string {
    const baseOrigin =
        typeof window !== "undefined" && window.location?.origin
            ? window.location.origin
            : "https://tools.blossomsarchive.com";
    const basePath =
        typeof window !== "undefined" && window.location?.pathname
            ? window.location.pathname
            : fallbackPath;
    const url = new URL(basePath, baseOrigin);
    for (const [key, val] of Object.entries(query)) {
        if (val === undefined || val === "") continue;
        url.searchParams.set(key, String(val));
    }
    return url.toString();
}
