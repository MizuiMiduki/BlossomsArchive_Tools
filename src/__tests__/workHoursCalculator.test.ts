import { describe, it, expect } from "vitest";
import { calculateWorkHours, parseHmToMinutes } from "../utils/workHoursCalculator";

describe("workHoursCalculator utilities", () => {
    it("calculates daytime and overnight work hours accurately", () => {
        const day = calculateWorkHours("09:30", "18:15", 60);
        expect(day.hoursPart).toBe(7);
        expect(day.minutesPart).toBe(45);
        expect(day.decimalHours).toBe(7.75);
        expect(day.crossedMidnight).toBe(false);

        const night = calculateWorkHours("22:00", "05:00", 60);
        expect(night.hoursPart).toBe(6);
        expect(night.minutesPart).toBe(0);
        expect(night.crossedMidnight).toBe(true);
    });

    it("parses valid HH:mm strings and rejects invalid ones", () => {
        expect(parseHmToMinutes("09:05")).toBe(545);
        expect(parseHmToMinutes("25:99")).toBeNull();
    });
});
