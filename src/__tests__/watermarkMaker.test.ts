import { describe, it, expect } from "vitest";
import {
    clampWatermarkAngle,
    clampWatermarkOpacity,
    clampWatermarkScale,
    computeWatermarkFontPx,
    sanitizeWatermarkColor,
} from "../utils/watermarkMaker";

describe("watermarkMaker", () => {
    it("不透明度・サイズ倍率・角度を安全な範囲にクランプすること", () => {
        expect(clampWatermarkOpacity(Number.NaN)).toBe(0.3);
        expect(clampWatermarkOpacity(2)).toBe(0.9);
        expect(clampWatermarkOpacity(0)).toBe(0.05);

        expect(clampWatermarkScale(Number.POSITIVE_INFINITY)).toBe(4);
        expect(clampWatermarkScale(20)).toBe(10);
        expect(clampWatermarkScale(0)).toBe(1);

        expect(clampWatermarkAngle(-100)).toBe(-60);
        expect(clampWatermarkAngle(100)).toBe(60);
    });

    it("カラーコード検証とフォントサイズ算出が正しく動作すること", () => {
        expect(sanitizeWatermarkColor("#e11d48")).toBe("#e11d48");
        expect(sanitizeWatermarkColor("javascript:alert(1)")).toBe("#ffffff");
        expect(computeWatermarkFontPx(1000, 800, 5)).toBe(40);
        expect(computeWatermarkFontPx(100, 100, 1)).toBe(12);
    });
});
