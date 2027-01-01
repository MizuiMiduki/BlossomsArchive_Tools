import { describe, it, expect } from "vitest";
import { clampCropRect, computeAspectCropRect } from "../utils/imageCropper";

describe("imageCropper utils", () => {
    it("アスペクト比から中央最大クロップ領域を正しく計算できること", () => {
        const square = computeAspectCropRect(1920, 1080, 1);
        expect(square).toEqual({ x: 420, y: 0, width: 1080, height: 1080 });

        const wide = computeAspectCropRect(1000, 1000, 16 / 9);
        expect(wide.width).toBe(1000);
        expect(wide.height).toBe(563);
        expect(wide.x).toBe(0);
    });

    it("範囲外座標やNaNを画像境界内に安全クランプすること", () => {
        const clamped = clampCropRect({ x: -10, y: 9999, width: Number.NaN, height: 5000 }, 800, 600);
        expect(clamped.x).toBe(0);
        expect(clamped.y).toBe(599);
        expect(clamped.width).toBe(800);
        expect(clamped.height).toBe(1);
    });
});
