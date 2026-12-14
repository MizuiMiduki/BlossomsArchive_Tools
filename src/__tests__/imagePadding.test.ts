import { describe, expect, it } from "vitest";
import {
    buildPaddedFileName,
    calculatePaddedCanvasLayout,
    clampFiniteNumber,
    normalizeHexColor,
    resolveTargetAspectRatio,
} from "../utils/imagePadding";

describe("imagePadding utils", () => {
    it("横長画像を1:1にすると上下に等間隔の余白がつくこと", () => {
        const layout = calculatePaddedCanvasLayout({
            sourceWidth: 1200,
            sourceHeight: 800,
            targetWidthRatio: 1,
            targetHeightRatio: 1,
        });
        expect(layout.canvasWidth).toBe(1200);
        expect(layout.canvasHeight).toBe(1200);
        expect(layout.paddingTop).toBe(200);
        expect(layout.paddingBottom).toBe(200);
        expect(layout.paddingLeft).toBe(0);
        expect(layout.paddingRight).toBe(0);
        expect(layout.direction).toBe("vertical");
    });

    it("縦長画像を16:9にすると左右に余白がつくこと", () => {
        const layout = calculatePaddedCanvasLayout({
            sourceWidth: 900,
            sourceHeight: 900,
            targetWidthRatio: 16,
            targetHeightRatio: 9,
        });
        expect(layout.canvasWidth).toBe(1600);
        expect(layout.canvasHeight).toBe(900);
        expect(layout.paddingLeft).toBe(350);
        expect(layout.paddingRight).toBe(350);
        expect(layout.paddingTop).toBe(0);
        expect(layout.paddingBottom).toBe(0);
        expect(layout.direction).toBe("horizontal");
    });

    it("配置指定(start/end)で余白の偏りを制御できること", () => {
        const startLayout = calculatePaddedCanvasLayout({
            sourceWidth: 1000,
            sourceHeight: 500,
            targetWidthRatio: 1,
            targetHeightRatio: 1,
            alignment: "start",
        });
        expect(startLayout.paddingTop).toBe(0);
        expect(startLayout.paddingBottom).toBe(500);

        const endLayout = calculatePaddedCanvasLayout({
            sourceWidth: 1000,
            sourceHeight: 500,
            targetWidthRatio: 1,
            targetHeightRatio: 1,
            alignment: "end",
        });
        expect(endLayout.paddingTop).toBe(500);
        expect(endLayout.paddingBottom).toBe(0);
    });

    it("外周追加余白と最大解像度制限、およびNaN入力を安全に処理すること", () => {
        const layout = calculatePaddedCanvasLayout({
            sourceWidth: 1000,
            sourceHeight: 1000,
            targetWidthRatio: 1,
            targetHeightRatio: 1,
            extraMarginPercent: 10,
            maxCanvasDimension: 1000,
        });
        expect(layout.canvasWidth).toBe(1000);
        expect(layout.canvasHeight).toBe(1000);
        expect(layout.direction).toBe("both");
        expect(layout.drawWidth).toBeLessThan(1000);

        expect(clampFiniteNumber(Number.NaN, 0, 10, 5)).toBe(5);
        expect(clampFiniteNumber(Number.POSITIVE_INFINITY, 1, 10, 5)).toBe(5);
    });

    it("HEXカラー正規化・比率解決・ファイル名生成が正しく動作すること", () => {
        expect(normalizeHexColor("#ABC")).toBe("#aabbcc");
        expect(normalizeHexColor("#112233")).toBe("#112233");
        expect(normalizeHexColor("invalid", "#000000")).toBe("#000000");

        const ratio = resolveTargetAspectRatio("custom", 21, 9);
        expect(ratio.widthRatio).toBe(21);
        expect(ratio.heightRatio).toBe(9);

        expect(buildPaddedFileName("photo.jpg", "4:5", "image/png")).toBe("photo_padded_4x5.png");
        expect(buildPaddedFileName("photo.png", "custom", "image/jpeg")).toBe("photo_padded_custom.jpg");
    });
});
