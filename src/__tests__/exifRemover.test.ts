import { describe, it, expect } from "vitest";
import { stripMetadataFromJpegBytes } from "../utils/exifRemover";

describe("exifRemover utils", () => {
    it("JPEGバイナリからAPP1(Exif)とCOMセグメントを除去しSOI/SOSを保持すること", () => {
        // SOI (FF D8) + APP1 (FF E1 len=6 'Exif') + DQT (FF DB len=4 00 01) + EOI (FF D9)
        const sample = new Uint8Array([
            0xff, 0xd8,
            0xff, 0xe1, 0x00, 0x06, 0x45, 0x78, 0x69, 0x66,
            0xff, 0xfe, 0x00, 0x04, 0x41, 0x42,
            0xff, 0xdb, 0x00, 0x04, 0x00, 0x01,
            0xff, 0xd9,
        ]);
        const res = stripMetadataFromJpegBytes(sample);
        expect(res.isJpeg).toBe(true);
        expect(res.removedSegments).toBe(2);
        expect(Array.from(res.cleanedBytes)).toEqual([
            0xff, 0xd8,
            0xff, 0xdb, 0x00, 0x04, 0x00, 0x01,
            0xff, 0xd9,
        ]);
    });

    it("非JPEGバイト列を安全にそのまま返すこと", () => {
        const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47]);
        const res = stripMetadataFromJpegBytes(png);
        expect(res.isJpeg).toBe(false);
        expect(res.removedSegments).toBe(0);
    });
});
