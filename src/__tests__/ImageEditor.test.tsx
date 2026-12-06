import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { render, screen, fireEvent } from "@solidjs/testing-library";
import ImageEditor from "../pages/ImageEditor";
import {
    applyAspectRatioToCrop,
    buildCssFilterString,
    clampCropRect,
    createInitialEditorState,
    getTransformedDimensions,
    renderEditedCanvas,
} from "../utils/imageEditor";
import {
    getMizunaActiveExporter,
    initMizunaBridge,
    resetMizunaBridgeForTest,
} from "../utils/mizunaBridge";

describe("imageEditor utils", () => {
    it("回転角度に応じて変換後サイズを正しく計算すること", () => {
        expect(getTransformedDimensions(800, 600, 0)).toEqual({ width: 800, height: 600 });
        expect(getTransformedDimensions(800, 600, 90)).toEqual({ width: 600, height: 800 });
        expect(getTransformedDimensions(800, 600, 180)).toEqual({ width: 800, height: 600 });
        expect(getTransformedDimensions(800, 600, 270)).toEqual({ width: 600, height: 800 });
    });

    it("切り抜き矩形クランプとアスペクト比プリセットが有効範囲内に収まること", () => {
        const clamped = clampCropRect({ x: -0.5, y: 0.9, width: 2, height: 0.2 });
        expect(clamped.x).toBeGreaterThanOrEqual(0);
        expect(clamped.y).toBeGreaterThanOrEqual(0);
        expect(clamped.x + clamped.width).toBeLessThanOrEqual(1);
        expect(clamped.y + clamped.height).toBeLessThanOrEqual(1);

        const square = applyAspectRatioToCrop(
            { x: 0.1, y: 0.1, width: 0.6, height: 0.6 },
            "1:1",
            1000,
            500,
        );
        expect(square.width * 1000).toBeCloseTo(square.height * 500, 0);
    });

    it("色調補正フィルタ文字列が境界値・NaN を防御して生成されること", () => {
        expect(buildCssFilterString({ brightness: 100, contrast: 100, saturation: 100 })).toBe("none");
        expect(buildCssFilterString({ brightness: Number.NaN, contrast: 200, saturation: -10 })).toBe(
            "brightness(100%) contrast(150%) saturate(0%)",
        );
    });

    it("renderEditedCanvas が回転・切り抜き・モザイク・ペン・文字・透かし・署名を含めて描画できること", () => {
        const mockCtx = {
            save: vi.fn(),
            restore: vi.fn(),
            translate: vi.fn(),
            scale: vi.fn(),
            rotate: vi.fn(),
            drawImage: vi.fn(),
            clearRect: vi.fn(),
            beginPath: vi.fn(),
            rect: vi.fn(),
            clip: vi.fn(),
            moveTo: vi.fn(),
            lineTo: vi.fn(),
            stroke: vi.fn(),
            fillText: vi.fn(),
            strokeText: vi.fn(),
            measureText: vi.fn(() => ({ width: 40 })),
            canvas: { width: 400, height: 200 },
        } as unknown as CanvasRenderingContext2D;
        const ctxSpy = vi
            .spyOn(HTMLCanvasElement.prototype, "getContext")
            .mockReturnValue(mockCtx);

        const src = document.createElement("canvas");
        src.width = 400;
        src.height = 200;

        const state = createInitialEditorState();
        state.rotation = 90;
        state.flipX = true;
        state.crop = { x: 0.1, y: 0.1, width: 0.5, height: 0.5 };
        state.mosaicRegions = [
            { id: "m1", x: 0.1, y: 0.1, width: 0.2, height: 0.2, mode: "pixelate", strength: 8 },
            { id: "m2", x: 0.3, y: 0.3, width: 0.2, height: 0.2, mode: "blur", strength: 8 },
        ];
        state.penStrokes = [
            { id: "p1", color: "#ef4444", size: 6, isEraser: false, points: [{ x: 0.2, y: 0.2 }, { x: 0.4, y: 0.4 }] },
            { id: "p2", color: "#000000", size: 6, isEraser: true, points: [{ x: 0.3, y: 0.3 }] },
        ];
        state.textLayers = [{ id: "t1", text: "Hello", x: 0.5, y: 0.5, color: "#ffffff", fontSize: 32 }];
        state.watermark = { enabled: true, text: "WM", pattern: "diagonal", opacity: 0.3, size: 24 };
        state.signature = { enabled: true, text: "Sig", position: "bottom-right", opacity: 0.9, size: 20 };

        const out = renderEditedCanvas(src, state, { applyCrop: true });
        // 400x200 rotated 90deg -> 200x400, cropped 0.5x0.5 -> 100x200
        expect(out.width).toBe(100);
        expect(out.height).toBe(200);
        ctxSpy.mockRestore();
    });
});

describe("ImageEditor page", () => {
    const originalImage = globalThis.Image;

    beforeEach(() => {
        resetMizunaBridgeForTest();
        vi.restoreAllMocks();
        vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:mock-editor-image");
        vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});

        class MockImage {
            naturalWidth = 640;
            naturalHeight = 480;
            width = 640;
            height = 480;
            onload: (() => void) | null = null;
            onerror: (() => void) | null = null;
            set src(_val: string) {
                queueMicrotask(() => this.onload?.());
            }
        }
        vi.stubGlobal("Image", MockImage);
        vi.spyOn(HTMLCanvasElement.prototype, "toBlob").mockImplementation((cb) => {
            cb(new Blob(["edited-png"], { type: "image/png" }));
        });
    });

    afterEach(() => {
        vi.stubGlobal("Image", originalImage);
        vi.unstubAllGlobals();
    });

    it("初期レンダリングで見出し・ファイル選択UIが表示され、画像読込後に8つの編集ツールが切り替えられること", async () => {
        render(() => <ImageEditor />);
        expect(screen.getByRole("heading", { level: 1, name: "画像エディタ" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "画像を選択" })).toBeInTheDocument();

        const fileInput = screen.getByLabelText("編集する画像ファイルを選択") as HTMLInputElement;
        const file = new File(["img"], "sample.png", { type: "image/png" });
        fireEvent.change(fileInput, { target: { files: [file] } });

        await Promise.resolve();
        await Promise.resolve();

        expect(await screen.findByRole("tab", { name: "切り抜き" })).toBeInTheDocument();
        const toolbar = screen.getByRole("tablist", { name: "画像編集ツールバー" });
        expect(toolbar.classList.contains("ba-exif-dock")).toBe(true);
        expect(toolbar.querySelector(".ba-exif-dock-inner")).not.toBeNull();
        expect(document.querySelector(".ba-exif-dock-spacer")).not.toBeNull();

        for (const tabLabel of ["回転・反転", "色調補正", "モザイク", "ペン", "文字入れ", "透かし", "署名"]) {
            const tab = screen.getByRole("tab", { name: tabLabel });
            expect(tab.querySelector("svg")).not.toBeNull();
            fireEvent.click(tab);
        }

        // テキスト追加操作
        fireEvent.click(screen.getByRole("tab", { name: "文字入れ" }));
        fireEvent.click(screen.getByRole("button", { name: "テキスト追加" }));
        expect(screen.getByLabelText("選択テキストの色")).toBeInTheDocument();

        // リセットボタン押下
        fireEvent.click(screen.getByRole("button", { name: "編集をリセット" }));
        expect(screen.queryByLabelText("選択テキストの色")).not.toBeInTheDocument();

        // ダウンロードボタン押下
        fireEvent.click(screen.getByRole("button", { name: "ダウンロード" }));
        expect(await screen.findByText("「sample_edited.png」をダウンロードしました。")).toBeInTheDocument();
    });

    it("Mizuna 連携時に受信画像を自動読込し、埋め込み用フルビューポートレイアウトとエクスポーターが動作すること", async () => {
        vi.stubGlobal("opener", { closed: false, postMessage: vi.fn() });
        initMizunaBridge("?from=mizuna");

        const { container } = render(() => <ImageEditor />);
        await Promise.resolve();

        expect(container.querySelector("header.ba-page-header")).toBeNull();
        expect(screen.getByRole("heading", { level: 1, name: "画像エディタ" })).toBeInTheDocument();

        const incoming = new File(["mizuna"], "mizuna-photo.png", { type: "image/png" });
        window.dispatchEvent(
            new MessageEvent("message", {
                origin: "https://mizuna.blossomsarchive.com",
                data: {
                    type: "mizuna:edit-image",
                    file: incoming,
                    name: "mizuna-photo.png",
                    mimeType: "image/png",
                },
            }),
        );

        await Promise.resolve();
        await Promise.resolve();

        expect(await screen.findByRole("tab", { name: "切り抜き" })).toBeInTheDocument();
        const toolbar = screen.getByRole("tablist", { name: "画像編集ツールバー" });
        expect(toolbar.classList.contains("ba-exif-dock")).toBe(true);
        expect(toolbar.querySelector(".ba-exif-dock-inner")).not.toBeNull();
        expect(document.querySelector(".ba-exif-dock-spacer")).not.toBeNull();

        const exporter = getMizunaActiveExporter();
        expect(exporter).not.toBeNull();
        const exported = await exporter?.exportImage();
        expect(exported?.fileName).toBe("mizuna-photo_edited.png");
        expect(exported?.blob).toBeInstanceOf(Blob);
    });
});
