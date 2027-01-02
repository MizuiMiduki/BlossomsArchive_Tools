import { describe, it, expect } from "vitest";
import { DEFAULT_PII_OPTIONS, maskPiiText } from "../utils/piiMasker";

describe("piiMasker", () => {
    it("メール・電話番号・IP・郵便番号・URLをプレースホルダーでマスクできること", () => {
        const input =
            "連絡先: taro@example.com / TEL: 090-1234-5678 / 〒150-0001 / IP: 192.168.1.10 / https://example.com/abc";
        const res = maskPiiText(input, DEFAULT_PII_OPTIONS);
        expect(res.maskedText).not.toContain("taro@example.com");
        expect(res.maskedText).not.toContain("090-1234-5678");
        expect(res.maskedText).not.toContain("150-0001");
        expect(res.maskedText).not.toContain("192.168.1.10");
        expect(res.maskedText).not.toContain("https://example.com/abc");
        expect(res.maskedText).toContain("[EMAIL]");
        expect(res.maskedText).toContain("[PHONE]");
        expect(res.maskedText).toContain("[POSTAL]");
        expect(res.maskedText).toContain("[IP]");
        expect(res.maskedText).toContain("[URL]");
        expect(res.totalCount).toBe(5);
    });

    it("伏せ字モードとカテゴリ別OFFが正しく機能すること", () => {
        const res = maskPiiText("mail: a@b.co.jp url: https://a.jp", {
            maskStyle: "asterisk",
            enabled: {
                ...DEFAULT_PII_OPTIONS.enabled,
                url: false,
            },
        });
        expect(res.maskedText).toContain("****");
        expect(res.maskedText).toContain("https://a.jp");
        expect(res.counts.email).toBe(1);
        expect(res.counts.url).toBe(0);
    });
});
