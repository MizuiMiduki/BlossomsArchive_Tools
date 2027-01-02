import { describe, expect, it } from "vitest";
import {
    calculateEducationTimeline,
    convertWarekiToSeireki,
    formatSeirekiToWareki,
    getEto,
} from "../utils/warekiConverter";

describe("warekiConverter", () => {
    it("西暦と和暦の相互変換および干支が正しいこと", () => {
        expect(formatSeirekiToWareki(2019)).toBe("令和元年");
        expect(formatSeirekiToWareki(2027)).toBe("令和9年");
        expect(formatSeirekiToWareki(2000)).toBe("平成12年");
        expect(convertWarekiToSeireki("reiwa", 1)).toBe(2019);
        expect(convertWarekiToSeireki("showa", 64)).toBe(1989);
        expect(getEto(2020)).toBe("子");
    });

    it("通常生まれと早生まれで入学・卒業年が1年ずれること", () => {
        const normal = calculateEducationTimeline(2000, false);
        const early = calculateEducationTimeline(2000, true);
        expect(normal.find((m) => m.label === "高校 卒業")?.year).toBe(2019);
        expect(early.find((m) => m.label === "高校 卒業")?.year).toBe(2018);
    });
});
