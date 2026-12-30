import { describe, it, expect } from "vitest";
import { calculateBmiAndBmr, getBmiCategoryLabel } from "../utils/bmiCalculator";

describe("bmiCalculator utilities", () => {
    it("calculates BMI, standard weight, and BMR accurately", () => {
        const res = calculateBmiAndBmr(170, 63.6, 30, "male");
        expect(res.bmi).toBe(22.0);
        expect(res.category).toBe("普通体重 (標準)");
        expect(res.standardWeightKg).toBe(63.6);
        expect(res.bmrKcal).toBeGreaterThan(1400);
    });

    it("maps BMI categories properly", () => {
        expect(getBmiCategoryLabel(17.5)).toBe("低体重 (やせ型)");
        expect(getBmiCategoryLabel(27.0)).toBe("肥満 (1度)");
    });
});
