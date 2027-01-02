import { describe, expect, it } from "vitest";
import {
    clampThumbnailNumber,
    computeCoverDrawRect,
    computeMaskAlpha,
} from "../utils/thumbnailMaker";

describe("thumbnailMaker", () => {
    it("数値クランプが NaN や範囲外を安全に補正すること", () => {
        expect(clampThumbnailNumber(Number.NaN, 0, 10, 5)).toBe(5);
        expect(clampThumbnailNumber(-10, 0, 10, 5)).toBe(0);
        expect(clampThumbnailNumber(99, 0, 10, 5)).toBe(10);
    });

    it("深度マスクのアルファ計算が手前(>=threshold+feather)で255、奥(<=threshold-feather)で0になること", () => {
        expect(computeMaskAlpha(0.2, 0.55, 0.05)).toBe(0);
        expect(computeMaskAlpha(0.8, 0.55, 0.05)).toBe(255);
        const mid = computeMaskAlpha(0.55, 0.55, 0.05);
        expect(mid).toBeGreaterThan(100);
        expect(mid).toBeLessThan(160);
    });

    it("カバーフィットの描画矩形がアスペクト比に応じて中央配置されること", () => {
        const wide = computeCoverDrawRect(1600, 900, 1000, 1000);
        expect(wide.dh).toBe(1000);
        expect(wide.dw).toBeCloseTo(1777.78, 1);
        expect(wide.dx).toBeLessThan(0);
    });
});
