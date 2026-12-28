import { describe, it, expect } from "vitest";
import { encodeGif, encodeGifBlob } from "../utils/gifEncoder";
import {
    EMOJI_ANIMATIONS,
    buildEmojiDownloadBaseName,
    checkPlatformCompliance,
    clampFiniteNumber,
    computeAnimationFrameTransform,
    createDefaultEmojiConfig,
    hslToHex,
    normalizeHexColor,
    sanitizeShortcode,
} from "../utils/emojiGenerator";

describe("gifEncoder", () => {
    it("単一フレームの有効なGIF89aバイナリを生成すること", () => {
        const width = 4;
        const height = 4;
        const rgba = new Uint8ClampedArray(width * height * 4);
        for (let i = 0; i < rgba.length; i += 4) {
            rgba[i] = 255;
            rgba[i + 1] = 0;
            rgba[i + 2] = 128;
            rgba[i + 3] = 255;
        }

        const bytes = encodeGif({
            width,
            height,
            frames: [{ rgba, delayMs: 80 }],
        });

        expect(String.fromCharCode(...bytes.slice(0, 6))).toBe("GIF89a");
        expect(bytes[bytes.length - 1]).toBe(0x3b);
        expect(bytes.length).toBeGreaterThan(800);
    });

    it("複数フレームの透過アニメGIFにNETSCAPE2.0ループ拡張を含めること", () => {
        const width = 4;
        const height = 4;
        const frame1 = new Uint8ClampedArray(width * height * 4);
        const frame2 = new Uint8ClampedArray(width * height * 4);
        // Half transparent, half colored
        frame1[0] = 255;
        frame1[3] = 255;
        frame2[4] = 0;
        frame2[5] = 255;
        frame2[7] = 255;

        const bytes = encodeGif({
            width,
            height,
            frames: [
                { rgba: frame1, delayMs: 60 },
                { rgba: frame2, delayMs: 60 },
            ],
            loopCount: 0,
        });

        const ascii = Array.from(bytes)
            .map((b) => (b >= 32 && b <= 126 ? String.fromCharCode(b) : "."))
            .join("");
        expect(ascii).toContain("NETSCAPE2.0");

        const blob = encodeGifBlob({
            width,
            height,
            frames: [
                { rgba: frame1, delayMs: 60 },
                { rgba: frame2, delayMs: 60 },
            ],
        });
        expect(blob.type).toBe("image/gif");
        expect(blob.size).toBe(bytes.length);
    });

    it("フレームが空の場合はエラーを投げること", () => {
        expect(() => encodeGif({ width: 8, height: 8, frames: [] })).toThrow();
    });
});

describe("emojiGenerator utilities", () => {
    it("sanitizeShortcode が Slack と Misskey の規約に沿ってサニタイズすること", () => {
        expect(sanitizeShortcode(":LGTM! Test:", "slack")).toBe("lgtm_test");
        expect(sanitizeShortcode(":LGTM_Test-1:", "misskey")).toBe("LGTM_Test-1");
        expect(sanitizeShortcode("::::", "slack")).toBe("custom_emoji");
    });

    it("normalizeHexColor と clampFiniteNumber が異常値やNaNを安全に正規化すること", () => {
        expect(normalizeHexColor("#abc")).toBe("#aabbcc");
        expect(normalizeHexColor("FF0099")).toBe("#ff0099");
        expect(normalizeHexColor("invalid", "#123456")).toBe("#123456");

        expect(clampFiniteNumber(Number.NaN, 0, 100, 50)).toBe(50);
        expect(clampFiniteNumber(Number.POSITIVE_INFINITY, 0, 100, 50)).toBe(50);
        expect(clampFiniteNumber(999, 0, 100, 50)).toBe(100);
        expect(clampFiniteNumber(-20, 0, 100, 50)).toBe(0);
    });

    it("hslToHex が正確なHEXカラーを返すこと", () => {
        expect(hslToHex(0, 100, 50)).toBe("#ff0000");
        expect(hslToHex(120, 100, 50)).toBe("#00ff00");
        expect(hslToHex(240, 100, 50)).toBe("#0000ff");
    });

    it("computeAnimationFrameTransform が各アニメーションの変換値を返すこと", () => {
        const none = computeAnimationFrameTransform("none", 0.5, 128);
        expect(none).toEqual({
            dx: 0,
            dy: 0,
            scale: 1,
            rotationRad: 0,
            alpha: 1,
            hueShiftDeg: 0,
        });

        const spin = computeAnimationFrameTransform("spin", 0.25, 128);
        expect(spin.rotationRad).toBeCloseTo(Math.PI / 2);

        const bounce = computeAnimationFrameTransform("bounce", 0.5, 128);
        expect(Number.isFinite(bounce.dy)).toBe(true);
        expect(EMOJI_ANIMATIONS.some((a) => (a.id as string) === "rainbow")).toBe(false);
    });

    it("checkPlatformCompliance が Slack 128KB 上限を正しく判定すること", () => {
        const okRes = checkPlatformCompliance(64 * 1024, "slack");
        expect(okRes.ok).toBe(true);

        const overRes = checkPlatformCompliance(150 * 1024, "slack");
        expect(overRes.ok).toBe(false);

        const misskeyOk = checkPlatformCompliance(150 * 1024, "misskey");
        expect(misskeyOk.ok).toBe(true);
    });

    it("createDefaultEmojiConfig が有効な初期設定を返すこと", () => {
        const cfg = createDefaultEmojiConfig();
        expect(cfg.platform).toBe("slack");
        expect(cfg.size).toBe(128);
        expect(cfg.transparentBg).toBe(true);
        expect(cfg.decoration).toBe("none");
        expect(cfg.textShadow).toBe(false);
        expect(cfg.textTiltDeg).toBe(0);
    });

    it("buildEmojiDownloadBaseName がテキスト・画像名・手動ファイル名を優先順で反映すること", () => {
        const base = createDefaultEmojiConfig();
        expect(buildEmojiDownloadBaseName({ ...base, text: "了解！" }, false, "")).toBe("了解！");
        expect(buildEmojiDownloadBaseName({ ...base, text: "進捗\nどうですか" }, false, "")).toBe(
            "進捗_どうですか",
        );
        expect(
            buildEmojiDownloadBaseName(
                { ...base, mode: "image", text: "ignored" },
                false,
                "my_photo.png",
            ),
        ).toBe("my_photo");
        expect(
            buildEmojiDownloadBaseName(
                { ...base, text: "草", shortcode: "custom_kusa" },
                true,
                "",
            ),
        ).toBe("custom_kusa");
    });
});
