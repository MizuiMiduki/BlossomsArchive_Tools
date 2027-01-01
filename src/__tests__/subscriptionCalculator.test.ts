import { describe, it, expect } from "vitest";
import {
    calculateSubscriptionSummary,
    compareMonthlyVsAnnualPlan,
} from "../utils/subscriptionCalculator";

describe("subscriptionCalculator utils", () => {
    it("月額リストから年間・3年・5年合計を正しく計算できること", () => {
        const res = calculateSubscriptionSummary([
            { id: "1", name: "A", monthlyYen: 1000 },
            { id: "2", name: "B", monthlyYen: 500 },
        ]);
        expect(res.monthlyTotal).toBe(1500);
        expect(res.yearlyTotal).toBe(18000);
        expect(res.fiveYearTotal).toBe(90000);
    });

    it("月額と年額プランのお得度と損益分岐月数を計算できること", () => {
        const cmp = compareMonthlyVsAnnualPlan(1000, 9800);
        expect(cmp.yearlySavings).toBe(2200);
        expect(cmp.breakEvenMonths).toBe(10);
    });
});
