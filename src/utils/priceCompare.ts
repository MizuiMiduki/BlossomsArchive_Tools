export type QuantityUnit = "g" | "kg" | "ml" | "L" | "pcs";
export type DiscountType = "percent" | "yen";

export interface CompareProductInput {
    id: string;
    name: string;
    price: number;
    discountType: DiscountType;
    discountValue: number;
    pointRatePercent: number;
    quantity: number;
    unit: QuantityUnit;
}

export interface CompareProductResult {
    id: string;
    name: string;
    basePrice: number;
    discountedPrice: number;
    earnedPoints: number;
    effectivePrice: number;
    normalizedQuantity: number;
    baseUnitLabel: "g" | "ml" | "個";
    unitPrice: number; // 1g / 1ml / 1個あたり
    per100Price: number; // 100g / 100mlあたり（個の場合は10個あたり）
    effectiveDiscountRate: number;
    isCheapest: boolean;
}

export interface QuickDiscountResult {
    taxIncludedPrice: number;
    afterDiscountPrice: number;
    earnedPoints: number;
    effectivePrice: number;
    totalSaved: number;
    effectiveSavePercent: number;
}

export function clampNonNegative(value: number, max = 100_000_000): number {
    if (!Number.isFinite(value)) return 0;
    return Math.max(0, Math.min(max, value));
}

export function normalizeQuantityToBase(
    quantity: number,
    unit: QuantityUnit,
): { normalized: number; baseUnitLabel: "g" | "ml" | "個" } {
    const q = clampNonNegative(quantity, 10_000_000);
    if (unit === "kg") return { normalized: q * 1000, baseUnitLabel: "g" };
    if (unit === "g") return { normalized: q, baseUnitLabel: "g" };
    if (unit === "L") return { normalized: q * 1000, baseUnitLabel: "ml" };
    if (unit === "ml") return { normalized: q, baseUnitLabel: "ml" };
    return { normalized: q, baseUnitLabel: "個" };
}

export function calculateProductComparison(
    products: CompareProductInput[],
    pointOnOriginalPrice = false,
): CompareProductResult[] {
    const rawResults = products.map((p) => {
        const basePrice = clampNonNegative(p.price);
        const discountVal = clampNonNegative(p.discountValue);
        const discountAmount =
            p.discountType === "percent"
                ? Math.round((basePrice * Math.min(100, discountVal)) / 100)
                : Math.min(basePrice, Math.round(discountVal));
        const discountedPrice = Math.max(0, basePrice - discountAmount);

        const pointRate = Math.min(100, clampNonNegative(p.pointRatePercent, 100));
        const pointTarget = pointOnOriginalPrice ? basePrice : discountedPrice;
        const earnedPoints = Math.floor((pointTarget * pointRate) / 100);
        const effectivePrice = Math.max(0, discountedPrice - earnedPoints);

        const { normalized, baseUnitLabel } = normalizeQuantityToBase(p.quantity, p.unit);
        const unitPrice = normalized > 0 ? effectivePrice / normalized : 0;
        const factor = baseUnitLabel === "個" ? 1 : 100;
        const per100Price = unitPrice * factor;

        const effectiveDiscountRate =
            basePrice > 0 ? ((basePrice - effectivePrice) / basePrice) * 100 : 0;

        return {
            id: p.id,
            name: p.name.trim() || "商品",
            basePrice,
            discountedPrice,
            earnedPoints,
            effectivePrice,
            normalizedQuantity: normalized,
            baseUnitLabel,
            unitPrice,
            per100Price,
            effectiveDiscountRate,
            isCheapest: false,
        };
    });

    const validUnitPrices = rawResults
        .filter((r) => r.normalizedQuantity > 0 && r.effectivePrice >= 0)
        .map((r) => r.unitPrice);

    if (validUnitPrices.length >= 2) {
        const minUnitPrice = Math.min(...validUnitPrices);
        for (const res of rawResults) {
            if (res.normalizedQuantity > 0 && Math.abs(res.unitPrice - minUnitPrice) < 1e-9) {
                res.isCheapest = true;
            }
        }
    }

    return rawResults;
}

export function calculateQuickDiscount(
    price: number,
    taxRatePercent: 0 | 8 | 10,
    discountPercent: number,
    couponYen: number,
    pointRatePercent: number,
): QuickDiscountResult {
    const safePrice = clampNonNegative(price);
    const taxIncludedPrice = Math.round(safePrice * (1 + taxRatePercent / 100));
    const safeDiscount = Math.min(100, clampNonNegative(discountPercent, 100));
    const safeCoupon = clampNonNegative(couponYen);
    const afterPercent = Math.round(taxIncludedPrice * (1 - safeDiscount / 100));
    const afterDiscountPrice = Math.max(0, afterPercent - safeCoupon);

    const safePointRate = Math.min(100, clampNonNegative(pointRatePercent, 100));
    const earnedPoints = Math.floor((afterDiscountPrice * safePointRate) / 100);
    const effectivePrice = Math.max(0, afterDiscountPrice - earnedPoints);
    const totalSaved = Math.max(0, taxIncludedPrice - effectivePrice);
    const effectiveSavePercent =
        taxIncludedPrice > 0 ? (totalSaved / taxIncludedPrice) * 100 : 0;

    return {
        taxIncludedPrice,
        afterDiscountPrice,
        earnedPoints,
        effectivePrice,
        totalSaved,
        effectiveSavePercent,
    };
}
