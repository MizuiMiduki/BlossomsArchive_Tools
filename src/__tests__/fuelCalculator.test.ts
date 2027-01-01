import { describe, it, expect } from "vitest";
import { calculateDriveCost, clampDriveNumber } from "../utils/fuelCalculator";

describe("fuelCalculator utils", () => {
    it("走行距離・燃費・単価・高速代・人数割りを正しく計算できること", () => {
        const res = calculateDriveCost(120, 15, 175, 2000, 2);
        // 120 / 15 = 8 L -> 8 * 175 = 1400 yen -> + 2000 = 3400 -> /2 = 1700
        expect(res.litersNeeded).toBe(8);
        expect(res.fuelCostYen).toBe(1400);
        expect(res.totalCostYen).toBe(3400);
        expect(res.perPersonYen).toBe(1700);
    });

    it("燃費0やNaN入力を安全に処理すること", () => {
        const zero = calculateDriveCost(100, 0, 175, 0, 0);
        expect(zero.litersNeeded).toBe(0);
        expect(zero.fuelCostYen).toBe(0);
        expect(clampDriveNumber(Number.NaN)).toBe(0);
    });
});
