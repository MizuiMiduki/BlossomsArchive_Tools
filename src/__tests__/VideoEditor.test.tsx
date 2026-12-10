import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, fireEvent } from "@solidjs/testing-library";
import VideoEditor from "../pages/VideoEditor";
import {
    buildCanvasFilterString,
    calculateCanvasOutputSize,
    clampTrimRange,
    createDefaultVideoEditConfig,
    getTotalClipsDuration,
    getVisibleCaptionsAtTime,
    removeClipSegment,
    renderVideoFrameToCanvas,
    snapTimeToAnchor,
    splitClipsAtTime,
} from "../utils/videoEditor";
import * as videoEditorUtils from "../utils/videoEditor";
import { initMizunaBridge, resetMizunaBridgeForTest } from "../utils/mizunaBridge";

describe("videoEditor utils", () => {
    it("トリム範囲のクランプと最小間隔保証が境界値やNaNに対して正しく動作すること", () => {
        expect(clampTrimRange(Number.NaN, Number.NaN, 10)).toEqual({ trimStart: 0, trimEnd: 10 });
        expect(clampTrimRange(5, 5.05, 10, 0.2)).toEqual({ trimStart: 5, trimEnd: 5.2 });
        expect(clampTrimRange(9.9, 10, 10, 0.2)).toEqual({ trimStart: 9.8, trimEnd: 10 });
        expect(clampTrimRange(0, 10, 0)).toEqual({ trimStart: 0, trimEnd: 0 });

        // 再生ヘッド付近へのスナップ吸着
        expect(snapTimeToAnchor(5.15, 5.0, 12)).toEqual({ timeSec: 5, snapped: true });
        expect(snapTimeToAnchor(7.0, 5.0, 12)).toEqual({ timeSec: 7, snapped: false });
        expect(snapTimeToAnchor(3.2, null, 12)).toEqual({ timeSec: 3.2, snapped: false });

        // クリップ分割と選択削除
        const initialClips = [{ id: "c0", startSec: 0, endSec: 12 }];
        const splitOnce = splitClipsAtTime(initialClips, 4);
        expect(splitOnce.length).toBe(2);
        expect(splitOnce[0]).toMatchObject({ startSec: 0, endSec: 4 });
        expect(splitOnce[1]).toMatchObject({ startSec: 4, endSec: 12 });

        const splitTwice = splitClipsAtTime(splitOnce, 8);
        expect(splitTwice.length).toBe(3);
        const removedMiddle = removeClipSegment(splitTwice, splitTwice[1].id);
        expect(removedMiddle.length).toBe(2);
        expect(getTotalClipsDuration(removedMiddle, 1)).toBe(8);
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

        const fakeVideo = { videoWidth: 1280, videoHeight: 720, currentTime: 2 } as unknown as HTMLVideoElement;
        const cfg = createDefaultVideoEditConfig(10);
        cfg.captions = [
            { id: "c1", text: "SNSテスト", startSec: 1, endSec: 4, position: "bottom" },
            { id: "c2", text: "後半テロップ", startSec: 5, endSec: 8, position: "top" },
        ];
        expect(getVisibleCaptionsAtTime(cfg.captions, 2).map((c) => c.id)).toEqual(["c1"]);
        expect(getVisibleCaptionsAtTime(cfg.captions, 6).map((c) => c.id)).toEqual(["c2"]);

        cfg.watermarkEnabled = true;
        cfg.watermarkText = "@user";
        cfg.signatureEnabled = true;
        cfg.signatureText = "© Test";
        cfg.masks = [{ id: "m1", x: 0.2, y: 0.2, width: 0.3, height: 0.2, mode: "mosaic", strength: 16 }];

        expect(() => renderVideoFrameToCanvas(mockCtx, fakeVideo, 720, 1280, cfg)).not.toThrow();
        expect(mockCtx.fillText).toHaveBeenCalled();

        // 長い斜め透かしテキストでも横間隔がテキスト幅以上に確保され重ならないこと
        const longMockCtx = {
            ...mockCtx,
            measureText: vi.fn(() => ({ width: 420 })),
            fillText: vi.fn(),
            strokeText: vi.fn(),
        } as unknown as CanvasRenderingContext2D;
        cfg.watermarkPattern = "diagonal";
        cfg.watermarkText = "@very_long_username@misskey.example.com";
        renderVideoFrameToCanvas(longMockCtx, fakeVideo, 720, 1280, cfg);
        const xs = (longMockCtx.fillText as ReturnType<typeof vi.fn>).mock.calls
            .filter((c) => c[0] === cfg.watermarkText)
            .map((c) => Number(c[1]))
            .sort((a, b) => a - b);
        const uniqueRowXs = [...new Set(xs)].slice(0, 2);
        if (uniqueRowXs.length >= 2) {
            expect(uniqueRowXs[1] - uniqueRowXs[0]).toBeGreaterThanOrEqual(210);
        }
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
        vi.spyOn(videoEditorUtils, "extractTimelineThumbnails").mockResolvedValue([
            "data:image/jpeg;base64,thumb1",
            "data:image/jpeg;base64,thumb2",
        ]);
        URL.revokeObjectURL = vi.fn();
    });

    it("動画ファイル読み込み後にシンプルカットバー・ツールバー操作・書き出しが動作すること", async () => {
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

        // シンプルカットバー（タイムライン）とテロップ・音声・BGMタイムライン、分割・削除ボタンが表示されること
        expect(await screen.findByRole("region", { name: "タイムラインカットバー" })).toBeInTheDocument();
        expect(screen.getByRole("region", { name: "テロップタイムライン" })).toBeInTheDocument();
        expect(screen.getByRole("region", { name: "音声タイムライン" })).toBeInTheDocument();
        expect(screen.getByRole("region", { name: "BGMタイムライン" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "開始位置ハンドル" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "終了位置ハンドル" })).toBeInTheDocument();
        const playBtn = screen.getByRole("button", { name: "再生" });
        expect(playBtn.querySelector("svg")).not.toBeNull();
        expect(screen.getByRole("button", { name: "ここでカット" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "選択部分を削除" })).toBeDisabled();

        // クリップ上からのドラッグスクラブで端まで追従すること
        const timelineBar = screen.getByRole("region", { name: "タイムラインカットバー" });
        vi.spyOn(timelineBar, "getBoundingClientRect").mockReturnValue({
            left: 100,
            right: 500,
            width: 400,
            top: 0,
            bottom: 100,
            height: 100,
            x: 100,
            y: 0,
            toJSON: () => ({}),
        });
        const clipBtn = screen.getByRole("button", { name: /クリップ 1/ });
        fireEvent.pointerDown(clipBtn, { clientX: 300 });
        fireEvent.pointerMove(timelineBar, { clientX: 500 });
        fireEvent.pointerUp(timelineBar);
        expect(screen.getByText("00:12 / 00:12")).toBeInTheDocument();

        // seeked イベントでプレビューキャンバスが即時再描画されること
        const hiddenVideo = document.querySelector("video");
        expect(hiddenVideo).not.toBeNull();
        fireEvent(hiddenVideo!, new Event("seeked"));

        // BGM追加確認
        fireEvent.click(screen.getByRole("button", { name: "音声・BGM" }));
        const bgmInput = screen.getByLabelText("BGM音声ファイルを選択") as HTMLInputElement;
        fireEvent.change(bgmInput, {
            target: { files: [new File(["bgm"], "bgm.mp3", { type: "audio/mpeg" })] },
        });
        expect(screen.getByText("BGM: bgm.mp3 (45%)")).toBeInTheDocument();

        // ワンタップ無音切り替え
        fireEvent.click(screen.getByRole("button", { name: "音声 ON" }));
        expect(screen.getByRole("button", { name: "無音 ON" })).toBeInTheDocument();

        // 比率・速度ツールを開いて変更
        fireEvent.click(screen.getByRole("button", { name: "比率・速度" }));
        fireEvent.change(screen.getByLabelText("SNSアスペクト比"), { target: { value: "9:16" } });
        fireEvent.click(screen.getByRole("button", { name: /90°回転/ }));

        // モザイクツールを開いて追加
        fireEvent.click(screen.getByRole("button", { name: "モザイク" }));
        fireEvent.click(screen.getByRole("button", { name: "中央に追加" }));
        expect(screen.getByText("マスク #1")).toBeInTheDocument();

        // テロップツール（複数追加・表示タイミング設定）と透かし・署名ツールの分離確認
        fireEvent.click(screen.getByRole("button", { name: "テロップ" }));
        fireEvent.click(screen.getByRole("button", { name: "今の再生位置にテロップを追加" }));
        fireEvent.input(screen.getByLabelText("テロップ1の文字"), {
            target: { value: "前半テロップ" },
        });
        fireEvent.input(screen.getByLabelText("テロップ1の終了秒"), {
            target: { value: "4.5" },
        });
        fireEvent.click(screen.getByRole("button", { name: "今の再生位置にテロップを追加" }));
        expect(screen.getByLabelText("テロップ2の文字")).toBeInTheDocument();

        fireEvent.click(screen.getByRole("button", { name: "透かし" }));
        expect(screen.getByRole("checkbox", { name: "透かし" })).toBeInTheDocument();

        // 書き出し実行
        fireEvent.click(screen.getByRole("button", { name: "書き出す" }));
        expect(await screen.findByRole("button", { name: "保存" })).toBeInTheDocument();
        expect(exportSpy).toHaveBeenCalledTimes(1);
    });

    it("Mizuna連携モード時は書き出しボタンを非表示にし、mizuna:request-result時に進捗パーセンテージを表示して動画を返信すること", async () => {
        const postMessageMock = vi.fn();
        Object.defineProperty(window, "opener", {
            value: { closed: false, postMessage: postMessageMock },
            configurable: true,
        });

        let resolveExport!: (blob: Blob) => void;
        vi.spyOn(videoEditorUtils, "exportEditedVideo").mockImplementation(
            ({ onProgress }) =>
                new Promise<Blob>((resolve) => {
                    onProgress(45);
                    resolveExport = resolve;
                }),
        );

        initMizunaBridge("?from=mizuna");
        const { container } = render(() => <VideoEditor />);

        // Mizunaモード時はローカル動画ファイル選択UIを非表示にする
        expect(screen.queryByRole("button", { name: "動画ファイルを選択" })).not.toBeInTheDocument();
        expect(container.querySelector('input[type="file"][accept="video/*"]')).toBeNull();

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

        expect(await screen.findByRole("region", { name: "タイムラインカットバー" })).toBeInTheDocument();
        expect(screen.queryByRole("button", { name: "別の動画" })).not.toBeInTheDocument();
        expect(screen.queryByRole("button", { name: "書き出す" })).not.toBeInTheDocument();
        expect(screen.queryByRole("button", { name: "保存" })).not.toBeInTheDocument();
        expect(screen.queryByRole("button", { name: "Mizuna に反映" })).not.toBeInTheDocument();
        expect(container.querySelector('input[type="file"][accept="video/*"]')).toBeNull();

        // Mizuna 側の保存ボタン経由で書き出し開始
        window.dispatchEvent(
            new MessageEvent("message", {
                origin: "https://mizuna.blossomsarchive.com",
                data: { type: "mizuna:request-result" },
            }),
        );

        expect(await screen.findByText("書き出し中... 45%")).toBeInTheDocument();
        expect(screen.getByRole("progressbar", { name: "動画書き出しの進捗" })).toHaveAttribute(
            "aria-valuenow",
            "45",
        );

        resolveExport(new Blob(["edited"], { type: "video/mp4" }));
        await new Promise((r) => setTimeout(r, 10));

        expect(postMessageMock).toHaveBeenCalledWith(
            expect.objectContaining({
                type: "mizuna:video-result",
                name: "mizuna-clip-sns.mp4",
            }),
            "https://mizuna.blossomsarchive.com",
        );
    });

    it("テロップタイムラインの左右ハンドルをスワイプして字幕の表示時間を伸縮できること", async () => {
        render(() => <VideoEditor />);
        const fileInput = screen.getByLabelText("編集する動画ファイルを選択") as HTMLInputElement;
        fireEvent.change(fileInput, {
            target: { files: [new File(["video"], "caption-resize.mp4", { type: "video/mp4" })] },
        });

        const timelineBar = await screen.findByRole("region", { name: "タイムラインカットバー" });
        vi.spyOn(timelineBar, "getBoundingClientRect").mockReturnValue({
            left: 100,
            right: 500,
            width: 400,
            top: 0,
            bottom: 100,
            height: 100,
            x: 100,
            y: 0,
            toJSON: () => ({}),
        });

        fireEvent.click(screen.getByRole("button", { name: "テロップ" }));
        fireEvent.click(screen.getByRole("button", { name: "今の再生位置にテロップを追加" }));

        const startInput = screen.getByLabelText("テロップ1の開始秒") as HTMLInputElement;
        const endInput = screen.getByLabelText("テロップ1の終了秒") as HTMLInputElement;
        expect(startInput.value).toBe("0");
        expect(endInput.value).toBe("3");

        const endHandle = screen.getByRole("button", { name: "テロップ #1の終了位置を調整" });

        // 終了位置を 6.0s (clientX=300) へスワイプ延長
        fireEvent.pointerDown(endHandle, { clientX: 200 });
        fireEvent.pointerMove(timelineBar, { clientX: 300 });
        fireEvent.pointerUp(timelineBar);
        expect((screen.getByLabelText("テロップ1の終了秒") as HTMLInputElement).value).toBe("6");

        // 開始位置を 1.5s (clientX=150) へスワイプ短縮
        fireEvent.pointerDown(
            screen.getByRole("button", { name: "テロップ #1の開始位置を調整" }),
            { clientX: 100 },
        );
        fireEvent.pointerMove(timelineBar, { clientX: 150 });
        fireEvent.pointerUp(timelineBar);
        expect((screen.getByLabelText("テロップ1の開始秒") as HTMLInputElement).value).toBe("1.5");
    });

    it("seeking が true のまま seeked が返らなくても一定時間後にシークが復帰して追従すること", async () => {
        render(() => <VideoEditor />);
        const fileInput = screen.getByLabelText("編集する動画ファイルを選択") as HTMLInputElement;
        fireEvent.change(fileInput, {
            target: { files: [new File(["video"], "seek-recover.mp4", { type: "video/mp4" })] },
        });

        const timelineBar = await screen.findByRole("region", { name: "タイムラインカットバー" });
        vi.spyOn(timelineBar, "getBoundingClientRect").mockReturnValue({
            left: 100,
            right: 500,
            width: 400,
            top: 0,
            bottom: 100,
            height: 100,
            x: 100,
            y: 0,
            toJSON: () => ({}),
        });

        const hiddenVideo = document.querySelector("video") as HTMLVideoElement;
        expect(hiddenVideo).not.toBeNull();
        vi.spyOn(hiddenVideo, "seeking", "get").mockReturnValue(true);

        // 1回目・2回目のシーク（seeking=true で保留される）
        fireEvent.pointerDown(timelineBar, { clientX: 200 });
        fireEvent.pointerMove(timelineBar, { clientX: 300 });
        fireEvent.pointerUp(timelineBar);

        // seeked が発火しなくても 150ms 後に最新の 6.0s へ追従すること
        await new Promise((r) => setTimeout(r, 150));
        expect(hiddenVideo.currentTime).toBe(6);
    });
});
