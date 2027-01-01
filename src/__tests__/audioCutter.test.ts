import { describe, it, expect } from "vitest";
import {
    clampTrimRange,
    encodePcmChannelsToWav,
    formatAudioTime,
} from "../utils/audioCutter";

describe("audioCutter utils", () => {
    it("トリミング範囲クランプと時間フォーマットが正しく動作すること", () => {
        expect(clampTrimRange(-2, 50, 30)).toEqual({ startSec: 0, endSec: 30 });
        expect(clampTrimRange(20, 10, 30)).toEqual({ startSec: 20, endSec: 20 });
        expect(formatAudioTime(75.5)).toBe("01:15.5");
    });

    it("PCMチャンネルから正しいRIFF/WAVEヘッダー付きバイナリを生成すること", () => {
        const ch = new Float32Array([0, 0.5, -0.5, 1]);
        const wav = encodePcmChannelsToWav([ch], 44100);
        expect(wav.byteLength).toBe(44 + 4 * 2);
        expect(String.fromCharCode(wav[0], wav[1], wav[2], wav[3])).toBe("RIFF");
        expect(String.fromCharCode(wav[8], wav[9], wav[10], wav[11])).toBe("WAVE");
    });
});
