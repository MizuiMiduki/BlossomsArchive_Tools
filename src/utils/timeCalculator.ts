export type TimeDirection = "after" | "before";

export interface TimeOffsetPreset {
    label: string;
    hours: number;
    minutes: number;
    direction: TimeDirection;
}

export const QUICK_TIME_PRESETS: ReadonlyArray<TimeOffsetPreset> = [
    { label: "+15分", hours: 0, minutes: 15, direction: "after" },
    { label: "+30分", hours: 0, minutes: 30, direction: "after" },
    { label: "+45分", hours: 0, minutes: 45, direction: "after" },
    { label: "+1時間", hours: 1, minutes: 0, direction: "after" },
    { label: "+1時間30分", hours: 1, minutes: 30, direction: "after" },
    { label: "+2時間", hours: 2, minutes: 0, direction: "after" },
    { label: "+3時間", hours: 3, minutes: 0, direction: "after" },
    { label: "+8時間", hours: 8, minutes: 0, direction: "after" },
];

export function clampOffsetHours(val: number): number {
    if (!Number.isFinite(val) || val < 0) return 0;
    return Math.min(999, Math.floor(val));
}

export function clampOffsetMinutes(val: number): number {
    if (!Number.isFinite(val) || val < 0) return 0;
    return Math.min(9999, Math.floor(val));
}

export function formatTimeHm(date: Date): string {
    const h = String(date.getHours()).padStart(2, "0");
    const m = String(date.getMinutes()).padStart(2, "0");
    return `${h}:${m}`;
}

export function formatTimeHms(date: Date): string {
    const h = String(date.getHours()).padStart(2, "0");
    const m = String(date.getMinutes()).padStart(2, "0");
    const s = String(date.getSeconds()).padStart(2, "0");
    return `${h}:${m}:${s}`;
}

export function parseTimeInputOnDate(baseDay: Date, timeStr: string): Date {
    const next = new Date(baseDay.getTime());
    const match = timeStr.trim().match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?$/);
    if (!match) return next;
    const hh = Math.min(23, Math.max(0, Number(match[1])));
    const mm = Math.min(59, Math.max(0, Number(match[2])));
    const ss = match[3] ? Math.min(59, Math.max(0, Number(match[3]))) : 0;
    next.setHours(hh, mm, ss, 0);
    return next;
}

export interface TimeOffsetResult {
    targetDate: Date;
    timeHm: string;
    timeHms: string;
    dayDiff: number;
    dayDiffLabel: string;
    dateLabel: string;
}

export function calculateOffsetTime(
    baseDate: Date,
    hours: number,
    minutes: number,
    direction: TimeDirection,
): TimeOffsetResult {
    const safeH = clampOffsetHours(hours);
    const safeM = clampOffsetMinutes(minutes);
    const deltaMs = (safeH * 60 + safeM) * 60 * 1000 * (direction === "before" ? -1 : 1);
    const targetDate = new Date(baseDate.getTime() + deltaMs);

    const baseStart = new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate()).getTime();
    const targetStart = new Date(targetDate.getFullYear(), targetDate.getMonth(), targetDate.getDate()).getTime();
    const dayDiff = Math.round((targetStart - baseStart) / (24 * 60 * 60 * 1000));

    let dayDiffLabel = "当日";
    if (dayDiff === 1) dayDiffLabel = "翌日 (+1日)";
    else if (dayDiff > 1) dayDiffLabel = `${dayDiff}日後 (+${dayDiff}日)`;
    else if (dayDiff === -1) dayDiffLabel = "前日 (-1日)";
    else if (dayDiff < -1) dayDiffLabel = `${Math.abs(dayDiff)}日前 (${dayDiff}日)`;

    const dateLabel = targetDate.toLocaleDateString("ja-JP", {
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        weekday: "short",
    });

    return {
        targetDate,
        timeHm: formatTimeHm(targetDate),
        timeHms: formatTimeHms(targetDate),
        dayDiff,
        dayDiffLabel,
        dateLabel,
    };
}
