import { describe, it, expect, vi, beforeEach } from "vitest";
import {
    parseTargetBytes,
    formatByteSize,
    computeReductionPercent,
    computeScaledDimensions,
    buildCompressedFileName,
    compressImageToTargetSize,
    buildStoreZip,
} from "../utils/imageCompressor";

describe("imageCompressor utility", () => {
    beforeEach(() => {
        vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({
            fillStyle: "",
            fillRect: vi.fn(),
            drawImage: vi.fn(),
        } as unknown as CanvasRenderingContext2D);
    });

    it("parseTargetBytes は KB/MB と不正値を安全にバイト数へ変換・クランプすること", () => {
        expect(parseTargetBytes(100, "KB")).toBe(100 * 1024);
        expect(parseTargetBytes(2, "MB")).toBe(2 * 1024 * 1024);
        expect(parseTargetBytes(1, "KB")).toBe(5 * 1024);
        expect(parseTargetBytes(Number.NaN, "KB")).toBe(100 * 1024);
        expect(parseTargetBytes(-50, "MB")).toBe(100 * 1024);
    });

    it("formatByteSize と computeReductionPercent が境界値を正しく整形すること", () => {
        expect(formatByteSize(512)).toBe("512 B");
        expect(formatByteSize(1536)).toBe("1.5 KB");
        expect(formatByteSize(2 * 1024 * 1024)).toBe("2.00 MB");
        expect(formatByteSize(Number.NaN)).toBe("0 B");

        expect(computeReductionPercent(1000, 250)).toBe(75);
        expect(computeReductionPercent(0, 100)).toBe(0);
    });

    it("computeScaledDimensions は最大長辺以内なら維持し、超過時のみアスペクト比維持で縮小すること", () => {
        expect(computeScaledDimensions(1600, 900, 0)).toEqual({ width: 1600, height: 900 });
        expect(computeScaledDimensions(1600, 900, 1920)).toEqual({ width: 1600, height: 900 });
        expect(computeScaledDimensions(4000, 2000, 1000)).toEqual({ width: 1000, height: 500 });
    });

    it("buildCompressedFileName は拡張子を指定フォーマットに合わせて生成すること", () => {
        expect(buildCompressedFileName("photo.png", "image/webp")).toBe("photo-compressed.webp");
        expect(buildCompressedFileName("avatar.webp", "image/jpeg")).toBe("avatar-compressed.jpg");
        expect(buildCompressedFileName("noext", "image/png")).toBe("noext-compressed.png");
    });

    it("compressImageToTargetSize は目標容量以下に収まる最大画質を二分探索で特定すること", async () => {
        const fakeSource = {} as CanvasImageSource;
        const encodeCanvas = vi.fn(
            async (canvas: HTMLCanvasElement, _fmt: string, quality: number) => {
                // 画質と解像度に比例したバイト数のBlobを返すモック
                const areaFactor = (canvas.width * canvas.height) / (2000 * 1000);
                const bytes = Math.round(areaFactor * (20_000 + quality * 200_000));
                return new Blob([new Uint8Array(bytes)], { type: "image/webp" });
            },
        );

        const result = await compressImageToTargetSize(fakeSource, 2000, 1000, {
            targetBytes: 100_000,
            format: "image/webp",
            encodeCanvas,
        });

        expect(result).not.toBeNull();
        expect(result?.reachedTarget).toBe(true);
        expect(result?.blob.size).toBeLessThanOrEqual(100_000);
        expect(result?.resized).toBe(false);
        expect(result?.quality).toBeGreaterThan(0.3);
        expect(result?.quality).toBeLessThan(0.45);
    });

    it("compressImageToTargetSize は最低画質でも目標超過する場合に自動リサイズで目標容量を達成すること", async () => {
        const fakeSource = {} as CanvasImageSource;
        const encodeCanvas = vi.fn(
            async (canvas: HTMLCanvasElement, _fmt: string, quality: number) => {
                const areaFactor = (canvas.width * canvas.height) / (2000 * 1000);
                const bytes = Math.round(areaFactor * (150_000 + quality * 300_000));
                return new Blob([new Uint8Array(bytes)], { type: "image/jpeg" });
            },
        );

        const result = await compressImageToTargetSize(fakeSource, 2000, 1000, {
            targetBytes: 80_000,
            format: "image/jpeg",
            allowAutoResize: true,
            encodeCanvas,
        });

        expect(result).not.toBeNull();
        expect(result?.reachedTarget).toBe(true);
        expect(result?.resized).toBe(true);
        expect(result?.width).toBeLessThan(2000);
        expect(result?.blob.size).toBeLessThanOrEqual(80_000);
    });

    it("buildStoreZip は有効なZIPヘッダ(PK\\x03\\x04)とEOCD(PK\\x05\\x06)を持つBlobを生成すること", async () => {
        const zipBlob = buildStoreZip([
            { name: "test-a.webp", data: new Uint8Array([1, 2, 3, 4]) },
            { name: "test-b.jpg", data: new Uint8Array([5, 6, 7]) },
        ]);
        expect(zipBlob.type).toBe("application/zip");
        const buf = new Uint8Array(await zipBlob.arrayBuffer());
        expect(buf[0]).toBe(0x50); // P
        expect(buf[1]).toBe(0x4b); // K
        expect(buf[2]).toBe(0x03);
        expect(buf[3]).toBe(0x04);
        // EOCD signature near end
        expect(buf[buf.length - 22]).toBe(0x50);
        expect(buf[buf.length - 21]).toBe(0x4b);
        expect(buf[buf.length - 20]).toBe(0x05);
        expect(buf[buf.length - 19]).toBe(0x06);
    });
});
