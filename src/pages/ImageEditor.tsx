import { For, Show, createEffect, createMemo, createSignal, onSettled } from "solid-js";
import AdSense from "../components/AdSense";
import BudouX from "../components/BudouX";
import { usePageI18n } from "../i18n/index";
import { playPageEntrance } from "../utils/animations";
import {
    detectMizunaQueryParam,
    getMizunaIncomingImage,
    registerMizunaExporter,
    useMizunaMode,
    type MizunaEditorPresets,
} from "../utils/mizunaBridge";
import {
    applyAspectRatioToCrop,
    clampCropRect,
    clampNumber,
    createInitialEditorState,
    DEFAULT_COLOR_ADJUSTMENTS,
    DEFAULT_CROP_RECT,
    getTransformedDimensions,
    renderEditedCanvas,
    type CropAspectPreset,
    type CropRect,
    type EditorToolTab,
    type ImageEditorState,
    type MosaicRegion,
    type MosaicStroke,
    type PenStroke,
    type SignaturePosition,
    type TextLayer,
    type TextLayerStyle,
    type WatermarkPattern,
} from "../utils/imageEditor";

const TOOL_TABS: Array<{ id: EditorToolTab; label: string }> = [
    { id: "crop", label: "切り抜き" },
    { id: "transform", label: "回転・反転" },
    { id: "adjust", label: "色調補正" },
    { id: "mosaic", label: "モザイク" },
    { id: "pen", label: "ペン" },
    { id: "text", label: "文字入れ" },
    { id: "watermark", label: "透かし" },
    { id: "signature", label: "署名" },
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
                    <path d="m6.34 17.66-1.41 1.41" />
                    <path d="m19.07 4.93-1.41 1.41" />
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
        case "pen":
            return (
                <svg {...common}>
                    <path d="M12 19l7-7 3 3-7 7-3-3z" />
                    <path d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z" />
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
    }
}

const PEN_PALETTE = [
    "#ffffff",
    "#000000",
    "#94a3b8",
    "#ef4444",
    "#f97316",
    "#f59e0b",
    "#eab308",
    "#10b981",
    "#06b6d4",
    "#3b82f6",
    "#8b5cf6",
    "#ec4899",
];

const TEXT_STYLES: Array<{ id: TextLayerStyle; label: string }> = [
    { id: "fill-stroke", label: "縁取り" },
    { id: "badge", label: "背景帯" },
    { id: "fill", label: "単色" },
];

const CROP_ASPECTS: Array<{ id: CropAspectPreset; label: string }> = [
    { id: "free", label: "自由" },
    { id: "1:1", label: "1:1" },
    { id: "4:3", label: "4:3" },
    { id: "16:9", label: "16:9" },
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
    | { kind: "mosaic-pen-draw"; strokeId: string }
    | { kind: "pen-draw"; strokeId: string }
    | { kind: "text-move"; layerId: string; offsetX: number; offsetY: number };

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
    const [sourceFileName, setSourceFileName] = createSignal("edited-image.png");
    const [editorState, setEditorState] = createSignal<ImageEditorState>(createInitialEditorState());
    const [activeTool, setActiveTool] = createSignal<EditorToolTab>("crop");
    const [statusMessage, setStatusMessage] = createSignal("");
    const [exportFormat, setExportFormat] = createSignal<"image/png" | "image/jpeg" | "image/webp">("image/png");
    const [exportQuality, setExportQuality] = createSignal(92);

    const [mosaicTool, setMosaicTool] = createSignal<"rect" | "pen">("rect");
    const [mosaicMode, setMosaicMode] = createSignal<"pixelate" | "blur">("pixelate");
    const [mosaicStrength, setMosaicStrength] = createSignal(16);
    const [mosaicBrushSize, setMosaicBrushSize] = createSignal(28);
    const [penColor, setPenColor] = createSignal("#ef4444");
    const [penSize, setPenSize] = createSignal(10);
    const [penMode, setPenMode] = createSignal<"pen" | "highlighter" | "eraser">("pen");
    const penEraser = () => penMode() === "eraser";
    const [newTextInput, setNewTextInput] = createSignal("Sample Text");
    const [selectedTextId, setSelectedTextId] = createSignal<string | null>(null);
    const [dragState, setDragState] = createSignal<DragInteraction | null>(null);

    const transformedDims = createMemo(() => {
        const img = sourceImage();
        if (!img) return { width: 800, height: 600 };
        return getTransformedDimensions(
            img.naturalWidth || img.width || 800,
            img.naturalHeight || img.height || 600,
            editorState().rotation,
        );
    });

    const selectedTextLayer = createMemo(() => {
        const id = selectedTextId();
        if (!id) return null;
        return editorState().textLayers.find((l) => l.id === id) ?? null;
    });

    const revokeActiveUrl = () => {
        if (activeObjectUrl && activeObjectUrl.startsWith("blob:")) {
            URL.revokeObjectURL(activeObjectUrl);
        }
        activeObjectUrl = null;
    };

    const loadImageFile = (file: File, presets?: MizunaEditorPresets) => {
        if (!file.type.startsWith("image/") && !/\.(png|jpe?g|webp|gif|bmp|avif)$/i.test(file.name)) {
            setStatusMessage("画像ファイルを選択してください。");
            return;
        }
        revokeActiveUrl();
        const url = URL.createObjectURL(file);
        if (!url.startsWith("blob:")) return;
        activeObjectUrl = url;

        const img = new Image();
        img.onload = () => {
            setSourceImage(img);
            setSourceFileName(file.name || "edited-image.png");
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
            setSelectedTextId(null);
            setStatusMessage("");
        };
        img.onerror = () => {
            setStatusMessage("画像の読み込みに失敗しました。");
        };
        img.src = url;
    };

    const redrawPreview = () => {
        const img = sourceImage();
        const canvas = previewCanvasRef;
        if (!img || !canvas) return;
        const applyCrop = activeTool() !== "crop";
        renderEditedCanvas(img, editorState(), { applyCrop, targetCanvas: canvas });
    };

    createEffect(
        () => ({
            img: sourceImage(),
            state: editorState(),
            tool: activeTool(),
        }),
        () => {
            redrawPreview();
        },
    );

    createEffect(
        () => getMizunaIncomingImage(),
        (incoming) => {
            if (incoming) {
                loadImageFile(incoming.file, incoming.presets);
            }
        },
    );

    const exportEditedBlob = async (): Promise<{ blob: Blob; fileName: string } | null> => {
        const img = sourceImage();
        if (!img) return null;
        const outCanvas = renderEditedCanvas(img, editorState(), { applyCrop: true });
        const mime = exportFormat();
        const quality = clampNumber(exportQuality(), 10, 100, 92) / 100;
        const blob = await new Promise<Blob | null>((resolve) => {
            outCanvas.toBlob((b) => resolve(b), mime, mime === "image/png" ? undefined : quality);
        });
        if (!blob) return null;
        const ext = mime === "image/jpeg" ? "jpg" : mime === "image/webp" ? "webp" : "png";
        const baseName = sourceFileName().replace(/\.[^.]+$/, "") || "edited-image";
        return { blob, fileName: `${baseName}_edited.${ext}` };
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
        };
    });

    const handleDownload = async () => {
        const result = await exportEditedBlob();
        if (!result) {
            setStatusMessage("先に画像を読み込んでください。");
            return;
        }
        triggerSafeBlobDownload(result.blob, result.fileName);
        setStatusMessage(`「${result.fileName}」をダウンロードしました。`);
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
            const strokeId = `stroke-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
            const mode = penMode();
            const newStroke: PenStroke = {
                id: strokeId,
                color: penColor(),
                size: mode === "highlighter" ? Math.max(16, penSize() * 2) : penSize(),
                isEraser: mode === "eraser",
                mode,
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

        if (tool === "mosaic") {
            if (mosaicTool() === "pen") {
                const strokeId = `mstroke-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
                const newStroke: MosaicStroke = {
                    id: strokeId,
                    mode: mosaicMode(),
                    strength: mosaicStrength(),
                    size: mosaicBrushSize(),
                    points: [pos],
                };
                setEditorState((prev) => ({
                    ...prev,
                    mosaicStrokes: [...prev.mosaicStrokes, newStroke],
                }));
                setDragState({ kind: "mosaic-pen-draw", strokeId });
                (e.currentTarget as HTMLElement)?.setPointerCapture?.(e.pointerId);
                return;
            }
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

        if (tool === "text") {
            const hit = [...editorState().textLayers].reverse().find(
                (l) => Math.abs(l.x - pos.x) < 0.14 && Math.abs(l.y - pos.y) < 0.08,
            );
            if (hit) {
                setSelectedTextId(hit.id);
                setDragState({
                    kind: "text-move",
                    layerId: hit.id,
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

        if (drag.kind === "mosaic-pen-draw") {
            setEditorState((prev) => ({
                ...prev,
                mosaicStrokes: prev.mosaicStrokes.map((s) =>
                    s.id === drag.strokeId ? { ...s, points: [...s.points, pos] } : s,
                ),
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
            const c = drag.startCrop;
            let left = c.x;
            let top = c.y;
            let right = c.x + c.width;
            let bottom = c.y + c.height;
            const dx = pos.x - drag.startX;
            const dy = pos.y - drag.startY;

            if (drag.corner === "nw" || drag.corner === "sw") {
                left = clampNumber(c.x + dx, 0, right - 0.08, c.x);
            }
            if (drag.corner === "ne" || drag.corner === "se") {
                right = clampNumber(c.x + c.width + dx, left + 0.08, 1, c.x + c.width);
            }
            if (drag.corner === "nw" || drag.corner === "ne") {
                top = clampNumber(c.y + dy, 0, bottom - 0.08, c.y);
            }
            if (drag.corner === "sw" || drag.corner === "se") {
                bottom = clampNumber(c.y + c.height + dy, top + 0.08, 1, c.y + c.height);
            }

            const rawRect: CropRect = {
                x: left,
                y: top,
                width: right - left,
                height: bottom - top,
            };
            const dims = transformedDims();
            const nextCrop =
                editorState().cropAspect === "free"
                    ? clampCropRect(rawRect)
                    : applyAspectRatioToCrop(rawRect, editorState().cropAspect, dims.width, dims.height);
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
                setEditorState((prev) => ({
                    ...prev,
                    mosaicRegions: [...prev.mosaicRegions, region],
                }));
            }
        }
        setDragState(null);
    };

    const startCropDrag = (e: PointerEvent, mode: "move" | "nw" | "ne" | "sw" | "se") => {
        e.stopPropagation();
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
        setEditorState((prev) => ({
            ...prev,
            cropAspect: aspect,
            crop: applyAspectRatioToCrop(prev.crop, aspect, dims.width, dims.height),
        }));
    };

    const rotateBy = (delta: 90 | -90) => {
        setEditorState((prev) => {
            const nextRot = (((prev.rotation + delta) % 360) + 360) % 360 as 0 | 90 | 180 | 270;
            return { ...prev, rotation: nextRot };
        });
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
        };
        setEditorState((prev) => ({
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
        setEditorState((prev) => ({
            ...prev,
            textLayers: prev.textLayers.filter((l) => l.id !== id),
        }));
        setSelectedTextId(null);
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
            {/* 埋め込み時はA11y用のsr-only見出しのみ保持し、通常時はページヘッダーを表示 */}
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

            {/* ファイル選択・リセット・書き出しアクションバー */}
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
                            onClick={() => {
                                setEditorState(createInitialEditorState());
                                setSelectedTextId(null);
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
                                切り抜き・回転反転・色調補正・モザイク・ペン・文字・透かし・署名をすべてブラウザ内で処理します。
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
                    {/* 1. 中央ステージ領域（落ち着いたニュートラルサーフェス） */}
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
                            <Show when={activeTool() === "crop"}>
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
                                        setEditorState((prev) => ({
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
                                    onClick={() => setEditorState((prev) => ({ ...prev, flipX: !prev.flipX }))}
                                >
                                    左右反転
                                </button>
                            </div>
                        </Show>

                        <Show when={activeTool() === "adjust"}>
                            <div class="ba-stack-2">
                                <div class="ba-flex ba-items-center ba-justify-between">
                                    <h2 class="ba-text-xs ba-font-bold ba-text-muted" style={{ margin: 0 }}>色調補正</h2>
                                    <button
                                        type="button"
                                        class="ba-btn ba-btn--ghost ba-btn--xs"
                                        onClick={() =>
                                            setEditorState((prev) => ({
                                                ...prev,
                                                adjustments: { ...DEFAULT_COLOR_ADJUSTMENTS },
                                            }))
                                        }
                                    >
                                        リセット
                                    </button>
                                </div>
                                <div class="ba-grid-3" style={{ gap: "0.5rem" }}>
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
                                </div>
                            </div>
                        </Show>

                        <Show when={activeTool() === "mosaic"}>
                            <div class="ba-flex ba-flex-wrap ba-items-center ba-gap-2">
                                <h2 class="ba-sr-only">モザイク設定</h2>
                                <button
                                    type="button"
                                    class={`ba-btn ba-btn--sm ${mosaicTool() === "rect" ? "ba-btn--primary" : "ba-btn--outline"}`}
                                    onClick={() => setMosaicTool("rect")}
                                >
                                    矩形
                                </button>
                                <button
                                    type="button"
                                    class={`ba-btn ba-btn--sm ${mosaicTool() === "pen" ? "ba-btn--primary" : "ba-btn--outline"}`}
                                    onClick={() => setMosaicTool("pen")}
                                >
                                    ペン
                                </button>
                                <button
                                    type="button"
                                    class={`ba-btn ba-btn--sm ${mosaicMode() === "pixelate" ? "ba-btn--primary" : "ba-btn--outline"}`}
                                    onClick={() => setMosaicMode("pixelate")}
                                >
                                    ブロック
                                </button>
                                <button
                                    type="button"
                                    class={`ba-btn ba-btn--sm ${mosaicMode() === "blur" ? "ba-btn--primary" : "ba-btn--outline"}`}
                                    onClick={() => setMosaicMode("blur")}
                                >
                                    すりガラス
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
                                <Show when={mosaicTool() === "pen"}>
                                    <label class="ba-flex ba-items-center ba-gap-2 ba-text-xs">
                                        <span>太さ: {mosaicBrushSize()}px</span>
                                        <input
                                            type="range"
                                            min="8"
                                            max="80"
                                            value={mosaicBrushSize()}
                                            aria-label="モザイクペンの太さ"
                                            onInput={(e) =>
                                                setMosaicBrushSize(clampNumber(Number(e.currentTarget.value), 8, 80, 28))
                                            }
                                        />
                                    </label>
                                </Show>
                                <Show
                                    when={
                                        mosaicTool() === "pen"
                                            ? editorState().mosaicStrokes.length > 0
                                            : editorState().mosaicRegions.length > 0
                                    }
                                >
                                    <button
                                        type="button"
                                        class="ba-btn ba-btn--ghost ba-btn--sm"
                                        onClick={() =>
                                            setEditorState((prev) =>
                                                mosaicTool() === "pen"
                                                    ? { ...prev, mosaicStrokes: prev.mosaicStrokes.slice(0, -1) }
                                                    : { ...prev, mosaicRegions: prev.mosaicRegions.slice(0, -1) },
                                            )
                                        }
                                    >
                                        1つ戻す
                                    </button>
                                    <button
                                        type="button"
                                        class="ba-btn ba-btn--ghost ba-btn--sm"
                                        onClick={() =>
                                            setEditorState((prev) =>
                                                mosaicTool() === "pen"
                                                    ? { ...prev, mosaicStrokes: [] }
                                                    : { ...prev, mosaicRegions: [] },
                                            )
                                        }
                                    >
                                        全消去
                                    </button>
                                </Show>
                            </div>
                        </Show>

                        <Show when={activeTool() === "pen"}>
                            <div class="ba-flex ba-flex-wrap ba-items-center ba-gap-2">
                                <h2 class="ba-sr-only">ペン設定</h2>
                                <button
                                    type="button"
                                    class={`ba-btn ba-btn--sm ${penMode() === "pen" ? "ba-btn--primary" : "ba-btn--outline"}`}
                                    onClick={() => setPenMode("pen")}
                                >
                                    ペン
                                </button>
                                <button
                                    type="button"
                                    class={`ba-btn ba-btn--sm ${penMode() === "highlighter" ? "ba-btn--primary" : "ba-btn--outline"}`}
                                    onClick={() => setPenMode("highlighter")}
                                >
                                    マーカー
                                </button>
                                <button
                                    type="button"
                                    class={`ba-btn ba-btn--sm ${penMode() === "eraser" ? "ba-btn--primary" : "ba-btn--outline"}`}
                                    onClick={() => setPenMode("eraser")}
                                >
                                    消しゴム
                                </button>
                                <Show when={penMode() !== "eraser"}>
                                    <For each={PEN_PALETTE}>
                                        {(color) => (
                                            <button
                                                type="button"
                                                aria-label={`ペン色 ${color}`}
                                                onClick={() => setPenColor(color)}
                                                style={{
                                                    width: "22px",
                                                    height: "22px",
                                                    "border-radius": "9999px",
                                                    background: color,
                                                    border:
                                                        penColor() === color
                                                            ? "3px solid var(--ba-primary)"
                                                            : "1px solid var(--ba-border)",
                                                }}
                                            />
                                        )}
                                    </For>
                                    <input
                                        type="color"
                                        value={penColor()}
                                        aria-label="カスタムペン色"
                                        onInput={(e) => setPenColor(e.currentTarget.value)}
                                    />
                                </Show>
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
                                        setEditorState((prev) => ({
                                            ...prev,
                                            penStrokes: prev.penStrokes.slice(0, -1),
                                        }))
                                    }
                                >
                                    1手戻す
                                </button>
                                <button
                                    type="button"
                                    class="ba-btn ba-btn--ghost ba-btn--sm"
                                    disabled={editorState().penStrokes.length === 0}
                                    onClick={() =>
                                        setEditorState((prev) => ({
                                            ...prev,
                                            penStrokes: [],
                                        }))
                                    }
                                >
                                    全消去
                                </button>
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
                                    <button type="button" class="ba-btn ba-btn--primary ba-btn--sm" onClick={addTextLayer}>
                                        テキスト追加
                                    </button>
                                    <Show when={selectedTextLayer()}>
                                        {(layer) => (
                                            <>
                                                <input
                                                    type="text"
                                                    class="ba-input ba-input--sm"
                                                    style={{ "max-width": "11rem" }}
                                                    value={layer().text}
                                                    aria-label="選択テキストの編集"
                                                    onInput={(e) => updateSelectedText({ text: e.currentTarget.value })}
                                                />
                                                <For each={TEXT_STYLES}>
                                                    {(st) => (
                                                        <button
                                                            type="button"
                                                            class={`ba-btn ba-btn--xs ${(layer().style ?? "fill-stroke") === st.id ? "ba-btn--primary" : "ba-btn--outline"}`}
                                                            onClick={() => updateSelectedText({ style: st.id })}
                                                        >
                                                            {st.label}
                                                        </button>
                                                    )}
                                                </For>
                                                <For each={PEN_PALETTE}>
                                                    {(color) => (
                                                        <button
                                                            type="button"
                                                            aria-label={`文字色 ${color}`}
                                                            onClick={() => updateSelectedText({ color })}
                                                            style={{
                                                                width: "20px",
                                                                height: "20px",
                                                                "border-radius": "9999px",
                                                                background: color,
                                                                border:
                                                                    layer().color === color
                                                                        ? "3px solid var(--ba-primary)"
                                                                        : "1px solid var(--ba-border)",
                                                            }}
                                                        />
                                                    )}
                                                </For>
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

                        <Show when={activeTool() === "watermark"}>
                            <div class="ba-flex ba-flex-wrap ba-items-center ba-gap-2">
                                <h2 class="ba-sr-only">透かし設定</h2>
                                <label class="ba-flex ba-items-center ba-gap-1 ba-text-xs ba-font-bold">
                                    <input
                                        type="checkbox"
                                        checked={editorState().watermark.enabled}
                                        aria-label="透かしを有効にする"
                                        onChange={(e) =>
                                            setEditorState((prev) => ({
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
                                        setEditorState((prev) => ({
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
                                            setEditorState((prev) => ({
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
                                        setEditorState((prev) => ({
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
                    </section>

                    {/* 3. 最下部：他ツール共通のスマホ下固定ドック（PCでは画面内スティッキー） */}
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
