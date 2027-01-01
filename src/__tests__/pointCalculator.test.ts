import { describe, it, expect } from "vitest";
import { comparePointVsDiscount } from "../utils/pointCalculator";

describe("pointCalculator utils", () => {
    it("ポイント還元と現金値引きを比較し、上限到達額を計算できること", () => {
        const res = comparePointVsDiscount(10000, 20, 18, 0);
        expect(res.earnedPoints).toBe(2000);
        expect(res.effectivePointPrice).toBe(8000);
        expect(res.discountPrice).toBe(8200);
        expect(res.betterOption).toBe("point");
        expect(res.savingsDiffYen).toBe(200);

        const capped = comparePointVsDiscount(50000, 20, 18, 3000);
        expect(capped.earnedPoints).toBe(3000);
        expect(capped.maxSpendForCapYen).toBe(15000);
        expect(capped.betterOption).toBe("discount");
    });
});
