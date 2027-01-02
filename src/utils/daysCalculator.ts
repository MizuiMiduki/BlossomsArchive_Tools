export interface DaysCalculationResult {
    valid: boolean;
    signedDays: number;
    absDays: number;
    weeks: number;
    remainingDays: number;
    businessDays: number;
    weekendOrHolidayDays: number;
    direction: "future" | "past" | "same";
}

export function parseIsoDate(dateStr: string): Date | null {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
    if (!m) return null;
    const year = Number.parseInt(m[1], 10);
    const month = Number.parseInt(m[2], 10);
    const day = Number.parseInt(m[3], 10);
    if (month < 1 || month > 12 || day < 1 || day > 31) return null;
    const dt = new Date(Date.UTC(year, month - 1, day));
    if (
        dt.getUTCFullYear() !== year ||
        dt.getUTCMonth() !== month - 1 ||
        dt.getUTCDate() !== day
    ) {
        return null;
    }
    return dt;
}

function nthMondayDay(year: number, month1: number, nth: number): number {
    const firstDow = new Date(Date.UTC(year, month1 - 1, 1)).getUTCDay();
    const offset = (1 - firstDow + 7) % 7;
    return 1 + offset + (nth - 1) * 7;
}

function isBasicJapaneseHoliday(dt: Date): boolean {
    const y = dt.getUTCFullYear();
    const m = dt.getUTCMonth() + 1;
    const d = dt.getUTCDate();

    // Fixed national holidays
    if (m === 1 && d === 1) return true;
    if (m === 2 && d === 11) return true;
    if (m === 2 && d === 23 && y >= 2020) return true;
    if (m === 4 && d === 29) return true;
    if (m === 5 && (d === 3 || d === 4 || d === 5)) return true;
    if (m === 8 && d === 11 && y >= 2016) return true;
    if (m === 11 && (d === 3 || d === 23)) return true;

    // Happy Monday holidays
    if (m === 1 && d === nthMondayDay(y, 1, 2)) return true;
    if (m === 7 && d === nthMondayDay(y, 7, 3)) return true;
    if (m === 9 && d === nthMondayDay(y, 9, 3)) return true;
    if (m === 10 && d === nthMondayDay(y, 10, 2)) return true;

    // Equinox approximations (1980-2099)
    if (y >= 1980 && y <= 2099) {
        const vernal = Math.floor(20.8431 + 0.242194 * (y - 1980) - Math.floor((y - 1980) / 4));
        const autumnal = Math.floor(23.2488 + 0.242194 * (y - 1980) - Math.floor((y - 1980) / 4));
        if (m === 3 && d === vernal) return true;
        if (m === 9 && d === autumnal) return true;
    }

    return false;
}

export function isJapaneseNonWorkingDay(dt: Date): boolean {
    const dow = dt.getUTCDay();
    if (dow === 0 || dow === 6) return true;
    if (isBasicJapaneseHoliday(dt)) return true;
    // Substitute holiday (振替休日) when Sunday is a holiday
    if (dow === 1) {
        const prev = new Date(dt.getTime() - 86_400_000);
        if (prev.getUTCDay() === 0 && isBasicJapaneseHoliday(prev)) {
            return true;
        }
    }
    return false;
}

export function calculateDaysBetween(
    startDateStr: string,
    endDateStr: string,
): DaysCalculationResult {
    const start = parseIsoDate(startDateStr);
    const end = parseIsoDate(endDateStr);
    if (!start || !end) {
        return {
            valid: false,
            signedDays: 0,
            absDays: 0,
            weeks: 0,
            remainingDays: 0,
            businessDays: 0,
            weekendOrHolidayDays: 0,
            direction: "same",
        };
    }

    const signedDays = Math.round((end.getTime() - start.getTime()) / 86_400_000);
    const absDays = Math.abs(signedDays);
    const weeks = Math.floor(absDays / 7);
    const remainingDays = absDays % 7;
    const direction = signedDays > 0 ? "future" : signedDays < 0 ? "past" : "same";

    const lo = signedDays >= 0 ? start : end;
    const hi = signedDays >= 0 ? end : start;

    let businessDays = 0;
    let weekendOrHolidayDays = 0;
    // Cap loop to 40,000 days (~109 years) to guarantee bounded CPU time
    const steps = Math.min(absDays, 40_000);
    for (let i = 1; i <= steps; i++) {
        const cur = new Date(lo.getTime() + i * 86_400_000);
        if (cur.getTime() > hi.getTime()) break;
        if (isJapaneseNonWorkingDay(cur)) {
            weekendOrHolidayDays += 1;
        } else {
            businessDays += 1;
        }
    }

    return {
        valid: true,
        signedDays,
        absDays,
        weeks,
        remainingDays,
        businessDays,
        weekendOrHolidayDays,
        direction,
    };
}
