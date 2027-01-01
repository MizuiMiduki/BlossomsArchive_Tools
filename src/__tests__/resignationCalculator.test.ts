import { describe, it, expect } from "vitest";
import { calculateResignationSchedule, clampPaidLeaveDays } from "../utils/resignationCalculator";

describe("resignationCalculator utils", () => {
    it("退職日と有給日数から最終出社日・開始日・14日前を逆算できること", () => {
        const res = calculateResignationSchedule("2027-03-31", 10, false);
        expect(res.valid).toBe(true);
        expect(res.leaveStartDate).toBe("2027-03-22");
        expect(res.lastWorkDate).toBe("2027-03-21");
        expect(res.noticeDeadlineDate).toBe("2027-03-17");

        const biz = calculateResignationSchedule("2027-03-31", 10, true);
        expect(biz.lastWorkDate < "2027-03-21").toBe(true);
    });

    it("不正日付や有給0・NaNを安全に処理すること", () => {
        expect(calculateResignationSchedule("invalid", 10).valid).toBe(false);
        expect(clampPaidLeaveDays(Number.NaN)).toBe(0);
        expect(clampPaidLeaveDays(200)).toBe(80);
    });
});
