import { describe, it, expect } from "vitest";
import { calculateDaysBetween, parseIsoDate } from "../utils/daysCalculator";

describe("daysCalculator", () => {
    it("不正な日付を安全に拒否し、正常な日付の総日数・週数・営業日数を算出すること", () => {
        expect(parseIsoDate("2026-02-30")).toBeNull();
        expect(calculateDaysBetween("invalid", "2026-05-01").valid).toBe(false);

        // 2026-05-04(月, みどりの日) - 2026-05-08(金): 5/4祝, 5/5祝, 5/6水, 5/7木, 5/8金 -> 5日間中 営業日3日
        const res = calculateDaysBetween("2026-05-03", "2026-05-08");
        expect(res.valid).toBe(true);
        expect(res.signedDays).toBe(5);
        expect(res.businessDays).toBe(3);
        expect(res.weekendOrHolidayDays).toBe(2);
    });

    it("過去日付でも絶対値日数と方向が正しく判定されること", () => {
        const res = calculateDaysBetween("2026-05-10", "2026-05-03");
        expect(res.direction).toBe("past");
        expect(res.signedDays).toBe(-7);
        expect(res.absDays).toBe(7);
        expect(res.weeks).toBe(1);
        expect(res.remainingDays).toBe(0);
    });
});
