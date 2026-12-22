import { describe, it, expect, beforeEach } from "vitest";
import {
    normalizeToolPath,
    getRecentToolPaths,
    recordRecentToolPath,
} from "../utils/recentTools";

describe("recentTools utility", () => {
    beforeEach(() => {
        window.localStorage.clear();
    });

    it("normalizeToolPath がロケールや末尾スラッシュ・クエリを正規化すること", () => {
        expect(normalizeToolPath("/en/image-compressor/?a=1")).toBe("/image-compressor");
        expect(normalizeToolPath("/calculator/")).toBe("/calculator");
        expect(normalizeToolPath("/")).toBe("/");
    });

    it("recordRecentToolPath が重複を先頭に移動し最大6件まで保存すること", () => {
        recordRecentToolPath("/");
        recordRecentToolPath("/privacy/");
        expect(getRecentToolPaths()).toEqual([]);

        const paths = [
            "/calculator",
            "/qr_code",
            "/image-compressor",
            "/pdf-compressor",
            "/id-photo-maker",
            "/encoder-decoder",
            "/gif-maker",
        ];
        for (const p of paths) {
            recordRecentToolPath(p);
        }
        expect(getRecentToolPaths()).toEqual([
            "/gif-maker",
            "/encoder-decoder",
            "/id-photo-maker",
            "/pdf-compressor",
            "/image-compressor",
            "/qr_code",
        ]);

        // 再アクセスで先頭に移動
        recordRecentToolPath("/en/qr_code/");
        expect(getRecentToolPaths()[0]).toBe("/qr_code");
        expect(getRecentToolPaths()).toHaveLength(6);
    });
});
