import { describe, it, expect } from "vitest";
import {
    buildConvertedFilename,
    clampQualityPercent,
    getExtensionForFormat,
} from "../utils/imageConverter";

describe("imageConverter utilities", () => {
    it("clamps quality percent safely", () => {
        expect(clampQualityPercent(95)).toBe(95);
        expect(clampQualityPercent(2)).toBe(10);
        expect(clampQualityPercent(200)).toBe(100);
        expect(clampQualityPercent(Number.NaN)).toBe(90);
    });

    it("generates unique converted filenames with correct extensions", () => {
        expect(getExtensionForFormat("image/png")).toBe("png");
        expect(getExtensionForFormat("image/jpeg")).toBe("jpg");
        expect(getExtensionForFormat("image/webp")).toBe("webp");

        const used = new Set<string>();
        expect(buildConvertedFilename("sample.webp", "image/png", used)).toBe("sample.png");
        expect(buildConvertedFilename("sample.jpg", "image/png", used)).toBe("sample_2.png");
    });
});
