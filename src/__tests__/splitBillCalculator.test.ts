import { describe, it, expect } from "vitest";
import { calculateSplitBill, clampAmount, clampCount } from "../utils/splitBillCalculator";

describe("splitBillCalculator utils", () => {
    it("均等割りと傾斜配分・端数切り上げを正しく計算できること", () => {
        const equal = calculateSplitBill(10000, 0, 4, 0, 100);
        expect(equal.normalPerPerson).toBe(2500);
        expect(equal.collectedTotal).toBe(10000);

        const tilted = calculateSplitBill(24000, 1, 3, 1, 100);
        expect(tilted.totalPeople).toBe(5);
        expect(tilted.highPerPerson).toBeGreaterThan(tilted.normalPerPerson);
        expect(tilted.normalPerPerson).toBeGreaterThan(tilted.lowPerPerson);
        expect(tilted.collectedTotal).toBeGreaterThanOrEqual(24000);
    });

    it("人数0やNaN入力を安全に処理すること", () => {
        const zero = calculateSplitBill(10000, 0, 0, 0, 100);
        expect(zero.totalPeople).toBe(0);
        expect(zero.collectedTotal).toBe(0);
        expect(clampCount(Number.NaN)).toBe(0);
        expect(clampAmount(-500)).toBe(0);
    });
});
