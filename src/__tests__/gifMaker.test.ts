import { describe, it, expect } from "vitest";
import { calcEvenDimensions, sampleVideoTimestamps } from "../utils/gifMaker";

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

        expect(sampleVideoTimestamps(0, 0, 5, 10)).toEqual([]);
        expect(sampleVideoTimestamps(NaN, 0, 5, 10)).toEqual([]);
    });
});
