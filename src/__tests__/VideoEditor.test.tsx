import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, fireEvent } from "@solidjs/testing-library";
import VideoEditor from "../pages/VideoEditor";
import {
    buildCanvasFilterString,
    calculateCanvasOutputSize,
    clampTrimRange,
    createDefaultVideoEditConfig,
    renderVideoFrameToCanvas,
} from "../utils/videoEditor";
import * as videoEditorUtils from "../utils/videoEditor";
import { initMizunaBridge, resetMizunaBridgeForTest } from "../utils/mizunaBridge";

describe("videoEditor utils", () => {
    it("トリム範囲のクランプと最小間隔保証が境界値やNaNに対して正しく動作すること", () => {
        expect(clampTrimRange(Number.NaN, Number.NaN, 10)).toEqual({ trimStart: 0, trimEnd: 10 });
        expect(clampTrimRange(5, 5.05, 10, 0.2)).toEqual({ trimStart: 5, trimEnd: 5.2 });
        expect(clampTrimRange(9.9, 10, 10, 0.2)).toEqual({ trimStart: 9.8, trimEnd: 10 });
        expect(clampTrimRange(0, 10, 0)).toEqual({ trimStart: 0, trimEnd: 0 });
    });

    it("SNSアスペクト比と回転に応じた出力解像度が偶数で計算されること", () => {
        const vertical = calculateCanvasOutputSize(1920, 1080, "9:16", 0, 1280);
        expect(vertical.width % 2).toBe(0);
        expect(vertical.height % 2).toBe(0);
        expect(vertical.height).toBeGreaterThan(vertical.width);

        const square = calculateCanvasOutputSize(1920, 1080, "1:1", 90, 1080);
        expect(square.width).toBe(square.height);
    });

    it("映像フィルター文字列生成とCanvasフレーム描画が例外なく実行できること", () => {
        const f = buildCanvasFilterString("cinematic", 110, 105, 120);
        expect(f).toContain("brightness(110%)");
        expect(f).toContain("sepia(14%)");

        const mockCtx = {
            canvas: document.createElement("canvas"),
            save: vi.fn(),
            restore: vi.fn(),
            fillRect: vi.fn(),
            translate: vi.fn(),
            rotate: vi.fn(),
            scale: vi.fn(),
            drawImage: vi.fn(),
            beginPath: vi.fn(),
            rect: vi.fn(),
            clip: vi.fn(),
            roundRect: vi.fn(),
            fill: vi.fn(),
            strokeText: vi.fn(),
            fillText: vi.fn(),
            measureText: vi.fn(() => ({ width: 120 })),
            fillStyle: "",
            strokeStyle: "",
            lineWidth: 1,
            font: "",
            textAlign: "left",
            textBaseline: "alphabetic",
            globalAlpha: 1,
            filter: "none",
            imageSmoothingEnabled: true,
        } as unknown as CanvasRenderingContext2D;

        const fakeVideo = { videoWidth: 1280, videoHeight: 720 } as unknown as HTMLVideoElement;
        const cfg = createDefaultVideoEditConfig(10);
        cfg.captionText = "SNSテスト";
        cfg.watermarkEnabled = true;
        cfg.watermarkText = "@user";
        cfg.signatureEnabled = true;
        cfg.signatureText = "© Test";
        cfg.masks = [{ id: "m1", x: 0.2, y: 0.2, width: 0.3, height: 0.2, mode: "mosaic", strength: 16 }];

        expect(() => renderVideoFrameToCanvas(mockCtx, fakeVideo, 720, 1280, cfg)).not.toThrow();
        expect(mockCtx.fillText).toHaveBeenCalled();
    });
});

describe("VideoEditor page", () => {
    beforeEach(() => {
        vi.restoreAllMocks();
        resetMizunaBridgeForTest();
        vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(
            (() =>
                ({
                    canvas: document.createElement("canvas"),
                    save: vi.fn(),
                    restore: vi.fn(),
                    fillRect: vi.fn(),
                    translate: vi.fn(),
                    rotate: vi.fn(),
                    scale: vi.fn(),
                    drawImage: vi.fn(),
                    beginPath: vi.fn(),
                    rect: vi.fn(),
                    clip: vi.fn(),
                    roundRect: vi.fn(),
                    fill: vi.fn(),
                    strokeText: vi.fn(),
                    fillText: vi.fn(),
                    measureText: vi.fn(() => ({ width: 100 })),
                    fillStyle: "",
                    strokeStyle: "",
                    lineWidth: 1,
                    font: "",
                    textAlign: "left",
                    textBaseline: "alphabetic",
                    globalAlpha: 1,
                    filter: "none",
                    imageSmoothingEnabled: true,
                }) as unknown as CanvasRenderingContext2D) as unknown as HTMLCanvasElement["getContext"],
        );
        vi.spyOn(videoEditorUtils, "extractVideoMetadata").mockResolvedValue({
            name: "sample.mp4",
            size: 1024 * 1024,
            width: 1920,
            height: 1080,
            duration: 12,
            type: "video/mp4",
        });
        vi.spyOn(videoEditorUtils, "getSupportedVideoCodecs").mockReturnValue([
            { label: "WebM (VP9)", mimeType: "video/webm;codecs=vp9", extension: "webm" },
        ]);
        vi.spyOn(videoEditorUtils, "createSafeObjectUrl").mockReturnValue("blob:mock-video");
        URL.revokeObjectURL = vi.fn();
    });

    it("動画ファイル読み込み後にSNS比率・モザイク・テロップ・音声設定・書き出しが動作すること", async () => {
        const exportSpy = vi
            .spyOn(videoEditorUtils, "exportEditedVideo")
            .mockResolvedValue(new Blob(["edited"], { type: "video/webm" }));

        render(() => <VideoEditor />);
        expect(
            screen.getByRole("heading", { level: 1, name: "SNS動画エディタ・トリミング＆モザイク" }),
        ).toBeInTheDocument();

        const fileInput = screen.getByLabelText("編集する動画ファイルを選択") as HTMLInputElement;
        const file = new File(["video"], "sample.mp4", { type: "video/mp4" });
        fireEvent.change(fileInput, { target: { files: [file] } });

        expect(await screen.findByText(/プレビュー \(/)).toBeInTheDocument();

        // マルチトラックタイムラインの表示とIN/OUT・トラック操作
        expect(screen.getByRole("region", { name: "タイムライントラック領域" })).toBeInTheDocument();
        expect(screen.getByText("V1 映像")).toBeInTheDocument();
        expect(screen.getByText("FX 効果")).toBeInTheDocument();
        expect(screen.getByText("A1 音声")).toBeInTheDocument();

        fireEvent.click(screen.getByRole("button", { name: "+1秒" }));
        fireEvent.click(screen.getByRole("button", { name: "現在位置をIN点に" }));
        expect(screen.getByRole("status")).toHaveTextContent("開始点 (IN) を 1.0s に設定しました");

        // 比率・回転タブ
        fireEvent.click(screen.getByRole("tab", { name: "比率・回転" }));
        fireEvent.change(screen.getByLabelText("SNSアスペクト比"), { target: { value: "9:16" } });
        fireEvent.click(screen.getByRole("button", { name: /90°回転/ }));

        // モザイク隠しタブ
        fireEvent.click(screen.getByRole("tab", { name: "モザイク隠し" }));
        fireEvent.click(screen.getByRole("button", { name: "中央に追加" }));
        expect(screen.getByText("マスク #1")).toBeInTheDocument();

        // テロップ・透かしタブ
        fireEvent.click(screen.getByRole("tab", { name: "テロップ・透かし" }));
        fireEvent.input(screen.getByLabelText("テロップ / 一言字幕"), {
            target: { value: "SNSショート動画" },
        });

        // 音声・色調タブ
        fireEvent.click(screen.getByRole("tab", { name: "音声・色調" }));
        fireEvent.click(screen.getByRole("checkbox", { name: /音声をミュート/ }));

        // 書き出し実行
        fireEvent.click(screen.getByRole("button", { name: "編集して書き出す" }));
        expect(await screen.findByRole("button", { name: "動画をダウンロード" })).toBeInTheDocument();
        expect(exportSpy).toHaveBeenCalledTimes(1);
    });

    it("Mizuna連携モード時に動画受信し、書き出し後に Mizuna に反映ボタンが表示されること", async () => {
        const postMessageMock = vi.fn();
        Object.defineProperty(window, "opener", {
            value: { closed: false, postMessage: postMessageMock },
            configurable: true,
        });
        vi.spyOn(videoEditorUtils, "exportEditedVideo").mockResolvedValue(
            new Blob(["edited"], { type: "video/webm" }),
        );

        initMizunaBridge("?from=mizuna");
        const { container } = render(() => <VideoEditor />);

        // Mizunaモード時はローカルファイル選択UIを非表示にする
        expect(screen.queryByRole("button", { name: "動画ファイルを選択" })).not.toBeInTheDocument();
        expect(container.querySelector('input[type="file"]')).toBeNull();

        const file = new File(["video"], "mizuna-clip.mp4", { type: "video/mp4" });
        window.dispatchEvent(
            new MessageEvent("message", {
                origin: "https://mizuna.blossomsarchive.com",
                data: {
                    type: "mizuna:edit-video",
                    file,
                    name: "mizuna-clip.mp4",
                    mimeType: "video/mp4",
                    presets: { watermark: { enabled: true, text: "@mizuna_user" } },
                },
            }),
        );

        expect(await screen.findByText(/プレビュー \(/)).toBeInTheDocument();
        expect(screen.queryByRole("button", { name: "別の動画を開く" })).not.toBeInTheDocument();
        expect(container.querySelector('input[type="file"]')).toBeNull();

        fireEvent.click(screen.getByRole("button", { name: "編集して書き出す" }));
        const reflectBtn = await screen.findByRole("button", { name: "Mizuna に反映" });
        fireEvent.click(reflectBtn);

        expect(postMessageMock).toHaveBeenCalledWith(
            expect.objectContaining({
                type: "mizuna:video-result",
                name: "mizuna-clip-sns.webm",
            }),
            "https://mizuna.blossomsarchive.com",
        );
    });
});
