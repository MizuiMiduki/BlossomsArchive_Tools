export interface ResignationScheduleResult {
    resignationDate: string;
    lastWorkDate: string;
    leaveStartDate: string;
    noticeDeadlineDate: string;
    paidLeaveDays: number;
    valid: boolean;
}

export function clampPaidLeaveDays(val: number): number {
    if (!Number.isFinite(val) || val < 0) return 0;
    return Math.min(80, Math.round(val));
}

function parseIsoDate(dateStr: string): Date | null {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
    if (!match) return null;
    const y = Number(match[1]);
    const m = Number(match[2]) - 1;
    const d = Number(match[3]);
    const dt = new Date(Date.UTC(y, m, d));
    if (
        dt.getUTCFullYear() !== y ||
        dt.getUTCMonth() !== m ||
        dt.getUTCDate() !== d
    ) {
        return null;
    }
    return dt;
}

function formatIsoDate(dt: Date): string {
    const y = dt.getUTCFullYear();
    const m = String(dt.getUTCMonth() + 1).padStart(2, "0");
    const d = String(dt.getUTCDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
}

function subtractDays(dt: Date, days: number, businessDaysOnly: boolean): Date {
    const cur = new Date(dt.getTime());
    if (!businessDaysOnly) {
        cur.setUTCDate(cur.getUTCDate() - days);
        return cur;
    }
    let remaining = days;
    while (remaining > 0) {
        cur.setUTCDate(cur.getUTCDate() - 1);
        const dow = cur.getUTCDay();
        if (dow !== 0 && dow !== 6) {
            remaining -= 1;
        }
    }
    return cur;
}

export function calculateResignationSchedule(
    resignationDateStr: string,
    paidLeaveDays: number,
    businessDaysOnly = true,
): ResignationScheduleResult {
    const endDt = parseIsoDate(resignationDateStr);
    const leave = clampPaidLeaveDays(paidLeaveDays);
    if (!endDt) {
        return {
            resignationDate: "",
            lastWorkDate: "",
            leaveStartDate: "",
            noticeDeadlineDate: "",
            paidLeaveDays: leave,
            valid: false,
        };
    }

    // Notice deadline: 14 calendar days before resignation date
    const noticeDt = subtractDays(endDt, 14, false);

    if (leave === 0) {
        return {
            resignationDate: formatIsoDate(endDt),
            lastWorkDate: formatIsoDate(endDt),
            leaveStartDate: formatIsoDate(endDt),
            noticeDeadlineDate: formatIsoDate(noticeDt),
            paidLeaveDays: 0,
            valid: true,
        };
    }

    // Leave starts (leave - 1) days before resignation date (inclusive)
    const leaveStartDt = subtractDays(endDt, leave - 1, businessDaysOnly);
    const lastWorkDt = subtractDays(leaveStartDt, 1, businessDaysOnly);

    return {
        resignationDate: formatIsoDate(endDt),
        lastWorkDate: formatIsoDate(lastWorkDt),
        leaveStartDate: formatIsoDate(leaveStartDt),
        noticeDeadlineDate: formatIsoDate(noticeDt),
        paidLeaveDays: leave,
        valid: true,
    };
}
