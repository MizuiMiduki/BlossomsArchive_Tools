import { describe, it, expect } from "vitest";
import {
    computeNextCronRuns,
    describeCronExpression,
    parseCronParts,
} from "../utils/cronBuilder";

describe("cronBuilder utilities", () => {
    it("parses and describes valid cron expressions", () => {
        expect(parseCronParts("0 9 * * 1-5")).toEqual(["0", "9", "*", "*", "1-5"]);
        expect(parseCronParts("99 9 * * *")).toBeNull();
        expect(describeCronExpression("0 9 * * 1-5")).toContain("平日(月〜金)");
    });

    it("computes next execution timestamps accurately", () => {
        const base = new Date("2026-12-30T08:00:00");
        const runs = computeNextCronRuns("0 * * * *", base, 3);
        expect(runs.length).toBe(3);
        expect(runs[0].getHours()).toBe(9);
        expect(runs[0].getMinutes()).toBe(0);
    });
});
