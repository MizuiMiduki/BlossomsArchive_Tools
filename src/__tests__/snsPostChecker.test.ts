import { describe, expect, it } from "vitest";
import {
    analyzeSnsPost,
    calculateXWeightedLength,
    dedupeHashtagsInText,
} from "../utils/snsPostChecker";

describe("snsPostChecker", () => {
    it("X換算ウェイトとURL長さを正しく計算すること", () => {
        expect(calculateXWeightedLength("abc")).toBe(3);
        expect(calculateXWeightedLength("あいう")).toBe(6);
        expect(calculateXWeightedLength("https://example.com/very/long/path")).toBe(23);
    });

    it("ハッシュタグの抽出と重複除去ができること", () => {
        const raw = "テスト投稿 #Webツール #便利 #Webツール";
        const analysis = analyzeSnsPost(raw, "x");
        expect(analysis.uniqueHashtags).toEqual(["#Webツール", "#便利"]);
        expect(analysis.duplicateHashtags).toEqual(["#Webツール"]);
        expect(dedupeHashtagsInText(raw)).toBe("テスト投稿 #Webツール #便利");
    });
});
