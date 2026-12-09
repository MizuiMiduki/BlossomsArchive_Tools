import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, fireEvent } from "@solidjs/testing-library";
import { createRouter, memoryHistory } from "@solidjs/router";
import Layout from "../components/Layout";
import MizunaBridgeBanner from "../components/MizunaBridgeBanner";
import MosaicArt from "../pages/MosaicArt";
import PhotoComposite from "../pages/PhotoComposite";
import ArCameraOverlay from "../pages/ArCameraOverlay";
import ImageEditor from "../pages/ImageEditor";
import {
    ALLOWED_MIZUNA_ORIGINS,
    MIZUNA_TOOL_PRESETS,
    getMizunaActiveExporter,
    getMizunaIncomingImage,
    getMizunaIncomingVideo,
    getMizunaTargetOrigin,
    getMizunaToolState,
    initMizunaBridge,
    isAllowedMizunaOrigin,
    registerMizunaExporter,
    registerMizunaNavigateHandler,
    resetMizunaBridgeForTest,
    saveMizunaToolState,
    sendMizunaCancel,
    sendMizunaImageResult,
    sendMizunaVideoResult,
    useMizunaMode,
} from "../utils/mizunaBridge";

describe("mizunaBridge postMessage protocol", () => {
    beforeEach(() => {
        resetMizunaBridgeForTest();
        window.history.replaceState(null, "", "/");
        vi.restoreAllMocks();
    });

    it("許可リストのオリジンのみ許可し、localhost や誤ったドメインを拒否すること", () => {
        expect(isAllowedMizunaOrigin("https://mizuna.blossomsarchive.com")).toBe(true);
        expect(isAllowedMizunaOrigin("https://mizuna-canary.blossomsarchive.com")).toBe(true);
        expect(isAllowedMizunaOrigin("https://canary.mizuna.blossomsarchive.com")).toBe(false);
        expect(isAllowedMizunaOrigin("http://localhost:5173")).toBe(false);
        expect(isAllowedMizunaOrigin("http://localhost:3000")).toBe(false);
        expect(isAllowedMizunaOrigin("http://127.0.0.1:5173")).toBe(false);
        expect(isAllowedMizunaOrigin("https://evil.example.com")).toBe(false);
        expect(ALLOWED_MIZUNA_ORIGINS.size).toBe(2);
    });

    it("?from=mizuna がない通常アクセス時は連携モードにならず tools-ready も送信しないこと", () => {
        const postMessageMock = vi.fn();
        vi.stubGlobal("opener", { closed: false, postMessage: postMessageMock });

        initMizunaBridge();
        expect(useMizunaMode()).toBe(false);
        expect(postMessageMock).not.toHaveBeenCalled();

        vi.unstubAllGlobals();
    });

    it("?from=mizuna 時は tools-ready を送信し、許可オリジンの edit-image を受信して image-result / tools-cancel を返信できること", async () => {
        const postMessageMock = vi.fn();
        Object.defineProperty(window, "opener", {
            value: { closed: false, postMessage: postMessageMock },
            configurable: true,
        });

        initMizunaBridge("?from=mizuna");
        expect(useMizunaMode()).toBe(true);
        expect(postMessageMock).toHaveBeenCalledWith(
            { type: "mizuna:tools-ready", tools: MIZUNA_TOOL_PRESETS },
            "*",
        );

        // 許可されていないオリジンからのメッセージは無視
        const untrustedBlob = new Blob(["bad"], { type: "image/png" });
        window.dispatchEvent(
            new MessageEvent("message", {
                origin: "https://evil.example.com",
                data: { type: "mizuna:edit-image", file: untrustedBlob, name: "bad.png", mimeType: "image/png" },
            }),
        );
        expect(getMizunaIncomingImage()).toBeNull();

        // 許可オリジンからの画像受信
        const validFile = new File(["img"], "photo.png", { type: "image/png" });
        window.dispatchEvent(
            new MessageEvent("message", {
                origin: "https://mizuna-canary.blossomsarchive.com",
                data: { type: "mizuna:edit-image", file: validFile, name: "photo.png", mimeType: "image/png" },
            }),
        );
        await Promise.resolve();
        expect(getMizunaTargetOrigin()).toBe("https://mizuna-canary.blossomsarchive.com");
        expect(getMizunaIncomingImage()?.name).toBe("photo.png");

        // 編集結果の返信
        const editedBlob = new Blob(["edited"], { type: "image/webp" });
        const ok = sendMizunaImageResult(editedBlob, "edited.webp");
        expect(ok).toBe(true);
        expect(postMessageMock).toHaveBeenLastCalledWith(
            {
                type: "mizuna:image-result",
                file: editedBlob,
                name: "edited.webp",
                mimeType: "image/webp",
            },
            "https://mizuna-canary.blossomsarchive.com",
        );

        // キャンセル通知
        expect(sendMizunaCancel()).toBe(true);
        expect(postMessageMock).toHaveBeenLastCalledWith(
            { type: "mizuna:tools-cancel" },
            "https://mizuna-canary.blossomsarchive.com",
        );

        vi.unstubAllGlobals();
    });

    it("MizunaBridgeBanner は連携バナーUIを表示せずブリッジ初期化のみ行うこと", async () => {
        const postMessageMock = vi.fn();
        Object.defineProperty(window, "opener", {
            value: { closed: false, postMessage: postMessageMock },
            configurable: true,
        });
        window.history.replaceState(null, "", "/?from=mizuna");

        render(() => <MizunaBridgeBanner />);
        await Promise.resolve();
        expect(screen.queryByText("Mizuna 連携モード")).not.toBeInTheDocument();
        expect(postMessageMock).toHaveBeenCalledWith(
            { type: "mizuna:tools-ready", tools: MIZUNA_TOOL_PRESETS },
            "*",
        );

        vi.unstubAllGlobals();
    });

    it("?from=mizuna 時は Layout のヘッダー・サイドバー・フッターナビを非表示にし、ツール本体のみ表示すること", async () => {
        const history = memoryHistory();
        history.set({ value: "/image-converter?from=mizuna" });
        const EmbedRouter = createRouter({
            history,
            routes: [
                {
                    path: "/image-converter",
                    component: () => <div>画像エディタ本体</div>,
                },
            ],
        });

        const { container } = render(() => (
            <EmbedRouter>
                {(props) => <Layout>{props.children}</Layout>}
            </EmbedRouter>
        ));
        await Promise.resolve();

        expect(screen.queryByText("Mizuna 連携モード")).not.toBeInTheDocument();
        expect(screen.getByText("画像エディタ本体")).toBeInTheDocument();
        expect(container.querySelector("header.ba-topbar")).toBeNull();
        expect(container.querySelector("aside.ba-sidebar")).toBeNull();
        expect(screen.queryByText("関連ツール（次に使いやすいツール）")).not.toBeInTheDocument();
    });

    it("?from=mizuna 時は AdSense コンポーネントが広告ユニットを描画しないこと", async () => {
        vi.resetModules();
        vi.stubEnv("VITE_ADSENSE_CLIENT_ID", "ca-pub-test123");
        vi.stubEnv("VITE_ADSENSE_DEFAULT_SLOT", "1234567890");
        window.history.replaceState(null, "", "/image-converter?from=mizuna");

        const { default: ConfiguredAdSense } = await import("../components/AdSense");
        const history = memoryHistory();
        history.set({ value: "/image-converter?from=mizuna" });
        const AdRouter = createRouter({
            history,
            routes: [
                {
                    path: "/image-converter",
                    component: () => <ConfiguredAdSense />,
                },
            ],
        });

        const { container } = render(() => <AdRouter />);
        await Promise.resolve();
        expect(container.querySelector(".ba-adsense")).toBeNull();

        vi.unstubAllEnvs();
    });

    it("MosaicArt / PhotoComposite がマウント時に Mizuna エクスポーターを登録し、ArCameraOverlay は登録しないこと", async () => {
        for (const Page of [MosaicArt, PhotoComposite]) {
            resetMizunaBridgeForTest();
            const { unmount } = render(() => <Page />);
            await Promise.resolve();
            expect(getMizunaActiveExporter()).not.toBeNull();
            unmount();
        }
        resetMizunaBridgeForTest();
        const { unmount } = render(() => <ArCameraOverlay />);
        await Promise.resolve();
        expect(getMizunaActiveExporter()).toBeNull();
        unmount();
    });

    it("Mizuna 連携時は重複するローカルダウンロードボタンや画像選択UIが非表示になること", async () => {
        vi.stubGlobal("opener", { closed: false, postMessage: vi.fn() });
        initMizunaBridge("?from=mizuna");
        const history = memoryHistory();
        history.set({ value: "/image-editor?from=mizuna" });
        const EditorRouter = createRouter({
            history,
            routes: [{ path: "/image-editor", component: ImageEditor }],
        });

        render(() => <EditorRouter />);
        await Promise.resolve();
        expect(screen.queryByRole("button", { name: "ダウンロード" })).not.toBeInTheDocument();
        expect(screen.queryByRole("button", { name: "画像を選択" })).not.toBeInTheDocument();
        expect(screen.queryByRole("button", { name: "画像ファイルを開く" })).not.toBeInTheDocument();
        expect(screen.getByText("Mizuna から画像を読み込み中...")).toBeInTheDocument();
        vi.unstubAllGlobals();
    });

    it("Mizuna 連携時は PhotoComposite の生成・保存ボタンや背景選択ボタンも非表示になること", async () => {
        vi.stubGlobal("opener", { closed: false, postMessage: vi.fn() });
        initMizunaBridge("?from=mizuna");
        const history = memoryHistory();
        history.set({ value: "/photo-composite?from=mizuna" });
        const PcRouter = createRouter({
            history,
            routes: [{ path: "/photo-composite", component: PhotoComposite }],
        });

        render(() => <PcRouter />);
        await Promise.resolve();
        expect(screen.queryByRole("button", { name: "背景写真を選択" })).not.toBeInTheDocument();
        expect(screen.queryByRole("button", { name: "合成画像を保存" })).not.toBeInTheDocument();
        expect(screen.queryByRole("button", { name: "生成" })).not.toBeInTheDocument();
        expect(screen.getByRole("heading", { level: 1 })).toHaveClass("ba-sr-only");
        vi.unstubAllGlobals();
    });

    it("mizuna:request-result を受け取ると activeExporter を実行して結果を返信すること", async () => {
        const postMessageMock = vi.fn();
        vi.stubGlobal("opener", { closed: false, postMessage: postMessageMock });
        initMizunaBridge("?from=mizuna");

        const resultBlob = new Blob(["exported"], { type: "image/png" });
        const unregister = registerMizunaExporter({
            exportImage: async () => ({ blob: resultBlob, fileName: "applied.png" }),
        });
        await Promise.resolve();

        window.dispatchEvent(
            new MessageEvent("message", {
                origin: "https://mizuna-canary.blossomsarchive.com",
                data: { type: "mizuna:request-result" },
            }),
        );

        await new Promise((r) => setTimeout(r, 0));
        expect(postMessageMock).toHaveBeenCalledWith(
            expect.objectContaining({
                type: "mizuna:image-result",
                file: resultBlob,
                name: "applied.png",
                mimeType: "image/png",
            }),
            "https://mizuna-canary.blossomsarchive.com",
        );

        unregister();
        vi.unstubAllGlobals();
    });

    it("mizuna:request-handoff を受け取ると mizuna:handoff-result を返信すること", async () => {
        const postMessageMock = vi.fn();
        vi.stubGlobal("opener", { closed: false, postMessage: postMessageMock });
        initMizunaBridge("?from=mizuna");

        const handoffBlob = new Blob(["handoff"], { type: "image/png" });
        const unregister = registerMizunaExporter({
            exportImage: async () => ({ blob: handoffBlob, fileName: "handoff.png" }),
        });

        window.dispatchEvent(
            new MessageEvent("message", {
                origin: "https://mizuna.blossomsarchive.com",
                data: { type: "mizuna:request-handoff" },
            }),
        );

        await new Promise((r) => setTimeout(r, 0));
        expect(postMessageMock).toHaveBeenCalledWith(
            expect.objectContaining({
                type: "mizuna:handoff-result",
                file: handoffBlob,
                name: "handoff.png",
                mimeType: "image/png",
            }),
            "https://mizuna.blossomsarchive.com",
        );

        unregister();
        vi.unstubAllGlobals();
    });

    it("mizuna:navigate を受け取ると登録済みナビゲートハンドラが呼ばれること", () => {
        initMizunaBridge("?from=mizuna");
        const onNavigate = vi.fn();
        const unregister = registerMizunaNavigateHandler(onNavigate);

        window.dispatchEvent(
            new MessageEvent("message", {
                origin: "https://mizuna.blossomsarchive.com",
                data: { type: "mizuna:navigate", path: "/exif-frame" },
            }),
        );

        expect(onNavigate).toHaveBeenCalledWith("/exif-frame");
        unregister();
    });

    it("saveMizunaToolState / getMizunaToolState は同じ receivedAt の状態のみ返すこと", () => {
        saveMizunaToolState("image-editor", 12345, { zoom: 2 });
        expect(getMizunaToolState<{ zoom: number }>("image-editor", 12345)).toEqual({ zoom: 2 });
        expect(getMizunaToolState<{ zoom: number }>("image-editor", 99999)).toBeNull();
    });

    it("mizuna:edit-video を受信し、video エクスポーター経由で mizuna:video-result を返信できること", async () => {
        const postMessageMock = vi.fn();
        Object.defineProperty(window, "opener", {
            value: { closed: false, postMessage: postMessageMock },
            configurable: true,
        });

        initMizunaBridge("?from=mizuna");
        expect(MIZUNA_TOOL_PRESETS.some((t) => t.id === "video-editor" && t.mediaTypes?.includes("video"))).toBe(true);

        const videoFile = new File(["vid"], "clip.mp4", { type: "video/mp4" });
        window.dispatchEvent(
            new MessageEvent("message", {
                origin: "https://mizuna.blossomsarchive.com",
                data: { type: "mizuna:edit-video", file: videoFile, name: "clip.mp4", mimeType: "video/mp4" },
            }),
        );
        await Promise.resolve();
        expect(getMizunaIncomingVideo()?.name).toBe("clip.mp4");

        const outBlob = new Blob(["edited-vid"], { type: "video/webm" });
        const unregister = registerMizunaExporter({
            label: "編集済み動画を Mizuna に反映",
            mediaType: "video",
            exportImage: () => ({ blob: outBlob, fileName: "clip-sns.webm" }),
        });

        window.dispatchEvent(
            new MessageEvent("message", {
                origin: "https://mizuna.blossomsarchive.com",
                data: { type: "mizuna:request-result" },
            }),
        );
        await new Promise((r) => setTimeout(r, 0));

        expect(postMessageMock).toHaveBeenCalledWith(
            {
                type: "mizuna:video-result",
                file: outBlob,
                name: "clip-sns.webm",
                mimeType: "video/webm",
            },
            "https://mizuna.blossomsarchive.com",
        );

        expect(sendMizunaVideoResult(outBlob, "direct.webm")).toBe(true);
        unregister();
    });
});
