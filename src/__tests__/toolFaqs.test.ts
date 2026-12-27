import { describe, it, expect } from "vitest";
import {
    TOOL_FAQS,
    DEFAULT_TOOL_FAQS,
    getToolFaqs,
    buildFaqPageJsonLd,
} from "../utils/toolFaqs";
import { TOOL_GUIDES, getToolGuide } from "../utils/toolGuides";
import { routes } from "../routes";

describe("toolFaqs utility", () => {
    it("主要ツールでは固有FAQが返り、未登録パスではデフォルトFAQが返ること", () => {
        const compressorFaqs = getToolFaqs("/image-compressor");
        expect(compressorFaqs).toHaveLength(3);
        expect(compressorFaqs[0].question).toContain("100KB以下");

        expect(getToolFaqs("/unknown-tool")).toEqual(DEFAULT_TOOL_FAQS);
        expect(getToolFaqs("/word-counter").length).toBeGreaterThanOrEqual(2);
        expect(getToolFaqs("/json-formatter").length).toBeGreaterThanOrEqual(2);
        expect(getToolFaqs("/calculator").length).toBeGreaterThanOrEqual(2);
        expect(getToolFaqs("/unit-converter").length).toBeGreaterThanOrEqual(2);
        expect(getToolFaqs("/favicon-generator").length).toBeGreaterThanOrEqual(2);
        expect(getToolFaqs("/emoji-generator").length).toBeGreaterThanOrEqual(2);
        expect(getToolFaqs("/keyboard-mouse-test").length).toBeGreaterThanOrEqual(2);
        expect(Object.keys(TOOL_FAQS).length).toBeGreaterThanOrEqual(67);
    });

    it("全公開ツール（/を除く）に固有 TOOL_FAQS が定義されていること", () => {
        const publicTools = routes.filter((r) => !r.hidden && r.path !== "/");
        for (const r of publicTools) {
            expect(TOOL_FAQS[r.path], `Missing TOOL_FAQS entry for ${r.path}`).toBeDefined();
            expect(TOOL_FAQS[r.path].length).toBeGreaterThanOrEqual(2);
        }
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

    it("全公開ツールルートに TOOL_GUIDES の使い方・コツが定義されていること", () => {
        const publicPaths = routes
            .filter((r) => r.path !== "/" && !r.hidden)
            .map((r) => r.path);
        for (const p of publicPaths) {
            const guide = getToolGuide(p);
            expect(guide, `Missing TOOL_GUIDES entry for ${p}`).not.toBeNull();
            expect(guide!.steps.length).toBeGreaterThanOrEqual(2);
            expect(guide!.tips.length).toBeGreaterThanOrEqual(1);
        }
        expect(Object.keys(TOOL_GUIDES).length).toBeGreaterThanOrEqual(publicPaths.length);
    });
});
