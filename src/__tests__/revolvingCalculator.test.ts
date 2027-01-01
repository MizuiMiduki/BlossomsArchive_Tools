import { describe, it, expect } from "vitest";
import { calculateRevolvingPayoff, clampAprPercent, clampRevolvingBalance } from "../utils/revolvingCalculator";

describe("revolvingCalculator utils", () => {
    it("元利定額と元金定額の完済月数・利息を正しく計算できること", () => {
        const res = calculateRevolvingPayoff(300000, 15, 10000, "payment-fixed");
        expect(res.cannotPayoff).toBe(false);
        expect(res.months).toBeGreaterThan(30);
        expect(res.totalInterest).toBeGreaterThan(60000);
        expect(res.totalPayment).toBe(300000 + res.totalInterest);

        const pFixed = calculateRevolvingPayoff(300000, 15, 10000, "principal-fixed");
        expect(pFixed.months).toBe(30);
        expect(pFixed.firstMonthPayment).toBe(13750);
    });

    it("支払額が初月利息以下の場合に完済不可フラグを返すこと", () => {
        const res = calculateRevolvingPayoff(500000, 15, 5000, "payment-fixed");
        expect(res.cannotPayoff).toBe(true);
        expect(clampRevolvingBalance(Number.NaN)).toBe(0);
        expect(clampAprPercent(100)).toBe(50);
    });
});
