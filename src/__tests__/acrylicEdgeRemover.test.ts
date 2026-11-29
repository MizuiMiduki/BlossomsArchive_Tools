import { describe, it, expect } from "vitest";
import {
    detectAcrylicEdgeMaskPixels,
    buildForegroundHaloFromDepthMap,
    detectAcrylicEdgeWithAiDepth,
    detectAcrylicEdgeWithAiSegmentation,
    paintMaskBrushStroke,
    inpaintAcrylicEdgeRegion,
    buildMaskOverlayPixels,
} from "../utils/acrylicEdgeRemover";

describe("acrylicEdgeRemover utilities", () => {
    it("detectAcrylicEdgeMaskPixels: detects bright specular acrylic rim on dark background", () => {
        const w = 16;
        const h = 16;
        const rgba = new Uint8ClampedArray(w * h * 4);
        // 暗い背景 (30,40,50) の中に x=7..8 の明るい白いアクリル縁 (245,248,252)
        for (let y = 0; y < h; y++) {
            for (let x = 0; x < w; x++) {
                const o = (y * w + x) * 4;
                const isRim = x === 7 || x === 8;
                rgba[o] = isRim ? 245 : 30;
                rgba[o + 1] = isRim ? 248 : 40;
                rgba[o + 2] = isRim ? 252 : 50;
                rgba[o + 3] = 255;
            }
        }

        const mask = detectAcrylicEdgeMaskPixels(rgba, w, h, 0.6);
        // 縁の中心付近がマスクされ、離れた端 (x=0, x=15) はマスクされないこと
        expect(mask[8 * w + 7]).toBe(255);
        expect(mask[8 * w + 0]).toBe(0);
        expect(mask[8 * w + 15]).toBe(0);

        // 広い白領域（キャラクターの白い服や背景の大きなボケ）は誤選択されないこと
        const wideRgba = new Uint8ClampedArray(w * h * 4);
        for (let y = 0; y < h; y++) {
            for (let x = 0; x < w; x++) {
                const o = (y * w + x) * 4;
                const isWideWhite = x >= 4 && x <= 12 && y >= 4 && y <= 12;
                wideRgba[o] = isWideWhite ? 245 : 30;
                wideRgba[o + 1] = isWideWhite ? 245 : 35;
                wideRgba[o + 2] = isWideWhite ? 245 : 40;
                wideRgba[o + 3] = 255;
            }
        }
        const wideMask = detectAcrylicEdgeMaskPixels(wideRgba, w, h, 0.6);
        expect(wideMask[8 * w + 8]).toBe(0);

        // 明るい舗装上の暗い屈折アクリル縁も検出でき、空と建物の単なる境界線（両側異色）は誤検出しないこと
        const darkRimRgba = new Uint8ClampedArray(w * h * 4);
        for (let y = 0; y < h; y++) {
            for (let x = 0; x < w; x++) {
                const o = (y * w + x) * 4;
                const isDarkRim = x === 7 || x === 8;
                darkRimRgba[o] = isDarkRim ? 25 : 175;
                darkRimRgba[o + 1] = isDarkRim ? 28 : 178;
                darkRimRgba[o + 2] = isDarkRim ? 35 : 182;
                darkRimRgba[o + 3] = 255;
            }
        }
        const darkRimMask = detectAcrylicEdgeMaskPixels(darkRimRgba, w, h, 0.6);
        expect(darkRimMask[8 * w + 7]).toBe(255);

        const stepEdgeRgba = new Uint8ClampedArray(w * h * 4);
        for (let y = 0; y < h; y++) {
            for (let x = 0; x < w; x++) {
                const o = (y * w + x) * 4;
                const isRight = x >= 8;
                stepEdgeRgba[o] = isRight ? 220 : 30;
                stepEdgeRgba[o + 1] = isRight ? 230 : 35;
                stepEdgeRgba[o + 2] = isRight ? 245 : 40;
                stepEdgeRgba[o + 3] = 255;
            }
        }
        const stepMask = detectAcrylicEdgeMaskPixels(stepEdgeRgba, w, h, 0.6);
        expect(stepMask[8 * w + 8]).toBe(0);
    });

    it("paintMaskBrushStroke: interpolates strokes and supports erase mode", () => {
        const w = 20;
        const h = 20;
        const mask = new Uint8Array(w * h);

        paintMaskBrushStroke(mask, w, h, 2, 10, 17, 10, 3, false);
        expect(mask[10 * w + 2]).toBe(255);
        expect(mask[10 * w + 10]).toBe(255);
        expect(mask[10 * w + 17]).toBe(255);
        expect(mask[0 * w + 0]).toBe(0);

        // 保護(消しゴム)ブラシで中央を戻す
        paintMaskBrushStroke(mask, w, h, 10, 10, 10, 10, 3, true);
        expect(mask[10 * w + 10]).toBe(0);
    });

    it("inpaintAcrylicEdgeRegion: fills masked acrylic rim with surrounding background colors", () => {
        const w = 12;
        const h = 12;
        const rgba = new Uint8ClampedArray(w * h * 4);
        const mask = new Uint8Array(w * h);

        for (let y = 0; y < h; y++) {
            for (let x = 0; x < w; x++) {
                const o = (y * w + x) * 4;
                if (x >= 5 && x <= 6) {
                    // 白いアクリル縁
                    rgba[o] = 255;
                    rgba[o + 1] = 255;
                    rgba[o + 2] = 255;
                    mask[y * w + x] = 255;
                } else {
                    // 緑の背景 (40, 140, 70)
                    rgba[o] = 40;
                    rgba[o + 1] = 140;
                    rgba[o + 2] = 70;
                }
                rgba[o + 3] = 255;
            }
        }

        const out = inpaintAcrylicEdgeRegion(rgba, mask, w, h, {
            characterProtectStrength: 0.8,
            maxPasses: 20,
        });
        const centerO = (6 * w + 5) * 4;
        expect(out[centerO]).toBeLessThan(80);
        expect(out[centerO + 1]).toBeGreaterThan(110);
        expect(out[centerO + 2]).toBeLessThan(100);
    });

    it("buildMaskOverlayPixels: renders semi-transparent rose overlay only on masked pixels", () => {
        const mask = new Uint8Array([0, 255, 128, 0]);
        const overlay = buildMaskOverlayPixels(mask, 2, 2);
        expect(overlay[3]).toBe(0);
        expect(overlay[4]).toBe(244);
        expect(overlay[7]).toBeGreaterThan(100);
        expect(overlay[15]).toBe(0);
    });

    it("buildForegroundHaloFromDepthMap: isolates perimeter ring around foreground object", () => {
        const w = 64;
        const h = 64;
        const depth = new Float32Array(w * h);
        for (let y = 0; y < h; y++) {
            for (let x = 0; x < w; x++) {
                // Foreground square [20..44, 20..44] has depth 0.9, background 0.1
                depth[y * w + x] = x >= 20 && x <= 44 && y >= 20 && y <= 44 ? 0.9 : 0.1;
            }
        }
        const halo = buildForegroundHaloFromDepthMap(depth, w, h, w, h, 8, 2);
        // Deep interior (center 32,32) and far background (2,2) must be excluded (0)
        expect(halo[32 * w + 32]).toBe(0);
        expect(halo[2 * w + 2]).toBe(0);
        // Perimeter ring just outside foreground (x=16, y=32) must be active (255)
        expect(halo[32 * w + 16]).toBe(255);
    });

    it("detectAcrylicEdgeWithAiDepth: detects foreground perimeter rim while excluding interior and background lines", () => {
        const w = 80;
        const h = 80;
        const rgba = new Uint8ClampedArray(w * h * 4);
        const depth = new Float32Array(w * h);

        for (let y = 0; y < h; y++) {
            for (let x = 0; x < w; x++) {
                const idx = (y * w + x) * 4;
                rgba[idx] = 80;
                rgba[idx + 1] = 85;
                rgba[idx + 2] = 95;
                rgba[idx + 3] = 255;

                // Foreground subject occupies [25..55, 25..55]
                depth[y * w + x] = x >= 25 && x <= 55 && y >= 25 && y <= 55 ? 0.9 : 0.1;
            }
        }

        // 1) Acrylic rim just outside foreground perimeter at x = 21 (y = 25..55)
        for (let y = 25; y <= 55; y++) {
            const idx = (y * w + 21) * 4;
            rgba[idx] = 248;
            rgba[idx + 1] = 248;
            rgba[idx + 2] = 252;
        }
        // 2) Sharp bright line INSIDE character interior at x = 40 (y = 30..50)
        for (let y = 30; y <= 50; y++) {
            const idx = (y * w + 40) * 4;
            rgba[idx] = 248;
            rgba[idx + 1] = 248;
            rgba[idx + 2] = 252;
        }
        // 3) Sharp bright pole in DISTANT background at x = 5 (y = 10..70)
        for (let y = 10; y <= 70; y++) {
            const idx = (y * w + 5) * 4;
            rgba[idx] = 248;
            rgba[idx + 1] = 248;
            rgba[idx + 2] = 252;
        }

        const mask = detectAcrylicEdgeWithAiDepth(rgba, depth, w, h, w, h, 0.7);
        // Perimeter acrylic rim must be detected
        expect(mask[40 * w + 21]).toBeGreaterThan(0);
        // Character interior line and distant background pole must NOT be detected
        expect(mask[40 * w + 40]).toBe(0);
        expect(mask[40 * w + 5]).toBe(0);

        // 4) Character interior highlight (5px inside foreground at x = 30) must NOT be eroded
        for (let y = 28; y <= 52; y++) {
            const idx = (y * w + 30) * 4;
            rgba[idx] = 248;
            rgba[idx + 1] = 248;
            rgba[idx + 2] = 252;
        }
        const nearEdgeMask = detectAcrylicEdgeWithAiDepth(rgba, depth, w, h, w, h, 0.7);
        expect(nearEdgeMask[40 * w + 30]).toBe(0);
    });

    it("detectAcrylicEdgeMaskPixels: detects bipolar bright+dark double-band acrylic refraction rim", () => {
        const w = 24;
        const h = 24;
        const rgba = new Uint8ClampedArray(w * h * 4);
        for (let y = 0; y < h; y++) {
            for (let x = 0; x < w; x++) {
                const o = (y * w + x) * 4;
                if (x === 10 || x === 11) {
                    // Bright inner specular band
                    rgba[o] = 245;
                    rgba[o + 1] = 245;
                    rgba[o + 2] = 248;
                } else if (x === 12 || x === 13) {
                    // Dark outer refraction band
                    rgba[o] = 28;
                    rgba[o + 1] = 30;
                    rgba[o + 2] = 34;
                } else {
                    // Neutral pavement
                    rgba[o] = 135;
                    rgba[o + 1] = 138;
                    rgba[o + 2] = 132;
                }
                rgba[o + 3] = 255;
            }
        }
        const mask = detectAcrylicEdgeMaskPixels(rgba, w, h, 0.6);
        expect(mask[12 * w + 10]).toBeGreaterThan(0);
        expect(mask[12 * w + 12]).toBeGreaterThan(0);
        expect(mask[12 * w + 2]).toBe(0);
    });

    it("detectAcrylicEdgeWithAiSegmentation: detects rim outside opaque character while protecting character interior and distant background", () => {
        const w = 80;
        const h = 80;
        const rgba = new Uint8ClampedArray(w * h * 4);
        const alpha = new Float32Array(w * h);

        for (let y = 0; y < h; y++) {
            for (let x = 0; x < w; x++) {
                const idx = (y * w + x) * 4;
                rgba[idx] = 80;
                rgba[idx + 1] = 85;
                rgba[idx + 2] = 95;
                rgba[idx + 3] = 255;

                // Opaque printed character [28..52, 28..52] = 0.98, clear acrylic [22..58, 22..58] = 0.45
                if (x >= 28 && x <= 52 && y >= 28 && y <= 52) {
                    alpha[y * w + x] = 0.98;
                } else if (x >= 22 && x <= 58 && y >= 22 && y <= 58) {
                    alpha[y * w + x] = 0.45;
                } else {
                    alpha[y * w + x] = 0.02;
                }
            }
        }

        // 1) Acrylic rim at x = 22 (y = 24..56)
        for (let y = 24; y <= 56; y++) {
            const idx = (y * w + 22) * 4;
            rgba[idx] = 248;
            rgba[idx + 1] = 248;
            rgba[idx + 2] = 252;
        }
        // 2) Character eye/bangs line inside opaque character at x = 40
        for (let y = 32; y <= 48; y++) {
            const idx = (y * w + 40) * 4;
            rgba[idx] = 248;
            rgba[idx + 1] = 248;
            rgba[idx + 2] = 252;
        }
        // 3) Distant background pole at x = 6
        for (let y = 10; y <= 70; y++) {
            const idx = (y * w + 6) * 4;
            rgba[idx] = 248;
            rgba[idx + 1] = 248;
            rgba[idx + 2] = 252;
        }

        const mask = detectAcrylicEdgeWithAiSegmentation(rgba, alpha, w, h, w, h, 0.65);
        expect(mask[40 * w + 22]).toBeGreaterThan(0);
        expect(mask[40 * w + 40]).toBe(0);
        expect(mask[40 * w + 6]).toBe(0);
    });
});
