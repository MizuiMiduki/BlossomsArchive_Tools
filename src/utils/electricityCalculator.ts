export interface ElectricityResult {
    kwhPerHour: number;
    kwhPerDay: number;
    costPerHour: number;
    costPerDay: number;
    costPerMonth: number;
    costPerYear: number;
}

export function clampNonNegative(val: number, max: number): number {
    if (!Number.isFinite(val) || val < 0) return 0;
    return Math.min(max, val);
}

export function calculateElectricityCost(
    watts: number,
    hoursPerDay: number,
    yenPerKwh: number,
    daysPerMonth = 30,
): ElectricityResult {
    const w = clampNonNegative(watts, 1_000_000);
    const h = clampNonNegative(hoursPerDay, 24);
    const rate = clampNonNegative(yenPerKwh, 1000);
    const days = clampNonNegative(daysPerMonth, 31);

    const kwhPerHour = w / 1000;
    const kwhPerDay = kwhPerHour * h;
    const costPerHour = kwhPerHour * rate;
    const costPerDay = kwhPerDay * rate;
    const costPerMonth = costPerDay * days;
    const costPerYear = costPerDay * 365;

    return {
        kwhPerHour,
        kwhPerDay,
        costPerHour,
        costPerDay,
        costPerMonth,
        costPerYear,
    };
}
