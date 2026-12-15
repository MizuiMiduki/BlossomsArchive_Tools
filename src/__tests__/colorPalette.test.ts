import { describe, expect, it } from "vitest";
import {
    formatCssVariables,
    generateHarmonyGroups,
    generateShadeScale,
    getAccessibleTextColor,
    getContrastRatio,
    parseAnyColorInput,
    rgbToCmyk,
    rgbToHsl,
} from "../utils/colorPalette";

describe("colorPalette utils", () => {
    it("HEX / RGB / HSL の各種カラーコード入力を正規化HEXへパースできること", () => {
        expect(parseAnyColorInput("#abc")).toBe("#aabbcc");
        expect(parseAnyColorInput("4338CA")).toBe("#4338ca");
        expect(parseAnyColorInput("rgb(255, 0, 128)")).toBe("#ff0080");
        expect(parseAnyColorInput("255, 0, 128")).toBe("#ff0080");
        expect(parseAnyColorInput("hsl(0, 100%, 50%)")).toBe("#ff0000");
        expect(parseAnyColorInput("hsl(0deg 100% 50%)")).toBe("#ff0000");
        expect(parseAnyColorInput("invalid")).toBeNull();
        expect(parseAnyColorInput("rgb(300, 0, 0)")).toBeNull();
        expect(parseAnyColorInput(`rgb(1${" ".repeat(10000)}2, 3)`)).toBeNull();
    });

    it("WCAGコントラスト比とアクセシブルな文字色を正しく計算すること", () => {
        expect(getContrastRatio("#ffffff", "#000000")).toBe(21);
        expect(getAccessibleTextColor("#000000")).toBe("#ffffff");
        expect(getAccessibleTextColor("#ffffff")).toBe("#0f172a");
    });

    it("10段階シェード、配色ハーモニー、CSS変数フォーマット、CMYK/HSL変換が正しいこと", () => {
        const shades = generateShadeScale("#4338ca");
        expect(shades).toHaveLength(10);
        expect(shades[0].step).toBe(50);
        expect(shades[9].step).toBe(900);

        const harmonies = generateHarmonyGroups("#ff0000");
        expect(harmonies).toHaveLength(5);
        expect(harmonies[0].colors[1].hex).toBe("#00ffff");

        const cssVars = formatCssVariables(shades);
        expect(cssVars).toContain("--color-50:");
        expect(cssVars).toContain("--color-900:");

        expect(rgbToHsl({ r: 255, g: 0, b: 0 })).toEqual({ h: 0, s: 100, l: 50 });
        expect(rgbToCmyk({ r: 0, g: 0, b: 0 })).toEqual({ c: 0, m: 0, y: 0, k: 100 });
    });
});
