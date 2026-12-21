import {
    createSignal,
    createEffect,
    onSettled,
    Show,
} from "solid-js";
import AdSense from "../components/AdSense";
import ToolIcon from "../components/ToolIcon";
import { playPageEntrance } from "../utils/animations";
import { usePageI18n } from "../i18n/index";
import {
    clampFinite,
    createSafeObjectUrl,
    isSupportedImageFile,
} from "../utils/arCameraOverlay";
import { buildDownscaledPreviewCanvas } from "../utils/photoComposite";
import {
    detectAcrylicEdgeMaskPixels,
    detectAcrylicEdgeWithAiSegmentation,
    paintMaskBrushStroke,
    inpaintAcrylicEdgeRegion,
    buildMaskOverlayPixels,
} from "../utils/acrylicEdgeRemover";
import { detectMizunaQueryParam, getMizunaIncomingImage, registerMizunaExporter, useMizunaMode } from "../utils/mizunaBridge";

interface SourcePhotoAsset {
    name: string;
    previewUrl: string;
    width: number;
    height: number;
    imgElement: HTMLImageElement;
    workCanvas: HTMLCanvasElement;
    workRgba: Uint8ClampedArray;
}

export default function AcrylicEdgeRemover() {
    const { title: pageTitle, description } = usePageI18n("/acrylic-edge-remover", {
        defaultTitle: "アクリル縁消しスタジオ",
        defaultDescription:
            "アクリルスタンドやアクリルフィギュアを撮影・持ち歩きした写真から、透明なアクリルの縁・白反射・台座の継ぎ目をブラウザ上で綺麗に消去できる無料Webツール。ブラシ指定と自動検出に対応。",
    });

    let containerRef: HTMLDivElement | undefined;
    let fileInputRef: HTMLInputElement | undefined;
    let previewCanvasRef: HTMLCanvasElement | undefined;
    let maskOverlayCanvas: HTMLCanvasElement | undefined;
    let repairedWorkCanvas: HTMLCanvasElement | undefined;

    const [photoAsset, setPhotoAsset] = createSignal<SourcePhotoAsset | null>(null);
    const [activeTab, setActiveTab] = createSignal<"photo" | "brush">("photo");
    const [statusMsg, setStatusMsg] = createSignal<string>("");
    const [aiBusy, setAiBusy] = createSignal<boolean>(false);
    const [isFullscreen, setIsFullscreen] = createSignal<boolean>(false);
    const [zoomLevel, setZoomLevel] = createSignal<number>(1);

    // ブラシ・修復設定
    const [eraseMode, setEraseMode] = createSignal<boolean>(false); // false=消すブラシ, true=保護(消しゴム)
    const [brushRadiusPx, setBrushRadiusPx] = createSignal<number>(10);
    const [sensitivity, setSensitivity] = createSignal<number>(0.55);
    const [protectStrength, setProtectStrength] = createSignal<number>(0.78);
    const [showMaskOverlay, setShowMaskOverlay] = createSignal<boolean>(true);
    const [compareOriginal, setCompareOriginal] = createSignal<boolean>(false);
    const [hasMaskEdits, setHasMaskEdits] = createSignal<boolean>(false);
    const [undoDepth, setUndoDepth] = createSignal<number>(0);

    // 書き出し
    const [exportFormat, setExportFormat] = createSignal<"image/png" | "image/jpeg" | "image/webp">("image/png");
    const [exportedUrl, setExportedUrl] = createSignal<string | null>(null);
    const [showExportModal, setShowExportModal] = createSignal<boolean>(false);

    // ワークマスクバッファ & Undo 履歴
    let workMask: Uint8Array | null = null;
    const undoStack: Uint8Array[] = [];
    let isDrawing = false;
    let lastX = 0;
    let lastY = 0;
    let previewRafId = 0;
    let needsInpaintRefresh = true;

    const pushUndoSnapshot = () => {
        if (!workMask) return;
        undoStack.push(new Uint8Array(workMask));
        if (undoStack.length > 15) {
            undoStack.shift();
        }
        setUndoDepth(undoStack.length);
    };

    const refreshRepairedWorkCanvas = (asset: SourcePhotoAsset) => {
        if (!workMask) return;
        if (!repairedWorkCanvas) {
            repairedWorkCanvas = document.createElement("canvas");
        }
        const ww = asset.workCanvas.width;
        const wh = asset.workCanvas.height;
        if (repairedWorkCanvas.width !== ww || repairedWorkCanvas.height !== wh) {
            repairedWorkCanvas.width = ww;
            repairedWorkCanvas.height = wh;
        }
        const rctx = repairedWorkCanvas.getContext("2d");
        if (!rctx) return;

        const outRgba = inpaintAcrylicEdgeRegion(asset.workRgba, workMask, ww, wh, {
            characterProtectStrength: protectStrength(),
            maxPasses: 42,
        });
        rctx.putImageData(new ImageData(new Uint8ClampedArray(outRgba), ww, wh), 0, 0);
        needsInpaintRefresh = false;
    };

    const renderPreview = () => {
        if (!previewCanvasRef) return;
        const asset = photoAsset();
        const targetW = asset ? asset.workCanvas.width : 1280;
        const targetH = asset ? asset.workCanvas.height : 720;

        if (previewCanvasRef.width !== targetW || previewCanvasRef.height !== targetH) {
            previewCanvasRef.width = targetW;
            previewCanvasRef.height = targetH;
        }
        const ctx = previewCanvasRef.getContext("2d");
        if (!ctx) return;
        ctx.clearRect(0, 0, targetW, targetH);

        if (!asset) {
            const grad = ctx.createLinearGradient(0, 0, 0, targetH);
            grad.addColorStop(0, "#1e293b");
            grad.addColorStop(1, "#0f172a");
            ctx.fillStyle = grad;
            ctx.fillRect(0, 0, targetW, targetH);
            return;
        }

        if (compareOriginal() || !workMask) {
            ctx.drawImage(asset.workCanvas, 0, 0, targetW, targetH);
        } else {
            if (needsInpaintRefresh) {
                refreshRepairedWorkCanvas(asset);
            }
            ctx.drawImage(repairedWorkCanvas ?? asset.workCanvas, 0, 0, targetW, targetH);
        }

        if (!compareOriginal() && showMaskOverlay() && workMask) {
            if (!maskOverlayCanvas) {
                maskOverlayCanvas = document.createElement("canvas");
            }
            if (maskOverlayCanvas.width !== targetW || maskOverlayCanvas.height !== targetH) {
                maskOverlayCanvas.width = targetW;
                maskOverlayCanvas.height = targetH;
            }
            const mctx = maskOverlayCanvas.getContext("2d");
            if (mctx) {
                const overlayPx = buildMaskOverlayPixels(workMask, targetW, targetH);
                mctx.putImageData(new ImageData(new Uint8ClampedArray(overlayPx), targetW, targetH), 0, 0);
                ctx.drawImage(maskOverlayCanvas, 0, 0, targetW, targetH);
            }
        }
    };

    const scheduleRenderPreview = () => {
        if (typeof requestAnimationFrame !== "function") {
            renderPreview();
            return;
        }
        if (previewRafId) return;
        previewRafId = requestAnimationFrame(() => {
            previewRafId = 0;
            renderPreview();
        });
    };

    const handleFileSelect = (file: File) => {
        if (!isSupportedImageFile(file.name, file.type)) {
            setStatusMsg("PNG / JPEG / WebP などの画像ファイルを選択してください。");
            return;
        }
        setStatusMsg("写真を読み込み中...");
        const prev = photoAsset();
        if (prev?.previewUrl) URL.revokeObjectURL(prev.previewUrl);

        const previewUrl = createSafeObjectUrl(file);
        const img = new Image();
        img.onload = async () => {
            if (typeof img.decode === "function") {
                try {
                    await img.decode();
                } catch {
                    // 非対応環境・モック時は続行
                }
            }
            const w = Math.max(1, img.naturalWidth || img.width || 1280);
            const h = Math.max(1, img.naturalHeight || img.height || 720);
            const workCanvas = buildDownscaledPreviewCanvas(img, w, h, 960);
            const ww = workCanvas.width;
            const wh = workCanvas.height;
            let workRgba = new Uint8ClampedArray(ww * wh * 4);
            const wctx = workCanvas.getContext("2d", { willReadFrequently: true });
            if (wctx) {
                try {
                    workRgba = new Uint8ClampedArray(wctx.getImageData(0, 0, ww, wh).data);
                } catch {
                    // モック・汚染時フォールバック
                }
            }
            workMask = new Uint8Array(ww * wh);
            undoStack.length = 0;
            setUndoDepth(0);
            setHasMaskEdits(false);
            needsInpaintRefresh = true;
            setCompareOriginal(false);
            setPhotoAsset({
                name: file.name,
                previewUrl,
                width: w,
                height: h,
                imgElement: img,
                workCanvas,
                workRgba,
            });
            setStatusMsg("「アクリル縁を自動検出」またはブラシで縁をなぞって消去してください。");
            renderPreview();
            scheduleRenderPreview();
        };
        img.src = previewUrl;
    };

    const runAutoDetectEdge = async () => {
        const asset = photoAsset();
        if (!asset || !workMask || aiBusy()) {
            if (!asset) setStatusMsg("先にアクスタ写真を選択してください。");
            return;
        }
        setAiBusy(true);
        pushUndoSnapshot();
        try {
            setStatusMsg("ローカルAIでアクスタ本体と背景の境界を解析中...");
            let detected: Uint8Array;
            try {
                const { estimateForegroundAlphaFromCanvas } = await import("../utils/acrylicSegmentation");
                const estimated = await estimateForegroundAlphaFromCanvas(asset.workCanvas, (msg) =>
                    setStatusMsg(msg),
                );
                detected = detectAcrylicEdgeWithAiSegmentation(
                    asset.workRgba,
                    estimated.data,
                    estimated.width,
                    estimated.height,
                    asset.workCanvas.width,
                    asset.workCanvas.height,
                    sensitivity(),
                );
            } catch {
                detected = detectAcrylicEdgeMaskPixels(
                    asset.workRgba,
                    asset.workCanvas.width,
                    asset.workCanvas.height,
                    sensitivity(),
                );
            }
            let count = 0;
            for (let i = 0; i < detected.length; i++) {
                if (detected[i] > workMask[i]) {
                    workMask[i] = detected[i];
                }
                if (workMask[i] > 0) count++;
            }
            setHasMaskEdits(count > 0);
            needsInpaintRefresh = true;
            setStatusMsg(
                count > 0
                    ? "ローカルAIでアクスタ外周のアクリル縁のみを抽出しました。微調整はブラシで可能です。"
                    : "縁の検出が少なかったため、検出感度を上げるか「ブラシ」で直接なぞってください。",
            );
            renderPreview();
        } finally {
            setAiBusy(false);
        }
    };

    const handleUndo = () => {
        const prev = undoStack.pop();
        if (!prev || !workMask) return;
        workMask.set(prev);
        setUndoDepth(undoStack.length);
        let hasAny = false;
        for (let i = 0; i < workMask.length; i++) {
            if (workMask[i] > 0) {
                hasAny = true;
                break;
            }
        }
        setHasMaskEdits(hasAny);
        needsInpaintRefresh = true;
        renderPreview();
    };

    const resetMask = () => {
        if (!workMask) return;
        pushUndoSnapshot();
        workMask.fill(0);
        setHasMaskEdits(false);
        needsInpaintRefresh = true;
        setStatusMsg("消去マスクをリセットしました。");
        renderPreview();
    };

    const getCanvasCoords = (e: PointerEvent) => {
        if (!previewCanvasRef) return { x: 0, y: 0 };
        const rect = previewCanvasRef.getBoundingClientRect();
        const x = ((e.clientX - rect.left) / Math.max(1, rect.width)) * previewCanvasRef.width;
        const y = ((e.clientY - rect.top) / Math.max(1, rect.height)) * previewCanvasRef.height;
        return { x, y };
    };

    const handlePointerDown = (e: PointerEvent) => {
        const asset = photoAsset();
        if (!asset || !workMask || !previewCanvasRef) return;
        pushUndoSnapshot();
        isDrawing = true;
        const pt = getCanvasCoords(e);
        lastX = pt.x;
        lastY = pt.y;
        (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
        paintMaskBrushStroke(
            workMask,
            asset.workCanvas.width,
            asset.workCanvas.height,
            pt.x,
            pt.y,
            pt.x,
            pt.y,
            brushRadiusPx(),
            eraseMode(),
        );
        setHasMaskEdits(true);
        needsInpaintRefresh = false; // ストローク中は高速なマスク表示のみ更新し指離し時に高精細修復
        renderPreview();
    };

    const handlePointerMove = (e: PointerEvent) => {
        const asset = photoAsset();
        if (!isDrawing || !asset || !workMask) return;
        const pt = getCanvasCoords(e);
        paintMaskBrushStroke(
            workMask,
            asset.workCanvas.width,
            asset.workCanvas.height,
            lastX,
            lastY,
            pt.x,
            pt.y,
            brushRadiusPx(),
            eraseMode(),
        );
        lastX = pt.x;
        lastY = pt.y;
        scheduleRenderPreview();
    };

    const handlePointerUp = (e: PointerEvent) => {
        if (!isDrawing) return;
        isDrawing = false;
        (e.currentTarget as HTMLElement).releasePointerCapture?.(e.pointerId);
        needsInpaintRefresh = true;
        renderPreview();
    };

    const exportRepairedImage = () => {
        const asset = photoAsset();
        const canvas = document.createElement("canvas");
        if (!asset) {
            canvas.width = 1280;
            canvas.height = 720;
            const ctx = canvas.getContext("2d");
            if (ctx) {
                ctx.fillStyle = "#0f172a";
                ctx.fillRect(0, 0, 1280, 720);
            }
        } else {
            // 書き出し時は最大2000pxの高解像度でマスクを拡大適用して修復
            const exportCanvas = buildDownscaledPreviewCanvas(asset.imgElement, asset.width, asset.height, 2000);
            const ew = exportCanvas.width;
            const eh = exportCanvas.height;
            canvas.width = ew;
            canvas.height = eh;
            const ctx = canvas.getContext("2d", { willReadFrequently: true });
            if (ctx) {
                ctx.drawImage(exportCanvas, 0, 0, ew, eh);
                if (workMask && hasMaskEdits()) {
                    const ww = asset.workCanvas.width;
                    const wh = asset.workCanvas.height;
                    const hiMask = new Uint8Array(ew * eh);
                    for (let y = 0; y < eh; y++) {
                        const wy = Math.min(wh - 1, Math.floor((y / eh) * wh));
                        for (let x = 0; x < ew; x++) {
                            const wx = Math.min(ww - 1, Math.floor((x / ew) * ww));
                            hiMask[y * ew + x] = workMask[wy * ww + wx];
                        }
                    }
                    try {
                        const rgba = new Uint8ClampedArray(ctx.getImageData(0, 0, ew, eh).data);
                        const repaired = inpaintAcrylicEdgeRegion(rgba, hiMask, ew, eh, {
                            characterProtectStrength: protectStrength(),
                            maxPasses: 64,
                        });
                        ctx.putImageData(new ImageData(new Uint8ClampedArray(repaired), ew, eh), 0, 0);
                    } catch {
                        // フォールバック
                    }
                }
            }
        }

        const mime = exportFormat();
        const quality = mime === "image/png" ? undefined : 0.92;
        canvas.toBlob(
            (blob) => {
                if (!blob) return;
                const prevUrl = exportedUrl();
                if (prevUrl) URL.revokeObjectURL(prevUrl);
                setExportedUrl(URL.createObjectURL(blob));
                setShowExportModal(true);
            },
            mime,
            quality,
        );
    };

    const downloadExported = () => {
        const url = exportedUrl();
        if (!url || !url.startsWith("blob:")) return;
        const ext = exportFormat() === "image/jpeg" ? "jpg" : exportFormat() === "image/webp" ? "webp" : "png";
        const a = document.createElement("a");
        a.href = url;
        a.download = `acrylic-edge-removed-${Date.now()}.${ext}`;
        a.rel = "noopener noreferrer";
        a.style.display = "none";
        document.body.appendChild(a);
        a.click();
        window.setTimeout(() => a.remove(), 1000);
    };

    createEffect(
        () => getMizunaIncomingImage(),
        (incoming) => {
            if (incoming) {
                handleFileSelect(incoming.file);
            }
        },
    );

    onSettled(() => {
        const unregisterExporter = registerMizunaExporter({
            label: "編集画像をMizunaへ反映",
            exportImage: async () => {
                const url = exportedUrl();
                const ext = exportFormat() === "image/jpeg" ? "jpg" : exportFormat() === "image/webp" ? "webp" : "png";
                if (url && url.startsWith("blob:")) {
                    const res = await fetch(url);
                    if (res.ok) {
                        const blob = await res.blob();
                        return { blob, fileName: `acrylic-edge-removed.${ext}` };
                    }
                }
                const asset = photoAsset();
                if (!asset) return null;
                const canvas = previewCanvasRef;
                if (!canvas) return null;
                const blob = await new Promise<Blob | null>((resolve) =>
                    canvas.toBlob((b) => resolve(b), "image/png"),
                );
                if (!blob) return null;
                return { blob, fileName: `acrylic-edge-removed.png` };
            },
        });
        return () => unregisterExporter();
    });

    createEffect(
        () => [photoAsset(), showMaskOverlay(), compareOriginal(), protectStrength()],
        () => {
            needsInpaintRefresh = true;
            scheduleRenderPreview();
        },
    );

    onSettled(() => {
        if (containerRef) playPageEntrance(containerRef, ".ba-card");
        scheduleRenderPreview();
        return () => {
            if (previewRafId && typeof cancelAnimationFrame === "function") {
                cancelAnimationFrame(previewRafId);
                previewRafId = 0;
            }
            const a = photoAsset();
            if (a?.previewUrl) URL.revokeObjectURL(a.previewUrl);
            const ex = exportedUrl();
            if (ex) URL.revokeObjectURL(ex);
        };
    });

    return (
        <div ref={containerRef} class="ba-page ba-page--wide">
            <Show
                when={!(useMizunaMode() || detectMizunaQueryParam())}
                fallback={<h1 class="ba-sr-only">{pageTitle()}</h1>}
            >
                <div class="ba-card ba-stack-3">
                    <h1 class="ba-title ba-flex ba-items-center ba-gap-2">
                        <span class="ba-icon-box" aria-hidden="true">
                            <ToolIcon name="image" class="ba-icon-md" />
                        </span>
                        <span>{pageTitle()}</span>
                    </h1>
                    <p class="ba-text-sm ba-text-muted" style={{ margin: 0, "line-height": 1.65 }}>
                        {description()}
                    </p>
                </div>
            </Show>

            <div class="ba-card ba-w-full">
                <form
                    {...({
                        toolname: "acrylic_edge_remover",
                        tooldescription:
                            "Erase transparent acrylic stand borders, edge glare, and holding seams from photographs completely locally in browser.",
                    } as Record<string, string>)}
                    onSubmit={(e) => e.preventDefault()}
                    class="ba-exif-layout"
                >
                    <div class="ba-exif-sidebar">
                        <div class="ba-exif-settings">
                            <div class="ba-exif-dock">
                                <div class="ba-exif-dock-inner">
                                    <div
                                        role="tablist"
                                        aria-label="アクリル縁消し操作カテゴリ"
                                        style={{ display: "contents" }}
                                    >
                                        <button
                                            type="button"
                                            role="tab"
                                            id="ae-tab-photo"
                                            aria-controls="ae-panel-photo"
                                            aria-selected={activeTab() === "photo" ? "true" : "false"}
                                            class={`ba-exif-dock-btn ${activeTab() === "photo" ? "is-active" : ""}`}
                                            onClick={() => setActiveTab("photo")}
                                        >
                                            <ToolIcon name="image" class="ba-icon-sm ba-shrink-0" />
                                            <span class="ba-truncate">写真・自動</span>
                                        </button>
                                        <button
                                            type="button"
                                            role="tab"
                                            id="ae-tab-brush"
                                            aria-controls="ae-panel-brush"
                                            aria-selected={activeTab() === "brush" ? "true" : "false"}
                                            class={`ba-exif-dock-btn ${activeTab() === "brush" ? "is-active" : ""}`}
                                            onClick={() => setActiveTab("brush")}
                                        >
                                            <ToolIcon name="sliders" class="ba-icon-sm ba-shrink-0" />
                                            <span class="ba-truncate">ブラシ・調整</span>
                                        </button>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={exportRepairedImage}
                                        class="ba-exif-dock-gen"
                                    >
                                        <ToolIcon name="download" class="ba-icon-sm ba-shrink-0" />
                                        <span class="ba-truncate">保存</span>
                                    </button>
                                </div>
                            </div>

                            {/* タブ1: 写真・自動検出・保存 */}
                            <div
                                role="tabpanel"
                                id="ae-panel-photo"
                                aria-labelledby="ae-tab-photo"
                                hidden={activeTab() !== "photo"}
                                class="ba-stack-3"
                            >
                                <section class="ba-panel ba-stack-2" aria-label="写真選択と自動縁検出">
                                    <h2 class="ba-h3">1. 写真選択 & 自動検出</h2>
                                    <Show when={!(useMizunaMode() || detectMizunaQueryParam())}>
                                        <input
                                            ref={fileInputRef}
                                            type="file"
                                            class="ba-sr-only"
                                            aria-label="アクスタ・アクリルフィギュアの写真を選択"
                                            onChange={(e) => {
                                                const file = e.currentTarget.files?.[0];
                                                if (file) handleFileSelect(file);
                                                e.currentTarget.value = "";
                                            }}
                                        />
                                        <button
                                            type="button"
                                            class="ba-btn ba-btn--primary ba-btn--sm ba-btn--block"
                                            onClick={() => fileInputRef?.click()}
                                        >
                                            写真を選択
                                        </button>
                                    </Show>

                                    <button
                                        type="button"
                                        class="ba-btn ba-btn--secondary ba-btn--sm ba-btn--block"
                                        onClick={() => setIsFullscreen((v) => !v)}
                                    >
                                        {isFullscreen() ? "全画面編集を閉じる" : "全画面で大きく編集"}
                                    </button>

                                    <button
                                        type="button"
                                        class="ba-btn ba-btn--accent ba-btn--sm ba-btn--block"
                                        disabled={aiBusy() || !photoAsset()}
                                        onClick={() => void runAutoDetectEdge()}
                                    >
                                        {aiBusy() ? "AI縁解析中..." : "アクリル縁を自動検出"}
                                    </button>

                                    <div>
                                        <label for="ae-sensitivity-range" class="ba-label">
                                            <span>縁の自動検出感度</span>
                                            <span>{Math.round(sensitivity() * 100)}%</span>
                                        </label>
                                        <input
                                            id="ae-sensitivity-range"
                                            type="range"
                                            min="0.1"
                                            max="1"
                                            step="0.05"
                                            class="ba-range"
                                            value={sensitivity()}
                                            onInput={(e) => {
                                                setSensitivity(clampFinite(Number(e.currentTarget.value), 0.1, 1, 0.55));
                                            }}
                                        />
                                    </div>

                                    <div class="ba-flex ba-flex-wrap ba-gap-3">
                                        <label class="ba-flex ba-items-center ba-gap-1 ba-text-xs ba-cursor-pointer">
                                            <input
                                                type="checkbox"
                                                class="ba-checkbox"
                                                checked={showMaskOverlay()}
                                                onChange={(e) => {
                                                    setShowMaskOverlay(e.currentTarget.checked);
                                                    renderPreview();
                                                }}
                                            />
                                            <span>消去マスクを表示</span>
                                        </label>
                                        <label class="ba-flex ba-items-center ba-gap-1 ba-text-xs ba-cursor-pointer">
                                            <input
                                                type="checkbox"
                                                class="ba-checkbox"
                                                checked={compareOriginal()}
                                                onChange={(e) => {
                                                    setCompareOriginal(e.currentTarget.checked);
                                                    renderPreview();
                                                }}
                                            />
                                            <span>元の写真と比較</span>
                                        </label>
                                    </div>

                                    <Show when={statusMsg()}>
                                        <p class="ba-text-xs ba-text-subtle">{statusMsg()}</p>
                                    </Show>
                                </section>

                                <section class="ba-panel ba-stack-2" aria-label="加工画像の書き出し">
                                    <h2 class="ba-h3">2. 書き出し・保存</h2>
                                    <div class="ba-flex ba-items-center ba-gap-2">
                                        <select
                                            aria-label="書き出し画像形式"
                                            class="ba-select ba-select--sm"
                                            value={exportFormat()}
                                            onChange={(e) =>
                                                setExportFormat(
                                                    e.currentTarget.value as "image/png" | "image/jpeg" | "image/webp",
                                                )
                                            }
                                        >
                                            <option value="image/png">PNG</option>
                                            <option value="image/jpeg">JPEG</option>
                                            <option value="image/webp">WebP</option>
                                        </select>
                                        <Show when={!(useMizunaMode() || detectMizunaQueryParam())}>
                                            <button
                                                type="button"
                                                class="ba-btn ba-btn--success ba-btn--sm ba-flex-1"
                                                onClick={exportRepairedImage}
                                            >
                                                加工画像を保存
                                            </button>
                                        </Show>
                                    </div>
                                    <p class="ba-text-xs ba-text-subtle">
                                        ※ 処理はすべて端末内で完結し、写真が外部送信されることはありません。
                                    </p>
                                </section>
                            </div>

                            {/* タブ2: ブラシ・修復調整 */}
                            <div
                                role="tabpanel"
                                id="ae-panel-brush"
                                aria-labelledby="ae-tab-brush"
                                hidden={activeTab() !== "brush"}
                                class="ba-stack-3"
                            >
                                <section class="ba-panel ba-stack-2" aria-label="ブラシとキャラ保護設定">
                                    <h2 class="ba-h3">ブラシ・修復調整</h2>
                                    <div class="ba-grid ba-grid-cols-2 ba-gap-2">
                                        <button
                                            type="button"
                                            class={`ba-btn ba-btn--xs ${!eraseMode() ? "ba-btn--primary" : "ba-btn--secondary"}`}
                                            aria-pressed={!eraseMode() ? "true" : "false"}
                                            onClick={() => setEraseMode(false)}
                                        >
                                            縁を消すブラシ
                                        </button>
                                        <button
                                            type="button"
                                            class={`ba-btn ba-btn--xs ${eraseMode() ? "ba-btn--primary" : "ba-btn--secondary"}`}
                                            aria-pressed={eraseMode() ? "true" : "false"}
                                            onClick={() => setEraseMode(true)}
                                        >
                                            保護（戻す）ブラシ
                                        </button>
                                    </div>

                                    <div>
                                        <label for="ae-brush-range" class="ba-label">
                                            <span>ブラシ太さ</span>
                                            <span>{Math.round(brushRadiusPx())}px</span>
                                        </label>
                                        <input
                                            id="ae-brush-range"
                                            type="range"
                                            min="3"
                                            max="48"
                                            step="1"
                                            class="ba-range"
                                            value={brushRadiusPx()}
                                            onInput={(e) => {
                                                setBrushRadiusPx(clampFinite(Number(e.currentTarget.value), 6, 64, 18));
                                            }}
                                        />
                                    </div>

                                    <div>
                                        <label for="ae-protect-range" class="ba-label">
                                            <span>キャラ輪郭保護</span>
                                            <span>{Math.round(protectStrength() * 100)}%</span>
                                        </label>
                                        <input
                                            id="ae-protect-range"
                                            type="range"
                                            min="0"
                                            max="1"
                                            step="0.05"
                                            class="ba-range"
                                            value={protectStrength()}
                                            onInput={(e) => {
                                                setProtectStrength(clampFinite(Number(e.currentTarget.value), 0, 1, 0.78));
                                                needsInpaintRefresh = true;
                                                scheduleRenderPreview();
                                            }}
                                        />
                                    </div>

                                    <div class="ba-grid ba-grid-cols-2 ba-gap-2">
                                        <button
                                            type="button"
                                            class="ba-btn ba-btn--secondary ba-btn--xs"
                                            disabled={undoDepth() === 0}
                                            onClick={handleUndo}
                                        >
                                            1つ戻す ({undoDepth()})
                                        </button>
                                        <button
                                            type="button"
                                            class="ba-btn ba-btn--danger ba-btn--xs"
                                            disabled={!hasMaskEdits()}
                                            onClick={resetMask}
                                        >
                                            マスクをリセット
                                        </button>
                                    </div>
                                </section>
                            </div>
                        </div>
                    </div>

                    {/* ライブプレビュー（全画面・ズーム・ブラシなぞり対応） */}
                    <div
                        class={isFullscreen() ? "" : "ba-exif-preview"}
                        style={
                            isFullscreen()
                                ? {
                                      position: "fixed",
                                      inset: "0",
                                      "z-index": "2147483647",
                                      "background-color": "#0b0f19",
                                      display: "flex",
                                      "flex-direction": "column",
                                      padding: "max(0.5rem, env(safe-area-inset-top, 0.5rem)) 0.5rem max(0.5rem, env(safe-area-inset-bottom, 0.5rem))",
                                      gap: "0.5rem",
                                  }
                                : {
                                      height: "clamp(440px, 72dvh, 880px)",
                                      padding: "0.25rem",
                                      display: "flex",
                                      "flex-direction": "column",
                                      gap: "0.35rem",
                                  }
                        }
                    >
                        <div
                            class="ba-flex ba-flex-wrap ba-items-center ba-justify-between ba-gap-2"
                            style={{
                                width: "100%",
                                "flex-shrink": "0",
                                "background-color": "rgba(15, 23, 42, 0.9)",
                                color: "#f8fafc",
                                padding: "0.3rem 0.45rem",
                                "border-radius": "var(--ba-radius-sm)",
                            }}
                        >
                            <div class="ba-flex ba-items-center ba-gap-1">
                                <button
                                    type="button"
                                    class={`ba-btn ba-btn--xs ${!eraseMode() ? "ba-btn--primary" : "ba-btn--secondary"}`}
                                    onClick={() => setEraseMode(false)}
                                >
                                    消す
                                </button>
                                <button
                                    type="button"
                                    class={`ba-btn ba-btn--xs ${eraseMode() ? "ba-btn--primary" : "ba-btn--secondary"}`}
                                    onClick={() => setEraseMode(true)}
                                >
                                    保護
                                </button>
                                <button
                                    type="button"
                                    class="ba-btn ba-btn--secondary ba-btn--xs"
                                    disabled={undoDepth() === 0}
                                    onClick={handleUndo}
                                >
                                    戻す
                                </button>
                            </div>
                            <div class="ba-flex ba-items-center ba-gap-1">
                                <button
                                    type="button"
                                    class="ba-btn ba-btn--secondary ba-btn--xs"
                                    aria-label="表示を縮小"
                                    onClick={() =>
                                        setZoomLevel((z) => Math.max(1, Math.round((z - 0.5) * 10) / 10))
                                    }
                                >
                                    －
                                </button>
                                <span class="ba-text-xs ba-font-bold" style={{ "min-width": "2.4rem", "text-align": "center" }}>
                                    {zoomLevel().toFixed(1)}x
                                </span>
                                <button
                                    type="button"
                                    class="ba-btn ba-btn--secondary ba-btn--xs"
                                    aria-label="表示を拡大"
                                    onClick={() =>
                                        setZoomLevel((z) => Math.min(4, Math.round((z + 0.5) * 10) / 10))
                                    }
                                >
                                    ＋
                                </button>
                                <button
                                    type="button"
                                    class="ba-btn ba-btn--primary ba-btn--xs"
                                    onClick={() => setIsFullscreen((v) => !v)}
                                >
                                    {isFullscreen() ? "閉じる" : "全画面"}
                                </button>
                            </div>
                        </div>

                        <div
                            style={{
                                flex: "1 1 0%",
                                width: "100%",
                                "min-height": "0",
                                overflow: zoomLevel() > 1 ? "auto" : "hidden",
                                display: "flex",
                                "align-items": zoomLevel() > 1 ? "flex-start" : "center",
                                "justify-content": zoomLevel() > 1 ? "flex-start" : "center",
                            }}
                        >
                            <canvas
                                ref={previewCanvasRef}
                                width={1280}
                                height={720}
                                style={{
                                    "max-width": zoomLevel() > 1 ? "none" : "100%",
                                    "max-height": zoomLevel() > 1 ? "none" : "100%",
                                    width: zoomLevel() > 1 ? `${Math.round(zoomLevel() * 100)}%` : "auto",
                                    height: "auto",
                                    display: "block",
                                    "object-fit": "contain",
                                    "touch-action": "none",
                                    cursor: "crosshair",
                                    "border-radius": "var(--ba-radius-sm)",
                                }}
                                aria-label="アクリル縁消しプレビュー（ドラッグで縁をなぞって消去）"
                                onPointerDown={handlePointerDown}
                                onPointerMove={handlePointerMove}
                                onPointerUp={handlePointerUp}
                                onPointerCancel={handlePointerUp}
                            />
                        </div>
                    </div>
                </form>
            </div>

            <div class="ba-exif-dock-spacer" aria-hidden="true" />

            <Show when={showExportModal() && exportedUrl()}>
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-label="加工画像保存プレビュー"
                    style={{
                        position: "fixed",
                        inset: "0",
                        "z-index": "70",
                        background: "rgba(10, 15, 28, 0.9)",
                        display: "flex",
                        "flex-direction": "column",
                        "align-items": "center",
                        "justify-content": "center",
                        padding: "1rem",
                        gap: "0.75rem",
                    }}
                >
                    <img
                        src={exportedUrl()!}
                        alt="アクリル縁消し後の画像"
                        style={{
                            "max-width": "100%",
                            "max-height": "calc(100dvh - 6rem)",
                            "border-radius": "10px",
                            "object-fit": "contain",
                        }}
                    />
                    <div class="ba-flex ba-gap-2">
                        <Show when={!(useMizunaMode() || detectMizunaQueryParam())}>
                            <button
                                type="button"
                                class="ba-btn ba-btn--success ba-btn--sm"
                                onClick={downloadExported}
                            >
                                画像をダウンロード
                            </button>
                        </Show>
                        <button
                            type="button"
                            class="ba-btn ba-btn--secondary ba-btn--sm"
                            onClick={() => setShowExportModal(false)}
                        >
                            閉じる
                        </button>
                    </div>
                </div>
            </Show>

            <AdSense />
        </div>
    );
}
