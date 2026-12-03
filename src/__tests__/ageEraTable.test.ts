import { describe, it, expect } from "vitest";
import {
    getZodiacForYear,
    formatWarekiFromDate,
    convertWarekiToSeireki,
    getSchoolCohortStartYear,
    calculateAgeAndSchoolYears,
    buildAgeEraReferenceTable,
} from "../utils/ageEraTable";

describe("ageEraTable utilities", () => {
    it("computes Japanese zodiac animals accurately", () => {
        expect(getZodiacForYear(2024)).toBe("辰（たつ）");
        expect(getZodiacForYear(2026)).toBe("午（うま）");
        expect(getZodiacForYear(2000)).toBe("辰（たつ）");
    });

    it("converts Seireki to Wareki and Wareki to Seireki across era boundaries", () => {
        expect(formatWarekiFromDate(2019, 5, 1).label).toBe("令和元年");
        expect(formatWarekiFromDate(2019, 4, 30).label).toBe("平成31年");
        expect(formatWarekiFromDate(1989, 1, 8).label).toBe("平成元年");
        expect(formatWarekiFromDate(1989, 1, 7).label).toBe("昭和64年");

        expect(convertWarekiToSeireki("reiwa", 8)).toBe(2026);
        expect(convertWarekiToSeireki("heisei", 12)).toBe(2000);
        expect(convertWarekiToSeireki("showa", 60)).toBe(1985);
    });

    it("handles Japanese school cohort boundary (April 1st vs April 2nd)", () => {
        expect(getSchoolCohortStartYear(2000, 4, 1)).toEqual({
            cohortBaseYear: 1999,
            isHayaumare: true,
        });
        expect(getSchoolCohortStartYear(2000, 4, 2)).toEqual({
            cohortBaseYear: 2000,
            isHayaumare: false,
        });
    });

    it("calculates age and school enrollment/graduation milestones", () => {
        const res = calculateAgeAndSchoolYears(2000, 4, 15, 2026, 12, 4);
        expect(res.age).toBe(26);
        expect(res.kazoeAge).toBe(27);
        expect(res.warekiBirth).toBe("平成12年");
        expect(res.milestones[0].year).toBe(2007); // 小学校 入学
        expect(res.milestones[7].year).toBe(2023); // 大学 卒業
    });

    it("builds reference table from current year down to 1926", () => {
        const table = buildAgeEraReferenceTable(2026, 1926);
        expect(table).toHaveLength(101);
        expect(table[0].year).toBe(2026);
        expect(table[0].wareki).toBe("令和8年");
        expect(table[table.length - 1].year).toBe(1926);
    });
});
