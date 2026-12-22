import { describe, it, expect } from "vitest";
import {
    TOOL_FAQS,
    DEFAULT_TOOL_FAQS,
    getToolFaqs,
    buildFaqPageJsonLd,
} from "../utils/toolFaqs";

describe("toolFaqs utility", () => {
    it("主要ツールでは固有FAQが返り、未登録パスではデフォルトFAQが返ること", () => {
        const compressorFaqs = getToolFaqs("/image-compressor");
        expect(compressorFaqs).toHaveLength(3);
        expect(compressorFaqs[0].question).toContain("100KB以下");

        expect(getToolFaqs("/unknown-tool")).toEqual(DEFAULT_TOOL_FAQS);
    });

    it("buildFaqPageJsonLd が Schema.org FAQPage 形式を生成すること", () => {
        for (const path of Object.keys(TOOL_FAQS)) {
            const faqSchema = buildFaqPageJsonLd(
                path,
                `https://tools.blossomsarchive.com${path}/`,
            );
            expect(faqSchema).not.toBeNull();
            expect(faqSchema?.["@type"]).toBe("FAQPage");
            expect(Array.isArray(faqSchema?.mainEntity)).toBe(true);
        }
        expect(buildFaqPageJsonLd("/unknown-tool", "https://example.com/")).toBeNull();
    });
});
