import { describe, it, expect } from "vitest";
import { computeSnsCharLimits } from "../utils/snsCharLimits";

describe("computeSnsCharLimits", () => {
    it("computes remaining characters and exceeded state accurately", () => {
        const empty = computeSnsCharLimits(0);
        expect(empty.find((s) => s.id === "x")?.remaining).toBe(140);
        expect(empty.every((s) => !s.exceeded)).toBe(true);

        const mid = computeSnsCharLimits(200);
        expect(mid.find((s) => s.id === "x")?.exceeded).toBe(true);
        expect(mid.find((s) => s.id === "x")?.remaining).toBe(-60);
        expect(mid.find((s) => s.id === "bluesky")?.exceeded).toBe(false);
        expect(mid.find((s) => s.id === "bluesky")?.remaining).toBe(100);
    });

    it("handles negative or NaN counts safely", () => {
        const res = computeSnsCharLimits(Number.NaN);
        expect(res[0].percent).toBe(0);
        expect(res[0].remaining).toBe(140);
    });
});
