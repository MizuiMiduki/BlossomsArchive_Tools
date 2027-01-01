import { describe, it, expect } from "vitest";
import { calculateGachaProbability, clampDraws, clampRatePercent } from "../utils/gachaProbability";

describe("gachaProbability utils", () => {
    it("1%を100連したときの当選確率・0回確率・必要回数を正しく計算できること", () => {
        const res = calculateGachaProbability(1, 100, 1);
        expect(res.atLeastTargetPercent).toBeCloseTo(63.396765, 3);
        expect(res.zeroHitPercent).toBeCloseTo(36.603234, 3);
        expect(res.drawsFor90Percent).toBe(230);
    });

    it("複数枚抜きや0/NaN入力を安全に処理すること", () => {
        const two = calculateGachaProbability(1, 100, 2);
        expect(two.atLeastTargetPercent).toBeLessThan(63);
        expect(clampRatePercent(Number.NaN)).toBe(0);
        expect(clampDraws(-5)).toBe(0);
    });
});
