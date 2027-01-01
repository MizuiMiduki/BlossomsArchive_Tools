import { describe, it, expect } from "vitest";
import {
    calculateOffsetTime,
    clampOffsetHours,
    clampOffsetMinutes,
    parseTimeInputOnDate,
} from "../utils/timeCalculator";

describe("timeCalculator utilities", () => {
    it("calculates after and before offsets across midnight", () => {
        const base = new Date("2027-01-01T23:30:00");
        const nextDay = calculateOffsetTime(base, 1, 15, "after");
        expect(nextDay.timeHm).toBe("00:45");
        expect(nextDay.dayDiff).toBe(1);
        expect(nextDay.dayDiffLabel).toBe("翌日 (+1日)");

        const early = new Date("2027-01-01T00:20:00");
        const prevDay = calculateOffsetTime(early, 0, 45, "before");
        expect(prevDay.timeHm).toBe("23:35");
        expect(prevDay.dayDiff).toBe(-1);
        expect(prevDay.dayDiffLabel).toBe("前日 (-1日)");
    });

    it("clamps invalid inputs and parses time strings safely", () => {
        expect(clampOffsetHours(Number.NaN)).toBe(0);
        expect(clampOffsetMinutes(-5)).toBe(0);
        const base = new Date("2027-01-01T00:00:00");
        const parsed = parseTimeInputOnDate(base, "14:25");
        expect(parsed.getHours()).toBe(14);
        expect(parsed.getMinutes()).toBe(25);
    });
});
