export type RevolvingMethod = "principal-fixed" | "payment-fixed";

export interface RevolvingScheduleRow {
    month: number;
    payment: number;
    principal: number;
    interest: number;
    remainingBalance: number;
}

export interface RevolvingResult {
    months: number;
    totalPayment: number;
    totalInterest: number;
    firstMonthPayment: number;
    cannotPayoff: boolean;
    schedule: RevolvingScheduleRow[];
}

export function clampRevolvingBalance(val: number): number {
    if (!Number.isFinite(val) || val < 0) return 0;
    return Math.min(100_000_000, Math.round(val));
}

export function clampAprPercent(val: number): number {
    if (!Number.isFinite(val) || val < 0) return 0;
    return Math.min(50, val);
}

export function clampMonthlyAmount(val: number): number {
    if (!Number.isFinite(val) || val < 0) return 0;
    return Math.min(10_000_000, Math.round(val));
}

export function calculateRevolvingPayoff(
    balance: number,
    aprPercent: number,
    monthlyAmount: number,
    method: RevolvingMethod,
): RevolvingResult {
    let rem = clampRevolvingBalance(balance);
    const apr = clampAprPercent(aprPercent);
    const monthly = clampMonthlyAmount(monthlyAmount);
    const monthlyRate = apr / 100 / 12;

    if (rem === 0 || monthly <= 0) {
        return {
            months: 0,
            totalPayment: 0,
            totalInterest: 0,
            firstMonthPayment: 0,
            cannotPayoff: rem > 0 && monthly <= 0,
            schedule: [],
        };
    }

    const firstInterest = Math.round(rem * monthlyRate);
    if (method === "payment-fixed" && monthly <= firstInterest) {
        return {
            months: 0,
            totalPayment: 0,
            totalInterest: 0,
            firstMonthPayment: monthly,
            cannotPayoff: true,
            schedule: [],
        };
    }

    const maxMonths = 600;
    const schedule: RevolvingScheduleRow[] = [];
    let totalPayment = 0;
    let totalInterest = 0;
    let month = 0;

    while (rem > 0 && month < maxMonths) {
        month += 1;
        const interest = Math.round(rem * monthlyRate);
        let principal = 0;
        let payment = 0;

        if (method === "principal-fixed") {
            principal = Math.min(rem, monthly);
            payment = principal + interest;
        } else {
            payment = Math.min(rem + interest, monthly);
            principal = Math.max(0, payment - interest);
        }

        rem = Math.max(0, rem - principal);
        totalPayment += payment;
        totalInterest += interest;

        if (schedule.length < 12) {
            schedule.push({
                month,
                payment,
                principal,
                interest,
                remainingBalance: rem,
            });
        }
    }

    return {
        months: month,
        totalPayment,
        totalInterest,
        firstMonthPayment: schedule[0]?.payment ?? 0,
        cannotPayoff: rem > 0,
        schedule,
    };
}
