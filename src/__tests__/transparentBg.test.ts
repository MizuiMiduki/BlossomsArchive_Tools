import { describe, it, expect } from "vitest";
import {
    buildBgOutputFilename,
    calcCoverPlacement,
    calcForegroundPlacement,
    clampPaddingPercent,
} from "../utils/transparentBg";

describe("transparentBg utilities", () => {
    it("clamps padding percent and calculates foreground placement", () => {
        expect(clampPaddingPercent(-10)).toBe(0);
        expect(clampPaddingPercent(80)).toBe(40);
        expect(clampPaddingPercent(NaN)).toBe(0);

        expect(calcForegroundPlacement(1000, 500, 0)).toEqual({
            x: 0,
            y: 0,
            width: 1000,
            height: 500,
        });
        expect(calcForegroundPlacement(1000, 500, 10)).toEqual({
            x: 100,
            y: 50,
            width: 800,
            height: 400,
        });
    });

    it("calculates cover placement for background image", () => {
        const res = calcCoverPlacement(1000, 500, 500, 500);
        expect(res.width).toBe(1000);
        expect(res.height).toBe(500);
        expect(res.x).toBe(-250);
        expect(res.y).toBe(0);
    });

    it("builds output filename inheriting original base name", () => {
        expect(buildBgOutputFilename("character.png", "image/png")).toBe("character_bg.png");
        expect(buildBgOutputFilename("icon.webp", "image/jpeg")).toBe("icon_bg.jpg");
        expect(buildBgOutputFilename("", "image/webp")).toBe("image_bg.webp");
    });
});
