export function loadToolPref<T>(key: string, fallback: T): T {
    if (typeof window === "undefined" || typeof window.localStorage === "undefined") {
        return fallback;
    }
    try {
        const raw = window.localStorage.getItem(`ba_pref_${key}`);
        if (!raw) return fallback;
        const parsed: unknown = JSON.parse(raw);
        if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
            return fallback;
        }
        return { ...fallback, ...(parsed as Partial<T>) };
    } catch {
        return fallback;
    }
}

export function saveToolPref<T>(key: string, value: T): void {
    if (typeof window === "undefined" || typeof window.localStorage === "undefined") {
        return;
    }
    try {
        window.localStorage.setItem(`ba_pref_${key}`, JSON.stringify(value));
    } catch {
        // ストレージ制限時は無視
    }
}
