import { describe, it, expect } from "vitest";
import {
    createDefaultMockupConfig,
    clampMockupNumber,
    calculateMockupDimensions,
} from "../utils/screenshotMockup";
import {
    UNIT_CATEGORIES,
    PAPER_SIZES,
    convertUnitValue,
    formatConvertedNumber,
} from "../utils/unitConverter";
import {
    buildIcoFromPngBuffers,
    buildWebManifestJson,
    buildFaviconHtmlSnippet,
    clampFaviconNumber,
} from "../utils/faviconGenerator";
import {
    clampAudioNumber,
    formatAudioDuration,
    estimateWavBytes,
    estimateAudioBytes,
    encodePcmWavBytes,
    encodePcmAiffBytes,
    encodeMp3Blob,
    AUDIO_FORMAT_OPTIONS,
} from "../utils/videoToAudio";
import {
    parseIsoDateUTC,
    formatIsoDateUTC,
    calculateDateDiff,
    addDateOffset,
    convertEpochToTimezones,
    projectLatLonToMap,
    searchTimezoneCities,
} from "../utils/dateTimezoneCalculator";

describe("screenshotMockup utils", () => {
    it("デフォルト設定とクランプが正しく動作すること", () => {
        const cfg = createDefaultMockupConfig();
        expect(cfg.bgPreset).toBe("ocean");
        expect(cfg.frameStyle).toBe("window_dots");
        expect(clampMockupNumber(NaN, 0, 30, 12)).toBe(12);
        expect(clampMockupNumber(99, 0, 30, 12)).toBe(30);
        expect(clampMockupNumber(-5, 0, 30, 12)).toBe(0);
    });

    it("モックアップキャンバス寸法がアスペクト比に応じて計算されること", () => {
        const auto = calculateMockupDimensions(1200, 800, "auto", 10, 40);
        expect(auto.canvasWidth).toBeGreaterThan(1200);
        expect(auto.canvasHeight).toBeGreaterThan(840);

        const square = calculateMockupDimensions(1200, 800, "1:1", 10, 40);
        expect(square.canvasWidth).toBe(square.canvasHeight);

        const wide = calculateMockupDimensions(800, 1200, "16:9", 10, 0);
        expect(wide.canvasWidth / wide.canvasHeight).toBeCloseTo(16 / 9, 1);
    });
});

describe("unitConverter utils", () => {
    it("長さ・重さ・データ容量・温度・面積が正確に変換されること", () => {
        expect(convertUnitValue("length", 1, "km", "m")).toBeCloseTo(1000, 6);
        expect(convertUnitValue("length", 1, "inch", "cm")).toBeCloseTo(2.54, 6);
        expect(convertUnitValue("weight", 1, "kg", "g")).toBeCloseTo(1000, 6);
        expect(convertUnitValue("data", 1, "GB", "MB")).toBeCloseTo(1000, 6);
        expect(convertUnitValue("temperature", 100, "C", "F")).toBeCloseTo(212, 6);
        expect(convertUnitValue("temperature", 0, "C", "K")).toBeCloseTo(273.15, 6);
        expect(convertUnitValue("area", 1, "tsubo", "m2")).toBeCloseTo(3.305785, 4);
    });

    it("不正な数値入力でNaNを返さず0にフォールバックすること", () => {
        expect(convertUnitValue("length", NaN, "m", "cm")).toBe(0);
        expect(formatConvertedNumber(NaN)).toBe("0");
        expect(UNIT_CATEGORIES.length).toBeGreaterThanOrEqual(5);
        expect(PAPER_SIZES.some((p) => p.name === "A4")).toBe(true);
    });
});

describe("faviconGenerator utils", () => {
    it("マルチサイズICOバイナリヘッダとエントリ数が正しく生成されること", () => {
        const fakePng16 = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 1, 2]);
        const fakePng32 = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 3, 4, 5]);
        const ico = buildIcoFromPngBuffers([
            { size: 16, pngBytes: fakePng16 },
            { size: 32, pngBytes: fakePng32 },
        ]);

        // ICONDIR header: 0x00, 0x00, 0x01, 0x00, count=2
        expect(ico[0]).toBe(0);
        expect(ico[1]).toBe(0);
        expect(ico[2]).toBe(1);
        expect(ico[3]).toBe(0);
        expect(ico[4]).toBe(2);
        expect(ico[5]).toBe(0);
        expect(ico.byteLength).toBe(6 + 2 * 16 + fakePng16.byteLength + fakePng32.byteLength);
    });

    it("空配列ではエラーを投げ、ManifestとHTMLスニペットが有効であること", () => {
        expect(() => buildIcoFromPngBuffers([])).toThrow();
        expect(clampFaviconNumber(NaN, 0, 100, 10)).toBe(10);

        const manifest = JSON.parse(buildWebManifestJson("MyApp", "#000000", "#ffffff"));
        expect(manifest.name).toBe("MyApp");
        expect(manifest.icons).toHaveLength(2);

        const html = buildFaviconHtmlSnippet();
        expect(html).toContain('rel="icon"');
        expect(html).toContain('rel="apple-touch-icon"');
    });
});

describe("videoToAudio utils", () => {
    it("PCM WAVヘッダとモノラル/ノーマライズ/フェード処理が正しく動作すること", () => {
        const ch0 = new Float32Array([0.5, -0.5, 0.25, -0.25]);
        const ch1 = new Float32Array([0.5, -0.5, 0.25, -0.25]);
        const wav = encodePcmWavBytes([ch0, ch1], 44100, {
            mono: true,
            normalize: true,
            fadeInSec: 0,
            fadeOutSec: 0,
        });

        const ascii = (start: number, len: number) =>
            String.fromCharCode(...wav.slice(start, start + len));
        expect(ascii(0, 4)).toBe("RIFF");
        expect(ascii(8, 4)).toBe("WAVE");
        expect(ascii(12, 4)).toBe("fmt ");
        expect(ascii(36, 4)).toBe("data");
        // Mono 4 samples * 2 bytes = 8 data bytes + 44 header = 52 bytes
        expect(wav.byteLength).toBe(52);
    });

    it("時間フォーマット・容量見積もり・クランプが正しく動作すること", () => {
        expect(formatAudioDuration(125)).toBe("2:05");
        expect(formatAudioDuration(NaN)).toBe("0:00");
        expect(clampAudioNumber(Infinity, 0, 10, 1)).toBe(1);
        expect(estimateWavBytes(1, 44100, 2)).toBe(44 + 44100 * 2 * 2);
        expect(estimateAudioBytes("mp3", 10, 44100, 2)).toBeLessThan(estimateAudioBytes("wav", 10, 44100, 2));
        expect(AUDIO_FORMAT_OPTIONS.map((f) => f.id)).toEqual(["mp3", "wav", "m4a", "aiff"]);
    });

    it("AIFFとMP3エンコードが有効なヘッダ/バイト列を生成すること", async () => {
        const ch0 = new Float32Array(2048).fill(0.1);
        const ch1 = new Float32Array(2048).fill(-0.1);
        const aiff = encodePcmAiffBytes([ch0, ch1], 44100);
        const ascii = (start: number, len: number) =>
            String.fromCharCode(...aiff.slice(start, start + len));
        expect(ascii(0, 4)).toBe("FORM");
        expect(ascii(8, 4)).toBe("AIFF");
        expect(ascii(12, 4)).toBe("COMM");

        const mp3Blob = await encodeMp3Blob([ch0, ch1], 44100, { mono: true });
        expect(mp3Blob.type).toBe("audio/mpeg");
        expect(mp3Blob.size).toBeGreaterThan(0);
    });
});

describe("dateTimezoneCalculator utils", () => {
    it("日付差分・加減算・タイムゾーン変換が正しく計算されること", () => {
        const d = parseIsoDateUTC("2026-01-15");
        expect(d).not.toBeNull();
        expect(formatIsoDateUTC(d!)).toBe("2026-01-15");

        const diff = calculateDateDiff("2026-01-01", "2026-01-15");
        expect(diff).toEqual({
            totalDays: 14,
            weeks: 2,
            remainingDays: 0,
            hours: 336,
            direction: "future",
        });

        const added = addDateOffset("2026-01-31", 1, "days");
        expect(added?.iso).toBe("2026-02-01");

        const zones = convertEpochToTimezones(Date.UTC(2026, 0, 1, 0, 0, 0));
        expect(zones.length).toBeGreaterThanOrEqual(5);
        expect(zones.some((z) => z.id === "Asia/Tokyo")).toBe(true);
        expect(zones.some((z) => z.id === "Africa/Cairo")).toBe(true);

        const pos = projectLatLonToMap(0, 0);
        expect(pos).toEqual({ x: 360, y: 180 });

        const candidates = searchTimezoneCities("バンコク", ["Asia/Tokyo"]);
        expect(candidates.some((c) => c.id === "Asia/Bangkok")).toBe(true);

        const customZones = convertEpochToTimezones(Date.UTC(2026, 0, 1, 0, 0, 0), [
            { id: "Asia/Bangkok" },
        ]);
        expect(customZones[0].mapX).toBeGreaterThan(360);
    });
});
