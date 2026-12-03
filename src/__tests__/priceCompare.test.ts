import { describe, it, expect } from "vitest";
import {
    clampNonNegative,
    normalizeQuantityToBase,
    calculateProductComparison,
    calculateQuickDiscount,
} from "../utils/priceCompare";

describe("priceCompare utilities", () => {
    it("clamps invalid/negative numbers and normalizes kg/L to g/ml", () => {
        expect(clampNonNegative(Number.NaN)).toBe(0);
        expect(clampNonNegative(-100)).toBe(0);
        expect(normalizeQuantityToBase(1.5, "kg")).toEqual({
            normalized: 1500,
            baseUnitLabel: "g",
        });
        expect(normalizeQuantityToBase(2, "L")).toEqual({
            normalized: 2000,
            baseUnitLabel: "ml",
        });
    });

    it("compares products and flags the cheapest unit price", () => {
        const results = calculateProductComparison([
            {
                id: "a",
                name: "A",
                price: 500,
                discountType: "percent",
                discountValue: 20,
                pointRatePercent: 0,
                quantity: 400,
                unit: "g",
            },
            {
                id: "b",
                name: "B",
                price: 1000,
                discountType: "yen",
                discountValue: 100,
                pointRatePercent: 10,
                quantity: 1,
                unit: "kg",
            },
        ]);

        // A: 400円 / 400g = 1.00円/g
        // B: 900円 - 90P = 810円 / 1000g = 0.81円/g -> cheapest
        expect(results[0].effectivePrice).toBe(400);
        expect(results[0].unitPrice).toBeCloseTo(1.0);
        expect(results[0].isCheapest).toBe(false);

        expect(results[1].effectivePrice).toBe(810);
        expect(results[1].unitPrice).toBeCloseTo(0.81);
        expect(results[1].isCheapest).toBe(true);
    });

    it("calculates quick discount, tax, coupon, and point cashback", () => {
        const q = calculateQuickDiscount(1000, 10, 20, 80, 10);
        // 1000 * 1.1 = 1100 -> -20% = 880 -> -80 coupon = 800 -> 10% point = 80P -> effective 720
        expect(q.taxIncludedPrice).toBe(1100);
        expect(q.afterDiscountPrice).toBe(800);
        expect(q.earnedPoints).toBe(80);
        expect(q.effectivePrice).toBe(720);
        expect(q.totalSaved).toBe(380);
    });
});
