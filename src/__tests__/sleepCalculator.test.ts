import { describe, it, expect } from "vitest";
import {
    calculateSleepCycles,
    clampLatencyMinutes,
    formatSleepDuration,
    parseTimeHm,
} from "../utils/sleepCalculator";

describe("sleepCalculator utils", () => {
    it("起床時刻から逆算して6〜3サイクルの就寝時刻を計算できること", () => {
        const res = calculateSleepCycles("wake", "07:00", 15);
        expect(res).toHaveLength(4);
        // 6 cycles = 540m + 15m = 555m (9h15m before 07:00 -> 21:45 previous day)
        expect(res[0]).toMatchObject({
            cycles: 6,
            timeText: "21:45",
            dayOffset: -1,
            dayOffsetLabel: "前日",
            recommended: true,
        });
        // 5 cycles = 450m + 15m = 465m (7h45m before 07:00 -> 23:15 previous day)
        expect(res[1]).toMatchObject({
            cycles: 5,
            timeText: "23:15",
            dayOffset: -1,
            recommended: true,
        });
    });

    it("就寝時刻から起床時刻を順算し、翌日またぎを判定できること", () => {
        const res = calculateSleepCycles("bed", "23:30", 15);
        // 5 cycles = 450m + 15m = 465m -> 23:30 + 7h45m = 07:15 next day
        const five = res.find((r) => r.cycles === 5);
        expect(five).toMatchObject({
            timeText: "07:15",
            dayOffset: 1,
            dayOffsetLabel: "翌日",
        });
    });

    it("不正入力や境界値を安全に処理すること", () => {
        expect(parseTimeHm("invalid")).toBe(0);
        expect(clampLatencyMinutes(Number.NaN)).toBe(0);
        expect(clampLatencyMinutes(999)).toBe(120);
        expect(formatSleepDuration(450)).toBe("7時間30分");
        expect(formatSleepDuration(360)).toBe("6時間");
    });
});
