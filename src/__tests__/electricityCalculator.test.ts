import { describe, it, expect } from "vitest";
import { calculateElectricityCost, clampNonNegative } from "../utils/electricityCalculator";

describe("electricityCalculator utils", () => {
    it("500Wを1日8時間・31円/kWhで30日使った電気代を計算できること", () => {
        const res = calculateElectricityCost(500, 8, 31, 30);
        // 0.5 kW * 8h = 4 kWh/day -> 124 yen/day -> 3720 yen/month
        expect(res.kwhPerDay).toBe(4);
        expect(res.costPerDay).toBe(124);
        expect(res.costPerMonth).toBe(3720);
        expect(res.costPerYear).toBe(124 * 365);
    });

    it("NaNや負数・上限を安全にクランプすること", () => {
        expect(clampNonNegative(Number.NaN, 100)).toBe(0);
        expect(clampNonNegative(-10, 100)).toBe(0);
        expect(clampNonNegative(500, 100)).toBe(100);
    });
});
