import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, fireEvent } from "@solidjs/testing-library";
import MizunaBridgeBanner from "../components/MizunaBridgeBanner";
import {
    ALLOWED_MIZUNA_ORIGINS,
    getMizunaIncomingImage,
    getMizunaTargetOrigin,
    initMizunaBridge,
    isAllowedMizunaOrigin,
    registerMizunaExporter,
    resetMizunaBridgeForTest,
    sendMizunaCancel,
    sendMizunaImageResult,
    useMizunaMode,
} from "../utils/mizunaBridge";

describe("mizunaBridge postMessage protocol", () => {
    beforeEach(() => {
        resetMizunaBridgeForTest();
        window.history.replaceState(null, "", "/");
        vi.restoreAllMocks();
    });

    it("許可リストのオリジンのみ許可すること", () => {
        expect(isAllowedMizunaOrigin("https://mizuna.blossomsarchive.com")).toBe(true);
        expect(isAllowedMizunaOrigin("https://canary.mizuna.blossomsarchive.com")).toBe(true);
        expect(isAllowedMizunaOrigin("http://localhost:5173")).toBe(true);
        expect(isAllowedMizunaOrigin("https://evil.example.com")).toBe(false);
        expect(ALLOWED_MIZUNA_ORIGINS.size).toBe(3);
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
        expect(postMessageMock).toHaveBeenCalledWith({ type: "mizuna:tools-ready" }, "*");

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
                origin: "https://canary.mizuna.blossomsarchive.com",
                data: { type: "mizuna:edit-image", file: validFile, name: "photo.png", mimeType: "image/png" },
            }),
        );
        await Promise.resolve();
        expect(getMizunaTargetOrigin()).toBe("https://canary.mizuna.blossomsarchive.com");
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
            "https://canary.mizuna.blossomsarchive.com",
        );

        // キャンセル通知
        expect(sendMizunaCancel()).toBe(true);
        expect(postMessageMock).toHaveBeenLastCalledWith(
            { type: "mizuna:tools-cancel" },
            "https://canary.mizuna.blossomsarchive.com",
        );

        vi.unstubAllGlobals();
    });

    it("MizunaBridgeBanner は連携モード時のみ表示され、保存して戻る・キャンセル操作ができること", async () => {
        const postMessageMock = vi.fn();
        Object.defineProperty(window, "opener", {
            value: { closed: false, postMessage: postMessageMock },
            configurable: true,
        });
        window.history.replaceState(null, "", "/?from=mizuna");

        const resultBlob = new Blob(["done"], { type: "image/png" });
        const unregister = registerMizunaExporter({
            exportImage: async () => ({ blob: resultBlob, fileName: "out.png" }),
        });

        render(() => <MizunaBridgeBanner />);
        await Promise.resolve();
        expect(screen.getByText("Mizuna 連携モード")).toBeInTheDocument();

        window.dispatchEvent(
            new MessageEvent("message", {
                origin: "https://mizuna.blossomsarchive.com",
                data: {
                    type: "mizuna:edit-image",
                    file: new Blob(["in"], { type: "image/png" }),
                    name: "input.png",
                    mimeType: "image/png",
                },
            }),
        );
        expect(await screen.findByText("受信画像: input.png")).toBeInTheDocument();

        fireEvent.click(screen.getByRole("button", { name: "Mizuna に反映（保存して戻る）" }));
        expect(await screen.findByText("Mizuna へ編集画像を送信しました。")).toBeInTheDocument();
        expect(postMessageMock).toHaveBeenCalledWith(
            expect.objectContaining({ type: "mizuna:image-result", name: "out.png" }),
            "https://mizuna.blossomsarchive.com",
        );

        fireEvent.click(screen.getByRole("button", { name: "キャンセル" }));
        expect(postMessageMock).toHaveBeenLastCalledWith(
            { type: "mizuna:tools-cancel" },
            "https://mizuna.blossomsarchive.com",
        );

        unregister();
        vi.unstubAllGlobals();
    });
});
