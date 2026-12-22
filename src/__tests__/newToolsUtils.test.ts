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
    getTrimmedDurationSec,
    AUDIO_FORMAT_OPTIONS,
} from "../utils/videoToAudio";
import { encodeGif } from "../utils/gifEncoder";
import { calcFitDimensions, parseGifFrames } from "../utils/gifMaker";
import { computeSignatureBounds } from "../utils/signaturePad";
import { computeRmsAndPeak, clampTestFreq } from "../utils/audioDeviceTest";
import { evaluateRegexSafe } from "../utils/regexTester";
import { clampFontNumber } from "../utils/fontPreview";
import { getRelatedTools } from "../utils/relatedTools";
import {
    autoAdjustForegroundForContrast,
    evaluateWcagContrast,
    getContrastRatio,
} from "../utils/contrastChecker";
import { analyzeJapaneseWriting } from "../utils/writingChecker";
import { getNextScreenPatternIndex } from "../utils/screenTest";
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

        expect(getTrimmedDurationSec(10, 2, 6)).toBe(4);
        const trimmedWav = encodePcmWavBytes(
            [new Float32Array(8000).fill(0.1)],
            8000,
            { trimStartSec: 0.25, trimEndSec: 0.75 },
        );
        // 0.5s * 8000Hz * 2 bytes + 44 header = 8044 bytes
        expect(trimmedWav.byteLength).toBe(8044);
    });
});

describe("A1-A5 new tool utils", () => {
    it("gifMaker: GIF生成とparseGifFramesによるコマ抜きが動作すること", () => {
        expect(calcFitDimensions(1000, 500, 480)).toEqual({ width: 480, height: 240 });
        const rgba = new Uint8ClampedArray(4 * 4 * 4).fill(255);
        const gifBytes = encodeGif({
            width: 4,
            height: 4,
            frames: [{ rgba, delayMs: 100 }, { rgba, delayMs: 120 }],
        });
        const extracted = parseGifFrames(gifBytes);
        expect(extracted.length).toBe(2);
        expect(extracted[0].width).toBe(4);
        expect(extracted[0].height).toBe(4);
    });

    it("signaturePad: ストロークのバウンディングボックスが計算されること", () => {
        expect(computeSignatureBounds([])).toBeNull();
        const b = computeSignatureBounds(
            [{ points: [{ x: 100, y: 100 }, { x: 200, y: 150 }], color: "#000", width: 4 }],
            10,
        );
        expect(b).not.toBeNull();
        expect(b!.width).toBeGreaterThan(100);
    });

    it("audioDeviceTest: RMS/dB計算と周波数クランプが動作すること", () => {
        expect(clampTestFreq(NaN)).toBe(440);
        expect(clampTestFreq(50000)).toBe(20000);
        const stats = computeRmsAndPeak(new Float32Array([0.5, -0.5, 0.5, -0.5]));
        expect(stats.rmsLinear).toBeCloseTo(0.5, 2);
        expect(stats.rmsDb).toBeCloseTo(-6, 0);
    });

    it("regexTester: 正規表現の評価・ゼロ長マッチ防止・不正構文エラーが動作すること", () => {
        const res = evaluateRegexSafe("\\d{3}-\\d{4}", "g", "〒100-0001");
        expect(res.ok).toBe(true);
        expect(res.matches).toHaveLength(1);
        expect(res.matches[0].text).toBe("100-0001");

        const bad = evaluateRegexSafe("[unclosed", "g", "abc");
        expect(bad.ok).toBe(false);
        expect(bad.error.length).toBeGreaterThan(0);
    });

    it("fontPreview: フォント数値クランプが動作すること", () => {
        expect(clampFontNumber(NaN, 12, 56, 24)).toBe(24);
        expect(clampFontNumber(100, 12, 56, 24)).toBe(56);
    });

    it("relatedTools: 自ページを除外した関連ツールが返ること", () => {
        const list = getRelatedTools("/contrast-checker", 4);
        expect(list).toHaveLength(4);
        expect(list.some((t) => t.path === "/contrast-checker")).toBe(false);
    });

    it("contrastChecker: WCAGコントラスト比とAA自動補正が動作すること", () => {
        expect(getContrastRatio("#000000", "#ffffff")).toBeCloseTo(21, 1);
        const low = evaluateWcagContrast("#94a3b8", "#ffffff");
        expect(low.aaNormal).toBe(false);
        const fixed = autoAdjustForegroundForContrast("#94a3b8", "#ffffff", 4.5);
        expect(getContrastRatio(fixed, "#ffffff")).toBeGreaterThanOrEqual(4.5);
    });

    it("writingChecker: 文体混在・全半角混在・ら抜き言葉が検出されること", () => {
        const res = analyzeJapaneseWriting("これはテストです。だが2026年と２０２７年を見れるのだ。");
        expect(res.issues.some((i) => i.id === "style-mix")).toBe(true);
        expect(res.issues.some((i) => i.id === "digit-width-mix")).toBe(true);
        expect(res.issues.some((i) => i.id === "ranuki")).toBe(true);
    });

    it("screenTest: パターンインデックスが循環すること", () => {
        expect(getNextScreenPatternIndex(0, -1)).toBe(7);
        expect(getNextScreenPatternIndex(7, 1)).toBe(0);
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
