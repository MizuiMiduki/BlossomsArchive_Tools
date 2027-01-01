import { describe, it, expect } from "vitest";
import { calculateDividendPlan, clampTaxPercent, clampYieldPercent } from "../utils/dividendCalculator";

describe("dividendCalculator utils", () => {
    it("目標月間配当額から必要投資元本を正しく逆算できること", () => {
        const res = calculateDividendPlan("from-goal", 50000, 4, 0);
        // 50,000 * 12 = 600,000 / 0.04 = 15,000,000
        expect(res.requiredCapital).toBe(15000000);
        expect(res.annualNetDividend).toBe(600000);
    });

    it("元本からの計算と税率反映・境界値が正しく動作すること", () => {
        const res = calculateDividendPlan("from-capital", 10000000, 4, 20);
        expect(res.annualGrossDividend).toBe(400000);
        expect(res.annualNetDividend).toBe(320000);
        expect(clampYieldPercent(Number.NaN)).toBe(0);
        expect(clampTaxPercent(99)).toBe(60);
    });
});
