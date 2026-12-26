import { describe, it, expect } from "vitest";
import { computePasswordStrength } from "../utils/passwordStrength";

describe("computePasswordStrength", () => {
    it("handles zero/invalid length or empty pool gracefully", () => {
        expect(computePasswordStrength(0, 62).bits).toBe(0);
        expect(computePasswordStrength(16, 0).level).toBe("weak");
        expect(computePasswordStrength(Number.NaN, 26).bits).toBe(0);
    });

    it("ranks password entropy accurately across levels", () => {
        expect(computePasswordStrength(6, 10).level).toBe("weak");
        expect(computePasswordStrength(10, 26).level).toBe("fair");
        expect(computePasswordStrength(12, 62).level).toBe("good");
        expect(computePasswordStrength(16, 88).level).toBe("strong");
        expect(computePasswordStrength(24, 88).level).toBe("excellent");
    });

    it("clamps percentage to 0..100", () => {
        expect(computePasswordStrength(100, 88).percent).toBe(100);
        expect(computePasswordStrength(1, 2).percent).toBeGreaterThanOrEqual(0);
    });
});
