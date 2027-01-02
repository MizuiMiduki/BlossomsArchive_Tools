import { describe, it, expect } from "vitest";
import { evaluateSerpPreview, parseBreadcrumbUrl } from "../utils/serpPreview";

describe("serpPreview", () => {
    it("長いタイトルとディスクリプションをPC/スマホ基準で省略判定すること", () => {
        const longTitle = "あ".repeat(35); // 70 visual units -> truncated on both PC (64) and Mobile (56)
        const longDesc = "い".repeat(130); // 260 visual units -> truncated on both PC (240) and Mobile (160)
        const res = evaluateSerpPreview(longTitle, longDesc, "https://tools.blossomsarchive.com/word-counter/");
        expect(res.titleTruncatedPc).toBe(true);
        expect(res.titleTruncatedMobile).toBe(true);
        expect(res.descTruncatedPc).toBe(true);
        expect(res.descTruncatedMobile).toBe(true);
        expect(res.breadcrumbHost).toBe("tools.blossomsarchive.com");
        expect(res.breadcrumbPath).toBe(" › word-counter");
    });

    it("不正なURLでも安全にフォールバックすること", () => {
        expect(parseBreadcrumbUrl("javascript:alert(1)").host).toBe("example.com");
    });
});
