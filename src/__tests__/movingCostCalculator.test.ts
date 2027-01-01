import { describe, expect, it } from "vitest";
import { calculateMovingCost, clampMovingAmount } from "../utils/movingCostCalculator";

describe("movingCostCalculator", () => {
    it("初期費用と適正家賃比率を正しく計算できること", () => {
        const res = calculateMovingCost({
            rent: 80000,
            managementFee: 5000,
            depositMonths: 1,
            keyMoneyMonths: 1,
            brokerageMonths: 1.1,
            advanceRentMonths: 1,
            otherInitialFee: 45000,
            movingCompanyFee: 60000,
            furnitureBudget: 100000,
            monthlyTakeHome: 280000,
        });

        expect(res.monthlyHousing).toBe(85000);
        expect(res.depositAmount).toBe(80000);
        expect(res.keyMoneyAmount).toBe(80000);
        expect(res.brokerageAmount).toBe(88000);
        expect(res.advanceRentAmount).toBe(85000);
        expect(res.contractTotal).toBe(378000);
        expect(res.totalCost).toBe(538000);
        expect(res.rentRatioPercent).toBeCloseTo(30.4, 1);
        expect(res.rentJudgment).toBe("high");
    });

    it("異常値や負数が0にクランプされ NaN にならないこと", () => {
        expect(clampMovingAmount(Number.NaN)).toBe(0);
        expect(clampMovingAmount(-5000)).toBe(0);

        const res = calculateMovingCost({
            rent: -100,
            managementFee: Number.NaN,
            depositMonths: -1,
            keyMoneyMonths: 0,
            brokerageMonths: 0,
            advanceRentMonths: 0,
            otherInitialFee: 0,
            movingCompanyFee: 0,
            furnitureBudget: 0,
            monthlyTakeHome: 0,
        });
        expect(res.totalCost).toBe(0);
        expect(res.rentJudgment).toBe("unknown");
    });
});
