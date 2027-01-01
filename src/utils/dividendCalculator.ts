export type DividendMode = "from-goal" | "from-capital";

export interface DividendResult {
    requiredCapital: number;
    annualGrossDividend: number;
    annualNetDividend: number;
    monthlyNetDividend: number;
    effectiveNetYieldPercent: number;
}

export function clampDividendAmount(val: number): number {
    if (!Number.isFinite(val) || val < 0) return 0;
    return Math.min(10_000_000_000, Math.round(val));
}

export function clampYieldPercent(val: number): number {
    if (!Number.isFinite(val) || val < 0) return 0;
    return Math.min(30, val);
}

export function clampTaxPercent(val: number): number {
    if (!Number.isFinite(val) || val < 0) return 0;
    return Math.min(60, val);
}

export function calculateDividendPlan(
    mode: DividendMode,
    amountYen: number,
    yieldPercent: number,
    taxRatePercent: number,
): DividendResult {
    const safeAmount = clampDividendAmount(amountYen);
    const yieldRate = clampYieldPercent(yieldPercent) / 100;
    const taxFactor = 1 - clampTaxPercent(taxRatePercent) / 100;
    const effectiveNetYieldRate = yieldRate * taxFactor;

    if (mode === "from-goal") {
        // amountYen = target monthly net dividend
        const monthlyNetDividend = safeAmount;
        const annualNetDividend = monthlyNetDividend * 12;
        const requiredCapital =
            effectiveNetYieldRate > 0 ? Math.round(annualNetDividend / effectiveNetYieldRate) : 0;
        const annualGrossDividend = Math.round(requiredCapital * yieldRate);
        return {
            requiredCapital,
            annualGrossDividend,
            annualNetDividend,
            monthlyNetDividend,
            effectiveNetYieldPercent: effectiveNetYieldRate * 100,
        };
    }

    // amountYen = invested capital
    const requiredCapital = safeAmount;
    const annualGrossDividend = Math.round(requiredCapital * yieldRate);
    const annualNetDividend = Math.round(annualGrossDividend * taxFactor);
    return {
        requiredCapital,
        annualGrossDividend,
        annualNetDividend,
        monthlyNetDividend: Math.round(annualNetDividend / 12),
        effectiveNetYieldPercent: effectiveNetYieldRate * 100,
    };
}
