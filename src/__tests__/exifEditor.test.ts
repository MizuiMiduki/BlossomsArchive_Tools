import { describe, it, expect } from "vitest";
import {
    applyMultiplierToFields,
    buildBatchOutputFilename,
    buildUpdatedJpegDataUrl,
    cleanExifText,
    computeBatchItemFields,
    dataUrlToUint8Array,
    EMPTY_EXIF_FIELDS,
    formatShutterSpeed,
    parseRational,
    parseShutterSpeedInput,
    shutterSpeedToRational,
    toRational,
} from "../utils/exifEditor";

describe("exifEditor utilities", () => {
    it("parses and converts rational values safely", () => {
        expect(parseRational([28, 10])).toBeCloseTo(2.8);
        expect(parseRational([10, 0])).toBeNull();
        expect(parseRational(NaN)).toBeNull();
        expect(toRational(280.4, 10)).toEqual([2804, 10]);
        expect(toRational(-5, 10)).toEqual([0, 10]);
    });

    it("formats and parses shutter speed strings", () => {
        expect(formatShutterSpeed(1 / 250)).toBe("1/250");
        expect(formatShutterSpeed(2.5)).toBe("2.5");
        expect(parseShutterSpeedInput("1/250")).toBeCloseTo(0.004);
        expect(parseShutterSpeedInput("2s")).toBe(2);
        expect(parseShutterSpeedInput("0")).toBeNull();
        expect(shutterSpeedToRational("1/500")).toEqual([1, 500]);
        expect(shutterSpeedToRational("2")).toEqual([20, 10]);
    });

    it("applies x1.4 and x2.0 teleconverter multipliers accurately", () => {
        const base = {
            ...EMPTY_EXIF_FIELDS,
            focalLength: 200,
            focalLength35mm: 200,
            fNumber: 2.8,
        };
        const x14 = applyMultiplierToFields(base, 1.4, true);
        expect(x14.focalLength).toBe(280);
        expect(x14.focalLength35mm).toBe(280);
        expect(x14.fNumber).toBe(3.9);

        const x20 = applyMultiplierToFields(base, 2.0, true);
        expect(x20.focalLength).toBe(400);
        expect(x20.focalLength35mm).toBe(400);
        expect(x20.fNumber).toBe(5.6);

        const focalOnly = applyMultiplierToFields(base, 1.5, false);
        expect(focalOnly.focalLength).toBe(300);
        expect(focalOnly.fNumber).toBe(2.8);
    });

    it("strips control characters and builds updated EXIF via piexif", () => {
        expect(cleanExifText("SONY\u0000\u0007 ILCE-7M4")).toBe("SONY ILCE-7M4");

        let dumpedObj: Record<string, Record<number, unknown>> = {};
        const fakePiexif = {
            ImageIFD: { Make: 271, Model: 272 },
            ExifIFD: {
                LensMake: 42035,
                LensModel: 42036,
                FocalLength: 37386,
                FocalLengthIn35mmFilm: 41989,
                FNumber: 33437,
                ExposureTime: 33434,
                ISOSpeedRatings: 34855,
                DateTimeOriginal: 36867,
            },
            load: () => ({
                "0th": { 271: "SONY" },
                Exif: {},
                GPS: { 1: "N" },
                "1st": {},
            }),
            dump: (obj: Record<string, Record<number, unknown>>) => {
                dumpedObj = obj;
                return "EXIF_BYTES";
            },
            insert: (_bytes: string, url: string) => `${url}#updated`,
        };

        const res = buildUpdatedJpegDataUrl(
            "data:image/jpeg;base64,AAA",
            {
                ...EMPTY_EXIF_FIELDS,
                make: "SONY",
                model: "ILCE-7M4",
                lensModel: "FE 70-200mm + 1.4x",
                focalLength: 280,
                focalLength35mm: 280,
                fNumber: 4,
                exposureTimeInput: "1/1000",
                iso: 800,
            },
            fakePiexif,
            { stripGps: true },
        );

        expect(res).toBe("data:image/jpeg;base64,AAA#updated");
        expect(dumpedObj["GPS"]).toEqual({});
        expect(dumpedObj["Exif"][37386]).toEqual([2800, 10]);
        expect(dumpedObj["Exif"][33437]).toEqual([40, 10]);
        expect(dumpedObj["Exif"][33434]).toEqual([1, 1000]);
        expect(dumpedObj["Exif"][34855]).toBe(800);
    });

    it("computeBatchItemFields が各画像の元EXIFに共通上書きと倍率を適用すること", () => {
        const photoA = { ...EMPTY_EXIF_FIELDS, focalLength: 200, focalLength35mm: 200, fNumber: 2.8, iso: 400 };
        const photoB = { ...EMPTY_EXIF_FIELDS, focalLength: 70, focalLength35mm: 105, fNumber: 4, iso: 800 };
        const overrides = { lensModel: "Telephoto + 2.0x" };

        const outA = computeBatchItemFields(photoA, overrides, 2.0, true);
        const outB = computeBatchItemFields(photoB, overrides, 2.0, true);

        expect(outA.focalLength).toBe(400);
        expect(outA.fNumber).toBe(5.6);
        expect(outA.iso).toBe(400);
        expect(outA.lensModel).toBe("Telephoto + 2.0x");

        expect(outB.focalLength).toBe(140);
        expect(outB.focalLength35mm).toBe(210);
        expect(outB.fNumber).toBe(8);
        expect(outB.iso).toBe(800);
        expect(outB.lensModel).toBe("Telephoto + 2.0x");
    });

    it("dataUrlToUint8Array と buildBatchOutputFilename が安全に動作すること", () => {
        const bytes = dataUrlToUint8Array("data:image/jpeg;base64,SGVsbG8=");
        expect(Array.from(bytes)).toEqual([72, 101, 108, 108, 111]);

        const used = new Set<string>();
        expect(buildBatchOutputFilename("DSC_001.jpg", used)).toBe("DSC_001_exif_edited.jpg");
        expect(buildBatchOutputFilename("DSC_001.png", used)).toBe("DSC_001_exif_edited_2.jpg");
    });
});
