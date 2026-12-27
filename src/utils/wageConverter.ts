export type WageUnit = "hourly" | "daily" | "monthly" | "annual";

export interface WageConvertInput {
    baseUnit: WageUnit;
    amount: number;
    hoursPerDay: number;
    daysPerWeek: number;
    bonusMonths: number;
}

export interface WageConvertResult {
    hourly: number;
    daily: number;
    weekly: number;
    monthly: number;
    annual: number;
    monthlyHours: number;
    annualHours: number;
}

export function clampWageAmount(raw: number): number {
    if (!Number.isFinite(raw)) return 0;
    return Math.max(0, Math.min(1_000_000_000, Math.round(raw)));
}

export function clampHoursPerDay(raw: number): number {
    if (!Number.isFinite(raw)) return 8;
    return Math.max(1, Math.min(24, Math.round(raw * 2) / 2));
}

export function clampDaysPerWeek(raw: number): number {
    if (!Number.isFinite(raw)) return 5;
    return Math.max(1, Math.min(7, Math.round(raw * 2) / 2));
}

export function clampWageBonusMonths(raw: number): number {
    if (!Number.isFinite(raw)) return 0;
    return Math.max(0, Math.min(12, Math.round(raw * 2) / 2));
}

export function convertWages(input: WageConvertInput): WageConvertResult {
    const amount = clampWageAmount(input.amount);
    const hoursPerDay = clampHoursPerDay(input.hoursPerDay);
    const daysPerWeek = clampDaysPerWeek(input.daysPerWeek);
    const bonusMonths = clampWageBonusMonths(input.bonusMonths);

    const weeksPerYear = 52;
    const annualDays = daysPerWeek * weeksPerYear;
    const annualHours = Math.max(1, annualDays * hoursPerDay);
    const monthlyHours = annualHours / 12;
    const totalPayMonths = 12 + bonusMonths;

    let monthly = 0;
    if (input.baseUnit === "hourly") {
        monthly = amount * monthlyHours;
    } else if (input.baseUnit === "daily") {
        monthly = (amount * annualDays) / 12;
    } else if (input.baseUnit === "monthly") {
        monthly = amount;
    } else {
        monthly = amount / totalPayMonths;
    }

    const annual = monthly * totalPayMonths;
    const daily = annual / Math.max(1, annualDays);
    const hourly = daily / hoursPerDay;
    const weekly = daily * daysPerWeek;

    return {
        hourly: Math.round(hourly),
        daily: Math.round(daily),
        weekly: Math.round(weekly),
        monthly: Math.round(monthly),
        annual: Math.round(annual),
        monthlyHours: Math.round(monthlyHours * 10) / 10,
        annualHours: Math.round(annualHours),
    };
}
