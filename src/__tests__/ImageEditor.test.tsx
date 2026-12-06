import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { render, screen, fireEvent } from "@solidjs/testing-library";
import ImageEditor from "../pages/ImageEditor";
import {
    applyAspectRatioToCrop,
    buildCssFilterString,
    clampCropRect,
    createInitialEditorState,
    createStoredZipBlob,
    detectFaceRegionsFromRgba,
    filterExifObject,
    getBubbleTailGeometry,
    getSnsSplitRegions,
    getTransformedDimensions,
    hitTestShapeLayer,
    inspectImageExif,
    normalizeRotationDegrees,
    parseUltraFaceDetections,
    renderEditedCanvas,
    resizeCropWithCornerHandle,
    resizeFaceRegionAroundCenter,
    resolveTextFontFamily,
    sliceCanvasForSns,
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
        expect(getTransformedDimensions(100, 100, 45)).toEqual({ width: 141, height: 141 });
        expect(normalizeRotationDegrees(270)).toBe(-90);
        expect(normalizeRotationDegrees(Number.NaN)).toBe(0);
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

        const vertical = applyAspectRatioToCrop(
            { x: 0.1, y: 0.1, width: 0.6, height: 0.6 },
            "9:16",
            1000,
            1000,
        );
        expect((vertical.width * 1000) / (vertical.height * 1000)).toBeCloseTo(9 / 16, 2);

        const igPortrait = applyAspectRatioToCrop(
            { x: 0.1, y: 0.1, width: 0.6, height: 0.6 },
            "4:5",
            1000,
            1000,
        );
        expect((igPortrait.width * 1000) / (igPortrait.height * 1000)).toBeCloseTo(4 / 5, 2);

        const golden = applyAspectRatioToCrop(
            { x: 0.1, y: 0.1, width: 0.6, height: 0.6 },
            "golden",
            1000,
            1000,
        );
        expect((golden.width * 1000) / (golden.height * 1000)).toBeCloseTo((1 + Math.sqrt(5)) / 2, 2);

        // コーナーハンドルリサイズ時に反対側の基準点が動かないこと
        const seResized = resizeCropWithCornerHandle(
            { x: 0.2, y: 0.2, width: 0.4, height: 0.4 },
            "se",
            0.2,
            0.1,
            "1:1",
            1000,
            1000,
        );
        expect(seResized.x).toBeCloseTo(0.2, 5);
        expect(seResized.y).toBeCloseTo(0.2, 5);
        expect(seResized.width).toBeCloseTo(0.6, 5);
        expect(seResized.height).toBeCloseTo(0.6, 5);

        const nwResized = resizeCropWithCornerHandle(
            { x: 0.2, y: 0.2, width: 0.4, height: 0.4 },
            "nw",
            -0.1,
            -0.1,
            "1:1",
            1000,
            1000,
        );
        expect(nwResized.x + nwResized.width).toBeCloseTo(0.6, 5);
        expect(nwResized.y + nwResized.height).toBeCloseTo(0.6, 5);
        expect(nwResized.x).toBeCloseTo(0.1, 5);
        expect(nwResized.y).toBeCloseTo(0.1, 5);

        // 顔検出ヒューリスティック: 単色の肌色領域（壁・机など）を除外し、目・口等の暗部特徴がある顔領域のみ検出すること
        const w = 128;
        const h = 128;
        const flatSkinRgba = new Uint8ClampedArray(w * h * 4);
        for (let y = 20; y < 50; y++) {
            for (let x = 20; x < 50; x++) {
                const idx = (y * w + x) * 4;
                flatSkinRgba[idx] = 220;
                flatSkinRgba[idx + 1] = 175;
                flatSkinRgba[idx + 2] = 145;
                flatSkinRgba[idx + 3] = 255;
            }
        }
        expect(detectFaceRegionsFromRgba(flatSkinRgba, w, h, 800, 800)).toHaveLength(0);

        // 横縞（木目・影など鼻梁が暗い非顔領域）や片側だけの暗部は除外されること
        const stripeRgba = new Uint8ClampedArray(flatSkinRgba);
        for (let y = 28; y <= 30; y++) {
            for (let x = 22; x <= 47; x++) {
                const idx = (y * w + x) * 4;
                stripeRgba[idx] = 45;
                stripeRgba[idx + 1] = 35;
                stripeRgba[idx + 2] = 30;
                stripeRgba[idx + 3] = 255;
            }
        }
        expect(detectFaceRegionsFromRgba(stripeRgba, w, h, 800, 800)).toHaveLength(0);

        // 目元の暗部特徴を含む顔領域は検出されること
        const faceRgba = new Uint8ClampedArray(flatSkinRgba);
        for (let y = 28; y <= 31; y++) {
            for (const x of [28, 29, 39, 40]) {
                const idx = (y * w + x) * 4;
                faceRgba[idx] = 45;
                faceRgba[idx + 1] = 35;
                faceRgba[idx + 2] = 30;
                faceRgba[idx + 3] = 255;
            }
        }
        expect(detectFaceRegionsFromRgba(faceRgba, w, h, 800, 800)).toHaveLength(1);

        // 吹き出し先端の位置・長さジオメトリ計算
        const bottomTail = getBubbleTailGeometry(100, 100, 200, 100, 1, {
            tailEdge: "bottom",
            tailOffset: 0.5,
            tailLength: 40,
        });
        expect(bottomTail.tip.x).toBeCloseTo(191.6, 0);
        expect(bottomTail.tip.y).toBe(240);

        const rightTail = getBubbleTailGeometry(100, 100, 200, 100, 1, {
            tailEdge: "right",
            tailOffset: 0.5,
            tailLength: 30,
        });
        expect(rightTail.tip.x).toBe(330);

        // UltraFace ONNX 出力パーサー: 閾値フィルタと NMS が正しく動作すること
        const ufScores = new Float32Array([
            0.01, 0.99, // face 1 (high)
            0.05, 0.92, // overlapping face 1 (suppressed by NMS)
            0.25, 0.75, // below threshold 0.86 (e.g. non-face/animal)
            0.02, 0.97, // face 2 (separate)
        ]);
        const ufBoxes = new Float32Array([
            0.2, 0.1, 0.4, 0.4,
            0.21, 0.11, 0.41, 0.41,
            0.6, 0.1, 0.7, 0.2,
            0.7, 0.15, 0.85, 0.45,
        ]);
        const ufDetected = parseUltraFaceDetections(ufScores, ufBoxes);
        expect(ufDetected).toHaveLength(2);
        expect(ufDetected[0].x).toBeCloseTo(0.2, 2);
        expect(ufDetected[1].x).toBeCloseTo(0.7, 2);

        // レターボックス補正が正しく元画像座標へ逆変換されること
        const letterboxed = parseUltraFaceDetections(
            new Float32Array([0.01, 0.99]),
            new Float32Array([0.25, 0.2, 0.75, 0.6]),
            0.82,
            10,
            { offsetX: 0.25, offsetY: 0, scaleX: 0.5, scaleY: 1 },
        );
        expect(letterboxed).toHaveLength(1);
        expect(letterboxed[0].x).toBeCloseTo(0, 2);
        expect(letterboxed[0].width).toBeCloseTo(1, 2);

        // 顔隠し領域の中心維持リサイズ
        const resizedFace = resizeFaceRegionAroundCenter(
            { id: "f1", x: 0.4, y: 0.4, width: 0.1, height: 0.1, style: "pixelate", stamp: "smile", strength: 18 },
            0.2,
        );
        expect(resizedFace.width).toBeCloseTo(0.2, 5);
        expect(resizedFace.height).toBeCloseTo(0.2, 5);
        expect(resizedFace.x + resizedFace.width / 2).toBeCloseTo(0.45, 5);
        expect(resizedFace.y + resizedFace.height / 2).toBeCloseTo(0.45, 5);
    });

    it("色調補正フィルタ文字列が境界値・NaN を防御して生成されること", () => {
        expect(buildCssFilterString({ brightness: 100, contrast: 100, saturation: 100 })).toBe("none");
        expect(buildCssFilterString({ brightness: Number.NaN, contrast: 200, saturation: -10 })).toBe(
            "brightness(100%) contrast(150%) saturate(0%)",
        );
        expect(
            buildCssFilterString({ brightness: 100, contrast: 100, saturation: 100, filter: "mono" }),
        ).toContain("grayscale(100%)");
        expect(resolveTextFontFamily("serif")).toContain("Mincho");
        expect(resolveTextFontFamily("mono")).toContain("monospace");
    });

    it("SNS分割リージョン計算とスライス書き出し・EXIF解析が動作すること", async () => {
        expect(getSnsSplitRegions("h2")).toHaveLength(2);
        expect(getSnsSplitRegions("h3")).toHaveLength(3);
        expect(getSnsSplitRegions("h4")).toHaveLength(4);
        expect(getSnsSplitRegions("grid2x2")).toHaveLength(4);

        const mockCtx = { drawImage: vi.fn() } as unknown as CanvasRenderingContext2D;
        const ctxSpy = vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(mockCtx);
        const blobSpy = vi
            .spyOn(HTMLCanvasElement.prototype, "toBlob")
            .mockImplementation((cb) => cb(new Blob(["slice"], { type: "image/png" })));

        const src = document.createElement("canvas");
        src.width = 400;
        src.height = 400;
        const slices = await sliceCanvasForSns(src, "grid2x2", "test", "image/png", 0.92);
        expect(slices).toHaveLength(4);
        expect(slices[0].fileName).toBe("test_part1.png");

        const zipBlob = await createStoredZipBlob(slices);
        expect(zipBlob.type).toBe("application/zip");
        const zipBytes = new Uint8Array(await zipBlob.arrayBuffer());
        // PK\x03\x04 local file header signature
        expect(zipBytes[0]).toBe(0x50);
        expect(zipBytes[1]).toBe(0x4b);

        const nonJpeg = new File(["png"], "test.png", { type: "image/png" });
        const exif = await inspectImageExif(nonJpeg);
        expect(exif.hasExif).toBe(false);
        expect(exif.hasGps).toBe(false);

        const sampleExif = {
            "0th": { "271": "Sony", "272": "ILCE-7M4", "306": "2026:12:06 10:00:00", "34853": 100 },
            Exif: { "36867": "2026:12:06 10:00:00", "37386": [50, 1] },
            GPS: { "2": [[35, 1], [40, 1], [0, 1]] },
            "1st": {},
            Interop: {},
        };
        expect(
            filterExifObject(sampleExif, { gps: true, dateTime: true, camera: true, other: true }, 800, 600),
        ).toBeNull();
        const gpsOnlyRemoved = filterExifObject(
            sampleExif,
            { gps: true, dateTime: false, camera: false, other: false },
            800,
            600,
        );
        expect(gpsOnlyRemoved).not.toBeNull();
        expect(gpsOnlyRemoved?.GPS).toEqual({});
        expect((gpsOnlyRemoved?.["0th"] as Record<string, unknown>)["34853"]).toBeUndefined();
        expect((gpsOnlyRemoved?.["0th"] as Record<string, unknown>)["271"]).toBe("Sony");
        expect((gpsOnlyRemoved?.Exif as Record<string, unknown>)["36867"]).toBe("2026:12:06 10:00:00");

        expect(
            hitTestShapeLayer(
                { id: "a1", kind: "arrow", x1: 0.2, y1: 0.2, x2: 0.8, y2: 0.2, color: "#ef4444", strokeWidth: 6 },
                0.5,
                0.21,
            ),
        ).toBe(true);
        expect(
            hitTestShapeLayer(
                { id: "a1", kind: "arrow", x1: 0.2, y1: 0.2, x2: 0.8, y2: 0.2, color: "#ef4444", strokeWidth: 6 },
                0.5,
                0.7,
            ),
        ).toBe(false);
        expect(
            hitTestShapeLayer(
                { id: "b1", kind: "bubble", x1: 0.2, y1: 0.2, x2: 0.5, y2: 0.4, color: "#ef4444", strokeWidth: 6, label: "Hi" },
                0.35,
                0.3,
            ),
        ).toBe(true);

        ctxSpy.mockRestore();
        blobSpy.mockRestore();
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
        state.shapeLayers = [{ id: "s1", kind: "arrow", x1: 0.1, y1: 0.1, x2: 0.6, y2: 0.6, color: "#ef4444", strokeWidth: 6 }];
        state.stickerLayers = [{ id: "st1", emoji: "sparkle", x: 0.5, y: 0.5, size: 48 }];
        state.faceRegions = [{ id: "f1", x: 0.2, y: 0.2, width: 0.2, height: 0.2, style: "stamp", stamp: "smile", strength: 16 }];
        state.concentrationLines = { enabled: true, color: "#0f172a", density: 24, innerRadius: 40, opacity: 0.7 };
        state.adjustments.vignette = 40;
        state.watermark = { enabled: true, text: "WM", pattern: "diagonal", opacity: 0.3, size: 24 };
        state.signature = { enabled: true, text: "Sig", position: "bottom-right", opacity: 0.9, size: 20 };

        const mockGrad = { addColorStop: vi.fn() } as unknown as CanvasGradient;
        mockCtx.createRadialGradient = vi.fn(() => mockGrad);
        mockCtx.fillRect = vi.fn();
        mockCtx.strokeRect = vi.fn();
        mockCtx.ellipse = vi.fn();
        mockCtx.roundRect = vi.fn();
        mockCtx.closePath = vi.fn();
        mockCtx.fill = vi.fn();
        mockCtx.arc = vi.fn();
        mockCtx.bezierCurveTo = vi.fn();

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
        vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(function (this: HTMLCanvasElement) {
            return {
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
                fillRect: vi.fn(),
                strokeRect: vi.fn(),
                ellipse: vi.fn(),
                roundRect: vi.fn(),
                closePath: vi.fn(),
                fill: vi.fn(),
                arc: vi.fn(),
                bezierCurveTo: vi.fn(),
                measureText: vi.fn(() => ({ width: 40 })),
                createRadialGradient: vi.fn(() => ({ addColorStop: vi.fn() })),
                canvas: this,
            } as unknown as CanvasRenderingContext2D;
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
        expect(screen.getByRole("button", { name: "3:4" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "3:2" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "9:16" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "4:5" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "21:9" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "黄金比" })).toBeInTheDocument();
        const toolbar = screen.getByRole("tablist", { name: "画像編集ツールバー" });
        expect(toolbar.classList.contains("ba-exif-dock")).toBe(true);
        expect(toolbar.querySelector(".ba-exif-dock-inner")).not.toBeNull();
        expect(document.querySelector(".ba-exif-dock-spacer")).not.toBeNull();

        for (const tabLabel of [
            "回転・反転",
            "色調・彩",
            "モザイク",
            "顔隠し",
            "ペン",
            "図形・矢印",
            "文字入れ",
            "ステッカー",
            "集中線",
            "透かし",
            "署名",
            "SNS分割",
            "EXIF削除",
        ]) {
            const tab = screen.getByRole("tab", { name: tabLabel });
            expect(tab.querySelector("svg")).not.toBeNull();
            fireEvent.click(tab);
        }

        // テキスト追加（フォント選択含む） → 元に戻す (Undo) → やり直す (Redo)
        fireEvent.click(screen.getByRole("tab", { name: "文字入れ" }));
        fireEvent.change(screen.getByLabelText("文字のフォント"), { target: { value: "serif" } });
        fireEvent.click(screen.getByRole("button", { name: "テキスト追加" }));
        expect(screen.getByLabelText("選択テキストの色")).toBeInTheDocument();
        expect(screen.getByLabelText("選択テキストのフォント")).toHaveValue("serif");

        fireEvent.click(screen.getByRole("button", { name: "元に戻す" }));
        expect(screen.queryByLabelText("選択テキストの色")).not.toBeInTheDocument();

        fireEvent.click(screen.getByRole("button", { name: "やり直す" }));
        expect(screen.getByLabelText("選択テキストの色")).toBeInTheDocument();

        // 長押し比較ボタンが存在すること
        expect(screen.getByRole("button", { name: "長押し比較" })).toBeInTheDocument();

        // 図形・吹き出し選択・リサイズUIが表示されること
        fireEvent.click(screen.getByRole("tab", { name: "図形・矢印" }));
        fireEvent.click(screen.getByRole("button", { name: "吹き出し" }));
        const stage = screen.getByLabelText("画像プレビュー").firstElementChild as HTMLElement;
        fireEvent.pointerDown(stage, { clientX: 100, clientY: 100 });
        fireEvent.pointerUp(stage);
        expect(await screen.findByLabelText("選択中の吹き出しテキスト")).toBeInTheDocument();
        const selectedWidthRange = screen.getByLabelText("選択図形の太さ") as HTMLInputElement;
        fireEvent.input(selectedWidthRange, { target: { value: "14" } });
        expect(selectedWidthRange.value).toBe("14");
        expect(screen.getByLabelText("吹き出し先端ハンドル")).toBeInTheDocument();
        const tailLengthRange = screen.getByLabelText("吹き出し先端の長さ") as HTMLInputElement;
        fireEvent.input(tailLengthRange, { target: { value: "48" } });
        expect(tailLengthRange.value).toBe("48");
        const tailOffsetRange = screen.getByLabelText("吹き出し先端の位置") as HTMLInputElement;
        fireEvent.input(tailOffsetRange, { target: { value: "70" } });
        expect(tailOffsetRange.value).toBe("70");
        expect(screen.getByLabelText("選択図形の横幅")).toBeInTheDocument();
        expect(screen.getByLabelText("図形の始点ハンドル")).toBeInTheDocument();
        expect(screen.getByLabelText("図形の終点ハンドル")).toBeInTheDocument();

        // 顔隠しタブ: 自動検出後に大きさと種類（スタンプ等）を後から変更できること
        vi.stubGlobal(
            "FaceDetector",
            class {
                async detect() {
                    return [{ boundingBox: { x: 200, y: 120, width: 100, height: 100 } }];
                }
            },
        );
        fireEvent.click(screen.getByRole("tab", { name: "顔隠し" }));
        fireEvent.click(screen.getByRole("button", { name: "自動検出して隠す" }));
        const faceSizeRange = (await screen.findByLabelText("顔隠しの大きさ")) as HTMLInputElement;
        fireEvent.input(faceSizeRange, { target: { value: "30" } });
        expect(faceSizeRange.value).toBe("30");
        fireEvent.click(screen.getByRole("button", { name: "スタンプ" }));
        expect(screen.getByRole("button", { name: "ハート" })).toBeInTheDocument();
        fireEvent.click(screen.getByRole("button", { name: "領域 1" }));
        expect(screen.getByLabelText("顔隠しサイズハンドル")).toBeInTheDocument();
        vi.unstubAllGlobals();

        // リセットボタン押下
        fireEvent.click(screen.getByRole("button", { name: "編集をリセット" }));
        expect(screen.queryByLabelText("選択テキストの色")).not.toBeInTheDocument();

        // ダウンロードボタン押下
        fireEvent.click(screen.getByRole("button", { name: "ダウンロード" }));
        expect(await screen.findByText("「sample_edited.png」をダウンロードしました（EXIF/GPS削除済み）。")).toBeInTheDocument();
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
        expect(screen.getByRole("button", { name: "3:4" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "3:2" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "9:16" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "4:5" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "21:9" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "黄金比" })).toBeInTheDocument();
        const toolbar = screen.getByRole("tablist", { name: "画像編集ツールバー" });
        expect(toolbar.classList.contains("ba-exif-dock")).toBe(true);
        expect(toolbar.querySelector(".ba-exif-dock-inner")).not.toBeNull();
        expect(document.querySelector(".ba-exif-dock-spacer")).not.toBeNull();

        const exporter = getMizunaActiveExporter();
        expect(exporter).not.toBeNull();
        const exported = await exporter?.exportImage();
        expect(exported?.fileName).toBe("mizuna-photo_edited.png");
        expect(exported?.blob).toBeInstanceOf(Blob);

        // Mizuna 連携時の SNS分割タブでは ZIP保存ではなく「分割画像を作成」と「Part X を反映」が表示されること
        fireEvent.click(screen.getByRole("tab", { name: "SNS分割" }));
        fireEvent.click(screen.getByRole("button", { name: "2分割 (横)" }));
        expect(screen.queryByRole("button", { name: "ZIPで一括保存" })).not.toBeInTheDocument();
        fireEvent.click(screen.getByRole("button", { name: "分割画像を作成" }));
        expect(await screen.findByRole("button", { name: "Part 1 を反映" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Part 2 を反映" })).toBeInTheDocument();

        // EXIF削除タブでカテゴリごとの削除・保持選択ができること
        fireEvent.click(screen.getByRole("tab", { name: "EXIF削除" }));
        const gpsCheckbox = screen.getByRole("checkbox", { name: /GPS 位置情報を削除/ }) as HTMLInputElement;
        const cameraCheckbox = screen.getByRole("checkbox", {
            name: /カメラ・レンズ・撮影設定を削除/,
        }) as HTMLInputElement;
        expect(gpsCheckbox.checked).toBe(true);
        expect(cameraCheckbox.checked).toBe(true);
        fireEvent.click(cameraCheckbox);
        expect(cameraCheckbox.checked).toBe(false);
        expect(gpsCheckbox.checked).toBe(true);
        fireEvent.click(screen.getByRole("button", { name: "すべて残す" }));
        expect(gpsCheckbox.checked).toBe(false);
        fireEvent.click(screen.getByRole("button", { name: "すべて削除" }));
        expect(gpsCheckbox.checked).toBe(true);
        expect(cameraCheckbox.checked).toBe(true);

        // 回転・反転タブで任意角度指定ができること
        fireEvent.click(screen.getByRole("tab", { name: "回転・反転" }));
        const angleInput = screen.getByLabelText("回転角度（度）") as HTMLInputElement;
        fireEvent.input(angleInput, { target: { value: "22.5" } });
        expect(angleInput.value).toBe("22.5");
        fireEvent.click(screen.getByRole("button", { name: "角度リセット" }));
        expect(angleInput.value).toBe("0");
    });
});
