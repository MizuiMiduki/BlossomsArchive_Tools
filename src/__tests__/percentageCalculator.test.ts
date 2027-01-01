import { describe, it, expect } from "vitest";
import {
    calcPercentChangeApply,
    calcPercentDiff,
    calcPercentOf,
    calcRatioPercent,
} from "../utils/percentageCalculator";

describe("percentageCalculator utilities", () => {
    it("calculates all 4 percentage formulas accurately", () => {
        expect(calcRatioPercent(25, 200)).toBe(12.5);
        expect(calcRatioPercent(10, 0)).toBe(0);
        expect(calcPercentOf(10000, 15)).toBe(1500);
        expect(calcPercentChangeApply(5000, 20, true)).toBe(4000);
        expect(calcPercentChangeApply(5000, 20, false)).toBe(6000);
        expect(calcPercentDiff(1000, 1250)).toBe(25);
    });
});
