import { describe, it, expect } from "vitest";
import { calcEvenDimensions, sampleVideoTimestamps, stripFileExtension } from "../utils/gifMaker";
import { encodeGif } from "../utils/gifEncoder";

describe("gifMaker video conversion utilities", () => {
    it("calcEvenDimensions returns even dimensions >= 2 for H.264 MP4", () => {
        const d1 = calcEvenDimensions(1921, 1081, 720);
        expect(d1.width % 2).toBe(0);
        expect(d1.height % 2).toBe(0);
        expect(d1.width).toBe(720);

        const d2 = calcEvenDimensions(15, 9, 480);
        expect(d2.width).toBe(14);
        expect(d2.height).toBe(8);
    });

    it("sampleVideoTimestamps generates bounded finite frame timestamps", () => {
        const ts = sampleVideoTimestamps(10, 2, 5, 10, 120);
        expect(ts.length).toBe(50);
        expect(ts[0]).toBe(2);
        expect(ts[ts.length - 1]).toBeLessThan(7);

        const capped = sampleVideoTimestamps(60, 0, 30, 15, 30);
        expect(capped.length).toBe(30);

        const highFps = sampleVideoTimestamps(10, 0, 2, 60, 300);
        expect(highFps.length).toBe(120);

        expect(sampleVideoTimestamps(0, 0, 5, 10)).toEqual([]);
        expect(sampleVideoTimestamps(NaN, 0, 5, 10)).toEqual([]);
    });

    it("stripFileExtension preserves original base name without extension", () => {
        expect(stripFileExtension("my_clip.mp4")).toBe("my_clip");
        expect(stripFileExtension("trip.2026.mov")).toBe("trip.2026");
        expect(stripFileExtension("", "gif_video")).toBe("gif_video");
    });

    it("encodeGif with Floyd-Steinberg dithering produces valid GIF89a for smooth gradients", () => {
        const w = 32;
        const h = 16;
        const rgba = new Uint8ClampedArray(w * h * 4);
        for (let y = 0; y < h; y++) {
            for (let x = 0; x < w; x++) {
                const i = (y * w + x) * 4;
                rgba[i] = Math.round((x / (w - 1)) * 255);
                rgba[i + 1] = Math.round((y / (h - 1)) * 255);
                rgba[i + 2] = 128;
                rgba[i + 3] = 255;
            }
        }
        const bytes = encodeGif({ width: w, height: h, frames: [{ rgba, delayMs: 80 }], dither: true });
        expect(String.fromCharCode(...bytes.slice(0, 6))).toBe("GIF89a");
        expect(bytes[bytes.length - 1]).toBe(0x3b);
    });
});
