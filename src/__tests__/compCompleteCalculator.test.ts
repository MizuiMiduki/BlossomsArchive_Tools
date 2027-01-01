import { describe, it, expect } from "vitest";
import { calculateCompComplete, clampTotalTypes } from "../utils/compCompleteCalculator";

describe("compCompleteCalculator utils", () => {
    it("1個入りのクーポンコレクター問題期待値を厳密計算できること", () => {
        // N=10, k=1 => 10 * H_10 = 29.28968
        const res = calculateCompComplete(10, 1, 500, "distinct-in-pack");
        expect(res.expectedPacks).toBeCloseTo(29.28968, 3);
        expect(res.packsFor90Percent).toBeGreaterThan(res.packsFor50Percent);
    });

    it("1パック2個以上入り（被りなし／被りあり）の両方を正しく計算できること", () => {
        const distinct = calculateCompComplete(10, 2, 500, "distinct-in-pack");
        const indep = calculateCompComplete(10, 2, 500, "independent");
        // Distinct in pack should need slightly fewer packs than independent draws
        expect(distinct.expectedPacks).toBeLessThan(indep.expectedPacks);
        expect(distinct.expectedPacks).toBeGreaterThan(10);
        expect(clampTotalTypes(Number.NaN)).toBe(1);
    });
});
