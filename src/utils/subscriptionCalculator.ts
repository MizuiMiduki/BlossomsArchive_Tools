export interface SubscriptionItem {
    id: string;
    name: string;
    monthlyYen: number;
}

export interface SubscriptionSummary {
    monthlyTotal: number;
    yearlyTotal: number;
    threeYearTotal: number;
    fiveYearTotal: number;
}

export interface AnnualPlanComparison {
    monthlyYearlyCost: number;
    annualPlanCost: number;
    yearlySavings: number;
    discountPercent: number;
    breakEvenMonths: number;
}

export function clampSubMoney(val: number): number {
    if (!Number.isFinite(val) || val < 0) return 0;
    return Math.min(10_000_000, Math.round(val));
}

export function calculateSubscriptionSummary(
    items: ReadonlyArray<SubscriptionItem>,
): SubscriptionSummary {
    const monthlyTotal = items.reduce(
        (sum, item) => sum + clampSubMoney(item.monthlyYen),
        0,
    );
    return {
        monthlyTotal,
        yearlyTotal: monthlyTotal * 12,
        threeYearTotal: monthlyTotal * 36,
        fiveYearTotal: monthlyTotal * 60,
    };
}

export function compareMonthlyVsAnnualPlan(
    monthlyPriceYen: number,
    annualPlanYen: number,
): AnnualPlanComparison {
    const m = clampSubMoney(monthlyPriceYen);
    const a = clampSubMoney(annualPlanYen);
    const monthlyYearlyCost = m * 12;
    const yearlySavings = monthlyYearlyCost - a;
    const discountPercent =
        monthlyYearlyCost > 0 ? (yearlySavings / monthlyYearlyCost) * 100 : 0;
    const breakEvenMonths = m > 0 ? Math.ceil(a / m) : 0;

    return {
        monthlyYearlyCost,
        annualPlanCost: a,
        yearlySavings,
        discountPercent,
        breakEvenMonths,
    };
}
