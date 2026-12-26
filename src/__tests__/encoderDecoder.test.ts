import { describe, it, expect } from "vitest";
import {
    encodeHtmlEntities,
    decodeHtmlEntities,
    encodeBase64Utf8,
    decodeBase64Utf8,
    encodeHexUtf8,
    decodeHexUtf8,
    convertAllEncodings,
    computeHashes,
    decodeJwtToken,
    convertTimestampInput,
} from "../utils/encoderDecoder";

describe("encoderDecoder utility", () => {
    it("日本語や絵文字を含む UTF-8 文字列を Base64 / URL-Safe Base64 で往復変換できること", () => {
        const text = "こんにちは🌸Blossoms+Archive/Tools=";
        const std = encodeBase64Utf8(text, false);
        expect(decodeBase64Utf8(std)).toEqual({ value: text, error: null });

        const urlSafe = encodeBase64Utf8(text, true);
        expect(urlSafe).not.toContain("+");
        expect(urlSafe).not.toContain("/");
        expect(urlSafe).not.toContain("=");
        expect(decodeBase64Utf8(urlSafe)).toEqual({ value: text, error: null });

        expect(decodeBase64Utf8("a").error).not.toBeNull();
    });

    it("HTML実体参照を単一パスで安全にエスケープ・アンエスケープできること（二重展開しない）", () => {
        const raw = `<script>alert("xss")</script> & 'ok'`;
        const encoded = encodeHtmlEntities(raw);
        expect(encoded).toBe(
            "&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt; &amp; &#39;ok&#39;",
        );
        expect(decodeHtmlEntities(encoded)).toBe(raw);
        // 二重アンエスケープ防止: &amp;lt; は &lt; になり < にはならない
        expect(decodeHtmlEntities("&amp;lt;")).toBe("&lt;");
    });

    it("Hex変換とURLエンコード・デコードが一括で動作すること", () => {
        const hex = encodeHexUtf8("ABC");
        expect(hex).toBe("41 42 43");
        expect(decodeHexUtf8(hex)).toEqual({ value: "ABC", error: null });
        expect(decodeHexUtf8("ZZ").error).not.toBeNull();

        const res = convertAllEncodings("https://example.com/?q=日本語");
        expect(res.urlEncoded).toBe("https%3A%2F%2Fexample.com%2F%3Fq%3D%E6%97%A5%E6%9C%AC%E8%AA%9E");
        expect(convertAllEncodings("%E6%97%A5%E6%9C%AC%E8%AA%9E").urlDecoded).toBe("日本語");
        expect(convertAllEncodings("%E0%A4%A").urlDecodeError).not.toBeNull();
    });

    it("computeHashes が SHA-1 / SHA-256 / SHA-384 / SHA-512 を正確に計算すること", async () => {
        const lower = await computeHashes("abc", false);
        expect(lower.sha256).toBe(
            "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
        );
        expect(lower.sha1).toBe("a9993e364706816aba3e25717850c26c9cd0d89d");
        expect(lower.sha384).toHaveLength(96);
        expect(lower.sha512).toHaveLength(128);

        const upper = await computeHashes("abc", true);
        expect(upper.sha256).toBe(lower.sha256.toUpperCase());
    });

    it("decodeJwtToken と convertTimestampInput がJWTおよびUnixタイムスタンプを正確に解析すること", () => {
        const header = encodeBase64Utf8(JSON.stringify({ alg: "HS256", typ: "JWT" }), true);
        const payload = encodeBase64Utf8(JSON.stringify({ sub: "1234567890", name: "Blossoms" }), true);
        const jwtRes = decodeJwtToken(`${header}.${payload}.sig`);
        expect(jwtRes.isJwt).toBe(true);
        expect(jwtRes.error).toBeNull();
        expect(jwtRes.payloadJson).toContain('"name": "Blossoms"');

        const urlRes = decodeJwtToken("https://tools.blossomsarchive.com/calculator?name=foo");
        expect(urlRes.isJwt).toBe(false);
        expect(urlRes.error).toBeNull();

        const tsRes = convertTimestampInput("1700000000");
        expect(tsRes.isNumericTimestamp).toBe(true);
        expect(tsRes.unixSeconds).toBe(1700000000);
        expect(tsRes.isoUtc).toBe("2023-11-14T22:13:20.000Z");
    });
});
