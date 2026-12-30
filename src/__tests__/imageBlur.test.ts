import { describe, it, expect } from "vitest";
import { buildBlurredFilename, clampBlurStrength, normalizeRect } from "../utils/imageBlur";

describe("imageBlur utilities", () => {
    it("clamps blur strength and normalizes drag coordinates", () => {
        expect(clampBlurStrength(20)).toBe(20);
        expect(clampBlurStrength(1)).toBe(4);
        expect(clampBlurStrength(999)).toBe(48);
        expect(clampBlurStrength(Number.NaN)).toBe(16);

        const box = normalizeRect(0.8, 0.7, 0.2, 0.3);
        expect(box.x).toBeCloseTo(0.2);
        expect(box.y).toBeCloseTo(0.3);
        expect(box.w).toBeCloseTo(0.6);
        expect(box.h).toBeCloseTo(0.4);
    });

    it("builds masked output filename", () => {
        expect(buildBlurredFilename("receipt.jpg", "png")).toBe("receipt_masked.png");
        expect(buildBlurredFilename("car.png", "webp")).toBe("car_masked.webp");
    });
});
