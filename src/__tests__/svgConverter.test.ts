import { describe, it, expect } from "vitest";
import {
    buildSvgOutputFilename,
    clampSvgScale,
    extractSvgBaseDimensions,
    sanitizeSvgForRaster,
} from "../utils/svgConverter";

describe("svgConverter utilities", () => {
    it("extracts dimensions and clamps scale safely", () => {
        expect(clampSvgScale(4)).toBe(4);
        expect(clampSvgScale(0)).toBe(1);
        expect(clampSvgScale(Number.NaN)).toBe(2);

        expect(
            extractSvgBaseDimensions('<svg viewBox="0 0 320 180" width="100%" height="100%"></svg>'),
        ).toEqual({ width: 320, height: 180 });
        expect(buildSvgOutputFilename("logo.svg", "png")).toBe("logo.png");
    });

    it("strips script tags and event handlers when sanitizing SVG", () => {
        const dirty = '<svg viewBox="0 0 100 100"><script>alert(1)</script><rect onload="alert(2)" width="10" height="10"/></svg>';
        const clean = sanitizeSvgForRaster(dirty);
        expect(clean).not.toContain("<script");
        expect(clean).not.toContain("onload");
    });
});
