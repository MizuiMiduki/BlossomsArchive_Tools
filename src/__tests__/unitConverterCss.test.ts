import { describe, it, expect } from "vitest";
import { UNIT_CATEGORIES, convertUnitValue } from "../utils/unitConverter";

describe("CSS / Web unit conversions", () => {
    it("converts px, rem, em, pt, and in accurately", () => {
        const cssCat = UNIT_CATEGORIES.find((c) => c.id === "css");
        expect(cssCat).toBeDefined();

        expect(convertUnitValue("css", 16, "px", "rem")).toBeCloseTo(1, 5);
        expect(convertUnitValue("css", 32, "px", "em")).toBeCloseTo(2, 5);
        expect(convertUnitValue("css", 16, "px", "pt")).toBeCloseTo(12, 5);
        expect(convertUnitValue("css", 1, "css_in", "px")).toBeCloseTo(96, 5);
    });
});
