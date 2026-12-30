import { describe, it, expect } from "vitest";
import {
    hexToRgb,
    normalizeHex,
    rgbToCmyk,
    rgbToHex,
    rgbToHsl,
} from "../utils/colorConverter";

describe("colorConverter utilities", () => {
    it("normalizes and converts HEX / RGB / HSL / CMYK accurately", () => {
        expect(normalizeHex("F0A")).toBe("#ff00aa");
        expect(normalizeHex("invalid")).toBeNull();
        expect(hexToRgb("#4f46e5")).toEqual({ r: 79, g: 70, b: 229 });
        expect(rgbToHex(79, 70, 229)).toBe("#4f46e5");
        expect(rgbToHsl(255, 0, 0)).toEqual({ h: 0, s: 100, l: 50 });
        expect(rgbToCmyk(0, 0, 0)).toEqual({ c: 0, m: 0, y: 0, k: 100 });
    });
});
