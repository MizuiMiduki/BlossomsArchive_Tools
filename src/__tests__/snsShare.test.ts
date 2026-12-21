import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { downloadBlobAsFile, downloadUrlAsFile } from "../utils/snsShare";

describe("snsShare download helpers (mobile & repeat download safety)", () => {
    beforeEach(() => {
        vi.useFakeTimers();
    });

    afterEach(() => {
        vi.useRealTimers();
        vi.restoreAllMocks();
        document.body.innerHTML = "";
    });

    it("downloadBlobAsFile は2回目以降も毎回新しい blob: URL を生成し、DOM接続後に遅延クリーンアップすること", () => {
        let counter = 0;
        const createSpy = vi
            .spyOn(URL, "createObjectURL")
            .mockImplementation(() => `blob:test-${++counter}`);
        const revokeSpy = vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});
        const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});

        const blob1 = new Blob(["img1"], { type: "image/png" });
        const blob2 = new Blob(["vid2"], { type: "video/mp4" });

        downloadBlobAsFile(blob1, "first.png");
        downloadBlobAsFile(blob2, "second.mp4");

        expect(createSpy).toHaveBeenCalledTimes(2);
        expect(clickSpy).toHaveBeenCalledTimes(2);

        const anchors = document.querySelectorAll("a");
        expect(anchors.length).toBe(2);
        expect(anchors[0].getAttribute("href")).toBe("blob:test-1");
        expect(anchors[0].getAttribute("download")).toBe("first.png");
        expect(anchors[0].getAttribute("rel")).toBe("noopener noreferrer");
        expect(anchors[1].getAttribute("href")).toBe("blob:test-2");
        expect(anchors[1].getAttribute("download")).toBe("second.mp4");

        // 1秒未満では URL が失効されない（スマホのダウンロード確認ダイアログ対策）
        vi.advanceTimersByTime(1000);
        expect(document.querySelectorAll("a").length).toBe(0);
        expect(revokeSpy).not.toHaveBeenCalled();

        // 60秒後に安全に revoke される
        vi.advanceTimersByTime(59_000);
        expect(revokeSpy).toHaveBeenCalledTimes(2);
        expect(revokeSpy).toHaveBeenNthCalledWith(1, "blob:test-1");
        expect(revokeSpy).toHaveBeenNthCalledWith(2, "blob:test-2");
    });

    it("downloadUrlAsFile は永続的な blob: URL を失効させずに複数回ダウンロードできること", () => {
        const revokeSpy = vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});
        const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});

        downloadUrlAsFile("blob:persistent-1", "a.png");
        downloadUrlAsFile("blob:persistent-1", "b.png");

        expect(clickSpy).toHaveBeenCalledTimes(2);
        vi.advanceTimersByTime(65_000);
        expect(revokeSpy).not.toHaveBeenCalled();
    });

    it("危険なスキームの URL は拒否すること", () => {
        expect(() => downloadUrlAsFile("javascript:alert(1)", "bad.png")).toThrow();
    });
});
