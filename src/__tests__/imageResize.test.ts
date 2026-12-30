import { describe, it, expect } from "vitest";
import { buildResizedFilename, calcTargetDimensions, clampPixelDimension } from "../utils/imageResize";

describe("imageResize utilities", () => {
    it("calculates target dimensions with and without aspect ratio", () => {
        expect(calcTargetDimensions(1600, 900, 800, 600, true)).toEqual({ width: 800, height: 450 });
        expect(calcTargetDimensions(1600, 900, 800, 600, false)).toEqual({ width: 800, height: 600 });
        expect(clampPixelDimension(Number.NaN)).toBe(800);
        expect(clampPixelDimension(99999)).toBe(8000);
    });

    it("builds unique resized filenames", () => {
        const used = new Set<string>();
        expect(buildResizedFilename("banner.png", 1200, 675, "webp", used)).toBe("banner_1200x675.webp");
        expect(buildResizedFilename("banner.jpg", 1200, 675, "webp", used)).toBe("banner_1200x675_2.webp");
    });
});
