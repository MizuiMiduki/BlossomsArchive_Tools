import { describe, it, expect } from "vitest";
import { buildBoxShadowCss, buildLinearGradientCss, hexToRgba } from "../utils/cssGenerator";

describe("cssGenerator utils", () => {
    it("linear-gradient と box-shadow のCSS文字列を正しく生成できること", () => {
        expect(buildLinearGradientCss(135, "#6366f1", "#ec4899")).toBe(
            "background: linear-gradient(135deg, #6366f1, #ec4899);",
        );
        expect(buildBoxShadowCss(0, 12, 24, -4, "#0f172a", 20, true)).toBe(
            "box-shadow: inset 0px 12px 24px -4px rgba(15, 23, 42, 0.20);",
        );
        expect(hexToRgba("invalid", 50)).toBe("rgba(15, 23, 42, 0.50)");
    });
});
