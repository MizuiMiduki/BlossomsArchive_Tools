import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, fireEvent } from "@solidjs/testing-library";
import YouTubeThumbnailViewer from "../pages/YouTubeThumbnailViewer";
import {
    buildYouTubeThumbnailUrl,
    buildYouTubeWatchUrl,
    computeNextZoomFromWheel,
    computePinchZoom,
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

    it("ホイール・ピンチズーム倍率計算と境界値クランプが正しく動作すること", () => {
        expect(computeNextZoomFromWheel(1, -120)).toBe(1.2);
        expect(computeNextZoomFromWheel(1, 120)).toBe(1);
        expect(computeNextZoomFromWheel(5, -120)).toBe(5);
        expect(computeNextZoomFromWheel(Number.NaN, -120)).toBe(1.2);

        expect(computePinchZoom(1, 100, 250)).toBe(2.5);
        expect(computePinchZoom(2, 100, 300)).toBe(5);
        expect(computePinchZoom(2, 0, 100)).toBe(2);
    });
});

describe("YouTubeThumbnailViewer page", () => {
    beforeEach(() => {
        vi.restoreAllMocks();
    });

    it("URL入力から大画面サムネイル表示・解像度切替・ガイド表示・ライトボックス拡大（ホイール/ピンチ）が動作し、ダウンロード機能を持たないこと", () => {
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

        // 規約順守: ダウンロードボタンを提供しないこと、拡大専用ボタンは置かず画像クリックで開くこと
        expect(screen.queryByRole("button", { name: /ダウンロード|保存/ })).not.toBeInTheDocument();
        expect(screen.queryByRole("button", { name: "ライトボックスで拡大" })).not.toBeInTheDocument();

        // 画像クリックでライトボックス開閉・ホイール拡大・閉じる
        fireEvent.click(previewImg);
        expect(screen.getByRole("dialog", { name: "YouTubeサムネイル拡大ライトボックス" })).toBeInTheDocument();
        expect(screen.getByText("拡大ズーム (100%):")).toBeInTheDocument();

        const viewport = screen.getByLabelText("ライトボックス画像表示領域");
        fireEvent.wheel(viewport, { deltaY: -100 });
        expect(screen.getByText("拡大ズーム (120%):")).toBeInTheDocument();

        fireEvent.click(screen.getByRole("button", { name: "3x" }));
        expect(screen.getByText("拡大ズーム (300%):")).toBeInTheDocument();

        fireEvent.click(screen.getByRole("button", { name: "閉じる" }));
        expect(screen.queryByRole("dialog", { name: "YouTubeサムネイル拡大ライトボックス" })).not.toBeInTheDocument();
    });

    it("不正なURL入力時にエラーメッセージを表示すること", () => {
        render(() => <YouTubeThumbnailViewer />);
        const input = screen.getByLabelText("YouTube動画URLまたは動画ID");
        fireEvent.input(input, { target: { value: "https://example.com/not-youtube" } });
        fireEvent.click(screen.getByRole("button", { name: "サムネイルを表示" }));
        expect(screen.getByRole("alert")).toHaveTextContent("有効な YouTube 動画の URL");
    });
});
