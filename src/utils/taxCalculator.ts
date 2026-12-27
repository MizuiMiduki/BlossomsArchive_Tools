export type TaxMode = "exclude-to-include" | "include-to-exclude";
export type TaxRate = 10 | 8;
export type TaxRounding = "floor" | "round" | "ceil";

export interface TaxCalcResult {
    inputAmount: number;
    amountExcludingTax: number;
    taxAmount: number;
    amountIncludingTax: number;
}

export interface TaxLineItem {
    id: number;
    label: string;
    amount: number;
    rate: TaxRate;
}

export interface TaxBatchSummary {
    subtotal10: number;
    tax10: number;
    subtotal8: number;
    tax8: number;
    totalExcludingTax: number;
    totalTax: number;
    totalIncludingTax: number;
}

export function applyRounding(value: number, rounding: TaxRounding): number {
    if (!Number.isFinite(value)) return 0;
    if (rounding === "ceil") return Math.ceil(value);
    if (rounding === "round") return Math.round(value);
    return Math.floor(value);
}

export function clampYenAmount(raw: number): number {
    if (!Number.isFinite(raw)) return 0;
    return Math.max(0, Math.min(999_999_999, Math.floor(raw)));
}

export function calculateTax(
    rawAmount: number,
    rate: TaxRate,
    mode: TaxMode,
    rounding: TaxRounding,
): TaxCalcResult {
    const amount = clampYenAmount(rawAmount);
    if (mode === "exclude-to-include") {
        const taxAmount = applyRounding((amount * rate) / 100, rounding);
        return {
            inputAmount: amount,
            amountExcludingTax: amount,
            taxAmount,
            amountIncludingTax: amount + taxAmount,
        };
    }
    // 税込 → 税抜（インボイス方式に準じた割り戻し）
    const excl = applyRounding((amount * 100) / (100 + rate), rounding);
    const taxAmount = Math.max(0, amount - excl);
    return {
        inputAmount: amount,
        amountExcludingTax: excl,
        taxAmount,
        amountIncludingTax: amount,
    };
}

export function calculateBatchTax(
    items: ReadonlyArray<TaxLineItem>,
    mode: TaxMode,
    rounding: TaxRounding,
): TaxBatchSummary {
    let subtotal10 = 0;
    let subtotal8 = 0;
    for (const item of items) {
        const val = clampYenAmount(item.amount);
        if (item.rate === 10) subtotal10 += val;
        else subtotal8 += val;
    }
    const r10 = calculateTax(subtotal10, 10, mode, rounding);
    const r8 = calculateTax(subtotal8, 8, mode, rounding);
    return {
        subtotal10: r10.amountExcludingTax,
        tax10: r10.taxAmount,
        subtotal8: r8.amountExcludingTax,
        tax8: r8.taxAmount,
        totalExcludingTax: r10.amountExcludingTax + r8.amountExcludingTax,
        totalTax: r10.taxAmount + r8.taxAmount,
        totalIncludingTax: r10.amountIncludingTax + r8.amountIncludingTax,
    };
}
