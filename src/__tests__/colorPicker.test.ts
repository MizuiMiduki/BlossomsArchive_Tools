import { describe, it, expect } from "vitest";
import {
    buildPickedColorInfo,
    extractDominantColorsFromRgba,
    rgbToHex,
} from "../utils/colorPicker";

describe("colorPicker", () => {
    it("RGBからHEX・HSL・コントラスト向けテキスト色を正しく生成すること", () => {
        expect(rgbToHex(255, 0, 128)).toBe("#FF0080");
        const dark = buildPickedColorInfo(15, 23, 42);
        expect(dark.hex).toBe("#0F172A");
        expect(dark.textColor).toBe("#ffffff");

        const light = buildPickedColorInfo(248, 250, 252);
        expect(light.textColor).toBe("#111827");
    });

    it("RGBA配列から透明ピクセルを除外して主要カラーを抽出できること", () => {
        const pixels = new Uint8ClampedArray([
            255, 0, 0, 255,
            255, 0, 0, 255,
            0, 0, 255, 255,
            0, 255, 0, 0, // transparent -> ignored
        ]);
        const palette = extractDominantColorsFromRgba(pixels, 3);
        expect(palette.length).toBe(2);
        expect(palette[0].hex).toBe("#FF0000");
        expect(palette[1].hex).toBe("#0000FF");
    });
});
