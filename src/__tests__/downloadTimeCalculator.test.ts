import { describe, it, expect } from "vitest";
import {
    calculateDownloadTime,
    clampEfficiency,
    clampNonNegativeFinite,
    formatDurationSeconds,
} from "../utils/downloadTimeCalculator";

describe("downloadTimeCalculator utils", () => {
    it("10GBを100Mbpsでダウンロードする時間を正しく計算できること", () => {
        const res = calculateDownloadTime(10, "GB", 100, "Mbps", 100);
        // 10 * 1024^3 * 8 / 100_000_000 = 858.99s -> 14分 19秒
        expect(res.seconds).toBeCloseTo(858.9934592, 3);
        expect(res.formattedDuration).toBe("14分 19秒");
        expect(res.effectiveMbps).toBe(100);
    });

    it("MB/s指定や効率設定が正しく反映されること", () => {
        const res = calculateDownloadTime(1, "GB", 128, "MB/s", 100);
        // 1024 MB / 128 MB/s = 8s
        expect(res.seconds).toBe(8);
        expect(res.formattedDuration).toBe("8秒");

        const eff = calculateDownloadTime(1, "GB", 128, "MB/s", 50);
        expect(eff.seconds).toBe(16);
    });

    it("速度0・NaN・境界値を安全に処理すること", () => {
        expect(calculateDownloadTime(10, "GB", 0, "Mbps").formattedDuration).toBe("—");
        expect(clampNonNegativeFinite(Number.NaN)).toBe(0);
        expect(clampEfficiency(5)).toBe(10);
        expect(formatDurationSeconds(90061)).toBe("1日 1時間 1分 1秒");
    });
});
