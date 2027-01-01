export interface WorkHoursResult {
    grossMinutes: number;
    breakMinutes: number;
    netMinutes: number;
    hoursPart: number;
    minutesPart: number;
    decimalHours: number;
    crossedMidnight: boolean;
}

export function parseHmToMinutes(hm: string): number | null {
    const match = hm.trim().match(/^(\d{1,2}):(\d{2})$/);
    if (!match) return null;
    const h = Number(match[1]);
    const m = Number(match[2]);
    if (!Number.isInteger(h) || !Number.isInteger(m) || h < 0 || h > 23 || m < 0 || m > 59) {
        return null;
    }
    return h * 60 + m;
}

export function clampBreakMinutes(val: number): number {
    if (!Number.isFinite(val) || val < 0) return 0;
    return Math.min(720, Math.floor(val));
}

export function calculateWorkHours(
    startHm: string,
    endHm: string,
    breakMin: number,
): WorkHoursResult {
    const s = parseHmToMinutes(startHm) ?? 9 * 60;
    const e = parseHmToMinutes(endHm) ?? 18 * 60;
    const crossedMidnight = e < s;
    const grossMinutes = crossedMidnight ? e + 24 * 60 - s : e - s;
    const safeBreak = clampBreakMinutes(breakMin);
    const netMinutes = Math.max(0, grossMinutes - safeBreak);

    return {
        grossMinutes,
        breakMinutes: safeBreak,
        netMinutes,
        hoursPart: Math.floor(netMinutes / 60),
        minutesPart: netMinutes % 60,
        decimalHours: Math.round((netMinutes / 60) * 100) / 100,
        crossedMidnight,
    };
}
