import { describe, it, expect } from "vitest";
import {
    calculateAge,
    createEmptyResumeData,
    formatJapaneseToday,
    parseResumeJson,
    sanitizePhotoDataUrl,
} from "../utils/resumeBuilder";

describe("resumeBuilder utils", () => {
    it("formats Japanese today date string", () => {
        const d = new Date(2026, 11, 23); // 2026-12-23
        expect(formatJapaneseToday(d)).toBe("2026年12月23日現在");
    });

    it("calculates age accurately before and after birthday", () => {
        const ref = new Date(2026, 5, 15); // 2026-06-15
        expect(calculateAge("2000-06-15", ref)).toBe(26);
        expect(calculateAge("2000-06-16", ref)).toBe(25);
        expect(calculateAge("2030-01-01", ref)).toBeNull();
        expect(calculateAge("invalid", ref)).toBeNull();
        expect(calculateAge("2000-02-31", ref)).toBeNull();
    });

    it("sanitizes photo data URLs against XSS schemes", () => {
        expect(sanitizePhotoDataUrl("javascript:alert(1)")).toBe("");
        expect(sanitizePhotoDataUrl("data:text/html,<script>alert(1)</script>")).toBe("");
        expect(sanitizePhotoDataUrl("data:image/svg+xml;base64,PHN2Zz4=")).toBe("");
        expect(sanitizePhotoDataUrl("data:image/png;base64,iVBORw0KGgo=")).toBe(
            "data:image/png;base64,iVBORw0KGgo=",
        );
        expect(sanitizePhotoDataUrl("blob:https://tools.blossomsarchive.com/123")).toBe(
            "blob:https://tools.blossomsarchive.com/123",
        );
    });

    it("parses and normalizes exported resume JSON safely", () => {
        const base = createEmptyResumeData(new Date(2026, 0, 1));
        base.name = "山田 太郎";
        base.paperSize = "B5";
        base.photoDataUrl = "javascript:alert(1)";
        const parsed = parseResumeJson(JSON.stringify(base));
        expect(parsed).not.toBeNull();
        expect(parsed?.name).toBe("山田 太郎");
        expect(parsed?.paperSize).toBe("B5");
        expect(parsed?.photoDataUrl).toBe("");
        expect(parseResumeJson("not json")).toBeNull();
    });
});
