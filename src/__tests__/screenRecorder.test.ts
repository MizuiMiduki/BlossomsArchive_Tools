import { describe, it, expect } from "vitest";
import {
    selectSupportedRecorderMime,
    formatRecordingDuration,
    buildRecordingFileName,
} from "../utils/screenRecorder";

describe("screenRecorder utility", () => {
    it("selectSupportedRecorderMime が対応MIMEを優先順で選択し、未対応時はWebMにフォールバックすること", () => {
        const mp4 = selectSupportedRecorderMime((m) => m === "video/mp4");
        expect(mp4.extension).toBe("mp4");

        const fallback = selectSupportedRecorderMime(() => false);
        expect(fallback.extension).toBe("webm");
    });

    it("formatRecordingDuration と buildRecordingFileName が境界値を正しく整形すること", () => {
        expect(formatRecordingDuration(0)).toBe("00:00");
        expect(formatRecordingDuration(65)).toBe("01:05");
        expect(formatRecordingDuration(3661)).toBe("01:01:01");
        expect(formatRecordingDuration(Number.NaN)).toBe("00:00");

        const name = buildRecordingFileName("mp4", new Date(2026, 11, 23, 9, 5));
        expect(name).toBe("screen-recording-20261223-0905.mp4");
    });
});
