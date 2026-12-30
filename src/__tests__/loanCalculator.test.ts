import { describe, it, expect } from "vitest";
import { calculateLoanSimulation } from "../utils/loanCalculator";

describe("loanCalculator utilities", () => {
    it("calculates equal_payment and equal_principal schedules accurately", () => {
        const eq = calculateLoanSimulation({
            principalManYen: 3000,
            annualRatePercent: 1.2,
            years: 35,
            method: "equal_payment",
        });
        expect(eq.principalYen).toBe(30000000);
        expect(eq.firstMonthPaymentYen).toBeGreaterThan(80000);
        expect(eq.totalPaymentYen).toBeGreaterThan(eq.principalYen);
        expect(eq.yearlySchedule.length).toBe(35);
        expect(eq.yearlySchedule[34].remainingBalanceYen).toBe(0);

        const prin = calculateLoanSimulation({
            principalManYen: 3000,
            annualRatePercent: 1.2,
            years: 35,
            method: "equal_principal",
        });
        expect(prin.firstMonthPaymentYen).toBeGreaterThan(prin.lastMonthPaymentYen);
        expect(prin.totalInterestYen).toBeLessThan(eq.totalInterestYen);
    });

    it("handles 0% interest rate without NaN", () => {
        const res = calculateLoanSimulation({
            principalManYen: 120,
            annualRatePercent: 0,
            years: 1,
            method: "equal_payment",
        });
        expect(res.firstMonthPaymentYen).toBe(100000);
        expect(res.totalInterestYen).toBe(0);
    });
});
