import { For, Show, createEffect, createMemo, createSignal, onSettled } from "solid-js";
import AdSense from "../components/AdSense";
import BudouX from "../components/BudouX";
import { usePageI18n } from "../i18n/index";
import { playPageEntrance } from "../utils/animations";
import {
    detectMizunaQueryParam,
    getMizunaIncomingImage,
    getMizunaToolState,
    registerMizunaExporter,
    saveMizunaToolState,
    sendMizunaImageResult,
    useMizunaMode,
    type MizunaEditorPresets,
} from "../utils/mizunaBridge";
import {
    applyAspectRatioToCrop,
    applySelectiveExifToJpegBlob,
    clampCropRect,
    clampNumber,
    cloneEditorState,
    createInitialEditorState,
    createStoredZipBlob,
    DEFAULT_COLOR_ADJUSTMENTS,
    DEFAULT_CROP_RECT,
    DEFAULT_EXIF_REMOVAL_SELECTION,
    detectFaceRegionsInImage,
    getBubbleTailGeometry,
    getSnsSplitRegions,
    getTransformedDimensions,
    hitTestShapeLayer,
    inspectImageExif,
    normalizeRotationDegrees,
    renderEditedCanvas,
    resizeCropWithCornerHandle,
    resizeFaceRegionAroundCenter,
    sliceCanvasForSns,
    TEXT_FONT_OPTIONS,
    type BubbleTailEdge,
    type ColorFilterPreset,
    type CropAspectPreset,
    type CropRect,
    type EditorToolTab,
    type ExifInspectionResult,
    type ExifRemovalSelection,
    type FacePrivacyRegion,
    type ImageEditorState,
    type MosaicRegion,
    type PenStroke,
    type ShapeKind,
    type ShapeLayer,
    type SignaturePosition,
    type SnsSplitPreset,
    type StickerKind,
    type StickerLayer,
    type TextFontPreset,
    type TextLayer,
    type WatermarkPattern,
} from "../utils/imageEditor";

const TOOL_TABS: Array<{ id: EditorToolTab; label: string }> = [
    { id: "crop", label: "切り抜き" },
    { id: "transform", label: "回転・反転" },
    { id: "adjust", label: "色調・彩" },
    { id: "mosaic", label: "モザイク" },
    { id: "face", label: "顔隠し" },
    { id: "pen", label: "ペン" },
    { id: "shape", label: "図形・矢印" },
    { id: "text", label: "文字入れ" },
    { id: "sticker", label: "ステッカー" },
    { id: "lines", label: "集中線" },
    { id: "watermark", label: "透かし" },
    { id: "signature", label: "署名" },
    { id: "sns-split", label: "SNS分割" },
    { id: "exif", label: "EXIF削除" },
];

function EditorTabIcon(props: { id: EditorToolTab }) {
    const common = {
        xmlns: "http://www.w3.org/2000/svg",
        viewBox: "0 0 24 24",
        width: "18",
        height: "18",
        fill: "none",
        stroke: "currentColor",
        "stroke-width": "2",
        "stroke-linecap": "round" as const,
        "stroke-linejoin": "round" as const,
        "aria-hidden": "true" as const,
    };

    switch (props.id) {
        case "crop":
            return (
                <svg {...common}>
                    <path d="M6 2v14a2 2 0 0 0 2 2h14" />
                    <path d="M18 22V8a2 2 0 0 0-2-2H2" />
                </svg>
            );
        case "transform":
            return (
                <svg {...common}>
                    <path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8" />
                    <path d="M21 3v5h-5" />
                </svg>
            );
        case "adjust":
            return (
                <svg {...common}>
                    <circle cx="12" cy="12" r="4" />
                    <path d="M12 2v2" />
                    <path d="M12 20v2" />
                    <path d="m4.93 4.93 1.41 1.41" />
                    <path d="m17.66 17.66 1.41 1.41" />
                    <path d="M2 12h2" />
                    <path d="M20 12h2" />
                </svg>
            );
        case "mosaic":
            return (
                <svg {...common}>
                    <rect x="3" y="3" width="7" height="7" />
                    <rect x="14" y="3" width="7" height="7" />
                    <rect x="14" y="14" width="7" height="7" />
                    <rect x="3" y="14" width="7" height="7" />
                </svg>
            );
        case "face":
            return (
                <svg {...common}>
                    <circle cx="12" cy="12" r="9" />
                    <path d="M9 10h.01" />
                    <path d="M15 10h.01" />
                    <path d="M9.5 15a3.5 3.5 0 0 0 5 0" />
                </svg>
            );
        case "pen":
            return (
                <svg {...common}>
                    <path d="M12 19l7-7 3 3-7 7-3-3z" />
                    <path d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z" />
                </svg>
            );
        case "shape":
            return (
                <svg {...common}>
                    <path d="M5 19L19 5" />
                    <path d="M12 5h7v7" />
                </svg>
            );
        case "text":
            return (
                <svg {...common}>
                    <polyline points="4 7 4 4 20 4 20 7" />
                    <line x1="9" y1="20" x2="15" y2="20" />
                    <line x1="12" y1="4" x2="12" y2="20" />
                </svg>
            );
        case "sticker":
            return (
                <svg {...common}>
                    <polygon points="12 2 15 8.5 22 9.3 17 14 18.2 21 12 17.5 5.8 21 7 14 2 9.3 9 8.5 12 2" />
                </svg>
            );
        case "lines":
            return (
                <svg {...common}>
                    <path d="M12 2v4" />
                    <path d="M12 18v4" />
                    <path d="M4.93 4.93l2.83 2.83" />
                    <path d="M16.24 16.24l2.83 2.83" />
                    <path d="M2 12h4" />
                    <path d="M18 12h4" />
                </svg>
            );
        case "watermark":
            return (
                <svg {...common}>
                    <path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z" />
                </svg>
            );
        case "signature":
            return (
                <svg {...common}>
                    <path d="M20 19.5v.5a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8.5L20 7.5Z" />
                    <path d="M8 16c1.5-2 2.5-2 3.5 0s2 1.5 4.5-1" />
                </svg>
            );
        case "sns-split":
            return (
                <svg {...common}>
                    <rect x="3" y="3" width="18" height="18" rx="2" />
                    <line x1="9" y1="3" x2="9" y2="21" />
                    <line x1="15" y1="3" x2="15" y2="21" />
                </svg>
            );
        case "exif":
            return (
                <svg {...common}>
                    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                    <path d="m9 12 2 2 4-4" />
                </svg>
            );
    }
}

const PEN_PALETTE = ["#ef4444", "#f59e0b", "#10b981", "#3b82f6", "#8b5cf6", "#ffffff", "#0f172a"];

const FILTER_PRESETS: Array<{ id: ColorFilterPreset; label: string }> = [
    { id: "none", label: "標準" },
    { id: "film", label: "フィルム" },
    { id: "cinema", label: "シネマ" },
    { id: "mono", label: "モノクロ" },
    { id: "retro", label: "レトロ" },
    { id: "vivid", label: "鮮やか" },
    { id: "soft", label: "淡い" },
];

const CROP_ASPECTS: Array<{ id: CropAspectPreset; label: string }> = [
    { id: "free", label: "自由" },
    { id: "1:1", label: "1:1" },
    { id: "4:3", label: "4:3" },
    { id: "3:4", label: "3:4" },
    { id: "3:2", label: "3:2" },
    { id: "2:3", label: "2:3" },
    { id: "16:9", label: "16:9" },
    { id: "9:16", label: "9:16" },
    { id: "4:5", label: "4:5" },
    { id: "5:4", label: "5:4" },
    { id: "21:9", label: "21:9" },
    { id: "golden", label: "黄金比" },
];

const SHAPE_KINDS: Array<{ id: ShapeKind; label: string }> = [
    { id: "arrow", label: "矢印" },
    { id: "rect", label: "四角枠" },
    { id: "circle", label: "丸囲み" },
    { id: "bubble", label: "吹き出し" },
];

const STICKER_PRESETS: Array<{ id: StickerKind; label: string }> = [
    { id: "sparkle", label: "キラキラ" },
    { id: "heart", label: "ハート" },
    { id: "star", label: "スター" },
    { id: "flower", label: "フラワー" },
    { id: "crown", label: "クラウン" },
    { id: "smile", label: "スマイル" },
    { id: "cool", label: "サングラス" },
    { id: "cat", label: "ネコ" },
];

const FACE_STAMPS: Array<{ id: StickerKind; label: string }> = [
    { id: "smile", label: "スマイル" },
    { id: "cool", label: "サングラス" },
    { id: "flower", label: "フラワー" },
    { id: "star", label: "スター" },
    { id: "heart", label: "ハート" },
    { id: "cat", label: "ネコ" },
];

const SNS_SPLIT_PRESETS: Array<{ id: SnsSplitPreset; label: string }> = [
    { id: "none", label: "分割なし" },
    { id: "h2", label: "2分割 (横)" },
    { id: "h3", label: "3分割 (横)" },
    { id: "h4", label: "4分割 (横)" },
    { id: "grid2x2", label: "2×2 (4分割)" },
];

const SIGNATURE_POSITIONS: Array<{ id: SignaturePosition; label: string }> = [
    { id: "bottom-right", label: "右下" },
    { id: "bottom-left", label: "左下" },
    { id: "top-right", label: "右上" },
    { id: "top-left", label: "左上" },
    { id: "center", label: "中央" },
];

function triggerSafeBlobDownload(blob: Blob, fileName: string) {
    const url = URL.createObjectURL(blob);
    if (!url.startsWith("blob:")) return;
    const a = document.createElement("a");
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

type DragInteraction =
    | { kind: "crop-move"; startX: number; startY: number; startCrop: CropRect }
    | { kind: "crop-handle"; corner: "nw" | "ne" | "sw" | "se"; startX: number; startY: number; startCrop: CropRect }
    | { kind: "mosaic-draw"; startX: number; startY: number; currentX: number; currentY: number }
    | { kind: "pen-draw"; strokeId: string }
    | { kind: "shape-draw"; shapeId: string }
    | { kind: "shape-move"; shapeId: string; startX: number; startY: number; origX1: number; origY1: number; origX2: number; origY2: number }
    | { kind: "shape-handle"; shapeId: string; endpoint: "start" | "end" }
    | { kind: "shape-tail"; shapeId: string }
    | { kind: "face-move"; faceId: string; offsetX: number; offsetY: number }
    | { kind: "face-resize"; faceId: string }
    | { kind: "text-move"; layerId: string; offsetX: number; offsetY: number }
    | { kind: "sticker-move"; stickerId: string; offsetX: number; offsetY: number };

export default function ImageEditor() {
    const { title, description } = usePageI18n("/image-editor", {
        defaultTitle: "画像エディタ",
        defaultDescription:
            "切り抜き・回転反転・色調補正・モザイクぼかし・ペン描画・文字入れ・透かし・署名をブラウザ内で完結できる無料画像エディタです。スマホ対応・外部送信なしで安全に編集できます。",
    });

    let containerRef: HTMLDivElement | undefined;
    let previewCanvasRef: HTMLCanvasElement | undefined;
    let stageRef: HTMLDivElement | undefined;
    let fileInputRef: HTMLInputElement | undefined;
    let activeObjectUrl: string | null = null;

    const isMizunaEmbed = createMemo(() => useMizunaMode() || detectMizunaQueryParam());

    const [sourceImage, setSourceImage] = createSignal<HTMLImageElement | null>(null);
    const [previewSource, setPreviewSource] = createSignal<HTMLImageElement | HTMLCanvasElement | null>(null);
    const [sourceFileName, setSourceFileName] = createSignal("edited-image.png");
    const [editorState, setEditorState] = createSignal<ImageEditorState>(createInitialEditorState());
    const [historyPast, setHistoryPast] = createSignal<ImageEditorState[]>([]);
    const [historyFuture, setHistoryFuture] = createSignal<ImageEditorState[]>([]);
    const [isComparingOriginal, setIsComparingOriginal] = createSignal(false);

    const [activeTool, setActiveTool] = createSignal<EditorToolTab>("crop");
    const [statusMessage, setStatusMessage] = createSignal("");
    const [exportFormat, setExportFormat] = createSignal<"image/png" | "image/jpeg" | "image/webp">("image/png");
    const [exportQuality, setExportQuality] = createSignal(92);

    const [mosaicMode, setMosaicMode] = createSignal<"pixelate" | "blur">("pixelate");
    const [mosaicStrength, setMosaicStrength] = createSignal(16);

    const [faceStyle, setFaceStyle] = createSignal<"pixelate" | "blur" | "stamp">("pixelate");
    const [faceStamp, setFaceStamp] = createSignal<StickerKind>("smile");
    const [faceStrength, setFaceStrength] = createSignal(18);
    const [selectedFaceId, setSelectedFaceId] = createSignal<string | null>(null);
    const [isDetectingFaces, setIsDetectingFaces] = createSignal(false);

    const [penColor, setPenColor] = createSignal("#ef4444");
    const [penSize, setPenSize] = createSignal(10);
    const [penEraser, setPenEraser] = createSignal(false);

    const [shapeKind, setShapeKind] = createSignal<ShapeKind>("arrow");
    const [shapeColor, setShapeColor] = createSignal("#ef4444");
    const [shapeStrokeWidth, setShapeStrokeWidth] = createSignal(6);
    const [bubbleLabelInput, setBubbleLabelInput] = createSignal("注目!");
    const [selectedShapeId, setSelectedShapeId] = createSignal<string | null>(null);

    const [newTextInput, setNewTextInput] = createSignal("Sample Text");
    const [newTextFont, setNewTextFont] = createSignal<TextFontPreset>("sans");
    const [selectedTextId, setSelectedTextId] = createSignal<string | null>(null);

    const [stickerSize, setStickerSize] = createSignal(64);
    const [selectedStickerId, setSelectedStickerId] = createSignal<string | null>(null);

    const [snsSplitPreset, setSnsSplitPreset] = createSignal<SnsSplitPreset>("none");
    const [splitSlices, setSplitSlices] = createSignal<Array<{ blob: Blob; fileName: string; previewUrl: string }>>([]);
    const [exifInfo, setExifInfo] = createSignal<ExifInspectionResult | null>(null);
    const [exifRemovalSelection, setExifRemovalSelection] = createSignal<ExifRemovalSelection>({
        ...DEFAULT_EXIF_REMOVAL_SELECTION,
    });

    const [dragState, setDragState] = createSignal<DragInteraction | null>(null);

    const updateEditorWithHistory = (
        updater: (prev: ImageEditorState) => ImageEditorState,
        recordHistory = true,
    ) => {
        if (recordHistory) {
            const snapshot = cloneEditorState(editorState());
            setHistoryPast((past) => [...past.slice(-29), snapshot]);
            setHistoryFuture([]);
        }
        setEditorState(updater);
    };

    const handleUndo = () => {
        const past = historyPast();
        if (past.length === 0) return;
        const previous = past[past.length - 1];
        const current = cloneEditorState(editorState());
        setHistoryPast(past.slice(0, -1));
        setHistoryFuture((f) => [current, ...f.slice(0, 29)]);
        setEditorState(previous);
    };

    const handleRedo = () => {
        const future = historyFuture();
        if (future.length === 0) return;
        const next = future[0];
        const current = cloneEditorState(editorState());
        setHistoryFuture(future.slice(1));
        setHistoryPast((p) => [...p.slice(-29), current]);
        setEditorState(next);
    };

    const transformedDims = createMemo(() => {
        const img = sourceImage();
        if (!img) return { width: 800, height: 600 };
        return getTransformedDimensions(
            img.naturalWidth || img.width || 800,
            img.naturalHeight || img.height || 600,
            editorState().rotation,
        );
    });

    const selectedShapeLayer = createMemo(() => {
        const id = selectedShapeId();
        if (!id) return null;
        return editorState().shapeLayers.find((s) => s.id === id) ?? null;
    });

    const selectedFaceRegion = createMemo(() => {
        const id = selectedFaceId();
        if (!id) return null;
        return editorState().faceRegions.find((r) => r.id === id) ?? null;
    });

    const selectedTextLayer = createMemo(() => {
        const id = selectedTextId();
        if (!id) return null;
        return editorState().textLayers.find((l) => l.id === id) ?? null;
    });

    const selectedStickerLayer = createMemo(() => {
        const id = selectedStickerId();
        if (!id) return null;
        return editorState().stickerLayers.find((s) => s.id === id) ?? null;
    });

    let currentSourceFile: File | null = null;
    let currentIncomingReceivedAt: number | null = null;
    let lastExportKey: string | null = null;
    let lastExportResult: { blob: Blob; fileName: string } | null = null;
    const initialEditorStateJson = JSON.stringify(createInitialEditorState());

    const revokeActiveUrl = () => {
        if (activeObjectUrl && activeObjectUrl.startsWith("blob:")) {
            URL.revokeObjectURL(activeObjectUrl);
        }
        activeObjectUrl = null;
    };

    const loadImageFile = (
        file: File,
        presets?: MizunaEditorPresets,
        restoredState?: ImageEditorState,
    ) => {
        if (!file.type.startsWith("image/") && !/\.(png|jpe?g|webp|gif|bmp|avif)$/i.test(file.name)) {
            setStatusMessage("画像ファイルを選択してください。");
            return;
        }
        currentSourceFile = file;
        lastExportKey = null;
        lastExportResult = null;
        revokeActiveUrl();
        const url = URL.createObjectURL(file);
        if (!url.startsWith("blob:")) return;
        activeObjectUrl = url;

        void inspectImageExif(file).then(setExifInfo);

        const img = new Image();
        img.onload = () => {
            const maxPreviewEdge = 1440;
            const nw = img.naturalWidth || img.width || 1;
            const nh = img.naturalHeight || img.height || 1;
            let nextPreview: HTMLImageElement | HTMLCanvasElement = img;
            if (Math.max(nw, nh) > maxPreviewEdge) {
                const scale = maxPreviewEdge / Math.max(nw, nh);
                const pCanvas = document.createElement("canvas");
                pCanvas.width = Math.max(1, Math.round(nw * scale));
                pCanvas.height = Math.max(1, Math.round(nh * scale));
                const pCtx = pCanvas.getContext("2d");
                if (pCtx) {
                    pCtx.imageSmoothingEnabled = true;
                    pCtx.imageSmoothingQuality = "high";
                    pCtx.drawImage(img, 0, 0, pCanvas.width, pCanvas.height);
                    nextPreview = pCanvas;
                }
            }
            setPreviewSource(nextPreview);
            setSourceImage(img);
            setSourceFileName(file.name || "edited-image.png");
            if (restoredState) {
                setEditorState(restoredState);
                setHistoryPast([]);
                setHistoryFuture([]);
                setSelectedTextId(null);
                setSelectedStickerId(null);
                setStatusMessage("");
                return;
            }
            const baseState = createInitialEditorState();
            if (presets?.watermark) {
                baseState.watermark = {
                    ...baseState.watermark,
                    ...(typeof presets.watermark.enabled === "boolean"
                        ? { enabled: presets.watermark.enabled }
                        : {}),
                    ...(typeof presets.watermark.text === "string"
                        ? { text: presets.watermark.text }
                        : {}),
                    ...(presets.watermark.pattern
                        ? {
                              pattern:
                                  presets.watermark.pattern === "center-huge"
                                      ? "center"
                                      : presets.watermark.pattern,
                          }
                        : {}),
                    ...(typeof presets.watermark.opacity === "number"
                        ? {
                              opacity: clampNumber(
                                  presets.watermark.opacity,
                                  0.05,
                                  1,
                                  baseState.watermark.opacity,
                              ),
                          }
                        : {}),
                };
            }
            if (presets?.signature) {
                baseState.signature = {
                    ...baseState.signature,
                    ...(typeof presets.signature.enabled === "boolean"
                        ? { enabled: presets.signature.enabled }
                        : {}),
                    ...(typeof presets.signature.text === "string"
                        ? { text: presets.signature.text }
                        : {}),
                    ...(presets.signature.position
                        ? { position: presets.signature.position }
                        : {}),
                    ...(typeof presets.signature.opacity === "number"
                        ? {
                              opacity: clampNumber(
                                  presets.signature.opacity,
                                  0.1,
                                  1,
                                  baseState.signature.opacity,
                              ),
                          }
                        : {}),
                };
            }
            setEditorState(baseState);
            setHistoryPast([]);
            setHistoryFuture([]);
            setSelectedTextId(null);
            setSelectedStickerId(null);
            setStatusMessage("");
        };
        img.onerror = () => {
            setStatusMessage("画像の読み込みに失敗しました。");
        };
        img.src = url;
    };

    createEffect(
        () => ({
            img: previewSource() ?? sourceImage(),
            state: editorState(),
            isCropTool: activeTool() === "crop",
            comparing: isComparingOriginal(),
        }),
        ({ img, state, isCropTool, comparing }) => {
            const canvas = previewCanvasRef;
            if (!img || !canvas) return;
            if (comparing) {
                renderEditedCanvas(img, createInitialEditorState(), {
                    applyCrop: false,
                    targetCanvas: canvas,
                });
                return;
            }
            const applyCrop = !isCropTool;
            renderEditedCanvas(img, state, { applyCrop, targetCanvas: canvas });
        },
    );

    createEffect(
        () => getMizunaIncomingImage(),
        (incoming) => {
            if (incoming) {
                currentIncomingReceivedAt = incoming.receivedAt;
                const saved = getMizunaToolState<ImageEditorState>(
                    "image-editor",
                    incoming.receivedAt,
                );
                loadImageFile(incoming.file, incoming.presets, saved ?? undefined);
            }
        },
    );

    createEffect(
        () => editorState(),
        (state) => {
            if (currentIncomingReceivedAt !== null) {
                saveMizunaToolState("image-editor", currentIncomingReceivedAt, state);
            }
        },
    );

    const exportEditedBlob = async (options?: {
        forHandoff?: boolean;
    }): Promise<{ blob: Blob; fileName: string } | null> => {
        const img = sourceImage();
        if (!img) return null;
        const state = editorState();
        const stateJson = JSON.stringify(state);
        const mime = options?.forHandoff && exportFormat() === "image/png" ? "image/webp" : exportFormat();
        const ext = mime === "image/jpeg" ? "jpg" : mime === "image/webp" ? "webp" : "png";
        const baseName = sourceFileName().replace(/\.[^.]+$/, "") || "edited-image";
        if (currentSourceFile && stateJson === initialEditorStateJson) {
            if (options?.forHandoff) {
                return {
                    blob: currentSourceFile,
                    fileName: currentSourceFile.name || "edited-image.png",
                };
            }
            if (currentSourceFile.type === mime) {
                return {
                    blob: currentSourceFile,
                    fileName: `${baseName}_edited.${ext}`,
                };
            }
        }
        const effectiveQuality = options?.forHandoff ? 0.94 : clampNumber(exportQuality(), 10, 100, 92) / 100;
        const exportKey = `${currentIncomingReceivedAt ?? ""}:${sourceFileName()}:${mime}:${effectiveQuality}:${stateJson}:${JSON.stringify(exifRemovalSelection())}`;
        if (lastExportKey === exportKey && lastExportResult) {
            return lastExportResult;
        }
        const outCanvas = renderEditedCanvas(img, state, { applyCrop: true });
        const blob = await new Promise<Blob | null>((resolve) => {
            outCanvas.toBlob((b) => resolve(b), mime, mime === "image/png" ? undefined : effectiveQuality);
        });
        if (!blob) return null;
        const finalBlob =
            mime === "image/jpeg"
                ? await applySelectiveExifToJpegBlob(
                      blob,
                      exifInfo()?.rawExifObj,
                      exifRemovalSelection(),
                      outCanvas.width,
                      outCanvas.height,
                  )
                : blob;
        const result = { blob: finalBlob, fileName: `${baseName}_edited.${ext}` };
        lastExportKey = exportKey;
        lastExportResult = result;
        return result;
    };

    onSettled(() => {
        if (containerRef) {
            playPageEntrance(containerRef, ".ba-card");
        }
        const unregister = registerMizunaExporter({
            label: "編集済み画像を Mizuna に反映",
            exportImage: exportEditedBlob,
        });
        return () => {
            unregister();
            revokeActiveUrl();
            for (const s of splitSlices()) {
                if (s.previewUrl.startsWith("blob:")) URL.revokeObjectURL(s.previewUrl);
            }
        };
    });

    const handleDownload = async () => {
        const result = await exportEditedBlob();
        if (!result) {
            setStatusMessage("先に画像を読み込んでください。");
            return;
        }
        triggerSafeBlobDownload(result.blob, result.fileName);
        const sel = exifRemovalSelection();
        const removesAll =
            exportFormat() !== "image/jpeg" ||
            (sel.gps && sel.dateTime && sel.camera && sel.other);
        setStatusMessage(
            removesAll
                ? `「${result.fileName}」をダウンロードしました（EXIF/GPS削除済み）。`
                : `「${result.fileName}」をダウンロードしました（選択したEXIF項目を削除済み）。`,
        );
    };

    const revokeSplitSlices = () => {
        for (const s of splitSlices()) {
            if (s.previewUrl.startsWith("blob:")) URL.revokeObjectURL(s.previewUrl);
        }
        setSplitSlices([]);
    };

    const handleGenerateSnsSplit = async (downloadZip: boolean) => {
        const img = sourceImage();
        const preset = snsSplitPreset();
        if (!img || preset === "none") return;
        const outCanvas = renderEditedCanvas(img, editorState(), { applyCrop: true });
        const mime = exportFormat();
        const quality = clampNumber(exportQuality(), 10, 100, 92) / 100;
        const baseName = sourceFileName().replace(/\.[^.]+$/, "") || "edited-image";
        const slices = await sliceCanvasForSns(outCanvas, preset, baseName, mime, quality);

        revokeSplitSlices();
        const withUrls = slices.map((s) => ({
            ...s,
            previewUrl: URL.createObjectURL(s.blob),
        }));
        setSplitSlices(withUrls);

        if (downloadZip && !isMizunaEmbed() && slices.length > 0) {
            const zipBlob = await createStoredZipBlob(slices);
            triggerSafeBlobDownload(zipBlob, `${baseName}_split.zip`);
            setStatusMessage(`${slices.length} 枚の分割画像を ZIP でダウンロードしました。`);
        } else {
            setStatusMessage(`${slices.length} 枚の分割画像を作成しました。各画像から保存または Mizuna に反映できます。`);
        }
    };

    const handleAutoDetectFaces = async () => {
        const img = sourceImage();
        if (!img || isDetectingFaces()) return;
        setIsDetectingFaces(true);
        try {
            const baseCanvas = renderEditedCanvas(img, {
                ...editorState(),
                faceRegions: [],
                mosaicRegions: [],
            }, { applyCrop: false });
            const boxes = await detectFaceRegionsInImage(baseCanvas);
            if (boxes.length === 0) {
                setStatusMessage("自動検出できる顔・肌領域が見つかりませんでした。モザイクタブで手動範囲指定もできます。");
                return;
            }
            const newRegions: FacePrivacyRegion[] = boxes.map((b, idx) => ({
                id: `face-${Date.now()}-${idx}`,
                ...b,
                style: faceStyle(),
                stamp: faceStamp(),
                strength: faceStrength(),
            }));
            updateEditorWithHistory((prev) => ({
                ...prev,
                faceRegions: [...prev.faceRegions, ...newRegions],
            }));
            setStatusMessage(`${newRegions.length} 件の領域に自動プライバシー加工を適用しました。`);
        } finally {
            setIsDetectingFaces(false);
        }
    };

    const getNormalizedCoords = (clientX: number, clientY: number): { x: number; y: number } => {
        const rect = previewCanvasRef?.getBoundingClientRect() ?? stageRef?.getBoundingClientRect();
        if (!rect || rect.width <= 0 || rect.height <= 0) {
            return { x: 0.5, y: 0.5 };
        }
        return {
            x: clampNumber((clientX - rect.left) / rect.width, 0, 1, 0.5),
            y: clampNumber((clientY - rect.top) / rect.height, 0, 1, 0.5),
        };
    };

    const handleStagePointerDown = (e: PointerEvent) => {
        if (!sourceImage()) return;
        const tool = activeTool();
        const pos = getNormalizedCoords(e.clientX, e.clientY);

        if (tool === "pen") {
            const snapshot = cloneEditorState(editorState());
            setHistoryPast((past) => [...past.slice(-29), snapshot]);
            setHistoryFuture([]);

            const strokeId = `stroke-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
            const newStroke: PenStroke = {
                id: strokeId,
                color: penColor(),
                size: penSize(),
                isEraser: penEraser(),
                points: [pos],
            };
            setEditorState((prev) => ({
                ...prev,
                penStrokes: [...prev.penStrokes, newStroke],
            }));
            setDragState({ kind: "pen-draw", strokeId });
            (e.currentTarget as HTMLElement)?.setPointerCapture?.(e.pointerId);
            return;
        }

        if (tool === "shape") {
            const snapshot = cloneEditorState(editorState());
            setHistoryPast((past) => [...past.slice(-29), snapshot]);
            setHistoryFuture([]);

            const hit = [...editorState().shapeLayers]
                .reverse()
                .find((s) => hitTestShapeLayer(s, pos.x, pos.y));
            if (hit) {
                setSelectedShapeId(hit.id);
                setDragState({
                    kind: "shape-move",
                    shapeId: hit.id,
                    startX: pos.x,
                    startY: pos.y,
                    origX1: hit.x1,
                    origY1: hit.y1,
                    origX2: hit.x2,
                    origY2: hit.y2,
                });
                (e.currentTarget as HTMLElement)?.setPointerCapture?.(e.pointerId);
                return;
            }

            const shapeId = `shape-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
            const defaultSpan = shapeKind() === "bubble" ? 0.24 : 0.01;
            const newShape: ShapeLayer = {
                id: shapeId,
                kind: shapeKind(),
                x1: pos.x,
                y1: pos.y,
                x2: clampNumber(pos.x + defaultSpan, 0.02, 0.98, pos.x),
                y2: clampNumber(pos.y + (shapeKind() === "bubble" ? 0.14 : 0.01), 0.02, 0.98, pos.y),
                color: shapeColor(),
                strokeWidth: shapeStrokeWidth(),
                label: shapeKind() === "bubble" ? bubbleLabelInput() : undefined,
            };
            setEditorState((prev) => ({
                ...prev,
                shapeLayers: [...prev.shapeLayers, newShape],
            }));
            setSelectedShapeId(shapeId);
            setDragState({ kind: "shape-draw", shapeId });
            (e.currentTarget as HTMLElement)?.setPointerCapture?.(e.pointerId);
            return;
        }

        if (tool === "mosaic") {
            setDragState({
                kind: "mosaic-draw",
                startX: pos.x,
                startY: pos.y,
                currentX: pos.x,
                currentY: pos.y,
            });
            (e.currentTarget as HTMLElement)?.setPointerCapture?.(e.pointerId);
            return;
        }

        if (tool === "face") {
            const hit = [...editorState().faceRegions].reverse().find(
                (r) => pos.x >= r.x && pos.x <= r.x + r.width && pos.y >= r.y && pos.y <= r.y + r.height,
            );
            if (hit) {
                const snapshot = cloneEditorState(editorState());
                setHistoryPast((past) => [...past.slice(-29), snapshot]);
                setHistoryFuture([]);
                setSelectedFaceId(hit.id);
                setFaceStyle(hit.style);
                setFaceStamp(hit.stamp as StickerKind);
                setFaceStrength(hit.strength);
                setDragState({
                    kind: "face-move",
                    faceId: hit.id,
                    offsetX: pos.x - hit.x,
                    offsetY: pos.y - hit.y,
                });
                (e.currentTarget as HTMLElement)?.setPointerCapture?.(e.pointerId);
            } else {
                setSelectedFaceId(null);
            }
            return;
        }

        if (tool === "text") {
            const hit = [...editorState().textLayers].reverse().find(
                (l) => Math.abs(l.x - pos.x) < 0.14 && Math.abs(l.y - pos.y) < 0.08,
            );
            if (hit) {
                const snapshot = cloneEditorState(editorState());
                setHistoryPast((past) => [...past.slice(-29), snapshot]);
                setHistoryFuture([]);
                setSelectedTextId(hit.id);
                setDragState({
                    kind: "text-move",
                    layerId: hit.id,
                    offsetX: pos.x - hit.x,
                    offsetY: pos.y - hit.y,
                });
                (e.currentTarget as HTMLElement)?.setPointerCapture?.(e.pointerId);
            }
            return;
        }

        if (tool === "sticker") {
            const hit = [...editorState().stickerLayers].reverse().find(
                (s) => Math.abs(s.x - pos.x) < 0.12 && Math.abs(s.y - pos.y) < 0.12,
            );
            if (hit) {
                const snapshot = cloneEditorState(editorState());
                setHistoryPast((past) => [...past.slice(-29), snapshot]);
                setHistoryFuture([]);
                setSelectedStickerId(hit.id);
                setDragState({
                    kind: "sticker-move",
                    stickerId: hit.id,
                    offsetX: pos.x - hit.x,
                    offsetY: pos.y - hit.y,
                });
                (e.currentTarget as HTMLElement)?.setPointerCapture?.(e.pointerId);
            }
        }
    };

    const handleStagePointerMove = (e: PointerEvent) => {
        const drag = dragState();
        if (!drag) return;
        const pos = getNormalizedCoords(e.clientX, e.clientY);

        if (drag.kind === "pen-draw") {
            setEditorState((prev) => ({
                ...prev,
                penStrokes: prev.penStrokes.map((s) =>
                    s.id === drag.strokeId ? { ...s, points: [...s.points, pos] } : s,
                ),
            }));
            return;
        }

        if (drag.kind === "shape-draw") {
            setEditorState((prev) => ({
                ...prev,
                shapeLayers: prev.shapeLayers.map((s) =>
                    s.id === drag.shapeId ? { ...s, x2: pos.x, y2: pos.y } : s,
                ),
            }));
            return;
        }

        if (drag.kind === "shape-move") {
            const dx = pos.x - drag.startX;
            const dy = pos.y - drag.startY;
            setEditorState((prev) => ({
                ...prev,
                shapeLayers: prev.shapeLayers.map((s) =>
                    s.id === drag.shapeId
                        ? {
                              ...s,
                              x1: clampNumber(drag.origX1 + dx, 0, 1, s.x1),
                              y1: clampNumber(drag.origY1 + dy, 0, 1, s.y1),
                              x2: clampNumber(drag.origX2 + dx, 0, 1, s.x2),
                              y2: clampNumber(drag.origY2 + dy, 0, 1, s.y2),
                          }
                        : s,
                ),
            }));
            return;
        }

        if (drag.kind === "shape-handle") {
            setEditorState((prev) => ({
                ...prev,
                shapeLayers: prev.shapeLayers.map((s) =>
                    s.id === drag.shapeId
                        ? drag.endpoint === "start"
                            ? { ...s, x1: pos.x, y1: pos.y }
                            : { ...s, x2: pos.x, y2: pos.y }
                        : s,
                ),
            }));
            return;
        }

        if (drag.kind === "shape-tail") {
            const dims = transformedDims();
            const scale = Math.max(0.4, dims.width / 1000);
            setEditorState((prev) => ({
                ...prev,
                shapeLayers: prev.shapeLayers.map((s) => {
                    if (s.id !== drag.shapeId) return s;
                    const bx = Math.min(s.x1, s.x2);
                    const by = Math.min(s.y1, s.y2);
                    const bw = Math.max(0.05, Math.abs(s.x2 - s.x1));
                    const bh = Math.max(0.05, Math.abs(s.y2 - s.y1));
                    const dBottom = pos.y - (by + bh);
                    const dTop = by - pos.y;
                    const dLeft = bx - pos.x;
                    const dRight = pos.x - (bx + bw);
                    const candidates: Array<{ edge: BubbleTailEdge; dist: number }> = [
                        { edge: "bottom", dist: dBottom },
                        { edge: "top", dist: dTop },
                        { edge: "left", dist: dLeft },
                        { edge: "right", dist: dRight },
                    ];
                    candidates.sort((a, b) => b.dist - a.dist);
                    const best = candidates[0];
                    const tailOffset =
                        best.edge === "bottom" || best.edge === "top"
                            ? clampNumber((pos.x - bx) / bw, 0.12, 0.88, 0.25)
                            : clampNumber((pos.y - by) / bh, 0.12, 0.88, 0.25);
                    const pxDist =
                        best.edge === "bottom" || best.edge === "top"
                            ? Math.max(6 * scale, best.dist * dims.height)
                            : Math.max(6 * scale, best.dist * dims.width);
                    const tailLength = clampNumber(Math.round(pxDist / scale), 6, 120, 18);
                    return { ...s, tailEdge: best.edge, tailOffset, tailLength };
                }),
            }));
            return;
        }

        if (drag.kind === "mosaic-draw") {
            setDragState({
                ...drag,
                currentX: pos.x,
                currentY: pos.y,
            });
            return;
        }

        if (drag.kind === "face-move") {
            setEditorState((prev) => ({
                ...prev,
                faceRegions: prev.faceRegions.map((r) =>
                    r.id === drag.faceId
                        ? {
                              ...r,
                              x: clampNumber(pos.x - drag.offsetX, 0, Math.max(0, 1 - r.width), r.x),
                              y: clampNumber(pos.y - drag.offsetY, 0, Math.max(0, 1 - r.height), r.y),
                          }
                        : r,
                ),
            }));
            return;
        }

        if (drag.kind === "face-resize") {
            setEditorState((prev) => ({
                ...prev,
                faceRegions: prev.faceRegions.map((r) => {
                    if (r.id !== drag.faceId) return r;
                    const cx = r.x + r.width / 2;
                    const nextW = Math.abs(pos.x - cx) * 2;
                    return resizeFaceRegionAroundCenter(r, nextW);
                }),
            }));
            return;
        }

        if (drag.kind === "text-move") {
            const nextX = clampNumber(pos.x - drag.offsetX, 0.02, 0.98, 0.5);
            const nextY = clampNumber(pos.y - drag.offsetY, 0.02, 0.98, 0.5);
            setEditorState((prev) => ({
                ...prev,
                textLayers: prev.textLayers.map((l) =>
                    l.id === drag.layerId ? { ...l, x: nextX, y: nextY } : l,
                ),
            }));
            return;
        }

        if (drag.kind === "sticker-move") {
            const nextX = clampNumber(pos.x - drag.offsetX, 0.02, 0.98, 0.5);
            const nextY = clampNumber(pos.y - drag.offsetY, 0.02, 0.98, 0.5);
            setEditorState((prev) => ({
                ...prev,
                stickerLayers: prev.stickerLayers.map((s) =>
                    s.id === drag.stickerId ? { ...s, x: nextX, y: nextY } : s,
                ),
            }));
            return;
        }

        if (drag.kind === "crop-move") {
            const dx = pos.x - drag.startX;
            const dy = pos.y - drag.startY;
            const moved = clampCropRect({
                x: drag.startCrop.x + dx,
                y: drag.startCrop.y + dy,
                width: drag.startCrop.width,
                height: drag.startCrop.height,
            });
            setEditorState((prev) => ({ ...prev, crop: moved }));
            return;
        }

        if (drag.kind === "crop-handle") {
            const dx = pos.x - drag.startX;
            const dy = pos.y - drag.startY;
            const dims = transformedDims();
            const nextCrop = resizeCropWithCornerHandle(
                drag.startCrop,
                drag.corner,
                dx,
                dy,
                editorState().cropAspect,
                dims.width,
                dims.height,
            );
            setEditorState((prev) => ({ ...prev, crop: nextCrop }));
        }
    };

    const handleStagePointerUp = () => {
        const drag = dragState();
        if (!drag) return;
        if (drag.kind === "mosaic-draw") {
            const x = Math.min(drag.startX, drag.currentX);
            const y = Math.min(drag.startY, drag.currentY);
            const width = Math.abs(drag.currentX - drag.startX);
            const height = Math.abs(drag.currentY - drag.startY);
            if (width >= 0.02 && height >= 0.02) {
                const region: MosaicRegion = {
                    id: `mosaic-${Date.now()}`,
                    x,
                    y,
                    width,
                    height,
                    mode: mosaicMode(),
                    strength: mosaicStrength(),
                };
                updateEditorWithHistory((prev) => ({
                    ...prev,
                    mosaicRegions: [...prev.mosaicRegions, region],
                }));
            }
        }
        setDragState(null);
    };

    const startCropDrag = (e: PointerEvent, mode: "move" | "nw" | "ne" | "sw" | "se") => {
        e.stopPropagation();
        const snapshot = cloneEditorState(editorState());
        setHistoryPast((past) => [...past.slice(-29), snapshot]);
        setHistoryFuture([]);

        const pos = getNormalizedCoords(e.clientX, e.clientY);
        const startCrop = { ...editorState().crop };
        if (mode === "move") {
            setDragState({ kind: "crop-move", startX: pos.x, startY: pos.y, startCrop });
        } else {
            setDragState({ kind: "crop-handle", corner: mode, startX: pos.x, startY: pos.y, startCrop });
        }
        stageRef?.setPointerCapture?.(e.pointerId);
    };

    const setCropAspect = (aspect: CropAspectPreset) => {
        const dims = transformedDims();
        updateEditorWithHistory((prev) => ({
            ...prev,
            cropAspect: aspect,
            crop: applyAspectRatioToCrop(prev.crop, aspect, dims.width, dims.height),
        }));
    };

    const rotateBy = (delta: number) => {
        updateEditorWithHistory((prev) => ({
            ...prev,
            rotation: normalizeRotationDegrees(prev.rotation + delta),
        }));
    };

    const setRotationAngle = (angle: number) => {
        const clamped = clampNumber(angle, -180, 180, 0);
        setEditorState((prev) => ({
            ...prev,
            rotation: normalizeRotationDegrees(clamped),
        }));
    };

    const addTextLayer = () => {
        const text = newTextInput().trim();
        if (!text) return;
        const id = `text-${Date.now()}`;
        const layer: TextLayer = {
            id,
            text,
            x: 0.5,
            y: 0.5,
            color: "#ffffff",
            fontSize: 42,
            fontFamily: newTextFont(),
        };
        updateEditorWithHistory((prev) => ({
            ...prev,
            textLayers: [...prev.textLayers, layer],
        }));
        setSelectedTextId(id);
    };

    const updateSelectedText = (patch: Partial<TextLayer>) => {
        const id = selectedTextId();
        if (!id) return;
        setEditorState((prev) => ({
            ...prev,
            textLayers: prev.textLayers.map((l) => (l.id === id ? { ...l, ...patch } : l)),
        }));
    };

    const removeSelectedText = () => {
        const id = selectedTextId();
        if (!id) return;
        updateEditorWithHistory((prev) => ({
            ...prev,
            textLayers: prev.textLayers.filter((l) => l.id !== id),
        }));
        setSelectedTextId(null);
    };

    const addStickerLayer = (emoji: StickerKind) => {
        const id = `sticker-${Date.now()}`;
        const sticker: StickerLayer = {
            id,
            emoji,
            x: 0.5,
            y: 0.5,
            size: stickerSize(),
        };
        updateEditorWithHistory((prev) => ({
            ...prev,
            stickerLayers: [...prev.stickerLayers, sticker],
        }));
        setSelectedStickerId(id);
    };

    const removeSelectedSticker = () => {
        const id = selectedStickerId();
        if (!id) return;
        updateEditorWithHistory((prev) => ({
            ...prev,
            stickerLayers: prev.stickerLayers.filter((s) => s.id !== id),
        }));
        setSelectedStickerId(null);
    };

    const activeMosaicPreview = createMemo(() => {
        const d = dragState();
        if (!d || d.kind !== "mosaic-draw") return null;
        return {
            x: Math.min(d.startX, d.currentX),
            y: Math.min(d.startY, d.currentY),
            width: Math.abs(d.currentX - d.startX),
            height: Math.abs(d.currentY - d.startY),
        };
    });

    const snsSplitGuides = createMemo(() => {
        if (activeTool() !== "sns-split") return [];
        return getSnsSplitRegions(snsSplitPreset());
    });

    return (
        <div
            ref={containerRef}
            class={isMizunaEmbed() ? "ba-flex ba-flex-col" : "ba-page"}
            style={
                isMizunaEmbed()
                    ? {
                          "min-height": "calc(100dvh - 5.5rem)",
                          gap: "0.5rem",
                      }
                    : undefined
            }
        >
            <Show
                when={!isMizunaEmbed()}
                fallback={<h1 class="ba-sr-only">{title()}</h1>}
            >
                <header class="ba-page-header">
                    <h1 class="ba-title">
                        <BudouX text={title()} />
                    </h1>
                    <p class="ba-text-sm ba-text-muted" style={{ "margin-top": "0.35rem", "margin-bottom": 0 }}>
                        {description()}
                    </p>
                </header>
            </Show>

            {/* ファイル選択・Undo/Redo・比較・リセット・書き出しアクションバー */}
            <section
                aria-label="画像ファイル選択と書き出し"
                class="ba-flex ba-flex-wrap ba-items-center ba-justify-between ba-gap-2"
                style={{
                    padding: isMizunaEmbed() ? "0.25rem 0.5rem" : "0.75rem 1rem",
                    background: isMizunaEmbed() ? "transparent" : "var(--ba-surface-1)",
                    "border-radius": isMizunaEmbed() ? "0" : "0.75rem",
                    border: isMizunaEmbed() ? "none" : "1px solid var(--ba-border)",
                }}
            >
                <div class="ba-flex ba-flex-wrap ba-items-center ba-gap-2">
                    <Show when={!isMizunaEmbed()}>
                        <input
                            ref={fileInputRef}
                            id="image-editor-file-input"
                            type="file"
                            accept="image/*"
                            class="ba-sr-only"
                            aria-label="編集する画像ファイルを選択"
                            onChange={(e) => {
                                const file = e.currentTarget.files?.[0];
                                if (file) loadImageFile(file);
                                e.currentTarget.value = "";
                            }}
                        />
                        <button
                            type="button"
                            class="ba-btn ba-btn--primary ba-btn--sm"
                            onClick={() => fileInputRef?.click()}
                        >
                            画像を選択
                        </button>
                    </Show>

                    <Show when={sourceImage()}>
                        <button
                            type="button"
                            class="ba-btn ba-btn--outline ba-btn--sm"
                            disabled={historyPast().length === 0}
                            onClick={handleUndo}
                        >
                            元に戻す
                        </button>
                        <button
                            type="button"
                            class="ba-btn ba-btn--outline ba-btn--sm"
                            disabled={historyFuture().length === 0}
                            onClick={handleRedo}
                        >
                            やり直す
                        </button>
                        <button
                            type="button"
                            class={`ba-btn ba-btn--sm ${isComparingOriginal() ? "ba-btn--primary" : "ba-btn--outline"}`}
                            onPointerDown={() => setIsComparingOriginal(true)}
                            onPointerUp={() => setIsComparingOriginal(false)}
                            onPointerLeave={() => setIsComparingOriginal(false)}
                            onPointerCancel={() => setIsComparingOriginal(false)}
                        >
                            長押し比較
                        </button>
                        <button
                            type="button"
                            class="ba-btn ba-btn--outline ba-btn--sm"
                            onClick={() => {
                                updateEditorWithHistory(() => createInitialEditorState());
                                setSelectedTextId(null);
                                setSelectedStickerId(null);
                                setStatusMessage("編集内容をリセットしました。");
                            }}
                        >
                            編集をリセット
                        </button>
                    </Show>
                </div>

                <Show when={sourceImage()}>
                    <div class="ba-flex ba-flex-wrap ba-items-center ba-gap-2">
                        <label for="editor-export-format" class="ba-sr-only">
                            書き出し形式
                        </label>
                        <select
                            id="editor-export-format"
                            class="ba-select ba-select--sm"
                            value={exportFormat()}
                            aria-label="書き出し形式"
                            onChange={(e) =>
                                setExportFormat(e.currentTarget.value as "image/png" | "image/jpeg" | "image/webp")
                            }
                        >
                            <option value="image/png">PNG</option>
                            <option value="image/jpeg">JPEG</option>
                            <option value="image/webp">WebP</option>
                        </select>
                        <Show when={exportFormat() !== "image/png"}>
                            <label class="ba-flex ba-items-center ba-gap-1 ba-text-xs">
                                <span>品質 {exportQuality()}%</span>
                                <input
                                    type="range"
                                    min="10"
                                    max="100"
                                    value={exportQuality()}
                                    aria-label="書き出し品質"
                                    onInput={(e) =>
                                        setExportQuality(clampNumber(Number(e.currentTarget.value), 10, 100, 92))
                                    }
                                />
                            </label>
                        </Show>
                        <Show when={!isMizunaEmbed()}>
                            <button
                                type="button"
                                class="ba-btn ba-btn--secondary ba-btn--sm"
                                onClick={() => void handleDownload()}
                            >
                                ダウンロード
                            </button>
                        </Show>
                    </div>
                </Show>
            </section>

            <Show when={statusMessage()}>
                <p class="ba-text-xs ba-font-semibold ba-text-primary" role="status" style={{ margin: "0 0.5rem" }}>
                    {statusMessage()}
                </p>
            </Show>

            <Show
                when={sourceImage()}
                fallback={
                    <Show
                        when={!isMizunaEmbed()}
                        fallback={
                            <section
                                class="ba-flex-1 ba-flex ba-flex-col ba-items-center ba-justify-center ba-text-center ba-stack-2"
                                style={{
                                    padding: "2.5rem 1.25rem",
                                    background: "var(--ba-surface-2)",
                                    "border-radius": "0.5rem",
                                }}
                            >
                                <h2 class="ba-section-title" style={{ margin: 0 }}>
                                    Mizuna から画像を読み込み中...
                                </h2>
                                <p class="ba-text-sm ba-text-muted" style={{ margin: 0 }}>
                                    画像が渡されると自動的にエディタへ表示されます。
                                </p>
                            </section>
                        }
                    >
                        <section
                            class="ba-flex-1 ba-flex ba-flex-col ba-items-center ba-justify-center ba-text-center ba-stack-3"
                            style={{
                                padding: "2.5rem 1.25rem",
                                background: "var(--ba-surface-2)",
                                border: "2px dashed var(--ba-border)",
                                "border-radius": "0.75rem",
                            }}
                            onDragOver={(e) => e.preventDefault()}
                            onDrop={(e) => {
                                e.preventDefault();
                                const file = e.dataTransfer?.files?.[0];
                                if (file) loadImageFile(file);
                            }}
                        >
                            <h2 class="ba-section-title" style={{ margin: 0 }}>
                                画像をドラッグ＆ドロップ、または選択して編集を開始
                            </h2>
                            <p class="ba-text-sm ba-text-muted" style={{ margin: 0 }}>
                                切り抜き・回転反転・色調・モザイク・顔隠し・ペン・図形・文字・ステッカー・集中線・透かし・署名・SNS分割・EXIF削除に対応。
                            </p>
                            <button
                                type="button"
                                class="ba-btn ba-btn--primary"
                                onClick={() => fileInputRef?.click()}
                            >
                                画像ファイルを開く
                            </button>
                        </section>
                    </Show>
                }
            >
                <div class="ba-flex ba-flex-col ba-flex-1" style={{ gap: "0.5rem" }}>
                    {/* 1. 中央ステージ領域 */}
                    <section
                        aria-label="画像プレビュー"
                        class="ba-flex-1 ba-flex ba-items-center ba-justify-center"
                        style={{
                            background: "var(--ba-surface-2)",
                            "border-radius": isMizunaEmbed() ? "0.375rem" : "0.75rem",
                            padding: isMizunaEmbed() ? "0.5rem" : "0.75rem",
                            "min-height": isMizunaEmbed() ? "48dvh" : "42vh",
                            overflow: "hidden",
                        }}
                    >
                        <div
                            ref={stageRef}
                            style={{
                                position: "relative",
                                display: "inline-block",
                                "max-width": "100%",
                                "touch-action": "none",
                                "user-select": "none",
                            }}
                            onPointerDown={handleStagePointerDown}
                            onPointerMove={handleStagePointerMove}
                            onPointerUp={handleStagePointerUp}
                            onPointerCancel={handleStagePointerUp}
                        >
                            <canvas
                                ref={previewCanvasRef}
                                style={{
                                    display: "block",
                                    "max-width": "100%",
                                    "max-height": isMizunaEmbed() ? "54dvh" : "52vh",
                                    width: "auto",
                                    height: "auto",
                                    "border-radius": "0.25rem",
                                }}
                            />

                            {/* 切り抜きオーバーレイ */}
                            <Show when={activeTool() === "crop" && !isComparingOriginal()}>
                                {(() => {
                                    const c = () => editorState().crop;
                                    return (
                                        <div
                                            aria-label="切り抜き範囲"
                                            onPointerDown={(e) => startCropDrag(e, "move")}
                                            style={{
                                                position: "absolute",
                                                left: `${c().x * 100}%`,
                                                top: `${c().y * 100}%`,
                                                width: `${c().width * 100}%`,
                                                height: `${c().height * 100}%`,
                                                border: "2px solid #ffffff",
                                                "box-shadow": "0 0 0 9999px rgba(15, 23, 42, 0.5)",
                                                cursor: "move",
                                                "box-sizing": "border-box",
                                            }}
                                        >
                                            {(["nw", "ne", "sw", "se"] as const).map((corner) => (
                                                <button
                                                    type="button"
                                                    aria-label={`切り抜きハンドル ${corner}`}
                                                    onPointerDown={(e) => startCropDrag(e, corner)}
                                                    style={{
                                                        position: "absolute",
                                                        width: "22px",
                                                        height: "22px",
                                                        padding: 0,
                                                        background: "var(--ba-primary)",
                                                        border: "2px solid #ffffff",
                                                        "border-radius": "9999px",
                                                        top: corner.startsWith("n") ? "-11px" : "auto",
                                                        bottom: corner.startsWith("s") ? "-11px" : "auto",
                                                        left: corner.endsWith("w") ? "-11px" : "auto",
                                                        right: corner.endsWith("e") ? "-11px" : "auto",
                                                        cursor:
                                                            corner === "nw" || corner === "se"
                                                                ? "nwse-resize"
                                                                : "nesw-resize",
                                                    }}
                                                />
                                            ))}
                                        </div>
                                    );
                                })()}
                            </Show>

                            {/* SNS分割ガイドオーバーレイ */}
                            <For each={snsSplitGuides()}>
                                {(r) => (
                                    <div
                                        style={{
                                            position: "absolute",
                                            left: `${r.x * 100}%`,
                                            top: `${r.y * 100}%`,
                                            width: `${r.width * 100}%`,
                                            height: `${r.height * 100}%`,
                                            border: "1.5px dashed rgba(255, 255, 255, 0.9)",
                                            "box-sizing": "border-box",
                                            "pointer-events": "none",
                                        }}
                                    />
                                )}
                            </For>

                            {/* 選択中の顔隠しリサイズハンドル */}
                            <Show when={activeTool() === "face" && !isComparingOriginal() ? selectedFaceRegion() : null}>
                                {(sel) => (
                                    <div
                                        style={{
                                            position: "absolute",
                                            left: `${sel().x * 100}%`,
                                            top: `${sel().y * 100}%`,
                                            width: `${sel().width * 100}%`,
                                            height: `${sel().height * 100}%`,
                                            border: "2px dashed var(--ba-primary)",
                                            "box-sizing": "border-box",
                                            "pointer-events": "none",
                                        }}
                                    >
                                        <button
                                            type="button"
                                            aria-label="顔隠しサイズハンドル"
                                            onPointerDown={(e) => {
                                                e.stopPropagation();
                                                const snapshot = cloneEditorState(editorState());
                                                setHistoryPast((past) => [...past.slice(-29), snapshot]);
                                                setHistoryFuture([]);
                                                setDragState({ kind: "face-resize", faceId: sel().id });
                                                stageRef?.setPointerCapture?.(e.pointerId);
                                            }}
                                            style={{
                                                position: "absolute",
                                                right: "-10px",
                                                bottom: "-10px",
                                                width: "20px",
                                                height: "20px",
                                                padding: 0,
                                                background: "var(--ba-primary)",
                                                border: "2px solid #ffffff",
                                                "border-radius": "9999px",
                                                cursor: "nwse-resize",
                                                "pointer-events": "auto",
                                            }}
                                        />
                                    </div>
                                )}
                            </Show>

                            {/* 選択中の図形・矢印・吹き出しリサイズハンドル */}
                            <Show when={activeTool() === "shape" && !isComparingOriginal() ? selectedShapeLayer() : null}>
                                {(sel) => (
                                    <>
                                        <Show when={sel().kind !== "arrow"}>
                                            <div
                                                style={{
                                                    position: "absolute",
                                                    left: `${Math.min(sel().x1, sel().x2) * 100}%`,
                                                    top: `${Math.min(sel().y1, sel().y2) * 100}%`,
                                                    width: `${Math.max(0.05, Math.abs(sel().x2 - sel().x1)) * 100}%`,
                                                    height: `${Math.max(0.05, Math.abs(sel().y2 - sel().y1)) * 100}%`,
                                                    border: "1.5px dashed var(--ba-primary)",
                                                    "box-sizing": "border-box",
                                                    "pointer-events": "none",
                                                }}
                                            />
                                        </Show>
                                        {(["start", "end"] as const).map((endpoint) => (
                                            <button
                                                type="button"
                                                aria-label={endpoint === "start" ? "図形の始点ハンドル" : "図形の終点ハンドル"}
                                                onPointerDown={(e) => {
                                                    e.stopPropagation();
                                                    const snapshot = cloneEditorState(editorState());
                                                    setHistoryPast((past) => [...past.slice(-29), snapshot]);
                                                    setHistoryFuture([]);
                                                    setDragState({ kind: "shape-handle", shapeId: sel().id, endpoint });
                                                    stageRef?.setPointerCapture?.(e.pointerId);
                                                }}
                                                style={{
                                                    position: "absolute",
                                                    width: "20px",
                                                    height: "20px",
                                                    padding: 0,
                                                    background: "var(--ba-primary)",
                                                    border: "2px solid #ffffff",
                                                    "border-radius": "9999px",
                                                    left: `calc(${(endpoint === "start" ? sel().x1 : sel().x2) * 100}% - 10px)`,
                                                    top: `calc(${(endpoint === "start" ? sel().y1 : sel().y2) * 100}% - 10px)`,
                                                    cursor: "grab",
                                                }}
                                            />
                                        ))}
                                        <Show when={sel().kind === "bubble"}>
                                            {(() => {
                                                const dims = transformedDims();
                                                const scale = Math.max(0.4, dims.width / 1000);
                                                const bx = Math.min(sel().x1, sel().x2) * dims.width;
                                                const by = Math.min(sel().y1, sel().y2) * dims.height;
                                                const bw = Math.max(40 * scale, Math.abs(sel().x2 - sel().x1) * dims.width);
                                                const bh = Math.max(28 * scale, Math.abs(sel().y2 - sel().y1) * dims.height);
                                                const geom = getBubbleTailGeometry(bx, by, bw, bh, scale, sel());
                                                const tipNormX = clampNumber(geom.tip.x / dims.width, 0.01, 0.99, 0.25);
                                                const tipNormY = clampNumber(geom.tip.y / dims.height, 0.01, 0.99, 0.5);
                                                return (
                                                    <button
                                                        type="button"
                                                        aria-label="吹き出し先端ハンドル"
                                                        onPointerDown={(e) => {
                                                            e.stopPropagation();
                                                            const snapshot = cloneEditorState(editorState());
                                                            setHistoryPast((past) => [...past.slice(-29), snapshot]);
                                                            setHistoryFuture([]);
                                                            setDragState({ kind: "shape-tail", shapeId: sel().id });
                                                            stageRef?.setPointerCapture?.(e.pointerId);
                                                        }}
                                                        style={{
                                                            position: "absolute",
                                                            width: "20px",
                                                            height: "20px",
                                                            padding: 0,
                                                            background: "var(--ba-warning)",
                                                            border: "2px solid #ffffff",
                                                            "border-radius": "9999px",
                                                            left: `calc(${tipNormX * 100}% - 10px)`,
                                                            top: `calc(${tipNormY * 100}% - 10px)`,
                                                            cursor: "grab",
                                                        }}
                                                    />
                                                );
                                            })()}
                                        </Show>
                                    </>
                                )}
                            </Show>

                            {/* モザイクドラッグプレビュー */}
                            <Show when={activeMosaicPreview()}>
                                {(box) => (
                                    <div
                                        style={{
                                            position: "absolute",
                                            left: `${box().x * 100}%`,
                                            top: `${box().y * 100}%`,
                                            width: `${box().width * 100}%`,
                                            height: `${box().height * 100}%`,
                                            border: "2px dashed #ffffff",
                                            background: "rgba(59, 130, 246, 0.25)",
                                            "pointer-events": "none",
                                        }}
                                    />
                                )}
                            </Show>
                        </div>
                    </section>

                    {/* 2. ステージ直下のコンパクトな選択中ツール操作パネル */}
                    <section
                        aria-label="編集ツール操作パネル"
                        style={{
                            background: "var(--ba-surface-1)",
                            border: "1px solid var(--ba-border)",
                            "border-radius": "0.625rem",
                            padding: "0.75rem 0.875rem",
                        }}
                    >
                        <Show when={activeTool() === "crop"}>
                            <div class="ba-flex ba-flex-wrap ba-items-center ba-justify-between ba-gap-2">
                                <h2 class="ba-sr-only">切り抜き設定</h2>
                                <div class="ba-flex ba-flex-wrap ba-items-center ba-gap-2">
                                    <For each={CROP_ASPECTS}>
                                        {(preset) => (
                                            <button
                                                type="button"
                                                class={`ba-btn ba-btn--sm ${
                                                    editorState().cropAspect === preset.id
                                                        ? "ba-btn--primary"
                                                        : "ba-btn--outline"
                                                }`}
                                                onClick={() => setCropAspect(preset.id)}
                                            >
                                                {preset.label}
                                            </button>
                                        )}
                                    </For>
                                </div>
                                <button
                                    type="button"
                                    class="ba-btn ba-btn--ghost ba-btn--sm"
                                    onClick={() =>
                                        updateEditorWithHistory((prev) => ({
                                            ...prev,
                                            cropAspect: "free",
                                            crop: { ...DEFAULT_CROP_RECT },
                                        }))
                                    }
                                >
                                    範囲リセット
                                </button>
                            </div>
                        </Show>

                        <Show when={activeTool() === "transform"}>
                            <div class="ba-stack-2">
                                <div class="ba-flex ba-flex-wrap ba-items-center ba-gap-2">
                                    <h2 class="ba-sr-only">回転・反転設定</h2>
                                    <button type="button" class="ba-btn ba-btn--outline ba-btn--sm" onClick={() => rotateBy(-90)}>
                                        左に90°回転
                                    </button>
                                    <button type="button" class="ba-btn ba-btn--outline ba-btn--sm" onClick={() => rotateBy(90)}>
                                        右に90°回転
                                    </button>
                                    <button
                                        type="button"
                                        class={`ba-btn ba-btn--sm ${editorState().flipX ? "ba-btn--primary" : "ba-btn--outline"}`}
                                        onClick={() =>
                                            updateEditorWithHistory((prev) => ({ ...prev, flipX: !prev.flipX }))
                                        }
                                    >
                                        左右反転
                                    </button>
                                    <button
                                        type="button"
                                        class="ba-btn ba-btn--ghost ba-btn--sm"
                                        onClick={() =>
                                            updateEditorWithHistory((prev) => ({ ...prev, rotation: 0 }))
                                        }
                                    >
                                        角度リセット
                                    </button>
                                </div>
                                <div class="ba-flex ba-flex-wrap ba-items-center ba-gap-2">
                                    <label class="ba-flex ba-items-center ba-gap-2 ba-text-xs">
                                        <span class="ba-font-bold">任意角度:</span>
                                        <input
                                            type="range"
                                            aria-label="任意角度スライダー"
                                            min="-180"
                                            max="180"
                                            step="0.5"
                                            value={editorState().rotation}
                                            onInput={(e) => setRotationAngle(Number(e.currentTarget.value))}
                                            class="ba-range ba-range-xs"
                                            style={{ width: "160px" }}
                                        />
                                    </label>
                                    <label class="ba-flex ba-items-center ba-gap-1 ba-text-xs">
                                        <input
                                            type="number"
                                            aria-label="回転角度（度）"
                                            min="-180"
                                            max="180"
                                            step="0.5"
                                            value={editorState().rotation}
                                            onInput={(e) => setRotationAngle(Number(e.currentTarget.value))}
                                            class="ba-input ba-input--xs ba-mono"
                                            style={{ width: "74px" }}
                                        />
                                        <span>°</span>
                                    </label>
                                </div>
                            </div>
                        </Show>

                        <Show when={activeTool() === "adjust"}>
                            <div class="ba-stack-2">
                                <div class="ba-flex ba-flex-wrap ba-items-center ba-justify-between ba-gap-2">
                                    <h2 class="ba-text-xs ba-font-bold ba-text-muted" style={{ margin: 0 }}>
                                        カラーフィルター & 色調補正
                                    </h2>
                                    <button
                                        type="button"
                                        class="ba-btn ba-btn--ghost ba-btn--xs"
                                        onClick={() =>
                                            updateEditorWithHistory((prev) => ({
                                                ...prev,
                                                adjustments: { ...DEFAULT_COLOR_ADJUSTMENTS },
                                            }))
                                        }
                                    >
                                        リセット
                                    </button>
                                </div>
                                <div class="ba-flex ba-items-center ba-gap-1 ba-scroll-x">
                                    <For each={FILTER_PRESETS}>
                                        {(preset) => (
                                            <button
                                                type="button"
                                                class={`ba-btn ba-btn--xs ba-shrink-0 ${
                                                    editorState().adjustments.filter === preset.id
                                                        ? "ba-btn--primary"
                                                        : "ba-btn--outline"
                                                }`}
                                                onClick={() =>
                                                    updateEditorWithHistory((prev) => ({
                                                        ...prev,
                                                        adjustments: { ...prev.adjustments, filter: preset.id },
                                                    }))
                                                }
                                            >
                                                {preset.label}
                                            </button>
                                        )}
                                    </For>
                                </div>
                                <div class="ba-grid-2" style={{ gap: "0.5rem" }}>
                                    <label class="ba-stack-1 ba-text-xs">
                                        <span>明るさ: {editorState().adjustments.brightness}%</span>
                                        <input
                                            type="range"
                                            min="50"
                                            max="150"
                                            value={editorState().adjustments.brightness}
                                            aria-label="明るさ"
                                            onInput={(e) => {
                                                const val = clampNumber(Number(e.currentTarget.value), 50, 150, 100);
                                                setEditorState((prev) => ({
                                                    ...prev,
                                                    adjustments: { ...prev.adjustments, brightness: val },
                                                }));
                                            }}
                                        />
                                    </label>
                                    <label class="ba-stack-1 ba-text-xs">
                                        <span>コントラスト: {editorState().adjustments.contrast}%</span>
                                        <input
                                            type="range"
                                            min="50"
                                            max="150"
                                            value={editorState().adjustments.contrast}
                                            aria-label="コントラスト"
                                            onInput={(e) => {
                                                const val = clampNumber(Number(e.currentTarget.value), 50, 150, 100);
                                                setEditorState((prev) => ({
                                                    ...prev,
                                                    adjustments: { ...prev.adjustments, contrast: val },
                                                }));
                                            }}
                                        />
                                    </label>
                                    <label class="ba-stack-1 ba-text-xs">
                                        <span>彩度: {editorState().adjustments.saturation}%</span>
                                        <input
                                            type="range"
                                            min="0"
                                            max="200"
                                            value={editorState().adjustments.saturation}
                                            aria-label="彩度"
                                            onInput={(e) => {
                                                const val = clampNumber(Number(e.currentTarget.value), 0, 200, 100);
                                                setEditorState((prev) => ({
                                                    ...prev,
                                                    adjustments: { ...prev.adjustments, saturation: val },
                                                }));
                                            }}
                                        />
                                    </label>
                                    <label class="ba-stack-1 ba-text-xs">
                                        <span>周辺減光 (ビネット): {editorState().adjustments.vignette}%</span>
                                        <input
                                            type="range"
                                            min="0"
                                            max="100"
                                            value={editorState().adjustments.vignette}
                                            aria-label="ビネット"
                                            onInput={(e) => {
                                                const val = clampNumber(Number(e.currentTarget.value), 0, 100, 0);
                                                setEditorState((prev) => ({
                                                    ...prev,
                                                    adjustments: { ...prev.adjustments, vignette: val },
                                                }));
                                            }}
                                        />
                                    </label>
                                </div>
                            </div>
                        </Show>

                        <Show when={activeTool() === "mosaic"}>
                            <div class="ba-flex ba-flex-wrap ba-items-center ba-gap-2">
                                <h2 class="ba-sr-only">モザイク設定</h2>
                                <button
                                    type="button"
                                    class={`ba-btn ba-btn--sm ${mosaicMode() === "pixelate" ? "ba-btn--primary" : "ba-btn--outline"}`}
                                    onClick={() => setMosaicMode("pixelate")}
                                >
                                    ピクセル化
                                </button>
                                <button
                                    type="button"
                                    class={`ba-btn ba-btn--sm ${mosaicMode() === "blur" ? "ba-btn--primary" : "ba-btn--outline"}`}
                                    onClick={() => setMosaicMode("blur")}
                                >
                                    ぼかし
                                </button>
                                <label class="ba-flex ba-items-center ba-gap-2 ba-text-xs">
                                    <span>粒度: {mosaicStrength()}px</span>
                                    <input
                                        type="range"
                                        min="4"
                                        max="40"
                                        value={mosaicStrength()}
                                        aria-label="モザイク粒度"
                                        onInput={(e) =>
                                            setMosaicStrength(clampNumber(Number(e.currentTarget.value), 4, 40, 16))
                                        }
                                    />
                                </label>
                                <Show when={editorState().mosaicRegions.length > 0}>
                                    <button
                                        type="button"
                                        class="ba-btn ba-btn--ghost ba-btn--sm"
                                        onClick={() =>
                                            updateEditorWithHistory((prev) => ({
                                                ...prev,
                                                mosaicRegions: prev.mosaicRegions.slice(0, -1),
                                            }))
                                        }
                                    >
                                        1つ戻す
                                    </button>
                                </Show>
                            </div>
                        </Show>

                        <Show when={activeTool() === "face"}>
                            {(() => {
                                const targetFace = () =>
                                    selectedFaceRegion() ?? editorState().faceRegions[0] ?? null;
                                const activeFaceStyle = () => selectedFaceRegion()?.style ?? faceStyle();
                                const activeFaceStamp = () => selectedFaceRegion()?.stamp ?? faceStamp();
                                const activeFaceStrength = () =>
                                    selectedFaceRegion()?.strength ?? faceStrength();
                                const updateTargetFaceRegions = (
                                    patchFn: (r: FacePrivacyRegion) => FacePrivacyRegion,
                                ) => {
                                    const selId = selectedFaceId();
                                    setEditorState((prev) => ({
                                        ...prev,
                                        faceRegions: prev.faceRegions.map((r) =>
                                            !selId || r.id === selId ? patchFn(r) : r,
                                        ),
                                    }));
                                };
                                return (
                                    <div class="ba-stack-2">
                                        <h2 class="ba-sr-only">自動顔ぼかし・スタンプ隠し設定</h2>
                                        <div class="ba-flex ba-flex-wrap ba-items-center ba-gap-2">
                                            <button
                                                type="button"
                                                class="ba-btn ba-btn--primary ba-btn--sm"
                                                disabled={isDetectingFaces()}
                                                onClick={() => void handleAutoDetectFaces()}
                                            >
                                                {isDetectingFaces() ? "検出中..." : "自動検出して隠す"}
                                            </button>
                                            <button
                                                type="button"
                                                class={`ba-btn ba-btn--sm ${activeFaceStyle() === "pixelate" ? "ba-btn--primary" : "ba-btn--outline"}`}
                                                onClick={() => {
                                                    setFaceStyle("pixelate");
                                                    updateTargetFaceRegions((r) => ({ ...r, style: "pixelate" }));
                                                }}
                                            >
                                                モザイク
                                            </button>
                                            <button
                                                type="button"
                                                class={`ba-btn ba-btn--sm ${activeFaceStyle() === "blur" ? "ba-btn--primary" : "ba-btn--outline"}`}
                                                onClick={() => {
                                                    setFaceStyle("blur");
                                                    updateTargetFaceRegions((r) => ({ ...r, style: "blur" }));
                                                }}
                                            >
                                                ぼかし
                                            </button>
                                            <button
                                                type="button"
                                                class={`ba-btn ba-btn--sm ${activeFaceStyle() === "stamp" ? "ba-btn--primary" : "ba-btn--outline"}`}
                                                onClick={() => {
                                                    setFaceStyle("stamp");
                                                    updateTargetFaceRegions((r) => ({ ...r, style: "stamp" }));
                                                }}
                                            >
                                                スタンプ
                                            </button>
                                            <Show when={activeFaceStyle() === "stamp"}>
                                                <For each={FACE_STAMPS}>
                                                    {(st) => (
                                                        <button
                                                            type="button"
                                                            class={`ba-btn ba-btn--xs ${activeFaceStamp() === st.id ? "ba-btn--primary" : "ba-btn--outline"}`}
                                                            onClick={() => {
                                                                setFaceStamp(st.id);
                                                                updateTargetFaceRegions((r) => ({
                                                                    ...r,
                                                                    style: "stamp",
                                                                    stamp: st.id,
                                                                }));
                                                            }}
                                                        >
                                                            {st.label}
                                                        </button>
                                                    )}
                                                </For>
                                            </Show>
                                            <Show when={activeFaceStyle() !== "stamp"}>
                                                <label class="ba-flex ba-items-center ba-gap-1 ba-text-xs">
                                                    <span>強さ {activeFaceStrength()}</span>
                                                    <input
                                                        type="range"
                                                        min="6"
                                                        max="40"
                                                        value={activeFaceStrength()}
                                                        aria-label="顔ぼかし強さ"
                                                        onInput={(e) => {
                                                            const strength = clampNumber(
                                                                Number(e.currentTarget.value),
                                                                6,
                                                                40,
                                                                18,
                                                            );
                                                            setFaceStrength(strength);
                                                            updateTargetFaceRegions((r) => ({ ...r, strength }));
                                                        }}
                                                    />
                                                </label>
                                            </Show>
                                            <Show when={targetFace()}>
                                                {(tf) => (
                                                    <label class="ba-flex ba-items-center ba-gap-1 ba-text-xs">
                                                        <span>大きさ {Math.round(tf().width * 100)}%</span>
                                                        <input
                                                            type="range"
                                                            min="3"
                                                            max="60"
                                                            value={Math.max(3, Math.round(tf().width * 100))}
                                                            aria-label="顔隠しの大きさ"
                                                            onInput={(e) => {
                                                                const nextW =
                                                                    clampNumber(
                                                                        Number(e.currentTarget.value),
                                                                        3,
                                                                        60,
                                                                        15,
                                                                    ) / 100;
                                                                updateTargetFaceRegions((r) =>
                                                                    resizeFaceRegionAroundCenter(r, nextW),
                                                                );
                                                            }}
                                                        />
                                                    </label>
                                                )}
                                            </Show>
                                            <Show when={editorState().faceRegions.length > 0}>
                                                <button
                                                    type="button"
                                                    class="ba-btn ba-btn--ghost ba-btn--xs"
                                                    onClick={() => {
                                                        updateEditorWithHistory((prev) => ({
                                                            ...prev,
                                                            faceRegions: [],
                                                        }));
                                                        setSelectedFaceId(null);
                                                    }}
                                                >
                                                    顔隠しクリア
                                                </button>
                                            </Show>
                                        </div>
                                        <Show when={editorState().faceRegions.length > 0}>
                                            <div class="ba-flex ba-flex-wrap ba-items-center ba-gap-1">
                                                <For each={editorState().faceRegions}>
                                                    {(region, idx) => (
                                                        <div class="ba-inline-flex ba-items-center ba-gap-1">
                                                            <button
                                                                type="button"
                                                                class={`ba-btn ba-btn--xs ${selectedFaceId() === region.id ? "ba-btn--primary" : "ba-btn--outline"}`}
                                                                onClick={() =>
                                                                    setSelectedFaceId((cur) =>
                                                                        cur === region.id ? null : region.id,
                                                                    )
                                                                }
                                                            >
                                                                領域 {idx() + 1}
                                                            </button>
                                                            <button
                                                                type="button"
                                                                class="ba-btn ba-btn--ghost ba-btn--xs"
                                                                aria-label={`顔領域 ${idx() + 1} を削除`}
                                                                onClick={() => {
                                                                    updateEditorWithHistory((prev) => ({
                                                                        ...prev,
                                                                        faceRegions: prev.faceRegions.filter(
                                                                            (r) => r.id !== region.id,
                                                                        ),
                                                                    }));
                                                                    if (selectedFaceId() === region.id) {
                                                                        setSelectedFaceId(null);
                                                                    }
                                                                }}
                                                            >
                                                                ×
                                                            </button>
                                                        </div>
                                                    )}
                                                </For>
                                            </div>
                                        </Show>
                                    </div>
                                );
                            })()}
                        </Show>

                        <Show when={activeTool() === "pen"}>
                            <div class="ba-flex ba-flex-wrap ba-items-center ba-gap-2">
                                <h2 class="ba-sr-only">ペン設定</h2>
                                <button
                                    type="button"
                                    class={`ba-btn ba-btn--sm ${!penEraser() ? "ba-btn--primary" : "ba-btn--outline"}`}
                                    onClick={() => setPenEraser(false)}
                                >
                                    ペン
                                </button>
                                <button
                                    type="button"
                                    class={`ba-btn ba-btn--sm ${penEraser() ? "ba-btn--primary" : "ba-btn--outline"}`}
                                    onClick={() => setPenEraser(true)}
                                >
                                    消しゴム
                                </button>
                                <For each={PEN_PALETTE}>
                                    {(color) => (
                                        <button
                                            type="button"
                                            aria-label={`ペン色 ${color}`}
                                            onClick={() => {
                                                setPenEraser(false);
                                                setPenColor(color);
                                            }}
                                            style={{
                                                width: "24px",
                                                height: "24px",
                                                "border-radius": "9999px",
                                                background: color,
                                                border:
                                                    !penEraser() && penColor() === color
                                                        ? "3px solid var(--ba-primary)"
                                                        : "1px solid var(--ba-border)",
                                            }}
                                        />
                                    )}
                                </For>
                                <label class="ba-flex ba-items-center ba-gap-2 ba-text-xs">
                                    <span>太さ: {penSize()}px</span>
                                    <input
                                        type="range"
                                        min="2"
                                        max="40"
                                        value={penSize()}
                                        aria-label="ペンの太さ"
                                        onInput={(e) =>
                                            setPenSize(clampNumber(Number(e.currentTarget.value), 2, 40, 10))
                                        }
                                    />
                                </label>
                                <button
                                    type="button"
                                    class="ba-btn ba-btn--ghost ba-btn--sm"
                                    disabled={editorState().penStrokes.length === 0}
                                    onClick={() =>
                                        updateEditorWithHistory((prev) => ({
                                            ...prev,
                                            penStrokes: prev.penStrokes.slice(0, -1),
                                        }))
                                    }
                                >
                                    1手戻す
                                </button>
                            </div>
                        </Show>

                        <Show when={activeTool() === "shape"}>
                            <div class="ba-stack-2">
                                <h2 class="ba-sr-only">図形・矢印・吹き出し設定</h2>
                                <div class="ba-flex ba-flex-wrap ba-items-center ba-gap-2">
                                    <For each={SHAPE_KINDS}>
                                        {(sk) => (
                                            <button
                                                type="button"
                                                class={`ba-btn ba-btn--sm ${shapeKind() === sk.id ? "ba-btn--primary" : "ba-btn--outline"}`}
                                                onClick={() => setShapeKind(sk.id)}
                                            >
                                                {sk.label}
                                            </button>
                                        )}
                                    </For>
                                    <For each={PEN_PALETTE.slice(0, 5)}>
                                        {(color) => (
                                            <button
                                                type="button"
                                                aria-label={`図形色 ${color}`}
                                                onClick={() => {
                                                    setShapeColor(color);
                                                    const sel = selectedShapeLayer();
                                                    if (sel) {
                                                        setEditorState((prev) => ({
                                                            ...prev,
                                                            shapeLayers: prev.shapeLayers.map((s) =>
                                                                s.id === sel.id ? { ...s, color } : s,
                                                            ),
                                                        }));
                                                    }
                                                }}
                                                style={{
                                                    width: "22px",
                                                    height: "22px",
                                                    "border-radius": "9999px",
                                                    background: color,
                                                    border:
                                                        shapeColor() === color
                                                            ? "3px solid var(--ba-primary)"
                                                            : "1px solid var(--ba-border)",
                                                }}
                                            />
                                        )}
                                    </For>
                                    <label class="ba-flex ba-items-center ba-gap-1 ba-text-xs">
                                        <span>太さ {shapeStrokeWidth()}px</span>
                                        <input
                                            type="range"
                                            min="2"
                                            max="20"
                                            value={shapeStrokeWidth()}
                                            aria-label="図形の線の太さ"
                                            onInput={(e) => {
                                                const nextWidth = clampNumber(Number(e.currentTarget.value), 2, 20, 6);
                                                setShapeStrokeWidth(nextWidth);
                                                const sel = selectedShapeLayer();
                                                if (sel) {
                                                    setEditorState((prev) => ({
                                                        ...prev,
                                                        shapeLayers: prev.shapeLayers.map((s) =>
                                                            s.id === sel.id ? { ...s, strokeWidth: nextWidth } : s,
                                                        ),
                                                    }));
                                                }
                                            }}
                                        />
                                    </label>
                                    <Show when={shapeKind() === "bubble" && !selectedShapeLayer()}>
                                        <input
                                            type="text"
                                            class="ba-input ba-input--sm"
                                            style={{ "max-width": "10rem" }}
                                            value={bubbleLabelInput()}
                                            aria-label="吹き出しテキスト"
                                            onInput={(e) => setBubbleLabelInput(e.currentTarget.value)}
                                        />
                                    </Show>
                                    <Show when={editorState().shapeLayers.length > 0}>
                                        <button
                                            type="button"
                                            class="ba-btn ba-btn--ghost ba-btn--xs"
                                            onClick={() => {
                                                updateEditorWithHistory((prev) => ({
                                                    ...prev,
                                                    shapeLayers: prev.shapeLayers.slice(0, -1),
                                                }));
                                                setSelectedShapeId(null);
                                            }}
                                        >
                                            1つ戻す
                                        </button>
                                    </Show>
                                </div>
                                <Show when={selectedShapeLayer()}>
                                    {(sel) => (
                                        <div class="ba-flex ba-flex-wrap ba-items-center ba-gap-2" style={{ "padding-top": "0.35rem", "border-top": "1px solid var(--ba-border)" }}>
                                            <span class="ba-badge ba-badge--primary">選択中: {SHAPE_KINDS.find((k) => k.id === sel().kind)?.label}</span>
                                            <Show when={sel().kind === "bubble"}>
                                                <input
                                                    type="text"
                                                    class="ba-input ba-input--sm"
                                                    style={{ "max-width": "10rem" }}
                                                    value={sel().label ?? ""}
                                                    aria-label="選択中の吹き出しテキスト"
                                                    onInput={(e) => {
                                                        const label = e.currentTarget.value;
                                                        setEditorState((prev) => ({
                                                            ...prev,
                                                            shapeLayers: prev.shapeLayers.map((s) =>
                                                                s.id === sel().id ? { ...s, label } : s,
                                                            ),
                                                        }));
                                                    }}
                                                />
                                            </Show>
                                            <label class="ba-flex ba-items-center ba-gap-1 ba-text-xs">
                                                <span>太さ {sel().strokeWidth}px</span>
                                                <input
                                                    type="range"
                                                    min="2"
                                                    max="20"
                                                    value={sel().strokeWidth}
                                                    aria-label="選択図形の太さ"
                                                    onInput={(e) => {
                                                        const strokeWidth = clampNumber(
                                                            Number(e.currentTarget.value),
                                                            2,
                                                            20,
                                                            6,
                                                        );
                                                        setShapeStrokeWidth(strokeWidth);
                                                        setEditorState((prev) => ({
                                                            ...prev,
                                                            shapeLayers: prev.shapeLayers.map((s) =>
                                                                s.id === sel().id ? { ...s, strokeWidth } : s,
                                                            ),
                                                        }));
                                                    }}
                                                />
                                            </label>
                                            <label class="ba-flex ba-items-center ba-gap-1 ba-text-xs">
                                                <span>横幅 {Math.round(Math.abs(sel().x2 - sel().x1) * 100)}%</span>
                                                <input
                                                    type="range"
                                                    min="8"
                                                    max="90"
                                                    value={Math.max(8, Math.round(Math.abs(sel().x2 - sel().x1) * 100))}
                                                    aria-label="選択図形の横幅"
                                                    onInput={(e) => {
                                                        const w = clampNumber(Number(e.currentTarget.value), 8, 90, 25) / 100;
                                                        setEditorState((prev) => ({
                                                            ...prev,
                                                            shapeLayers: prev.shapeLayers.map((s) =>
                                                                s.id === sel().id
                                                                    ? { ...s, x2: clampNumber(s.x1 + w, 0.02, 0.98, s.x2) }
                                                                    : s,
                                                            ),
                                                        }));
                                                    }}
                                                />
                                            </label>
                                            <label class="ba-flex ba-items-center ba-gap-1 ba-text-xs">
                                                <span>高さ {Math.round(Math.abs(sel().y2 - sel().y1) * 100)}%</span>
                                                <input
                                                    type="range"
                                                    min="5"
                                                    max="80"
                                                    value={Math.max(5, Math.round(Math.abs(sel().y2 - sel().y1) * 100))}
                                                    aria-label="選択図形の高さ"
                                                    onInput={(e) => {
                                                        const h = clampNumber(Number(e.currentTarget.value), 5, 80, 15) / 100;
                                                        setEditorState((prev) => ({
                                                            ...prev,
                                                            shapeLayers: prev.shapeLayers.map((s) =>
                                                                s.id === sel().id
                                                                    ? { ...s, y2: clampNumber(s.y1 + h, 0.02, 0.98, s.y2) }
                                                                    : s,
                                                            ),
                                                        }));
                                                    }}
                                                />
                                            </label>
                                            <Show when={sel().kind === "bubble"}>
                                                <div class="ba-flex ba-flex-wrap ba-items-center ba-gap-1">
                                                    <span class="ba-text-xs">先端向き:</span>
                                                    {(
                                                        [
                                                            { id: "bottom", label: "下" },
                                                            { id: "top", label: "上" },
                                                            { id: "left", label: "左" },
                                                            { id: "right", label: "右" },
                                                        ] as const
                                                    ).map((edge) => (
                                                        <button
                                                            type="button"
                                                            class={`ba-btn ba-btn--xs ${
                                                                (sel().tailEdge ?? "bottom") === edge.id
                                                                    ? "ba-btn--primary"
                                                                    : "ba-btn--outline"
                                                            }`}
                                                            onClick={() =>
                                                                setEditorState((prev) => ({
                                                                    ...prev,
                                                                    shapeLayers: prev.shapeLayers.map((s) =>
                                                                        s.id === sel().id
                                                                            ? { ...s, tailEdge: edge.id }
                                                                            : s,
                                                                    ),
                                                                }))
                                                            }
                                                        >
                                                            {edge.label}
                                                        </button>
                                                    ))}
                                                </div>
                                                <label class="ba-flex ba-items-center ba-gap-1 ba-text-xs">
                                                    <span>先端位置 {Math.round((sel().tailOffset ?? 0.25) * 100)}%</span>
                                                    <input
                                                        type="range"
                                                        min="12"
                                                        max="88"
                                                        value={Math.round((sel().tailOffset ?? 0.25) * 100)}
                                                        aria-label="吹き出し先端の位置"
                                                        onInput={(e) => {
                                                            const tailOffset =
                                                                clampNumber(Number(e.currentTarget.value), 12, 88, 25) /
                                                                100;
                                                            setEditorState((prev) => ({
                                                                ...prev,
                                                                shapeLayers: prev.shapeLayers.map((s) =>
                                                                    s.id === sel().id ? { ...s, tailOffset } : s,
                                                                ),
                                                            }));
                                                        }}
                                                    />
                                                </label>
                                                <label class="ba-flex ba-items-center ba-gap-1 ba-text-xs">
                                                    <span>先端長さ {Math.round(sel().tailLength ?? 18)}px</span>
                                                    <input
                                                        type="range"
                                                        min="6"
                                                        max="120"
                                                        value={Math.round(sel().tailLength ?? 18)}
                                                        aria-label="吹き出し先端の長さ"
                                                        onInput={(e) => {
                                                            const tailLength = clampNumber(
                                                                Number(e.currentTarget.value),
                                                                6,
                                                                120,
                                                                18,
                                                            );
                                                            setEditorState((prev) => ({
                                                                ...prev,
                                                                shapeLayers: prev.shapeLayers.map((s) =>
                                                                    s.id === sel().id ? { ...s, tailLength } : s,
                                                                ),
                                                            }));
                                                        }}
                                                    />
                                                </label>
                                            </Show>
                                            <button
                                                type="button"
                                                class="ba-btn ba-btn--outline ba-btn--xs"
                                                onClick={() => setSelectedShapeId(null)}
                                            >
                                                選択解除
                                            </button>
                                            <button
                                                type="button"
                                                class="ba-btn ba-btn--ghost ba-btn--xs"
                                                onClick={() => {
                                                    updateEditorWithHistory((prev) => ({
                                                        ...prev,
                                                        shapeLayers: prev.shapeLayers.filter((s) => s.id !== sel().id),
                                                    }));
                                                    setSelectedShapeId(null);
                                                }}
                                            >
                                                削除
                                            </button>
                                        </div>
                                    )}
                                </Show>
                            </div>
                        </Show>

                        <Show when={activeTool() === "text"}>
                            <div class="ba-stack-2">
                                <h2 class="ba-sr-only">文字入れ設定</h2>
                                <div class="ba-flex ba-flex-wrap ba-items-center ba-gap-2">
                                    <label for="editor-new-text" class="ba-sr-only">
                                        追加するテキスト
                                    </label>
                                    <input
                                        id="editor-new-text"
                                        type="text"
                                        class="ba-input ba-input--sm"
                                        style={{ "max-width": "13rem" }}
                                        value={newTextInput()}
                                        aria-label="追加するテキスト"
                                        onInput={(e) => setNewTextInput(e.currentTarget.value)}
                                    />
                                    <select
                                        class="ba-select ba-select--sm"
                                        value={newTextFont()}
                                        aria-label="文字のフォント"
                                        onChange={(e) => setNewTextFont(e.currentTarget.value as TextFontPreset)}
                                    >
                                        <For each={TEXT_FONT_OPTIONS}>
                                            {(f) => <option value={f.id}>{f.label}</option>}
                                        </For>
                                    </select>
                                    <button type="button" class="ba-btn ba-btn--primary ba-btn--sm" onClick={addTextLayer}>
                                        テキスト追加
                                    </button>
                                    <Show when={selectedTextLayer()}>
                                        {(layer) => (
                                            <>
                                                <select
                                                    class="ba-select ba-select--sm"
                                                    value={layer().fontFamily ?? "sans"}
                                                    aria-label="選択テキストのフォント"
                                                    onChange={(e) =>
                                                        updateSelectedText({
                                                            fontFamily: e.currentTarget.value as TextFontPreset,
                                                        })
                                                    }
                                                >
                                                    <For each={TEXT_FONT_OPTIONS}>
                                                        {(f) => <option value={f.id}>{f.label}</option>}
                                                    </For>
                                                </select>
                                                <label class="ba-flex ba-items-center ba-gap-1 ba-text-xs">
                                                    <span>色</span>
                                                    <input
                                                        type="color"
                                                        value={layer().color}
                                                        aria-label="選択テキストの色"
                                                        onInput={(e) => updateSelectedText({ color: e.currentTarget.value })}
                                                    />
                                                </label>
                                                <label class="ba-flex ba-items-center ba-gap-1 ba-text-xs">
                                                    <span>{layer().fontSize}px</span>
                                                    <input
                                                        type="range"
                                                        min="14"
                                                        max="96"
                                                        value={layer().fontSize}
                                                        aria-label="選択テキストのサイズ"
                                                        onInput={(e) =>
                                                            updateSelectedText({
                                                                fontSize: clampNumber(Number(e.currentTarget.value), 14, 96, 42),
                                                            })
                                                        }
                                                    />
                                                </label>
                                                <button
                                                    type="button"
                                                    class="ba-btn ba-btn--ghost ba-btn--sm"
                                                    onClick={removeSelectedText}
                                                >
                                                    削除
                                                </button>
                                            </>
                                        )}
                                    </Show>
                                </div>
                            </div>
                        </Show>

                        <Show when={activeTool() === "sticker"}>
                            <div class="ba-stack-2">
                                <h2 class="ba-sr-only">装飾ステッカー設定</h2>
                                <div class="ba-flex ba-flex-wrap ba-items-center ba-gap-1">
                                    <For each={STICKER_PRESETS}>
                                        {(st) => (
                                            <button
                                                type="button"
                                                class="ba-btn ba-btn--outline ba-btn--xs"
                                                aria-label={`ステッカー ${st.label} を追加`}
                                                onClick={() => addStickerLayer(st.id)}
                                            >
                                                {st.label}
                                            </button>
                                        )}
                                    </For>
                                    <label class="ba-flex ba-items-center ba-gap-1 ba-text-xs" style={{ "margin-left": "0.5rem" }}>
                                        <span>サイズ {selectedStickerLayer()?.size ?? stickerSize()}px</span>
                                        <input
                                            type="range"
                                            min="24"
                                            max="160"
                                            value={selectedStickerLayer()?.size ?? stickerSize()}
                                            aria-label="ステッカーサイズ"
                                            onInput={(e) => {
                                                const size = clampNumber(Number(e.currentTarget.value), 24, 160, 64);
                                                setStickerSize(size);
                                                const id = selectedStickerId();
                                                if (id) {
                                                    setEditorState((prev) => ({
                                                        ...prev,
                                                        stickerLayers: prev.stickerLayers.map((s) =>
                                                            s.id === id ? { ...s, size } : s,
                                                        ),
                                                    }));
                                                }
                                            }}
                                        />
                                    </label>
                                    <Show when={selectedStickerLayer()}>
                                        <button
                                            type="button"
                                            class="ba-btn ba-btn--ghost ba-btn--xs"
                                            onClick={removeSelectedSticker}
                                        >
                                            削除
                                        </button>
                                    </Show>
                                </div>
                            </div>
                        </Show>

                        <Show when={activeTool() === "lines"}>
                            <div class="ba-flex ba-flex-wrap ba-items-center ba-gap-2">
                                <h2 class="ba-sr-only">集中線設定</h2>
                                <label class="ba-flex ba-items-center ba-gap-1 ba-text-xs ba-font-bold">
                                    <input
                                        type="checkbox"
                                        checked={editorState().concentrationLines.enabled}
                                        aria-label="集中線を有効にする"
                                        onChange={(e) =>
                                            updateEditorWithHistory((prev) => ({
                                                ...prev,
                                                concentrationLines: {
                                                    ...prev.concentrationLines,
                                                    enabled: e.currentTarget.checked,
                                                },
                                            }))
                                        }
                                    />
                                    <span>集中線ON</span>
                                </label>
                                <For each={["#0f172a", "#ffffff", "#ef4444"]}>
                                    {(color) => (
                                        <button
                                            type="button"
                                            aria-label={`集中線色 ${color}`}
                                            onClick={() =>
                                                updateEditorWithHistory((prev) => ({
                                                    ...prev,
                                                    concentrationLines: {
                                                        ...prev.concentrationLines,
                                                        enabled: true,
                                                        color,
                                                    },
                                                }))
                                            }
                                            style={{
                                                width: "22px",
                                                height: "22px",
                                                "border-radius": "9999px",
                                                background: color,
                                                border:
                                                    editorState().concentrationLines.color === color
                                                        ? "3px solid var(--ba-primary)"
                                                        : "1px solid var(--ba-border)",
                                            }}
                                        />
                                    )}
                                </For>
                                <label class="ba-flex ba-items-center ba-gap-1 ba-text-xs">
                                    <span>本数 {editorState().concentrationLines.density}</span>
                                    <input
                                        type="range"
                                        min="16"
                                        max="72"
                                        value={editorState().concentrationLines.density}
                                        aria-label="集中線の本数"
                                        onInput={(e) => {
                                            const density = clampNumber(Number(e.currentTarget.value), 16, 72, 36);
                                            setEditorState((prev) => ({
                                                ...prev,
                                                concentrationLines: { ...prev.concentrationLines, density },
                                            }));
                                        }}
                                    />
                                </label>
                                <label class="ba-flex ba-items-center ba-gap-1 ba-text-xs">
                                    <span>余白半径 {editorState().concentrationLines.innerRadius}%</span>
                                    <input
                                        type="range"
                                        min="20"
                                        max="75"
                                        value={editorState().concentrationLines.innerRadius}
                                        aria-label="集中線の余白半径"
                                        onInput={(e) => {
                                            const innerRadius = clampNumber(Number(e.currentTarget.value), 20, 75, 42);
                                            setEditorState((prev) => ({
                                                ...prev,
                                                concentrationLines: { ...prev.concentrationLines, innerRadius },
                                            }));
                                        }}
                                    />
                                </label>
                            </div>
                        </Show>

                        <Show when={activeTool() === "watermark"}>
                            <div class="ba-flex ba-flex-wrap ba-items-center ba-gap-2">
                                <h2 class="ba-sr-only">透かし設定</h2>
                                <label class="ba-flex ba-items-center ba-gap-1 ba-text-xs ba-font-bold">
                                    <input
                                        type="checkbox"
                                        checked={editorState().watermark.enabled}
                                        aria-label="透かしを有効にする"
                                        onChange={(e) =>
                                            updateEditorWithHistory((prev) => ({
                                                ...prev,
                                                watermark: { ...prev.watermark, enabled: e.currentTarget.checked },
                                            }))
                                        }
                                    />
                                    <span>有効</span>
                                </label>
                                <input
                                    type="text"
                                    class="ba-input ba-input--sm"
                                    style={{ "max-width": "12rem" }}
                                    value={editorState().watermark.text}
                                    aria-label="透かしテキスト"
                                    onInput={(e) =>
                                        setEditorState((prev) => ({
                                            ...prev,
                                            watermark: { ...prev.watermark, text: e.currentTarget.value },
                                        }))
                                    }
                                />
                                <select
                                    class="ba-select ba-select--sm"
                                    value={editorState().watermark.pattern}
                                    aria-label="透かしパターン"
                                    onChange={(e) =>
                                        updateEditorWithHistory((prev) => ({
                                            ...prev,
                                            watermark: {
                                                ...prev.watermark,
                                                pattern: e.currentTarget.value as WatermarkPattern,
                                            },
                                        }))
                                    }
                                >
                                    <option value="diagonal">斜め</option>
                                    <option value="grid">グリッド</option>
                                    <option value="center">中央大</option>
                                </select>
                                <label class="ba-flex ba-items-center ba-gap-1 ba-text-xs">
                                    <span>不透明度 {Math.round(editorState().watermark.opacity * 100)}%</span>
                                    <input
                                        type="range"
                                        min="5"
                                        max="80"
                                        value={Math.round(editorState().watermark.opacity * 100)}
                                        aria-label="透かし不透明度"
                                        onInput={(e) => {
                                            const opacity = clampNumber(Number(e.currentTarget.value), 5, 80, 28) / 100;
                                            setEditorState((prev) => ({
                                                ...prev,
                                                watermark: { ...prev.watermark, opacity },
                                            }));
                                        }}
                                    />
                                </label>
                                <label class="ba-flex ba-items-center ba-gap-1 ba-text-xs">
                                    <span>{editorState().watermark.size}px</span>
                                    <input
                                        type="range"
                                        min="16"
                                        max="80"
                                        value={editorState().watermark.size}
                                        aria-label="透かしサイズ"
                                        onInput={(e) => {
                                            const size = clampNumber(Number(e.currentTarget.value), 16, 80, 28);
                                            setEditorState((prev) => ({
                                                ...prev,
                                                watermark: { ...prev.watermark, size },
                                            }));
                                        }}
                                    />
                                </label>
                            </div>
                        </Show>

                        <Show when={activeTool() === "signature"}>
                            <div class="ba-flex ba-flex-wrap ba-items-center ba-gap-2">
                                <h2 class="ba-sr-only">署名設定</h2>
                                <label class="ba-flex ba-items-center ba-gap-1 ba-text-xs ba-font-bold">
                                    <input
                                        type="checkbox"
                                        checked={editorState().signature.enabled}
                                        aria-label="署名を有効にする"
                                        onChange={(e) =>
                                            updateEditorWithHistory((prev) => ({
                                                ...prev,
                                                signature: { ...prev.signature, enabled: e.currentTarget.checked },
                                            }))
                                        }
                                    />
                                    <span>有効</span>
                                </label>
                                <input
                                    type="text"
                                    class="ba-input ba-input--sm"
                                    style={{ "max-width": "12rem" }}
                                    placeholder="© Your Name"
                                    value={editorState().signature.text}
                                    aria-label="署名テキスト"
                                    onInput={(e) =>
                                        setEditorState((prev) => ({
                                            ...prev,
                                            signature: { ...prev.signature, text: e.currentTarget.value },
                                        }))
                                    }
                                />
                                <select
                                    class="ba-select ba-select--sm"
                                    value={editorState().signature.position}
                                    aria-label="署名の配置位置"
                                    onChange={(e) =>
                                        updateEditorWithHistory((prev) => ({
                                            ...prev,
                                            signature: {
                                                ...prev.signature,
                                                position: e.currentTarget.value as SignaturePosition,
                                            },
                                        }))
                                    }
                                >
                                    <For each={SIGNATURE_POSITIONS}>
                                        {(pos) => <option value={pos.id}>{pos.label}</option>}
                                    </For>
                                </select>
                                <label class="ba-flex ba-items-center ba-gap-1 ba-text-xs">
                                    <span>不透明度 {Math.round(editorState().signature.opacity * 100)}%</span>
                                    <input
                                        type="range"
                                        min="10"
                                        max="100"
                                        value={Math.round(editorState().signature.opacity * 100)}
                                        aria-label="署名不透明度"
                                        onInput={(e) => {
                                            const opacity = clampNumber(Number(e.currentTarget.value), 10, 100, 85) / 100;
                                            setEditorState((prev) => ({
                                                ...prev,
                                                signature: { ...prev.signature, opacity },
                                            }));
                                        }}
                                    />
                                </label>
                                <label class="ba-flex ba-items-center ba-gap-1 ba-text-xs">
                                    <span>{editorState().signature.size}px</span>
                                    <input
                                        type="range"
                                        min="14"
                                        max="64"
                                        value={editorState().signature.size}
                                        aria-label="署名サイズ"
                                        onInput={(e) => {
                                            const size = clampNumber(Number(e.currentTarget.value), 14, 64, 24);
                                            setEditorState((prev) => ({
                                                ...prev,
                                                signature: { ...prev.signature, size },
                                            }));
                                        }}
                                    />
                                </label>
                            </div>
                        </Show>

                        <Show when={activeTool() === "sns-split"}>
                            <div class="ba-stack-2">
                                <h2 class="ba-sr-only">SNS分割投稿設定</h2>
                                <div class="ba-flex ba-flex-wrap ba-items-center ba-justify-between ba-gap-2">
                                    <div class="ba-flex ba-flex-wrap ba-items-center ba-gap-1">
                                        <For each={SNS_SPLIT_PRESETS}>
                                            {(preset) => (
                                                <button
                                                    type="button"
                                                    class={`ba-btn ba-btn--sm ${snsSplitPreset() === preset.id ? "ba-btn--primary" : "ba-btn--outline"}`}
                                                    onClick={() => {
                                                        setSnsSplitPreset(preset.id);
                                                        revokeSplitSlices();
                                                    }}
                                                >
                                                    {preset.label}
                                                </button>
                                            )}
                                        </For>
                                    </div>
                                    <Show when={snsSplitPreset() !== "none"}>
                                        <div class="ba-flex ba-flex-wrap ba-items-center ba-gap-2">
                                            <Show
                                                when={!isMizunaEmbed()}
                                                fallback={
                                                    <button
                                                        type="button"
                                                        class="ba-btn ba-btn--primary ba-btn--sm"
                                                        onClick={() => void handleGenerateSnsSplit(false)}
                                                    >
                                                        分割画像を作成
                                                    </button>
                                                }
                                            >
                                                <button
                                                    type="button"
                                                    class="ba-btn ba-btn--primary ba-btn--sm"
                                                    onClick={() => void handleGenerateSnsSplit(true)}
                                                >
                                                    ZIPで一括保存
                                                </button>
                                                <button
                                                    type="button"
                                                    class="ba-btn ba-btn--outline ba-btn--sm"
                                                    onClick={() => void handleGenerateSnsSplit(false)}
                                                >
                                                    個別保存用に作成
                                                </button>
                                            </Show>
                                        </div>
                                    </Show>
                                </div>
                                <Show when={splitSlices().length > 0}>
                                    <div class="ba-flex ba-items-center ba-gap-2 ba-scroll-x" style={{ "padding-top": "0.25rem" }}>
                                        <For each={splitSlices()}>
                                            {(slice, idx) => (
                                                <div
                                                    class="ba-flex ba-flex-col ba-items-center ba-gap-1 ba-shrink-0"
                                                    style={{
                                                        padding: "0.35rem",
                                                        border: "1px solid var(--ba-border)",
                                                        "border-radius": "0.5rem",
                                                        background: "var(--ba-surface-2)",
                                                    }}
                                                >
                                                    <img
                                                        src={slice.previewUrl}
                                                        alt={`分割画像 ${idx() + 1}`}
                                                        style={{ width: "64px", height: "64px", "object-fit": "cover", "border-radius": "0.25rem" }}
                                                    />
                                                    <Show
                                                        when={!isMizunaEmbed()}
                                                        fallback={
                                                            <button
                                                                type="button"
                                                                class="ba-btn ba-btn--primary ba-btn--xs"
                                                                onClick={() => {
                                                                    const sent = sendMizunaImageResult(slice.blob, slice.fileName);
                                                                    setStatusMessage(
                                                                        sent
                                                                            ? `Part ${idx() + 1} を Mizuna に反映しました。`
                                                                            : "Mizuna 側のウィンドウが見つかりません。",
                                                                    );
                                                                }}
                                                            >
                                                                Part {idx() + 1} を反映
                                                            </button>
                                                        }
                                                    >
                                                        <button
                                                            type="button"
                                                            class="ba-btn ba-btn--secondary ba-btn--xs"
                                                            onClick={() => triggerSafeBlobDownload(slice.blob, slice.fileName)}
                                                        >
                                                            Part {idx() + 1} 保存
                                                        </button>
                                                    </Show>
                                                </div>
                                            )}
                                        </For>
                                    </div>
                                </Show>
                            </div>
                        </Show>

                        <Show when={activeTool() === "exif"}>
                            <div class="ba-stack-2">
                                <div class="ba-flex ba-flex-wrap ba-items-center ba-justify-between ba-gap-2">
                                    <h2 class="ba-text-xs ba-font-bold ba-text-muted" style={{ margin: 0 }}>
                                        EXIF・位置情報 (GPS) 確認 & 選択削除
                                    </h2>
                                    <div class="ba-flex ba-items-center ba-gap-1">
                                        <button
                                            type="button"
                                            class="ba-btn ba-btn-xs ba-btn-outline"
                                            onClick={() =>
                                                setExifRemovalSelection({
                                                    gps: true,
                                                    dateTime: true,
                                                    camera: true,
                                                    other: true,
                                                })
                                            }
                                        >
                                            すべて削除
                                        </button>
                                        <button
                                            type="button"
                                            class="ba-btn ba-btn-xs ba-btn-outline"
                                            onClick={() =>
                                                setExifRemovalSelection({
                                                    gps: false,
                                                    dateTime: false,
                                                    camera: false,
                                                    other: false,
                                                })
                                            }
                                        >
                                            すべて残す
                                        </button>
                                    </div>
                                </div>
                                <div class="ba-flex ba-flex-wrap ba-items-center ba-gap-3 ba-text-xs">
                                    <span>撮影機材: <strong>{exifInfo()?.camera ?? "なし"}</strong></span>
                                    <span>撮影日時: <strong>{exifInfo()?.dateTime ?? "なし"}</strong></span>
                                    <span>GPS: <strong>{exifInfo()?.gpsSummary ?? "位置情報なし"}</strong></span>
                                    <span>EXIFタグ数: <strong>{exifInfo()?.tagCount ?? 0}</strong></span>
                                </div>
                                <div class="ba-flex ba-flex-wrap ba-items-center ba-gap-3 ba-text-xs">
                                    <label class="ba-flex ba-items-center ba-gap-1.5 ba-cursor-pointer">
                                        <input
                                            type="checkbox"
                                            class="ba-checkbox ba-checkbox-xs"
                                            checked={exifRemovalSelection().gps}
                                            onChange={(e) =>
                                                setExifRemovalSelection((prev) => ({
                                                    ...prev,
                                                    gps: e.currentTarget.checked,
                                                }))
                                            }
                                        />
                                        <span>GPS 位置情報を削除 ({exifInfo()?.categoryCounts?.gps ?? 0})</span>
                                    </label>
                                    <label class="ba-flex ba-items-center ba-gap-1.5 ba-cursor-pointer">
                                        <input
                                            type="checkbox"
                                            class="ba-checkbox ba-checkbox-xs"
                                            checked={exifRemovalSelection().dateTime}
                                            onChange={(e) =>
                                                setExifRemovalSelection((prev) => ({
                                                    ...prev,
                                                    dateTime: e.currentTarget.checked,
                                                }))
                                            }
                                        />
                                        <span>撮影日時を削除 ({exifInfo()?.categoryCounts?.dateTime ?? 0})</span>
                                    </label>
                                    <label class="ba-flex ba-items-center ba-gap-1.5 ba-cursor-pointer">
                                        <input
                                            type="checkbox"
                                            class="ba-checkbox ba-checkbox-xs"
                                            checked={exifRemovalSelection().camera}
                                            onChange={(e) =>
                                                setExifRemovalSelection((prev) => ({
                                                    ...prev,
                                                    camera: e.currentTarget.checked,
                                                }))
                                            }
                                        />
                                        <span>カメラ・レンズ・撮影設定を削除 ({exifInfo()?.categoryCounts?.camera ?? 0})</span>
                                    </label>
                                    <label class="ba-flex ba-items-center ba-gap-1.5 ba-cursor-pointer">
                                        <input
                                            type="checkbox"
                                            class="ba-checkbox ba-checkbox-xs"
                                            checked={exifRemovalSelection().other}
                                            onChange={(e) =>
                                                setExifRemovalSelection((prev) => ({
                                                    ...prev,
                                                    other: e.currentTarget.checked,
                                                }))
                                            }
                                        />
                                        <span>その他・サムネイルを削除 ({exifInfo()?.categoryCounts?.other ?? 0})</span>
                                    </label>
                                </div>
                                <p class="ba-text-xs ba-text-muted" style={{ margin: 0 }}>
                                    {exifRemovalSelection().gps &&
                                    exifRemovalSelection().dateTime &&
                                    exifRemovalSelection().camera &&
                                    exifRemovalSelection().other
                                        ? "※ 書き出し時にすべての EXIF・GPS 位置情報が削除されます。"
                                        : exportFormat() === "image/jpeg"
                                          ? "※ チェックを外した項目のみ保持し、チェックした項目を削除して JPEG 書き出しします。"
                                          : "※ 選択した EXIF の保持は JPEG 書き出し時のみ有効です（PNG / WebP ではすべて削除されます）。"}
                                </p>
                            </div>
                        </Show>
                    </section>

                    {/* 3. 最下部：他ツール共通のスマホ下固定ドック */}
                    <div
                        aria-label="画像編集ツールバー"
                        class="ba-exif-dock"
                        role="tablist"
                    >
                        <div class="ba-exif-dock-inner ba-scroll-x">
                            <For each={TOOL_TABS}>
                                {(tab) => {
                                    const isSelected = () => activeTool() === tab.id;
                                    return (
                                        <button
                                            type="button"
                                            role="tab"
                                            aria-selected={isSelected() ? "true" : "false"}
                                            class={`ba-exif-dock-btn ${isSelected() ? "is-active" : ""}`}
                                            style={{ "min-width": "4.25rem", flex: "0 0 auto" }}
                                            onClick={() => setActiveTool(tab.id)}
                                        >
                                            <EditorTabIcon id={tab.id} />
                                            <span class="ba-truncate">{tab.label}</span>
                                        </button>
                                    );
                                }}
                            </For>
                        </div>
                    </div>
                    <div class="ba-exif-dock-spacer" aria-hidden="true" />
                </div>
            </Show>

            <AdSense />
        </div>
    );
}
