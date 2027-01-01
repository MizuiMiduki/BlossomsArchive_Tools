export interface PointCompareResult {
    earnedPoints: number;
    effectivePointPrice: number;
    discountPrice: number;
    betterOption: "point" | "discount" | "tie";
    savingsDiffYen: number;
    maxSpendForCapYen: number;
}

export function clampMoney(val: number): number {
    if (!Number.isFinite(val) || val < 0) return 0;
    return Math.min(100_000_000, Math.round(val));
}

export function clampPercent(val: number): number {
    if (!Number.isFinite(val) || val < 0) return 0;
    return Math.min(100, val);
}

export function comparePointVsDiscount(
    priceYen: number,
    pointRatePercent: number,
    discountRatePercent: number,
    pointCap = 0,
): PointCompareResult {
    const price = clampMoney(priceYen);
    const ptRate = clampPercent(pointRatePercent);
    const discRate = clampPercent(discountRatePercent);
    const cap = clampMoney(pointCap);

    const rawPoints = Math.floor(price * (ptRate / 100));
    const earnedPoints = cap > 0 ? Math.min(rawPoints, cap) : rawPoints;
    const effectivePointPrice = Math.max(0, price - earnedPoints);

    const discountPrice = Math.round(price * (1 - discRate / 100));
    const diff = Math.abs(effectivePointPrice - discountPrice);

    const betterOption =
        effectivePointPrice < discountPrice
            ? "point"
            : discountPrice < effectivePointPrice
              ? "discount"
              : "tie";

    const maxSpendForCapYen =
        cap > 0 && ptRate > 0 ? Math.floor(cap / (ptRate / 100)) : 0;

    return {
        earnedPoints,
        effectivePointPrice,
        discountPrice,
        betterOption,
        savingsDiffYen: diff,
        maxSpendForCapYen,
    };
}
