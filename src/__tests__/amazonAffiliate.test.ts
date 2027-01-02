import { describe, expect, it } from "vitest";
import {
    AMAZON_ASSOCIATE_TAG,
    buildAmazonSearchUrl,
    getToolPrRecommendations,
} from "../utils/amazonAffiliate";

describe("amazonAffiliate", () => {
    it("トラッキングID blossomsarchi-22 付きのAmazon検索URLを生成すること", () => {
        const url = buildAmazonSearchUrl("USB DAC");
        expect(url).toContain("https://www.amazon.co.jp/s?");
        expect(url).toContain(`tag=${AMAZON_ASSOCIATE_TAG}`);
    });

    it("日本語ページのみ関連PRリンクを返し、海外ロケールでは空配列を返すこと", () => {
        const jaLinks = getToolPrRecommendations("/headphone-driveability/", "ja");
        expect(jaLinks.length).toBeGreaterThan(0);
        expect(jaLinks[0].href).toContain("tag=blossomsarchi-22");

        expect(getToolPrRecommendations("/headphone-driveability/", "en")).toEqual([]);
        expect(getToolPrRecommendations("/headphone-driveability/", "ko")).toEqual([]);
        expect(getToolPrRecommendations("/calculator", "ja")).toEqual([]);
    });
});
