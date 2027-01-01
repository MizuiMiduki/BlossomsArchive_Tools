import { describe, it, expect } from "vitest";
import { buildUtmUrl, parseUtmFromUrl } from "../utils/utmBuilder";

describe("utmBuilder utils", () => {
    it("UTMパラメータ付きURLの生成と分解が正しく動作すること", () => {
        const res = buildUtmUrl("https://example.com/lp", {
            source: "x",
            medium: "social",
            campaign: "launch",
            term: "",
            content: "btn_a",
        });
        expect(res.isValid).toBe(true);
        expect(res.url).toBe(
            "https://example.com/lp?utm_source=x&utm_medium=social&utm_campaign=launch&utm_content=btn_a",
        );

        const parsed = parseUtmFromUrl(res.url);
        expect(parsed).toEqual({
            source: "x",
            medium: "social",
            campaign: "launch",
            term: "",
            content: "btn_a",
        });
    });

    it("javascript: などの危険スキームや空URLを拒否すること", () => {
        const bad = buildUtmUrl("javascript:alert(1)", {
            source: "x",
            medium: "",
            campaign: "",
            term: "",
            content: "",
        });
        expect(bad.isValid).toBe(false);
        expect(bad.url).toBe("");
    });
});
