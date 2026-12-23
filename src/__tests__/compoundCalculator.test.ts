import { describe, it, expect } from "vitest";
import {
    calculateCompoundSavings,
    calculateLoanRepayment,
} from "../utils/compoundCalculator";

describe("compoundCalculator utility", () => {
    it("calculateCompoundSavings が元本・積立・複利利息を年次で正確に算出すること", () => {
        const zeroRate = calculateCompoundSavings({
            initialAmount: 100_000,
            monthlyAmount: 10_000,
            annualRatePercent: 0,
            years: 5,
        });
        expect(zeroRate.totalPrincipal).toBe(700_000);
        expect(zeroRate.totalInterest).toBe(0);
        expect(zeroRate.finalBalance).toBe(700_000);
        expect(zeroRate.yearlyRows).toHaveLength(5);

        const withInterest = calculateCompoundSavings({
            initialAmount: 0,
            monthlyAmount: 30_000,
            annualRatePercent: 5,
            years: 20,
        });
        expect(withInterest.totalPrincipal).toBe(7_200_000);
        expect(withInterest.finalBalance).toBeGreaterThan(12_000_000);
        expect(withInterest.totalInterest).toBe(
            withInterest.finalBalance - withInterest.totalPrincipal,
        );
    });

    it("calculateLoanRepayment が金利0%・通常金利・境界値を安全に計算すること", () => {
        const zeroLoan = calculateLoanRepayment({
            loanAmount: 1_200_000,
            annualRatePercent: 0,
            years: 1,
        });
        expect(zeroLoan.monthlyPayment).toBe(100_000);
        expect(zeroLoan.totalInterest).toBe(0);

        const mortgage = calculateLoanRepayment({
            loanAmount: 30_000_000,
            annualRatePercent: 1.0,
            years: 35,
        });
        expect(mortgage.monthlyPayment).toBeGreaterThan(80_000);
        expect(mortgage.monthlyPayment).toBeLessThan(90_000);
        expect(mortgage.totalInterest).toBeGreaterThan(0);

        const nanSafe = calculateLoanRepayment({
            loanAmount: Number.NaN,
            annualRatePercent: Number.NaN,
            years: Number.NaN,
        });
        expect(nanSafe.monthlyPayment).toBe(0);
    });
});
