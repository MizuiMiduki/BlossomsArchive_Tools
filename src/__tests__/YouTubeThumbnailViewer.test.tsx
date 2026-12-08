import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, fireEvent } from "@solidjs/testing-library";
import YouTubeThumbnailViewer from "../pages/YouTubeThumbnailViewer";
import {
    buildYouTubeThumbnailUrl,
    buildYouTubeWatchUrl,
    extractYouTubeVideoId,
    getFallbackThumbnailQuality,
} from "../utils/youtubeThumbnail";

describe("youtubeThumbnail utils", () => {
    it("各種YouTube URL形式と動画IDを正しく抽出できること", () => {
        expect(extractYouTubeVideoId("https://www.youtube.com/watch?v=aqz-KE-bpKQ")).toBe("aqz-KE-bpKQ");
        expect(extractYouTubeVideoId("https://youtu.be/aqz-KE-bpKQ?t=12")).toBe("aqz-KE-bpKQ");
        expect(extractYouTubeVideoId("https://www.youtube.com/shorts/aqz-KE-bpKQ")).toBe("aqz-KE-bpKQ");
        expect(extractYouTubeVideoId("https://www.youtube.com/live/aqz-KE-bpKQ")).toBe("aqz-KE-bpKQ");
        expect(extractYouTubeVideoId("https://www.youtube.com/embed/aqz-KE-bpKQ")).toBe("aqz-KE-bpKQ");
        expect(extractYouTubeVideoId("aqz-KE-bpKQ")).toBe("aqz-KE-bpKQ");
    });

    it("不正なドメイン・危険スキーム・不正IDを拒否すること", () => {
        expect(extractYouTubeVideoId("")).toBeNull();
        expect(extractYouTubeVideoId("javascript:alert(1)")).toBeNull();
        expect(extractYouTubeVideoId("https://evil.example/watch?v=aqz-KE-bpKQ")).toBeNull();
        expect(extractYouTubeVideoId("https://evil-youtube.com/watch?v=aqz-KE-bpKQ")).toBeNull();
        expect(extractYouTubeVideoId("https://www.youtube.com/watch?v=short")).toBeNull();
    });

    it("サムネイルURL・動画URL・フォールバック解像度を正しく返すこと", () => {
        expect(buildYouTubeThumbnailUrl("aqz-KE-bpKQ", "maxresdefault")).toBe(
            "https://i.ytimg.com/vi/aqz-KE-bpKQ/maxresdefault.jpg",
        );
        expect(buildYouTubeThumbnailUrl("invalid", "maxresdefault")).toBe("");
        expect(buildYouTubeWatchUrl("aqz-KE-bpKQ")).toBe("https://www.youtube.com/watch?v=aqz-KE-bpKQ");
        expect(getFallbackThumbnailQuality("maxresdefault")).toBe("sddefault");
        expect(getFallbackThumbnailQuality("sddefault")).toBe("hqdefault");
        expect(getFallbackThumbnailQuality("hqdefault")).toBe("mqdefault");
        expect(getFallbackThumbnailQuality("mqdefault")).toBeNull();
    });
});

describe("YouTubeThumbnailViewer page", () => {
    beforeEach(() => {
        vi.restoreAllMocks();
    });

    it("URL入力から大画面サムネイル表示・解像度切替・ガイド表示・全画面モーダルが動作し、ダウンロード機能を持たないこと", () => {
        HTMLDialogElement.prototype.showModal = vi.fn(function (this: HTMLDialogElement) {
            this.setAttribute("open", "");
        });
        HTMLDialogElement.prototype.close = vi.fn(function (this: HTMLDialogElement) {
            this.removeAttribute("open");
        });

        render(() => <YouTubeThumbnailViewer />);
        expect(screen.getByRole("heading", { level: 1, name: "YouTubeサムネイル大画面確認" })).toBeInTheDocument();
        expect(screen.queryByRole("button", { name: "サンプルで確認" })).not.toBeInTheDocument();

        const input = screen.getByLabelText("YouTube動画URLまたは動画ID") as HTMLInputElement;
        fireEvent.input(input, { target: { value: "https://youtu.be/aqz-KE-bpKQ" } });
        fireEvent.click(screen.getByRole("button", { name: "サムネイルを表示" }));

        const previewImg = screen.getByAltText("YouTube動画 aqz-KE-bpKQ のサムネイルプレビュー") as HTMLImageElement;
        expect(previewImg.src).toBe("https://i.ytimg.com/vi/aqz-KE-bpKQ/maxresdefault.jpg");

        // 解像度切り替え
        fireEvent.click(screen.getByRole("button", { name: "HQ 480×360" }));
        expect(previewImg.src).toBe("https://i.ytimg.com/vi/aqz-KE-bpKQ/hqdefault.jpg");

        // ガイド表示切り替え
        fireEvent.click(screen.getByRole("checkbox", { name: /再生時間バッジ位置/ }));
        expect(screen.getByText("12:34")).toBeInTheDocument();

        // 規約順守: ダウンロードボタンを提供しないこと
        expect(screen.queryByRole("button", { name: /ダウンロード|保存/ })).not.toBeInTheDocument();

        // 全画面モーダル開閉
        fireEvent.click(screen.getByRole("button", { name: "全画面で拡大確認" }));
        expect(HTMLDialogElement.prototype.showModal).toHaveBeenCalledTimes(1);
        fireEvent.click(screen.getByRole("button", { name: "閉じる" }));
        expect(HTMLDialogElement.prototype.close).toHaveBeenCalledTimes(1);
    });

    it("不正なURL入力時にエラーメッセージを表示すること", () => {
        render(() => <YouTubeThumbnailViewer />);
        const input = screen.getByLabelText("YouTube動画URLまたは動画ID");
        fireEvent.input(input, { target: { value: "https://example.com/not-youtube" } });
        fireEvent.click(screen.getByRole("button", { name: "サムネイルを表示" }));
        expect(screen.getByRole("alert")).toHaveTextContent("有効な YouTube 動画の URL");
    });
});
