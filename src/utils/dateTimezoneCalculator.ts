export interface DateDiffResult {
    totalDays: number;
    weeks: number;
    remainingDays: number;
    hours: number;
    direction: "future" | "past" | "same";
}

export interface TimezoneEntry {
    id: string;
    label: string;
    formatted: string;
    offsetLabel: string;
}

export const WORLD_TIMEZONES: Array<{ id: string; label: string }> = [
    { id: "Asia/Tokyo", label: "東京 (JST)" },
    { id: "UTC", label: "協定世界時 (UTC)" },
    { id: "America/Los_Angeles", label: "ロサンゼルス (PST/PDT)" },
    { id: "America/New_York", label: "ニューヨーク (EST/EDT)" },
    { id: "Europe/London", label: "ロンドン (GMT/BST)" },
    { id: "Europe/Paris", label: "パリ (CET/CEST)" },
    { id: "Asia/Seoul", label: "ソウル (KST)" },
    { id: "Asia/Singapore", label: "シンガポール (SGT)" },
    { id: "Australia/Sydney", label: "シドニー (AEST/AEDT)" },
];

export function parseIsoDateUTC(isoDate: string): Date | null {
    const trimmed = isoDate.trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return null;
    const [y, m, d] = trimmed.split("-").map(Number);
    const date = new Date(Date.UTC(y, m - 1, d));
    if (
        date.getUTCFullYear() !== y ||
        date.getUTCMonth() !== m - 1 ||
        date.getUTCDate() !== d
    ) {
        return null;
    }
    return date;
}

export function formatIsoDateUTC(date: Date): string {
    const y = date.getUTCFullYear();
    const m = String(date.getUTCMonth() + 1).padStart(2, "0");
    const d = String(date.getUTCDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
}

export function getWeekdayLabelUTC(date: Date): string {
    const labels = ["日", "月", "火", "水", "木", "金", "土"];
    return labels[date.getUTCDay()] ?? "";
}

export function calculateDateDiff(startIso: string, endIso: string): DateDiffResult | null {
    const start = parseIsoDateUTC(startIso);
    const end = parseIsoDateUTC(endIso);
    if (!start || !end) return null;

    const diffMs = end.getTime() - start.getTime();
    const totalDays = Math.round(Math.abs(diffMs) / 86_400_000);
    const weeks = Math.floor(totalDays / 7);
    const remainingDays = totalDays % 7;
    const hours = totalDays * 24;
    const direction = diffMs > 0 ? "future" : diffMs < 0 ? "past" : "same";

    return { totalDays, weeks, remainingDays, hours, direction };
}

export function addDateOffset(
    baseIso: string,
    amount: number,
    unit: "days" | "weeks" | "months" | "years",
): { iso: string; weekday: string } | null {
    const base = parseIsoDateUTC(baseIso);
    if (!base) return null;
    const safeAmount = Number.isFinite(amount)
        ? Math.max(-10000, Math.min(10000, Math.trunc(amount)))
        : 0;

    const result = new Date(base.getTime());
    if (unit === "days") {
        result.setUTCDate(result.getUTCDate() + safeAmount);
    } else if (unit === "weeks") {
        result.setUTCDate(result.getUTCDate() + safeAmount * 7);
    } else if (unit === "months") {
        result.setUTCMonth(result.getUTCMonth() + safeAmount);
    } else {
        result.setUTCFullYear(result.getUTCFullYear() + safeAmount);
    }

    return {
        iso: formatIsoDateUTC(result),
        weekday: getWeekdayLabelUTC(result),
    };
}

export function convertEpochToTimezones(
    epochMs: number,
    zones = WORLD_TIMEZONES,
): TimezoneEntry[] {
    const safeMs = Number.isFinite(epochMs) ? epochMs : Date.now();
    const date = new Date(safeMs);

    return zones.map((zone) => {
        try {
            const formatter = new Intl.DateTimeFormat("ja-JP", {
                timeZone: zone.id,
                year: "numeric",
                month: "2-digit",
                day: "2-digit",
                weekday: "short",
                hour: "2-digit",
                minute: "2-digit",
                hour12: false,
            });
            const tzFormatter = new Intl.DateTimeFormat("en-US", {
                timeZone: zone.id,
                timeZoneName: "shortOffset",
            });
            const offsetPart =
                tzFormatter.formatToParts(date).find((p) => p.type === "timeZoneName")?.value ?? "";
            return {
                id: zone.id,
                label: zone.label,
                formatted: formatter.format(date),
                offsetLabel: offsetPart,
            };
        } catch {
            return {
                id: zone.id,
                label: zone.label,
                formatted: date.toISOString(),
                offsetLabel: "UTC",
            };
        }
    });
}
