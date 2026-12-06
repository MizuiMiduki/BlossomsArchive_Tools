import piexif from "piexifjs";

export type EditorToolTab =
    | "crop"
    | "transform"
    | "adjust"
    | "mosaic"
    | "face"
    | "pen"
    | "shape"
    | "text"
    | "sticker"
    | "lines"
    | "watermark"
    | "signature"
    | "sns-split"
    | "exif";

export type CropAspectPreset =
    | "free"
    | "1:1"
    | "4:3"
    | "3:4"
    | "3:2"
    | "2:3"
    | "16:9"
    | "9:16"
    | "4:5"
    | "5:4"
    | "21:9"
    | "golden";

export type ColorFilterPreset = "none" | "film" | "cinema" | "mono" | "retro" | "vivid" | "soft";

export interface CropRect {
    x: number;
    y: number;
    width: number;
    height: number;
}

export interface ColorAdjustments {
    brightness: number; // 50..150 (default 100)
    contrast: number; // 50..150 (default 100)
    saturation: number; // 0..200 (default 100)
    filter: ColorFilterPreset;
    vignette: number; // 0..100 (default 0)
}

export interface MosaicRegion {
    id: string;
    x: number;
    y: number;
    width: number;
    height: number;
    mode: "pixelate" | "blur";
    strength: number;
}

export interface FacePrivacyRegion {
    id: string;
    x: number;
    y: number;
    width: number;
    height: number;
    style: "pixelate" | "blur" | "stamp";
    stamp: string;
    strength: number;
}

export interface PenPoint {
    x: number;
    y: number;
}

export interface PenStroke {
    id: string;
    color: string;
    size: number;
    isEraser: boolean;
    points: PenPoint[];
}

export type ShapeKind = "arrow" | "rect" | "circle" | "bubble";

export type BubbleTailEdge = "bottom" | "top" | "left" | "right";

export interface ShapeLayer {
    id: string;
    kind: ShapeKind;
    x1: number;
    y1: number;
    x2: number;
    y2: number;
    color: string;
    strokeWidth: number;
    label?: string;
    tailEdge?: BubbleTailEdge;
    tailOffset?: number;
    tailLength?: number;
}

export type TextFontPreset = "sans" | "serif" | "rounded" | "mono" | "handwriting";

export const TEXT_FONT_OPTIONS: Array<{ id: TextFontPreset; label: string; css: string }> = [
    {
        id: "sans",
        label: "ゴシック体",
        css: 'system-ui, -apple-system, BlinkMacSystemFont, "Hiragino Sans", "Yu Gothic", sans-serif',
    },
    {
        id: "serif",
        label: "明朝体",
        css: '"Hiragino Mincho ProN", "Yu Mincho", "Noto Serif JP", Georgia, serif',
    },
    {
        id: "rounded",
        label: "丸ゴシック",
        css: '"Hiragino Maru Gothic ProN", "Rounded Mplus 1c", ui-rounded, sans-serif',
    },
    {
        id: "mono",
        label: "等幅フォント",
        css: 'ui-monospace, "SFMono-Regular", Menlo, Consolas, monospace',
    },
    {
        id: "handwriting",
        label: "手書き風",
        css: '"Klee One", "Comic Sans MS", cursive, sans-serif',
    },
];

export function resolveTextFontFamily(preset?: TextFontPreset | string): string {
    const found = TEXT_FONT_OPTIONS.find((f) => f.id === preset);
    return found ? found.css : TEXT_FONT_OPTIONS[0].css;
}

export interface TextLayer {
    id: string;
    text: string;
    x: number;
    y: number;
    color: string;
    fontSize: number;
    fontFamily?: TextFontPreset;
}

export type StickerKind = "sparkle" | "heart" | "star" | "flower" | "crown" | "smile" | "cool" | "cat";

export interface StickerLayer {
    id: string;
    emoji: StickerKind;
    x: number;
    y: number;
    size: number;
}

export interface ConcentrationLinesConfig {
    enabled: boolean;
    color: string;
    density: number; // 16..72
    innerRadius: number; // 20..75 (%)
    opacity: number; // 0.1..1
}

export type WatermarkPattern = "diagonal" | "grid" | "center";

export interface WatermarkConfig {
    enabled: boolean;
    text: string;
    pattern: WatermarkPattern;
    opacity: number;
    size: number;
}

export type SignaturePosition =
    | "bottom-right"
    | "bottom-left"
    | "top-right"
    | "top-left"
    | "center";

export interface SignatureConfig {
    enabled: boolean;
    text: string;
    position: SignaturePosition;
    opacity: number;
    size: number;
}

export type SnsSplitPreset = "none" | "h2" | "h3" | "h4" | "grid2x2";

export interface ExifRemovalSelection {
    gps: boolean;
    dateTime: boolean;
    camera: boolean;
    other: boolean;
}

export const DEFAULT_EXIF_REMOVAL_SELECTION: ExifRemovalSelection = {
    gps: true,
    dateTime: true,
    camera: true,
    other: true,
};

export interface ExifCategoryCounts {
    gps: number;
    dateTime: number;
    camera: number;
    other: number;
}

export interface ExifInspectionResult {
    hasExif: boolean;
    hasGps: boolean;
    camera: string;
    dateTime: string;
    gpsSummary: string;
    tagCount: number;
    categoryCounts?: ExifCategoryCounts;
    rawExifObj?: Record<string, unknown> | null;
}

export interface ImageEditorState {
    rotation: number;
    flipX: boolean;
    crop: CropRect;
    cropAspect: CropAspectPreset;
    adjustments: ColorAdjustments;
    mosaicRegions: MosaicRegion[];
    faceRegions: FacePrivacyRegion[];
    penStrokes: PenStroke[];
    shapeLayers: ShapeLayer[];
    textLayers: TextLayer[];
    stickerLayers: StickerLayer[];
    concentrationLines: ConcentrationLinesConfig;
    watermark: WatermarkConfig;
    signature: SignatureConfig;
}

export const DEFAULT_CROP_RECT: CropRect = { x: 0, y: 0, width: 1, height: 1 };

export const DEFAULT_COLOR_ADJUSTMENTS: ColorAdjustments = {
    brightness: 100,
    contrast: 100,
    saturation: 100,
    filter: "none",
    vignette: 0,
};

export function createInitialEditorState(): ImageEditorState {
    return {
        rotation: 0,
        flipX: false,
        crop: { ...DEFAULT_CROP_RECT },
        cropAspect: "free",
        adjustments: { ...DEFAULT_COLOR_ADJUSTMENTS },
        mosaicRegions: [],
        faceRegions: [],
        penStrokes: [],
        shapeLayers: [],
        textLayers: [],
        stickerLayers: [],
        concentrationLines: {
            enabled: false,
            color: "#0f172a",
            density: 36,
            innerRadius: 42,
            opacity: 0.75,
        },
        watermark: {
            enabled: false,
            text: "© BlossomsArchive",
            pattern: "diagonal",
            opacity: 0.28,
            size: 28,
        },
        signature: {
            enabled: false,
            text: "",
            position: "bottom-right",
            opacity: 0.85,
            size: 24,
        },
    };
}

export function cloneEditorState(state: ImageEditorState): ImageEditorState {
    return {
        rotation: state.rotation,
        flipX: state.flipX,
        crop: { ...state.crop },
        cropAspect: state.cropAspect,
        adjustments: { ...state.adjustments },
        mosaicRegions: state.mosaicRegions.map((r) => ({ ...r })),
        faceRegions: state.faceRegions.map((r) => ({ ...r })),
        penStrokes: state.penStrokes.map((s) => ({ ...s, points: s.points.map((p) => ({ ...p })) })),
        shapeLayers: state.shapeLayers.map((s) => ({ ...s })),
        textLayers: state.textLayers.map((l) => ({ ...l })),
        stickerLayers: state.stickerLayers.map((s) => ({ ...s })),
        concentrationLines: { ...state.concentrationLines },
        watermark: { ...state.watermark },
        signature: { ...state.signature },
    };
}

export function clampNumber(value: number, min: number, max: number, fallback: number): number {
    if (!Number.isFinite(value)) return fallback;
    return Math.min(max, Math.max(min, value));
}

export function normalizeRotationDegrees(deg: number): number {
    if (!Number.isFinite(deg)) return 0;
    let normalized = ((deg % 360) + 360) % 360;
    if (normalized > 180) normalized -= 360;
    return Math.round(normalized * 10) / 10;
}

export function getTransformedDimensions(
    width: number,
    height: number,
    rotation: number,
): { width: number; height: number } {
    const safeW = Math.max(1, Math.round(Number.isFinite(width) ? width : 1));
    const safeH = Math.max(1, Math.round(Number.isFinite(height) ? height : 1));
    const deg = Number.isFinite(rotation) ? ((rotation % 360) + 360) % 360 : 0;
    if (deg === 0 || deg === 180) {
        return { width: safeW, height: safeH };
    }
    if (deg === 90 || deg === 270) {
        return { width: safeH, height: safeW };
    }
    const rad = (deg * Math.PI) / 180;
    const cos = Math.abs(Math.cos(rad));
    const sin = Math.abs(Math.sin(rad));
    return {
        width: Math.max(1, Math.round(safeW * cos + safeH * sin)),
        height: Math.max(1, Math.round(safeW * sin + safeH * cos)),
    };
}

export function clampCropRect(rect: CropRect, minSize = 0.05): CropRect {
    const min = clampNumber(minSize, 0.01, 0.5, 0.05);
    const width = clampNumber(rect.width, min, 1, 1);
    const height = clampNumber(rect.height, min, 1, 1);
    const x = clampNumber(rect.x, 0, 1 - width, 0);
    const y = clampNumber(rect.y, 0, 1 - height, 0);
    return { x, y, width, height };
}

const CROP_ASPECT_RATIOS: Record<Exclude<CropAspectPreset, "free">, number> = {
    "1:1": 1,
    "4:3": 4 / 3,
    "3:4": 3 / 4,
    "3:2": 3 / 2,
    "2:3": 2 / 3,
    "16:9": 16 / 9,
    "9:16": 9 / 16,
    "4:5": 4 / 5,
    "5:4": 5 / 4,
    "21:9": 21 / 9,
    golden: (1 + Math.sqrt(5)) / 2,
};

export function getAspectRatioValue(aspect: CropAspectPreset): number | null {
    if (aspect === "free") return null;
    return CROP_ASPECT_RATIOS[aspect] ?? null;
}

export function applyAspectRatioToCrop(
    rect: CropRect,
    aspect: CropAspectPreset,
    canvasWidth: number,
    canvasHeight: number,
): CropRect {
    const ratio = getAspectRatioValue(aspect);
    if (!ratio || canvasWidth <= 0 || canvasHeight <= 0) {
        return clampCropRect(rect);
    }
    const base = clampCropRect(rect);
    const centerX = base.x + base.width / 2;
    const centerY = base.y + base.height / 2;

    const targetNormRatio = ratio * (canvasHeight / canvasWidth);
    let newW = base.width;
    let newH = newW / targetNormRatio;

    if (newH > 1) {
        newH = 1;
        newW = newH * targetNormRatio;
    }
    if (newW > 1) {
        newW = 1;
        newH = newW / targetNormRatio;
    }

    return clampCropRect({
        x: centerX - newW / 2,
        y: centerY - newH / 2,
        width: newW,
        height: newH,
    });
}

export type CropCornerHandle = "nw" | "ne" | "sw" | "se";

export function resizeCropWithCornerHandle(
    startCrop: CropRect,
    corner: CropCornerHandle,
    dx: number,
    dy: number,
    aspect: CropAspectPreset,
    canvasWidth: number,
    canvasHeight: number,
): CropRect {
    const c = clampCropRect(startCrop);
    const anchorX = corner === "nw" || corner === "sw" ? c.x + c.width : c.x;
    const anchorY = corner === "nw" || corner === "ne" ? c.y + c.height : c.y;
    const maxW = corner === "nw" || corner === "sw" ? anchorX : 1 - anchorX;
    const maxH = corner === "nw" || corner === "ne" ? anchorY : 1 - anchorY;

    const rawW = corner === "nw" || corner === "sw" ? anchorX - (c.x + dx) : c.x + c.width + dx - anchorX;
    const rawH = corner === "nw" || corner === "ne" ? anchorY - (c.y + dy) : c.y + c.height + dy - anchorY;
    const minSize = 0.05;

    const ratio = getAspectRatioValue(aspect);
    let w: number;
    let h: number;

    if (!ratio || canvasWidth <= 0 || canvasHeight <= 0) {
        w = Math.min(maxW, Math.max(Math.min(minSize, maxW), rawW));
        h = Math.min(maxH, Math.max(Math.min(minSize, maxH), rawH));
    } else {
        const targetNormRatio = ratio * (canvasHeight / canvasWidth);
        if (Math.abs(dx) >= Math.abs(dy)) {
            w = Math.max(0.01, rawW);
            h = w / targetNormRatio;
        } else {
            h = Math.max(0.01, rawH);
            w = h * targetNormRatio;
        }
        if (w < minSize) {
            w = minSize;
            h = w / targetNormRatio;
        }
        if (h < minSize) {
            h = minSize;
            w = h * targetNormRatio;
        }
        if (w > maxW) {
            w = maxW;
            h = w / targetNormRatio;
        }
        if (h > maxH) {
            h = maxH;
            w = h * targetNormRatio;
        }
    }

    const x = corner === "nw" || corner === "sw" ? anchorX - w : anchorX;
    const y = corner === "nw" || corner === "ne" ? anchorY - h : anchorY;
    return clampCropRect({ x, y, width: w, height: h });
}

export function isFullCrop(crop: CropRect): boolean {
    return (
        Math.abs(crop.x) < 0.002 &&
        Math.abs(crop.y) < 0.002 &&
        Math.abs(crop.width - 1) < 0.002 &&
        Math.abs(crop.height - 1) < 0.002
    );
}

export function buildCssFilterString(adj: Pick<ColorAdjustments, "brightness" | "contrast" | "saturation"> & { filter?: ColorFilterPreset }): string {
    const b = clampNumber(adj.brightness, 50, 150, 100);
    const c = clampNumber(adj.contrast, 50, 150, 100);
    const s = clampNumber(adj.saturation, 0, 200, 100);
    const preset = adj.filter ?? "none";

    const parts: string[] = [];
    if (b !== 100) parts.push(`brightness(${b}%)`);
    if (c !== 100) parts.push(`contrast(${c}%)`);
    if (s !== 100) parts.push(`saturate(${s}%)`);

    switch (preset) {
        case "film":
            parts.push("contrast(108%)", "saturate(112%)", "sepia(14%)");
            break;
        case "cinema":
            parts.push("contrast(118%)", "saturate(86%)", "brightness(96%)");
            break;
        case "mono":
            parts.push("grayscale(100%)", "contrast(112%)");
            break;
        case "retro":
            parts.push("sepia(45%)", "contrast(94%)", "brightness(104%)");
            break;
        case "vivid":
            parts.push("saturate(140%)", "contrast(108%)");
            break;
        case "soft":
            parts.push("brightness(106%)", "contrast(90%)", "saturate(92%)");
            break;
        default:
            break;
    }

    if (parts.length === 0) return "none";
    // Keep canonical formatting when no preset is active
    if (preset === "none") {
        return `brightness(${b}%) contrast(${c}%) saturate(${s}%)`;
    }
    return parts.join(" ");
}

export function drawVignetteToContext(
    ctx: CanvasRenderingContext2D,
    canvasWidth: number,
    canvasHeight: number,
    vignette: number,
): void {
    const amount = clampNumber(vignette, 0, 100, 0);
    if (amount <= 0) return;
    const cx = canvasWidth / 2;
    const cy = canvasHeight / 2;
    const maxR = Math.hypot(cx, cy);
    const innerR = maxR * (0.45 - (amount / 100) * 0.2);

    ctx.save();
    const grad = ctx.createRadialGradient(cx, cy, Math.max(1, innerR), cx, cy, maxR);
    grad.addColorStop(0, "rgba(0, 0, 0, 0)");
    grad.addColorStop(1, `rgba(0, 0, 0, ${(amount / 100) * 0.78})`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvasWidth, canvasHeight);
    ctx.restore();
}

export function applyMosaicRegionToContext(
    ctx: CanvasRenderingContext2D,
    canvasWidth: number,
    canvasHeight: number,
    region: Pick<MosaicRegion, "x" | "y" | "width" | "height" | "mode" | "strength">,
): void {
    const rx = Math.max(0, Math.round(region.x * canvasWidth));
    const ry = Math.max(0, Math.round(region.y * canvasHeight));
    const rw = Math.max(1, Math.min(canvasWidth - rx, Math.round(region.width * canvasWidth)));
    const rh = Math.max(1, Math.min(canvasHeight - ry, Math.round(region.height * canvasHeight)));
    if (rw <= 0 || rh <= 0) return;

    const strength = clampNumber(region.strength, 4, 48, 14);
    if (region.mode === "blur") {
        const temp = document.createElement("canvas");
        temp.width = rw;
        temp.height = rh;
        const tCtx = temp.getContext("2d");
        if (!tCtx) return;
        tCtx.drawImage(ctx.canvas, rx, ry, rw, rh, 0, 0, rw, rh);
        ctx.save();
        ctx.beginPath();
        ctx.rect(rx, ry, rw, rh);
        ctx.clip();
        ctx.filter = `blur(${Math.max(2, Math.round(strength * 0.75))}px)`;
        ctx.drawImage(temp, rx, ry, rw, rh);
        ctx.restore();
        return;
    }

    const blockSize = Math.max(4, Math.round(strength));
    const smallW = Math.max(1, Math.round(rw / blockSize));
    const smallH = Math.max(1, Math.round(rh / blockSize));
    const small = document.createElement("canvas");
    small.width = smallW;
    small.height = smallH;
    const sCtx = small.getContext("2d");
    if (!sCtx) return;

    sCtx.imageSmoothingEnabled = false;
    sCtx.drawImage(ctx.canvas, rx, ry, rw, rh, 0, 0, smallW, smallH);

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(small, 0, 0, smallW, smallH, rx, ry, rw, rh);
    ctx.restore();
}

export function drawVectorSticker(
    ctx: CanvasRenderingContext2D,
    kind: string,
    cx: number,
    cy: number,
    sizePx: number,
): void {
    const r = sizePx * 0.45;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.lineJoin = "round";
    ctx.lineCap = "round";

    switch (kind) {
        case "heart": {
            ctx.fillStyle = "#ec4899";
            ctx.beginPath();
            ctx.moveTo(0, r * 0.7);
            ctx.bezierCurveTo(-r * 1.1, r * 0.05, -r * 0.9, -r * 0.85, 0, -r * 0.35);
            ctx.bezierCurveTo(r * 0.9, -r * 0.85, r * 1.1, r * 0.05, 0, r * 0.7);
            ctx.fill();
            break;
        }
        case "star": {
            ctx.fillStyle = "#f59e0b";
            ctx.beginPath();
            for (let i = 0; i < 10; i++) {
                const rad = i % 2 === 0 ? r : r * 0.44;
                const a = (i * Math.PI) / 5 - Math.PI / 2;
                if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
                else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
            }
            ctx.closePath();
            ctx.fill();
            break;
        }
        case "sparkle": {
            ctx.fillStyle = "#facc15";
            ctx.beginPath();
            for (let i = 0; i < 8; i++) {
                const rad = i % 2 === 0 ? r : r * 0.25;
                const a = (i * Math.PI) / 4;
                if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
                else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
            }
            ctx.closePath();
            ctx.fill();
            break;
        }
        case "flower": {
            ctx.fillStyle = "#f472b6";
            for (let i = 0; i < 5; i++) {
                const a = (i * Math.PI * 2) / 5 - Math.PI / 2;
                ctx.beginPath();
                ctx.arc(Math.cos(a) * r * 0.45, Math.sin(a) * r * 0.45, r * 0.36, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.fillStyle = "#fde047";
            ctx.beginPath();
            ctx.arc(0, 0, r * 0.26, 0, Math.PI * 2);
            ctx.fill();
            break;
        }
        case "crown": {
            ctx.fillStyle = "#eab308";
            ctx.beginPath();
            ctx.moveTo(-r * 0.8, r * 0.55);
            ctx.lineTo(-r * 0.85, -r * 0.4);
            ctx.lineTo(-r * 0.35, r * 0.05);
            ctx.lineTo(0, -r * 0.6);
            ctx.lineTo(r * 0.35, r * 0.05);
            ctx.lineTo(r * 0.85, -r * 0.4);
            ctx.lineTo(r * 0.8, r * 0.55);
            ctx.closePath();
            ctx.fill();
            break;
        }
        case "cool": {
            ctx.fillStyle = "#facc15";
            ctx.beginPath();
            ctx.arc(0, 0, r * 0.9, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = "#0f172a";
            ctx.fillRect(-r * 0.65, -r * 0.25, r * 0.55, r * 0.32);
            ctx.fillRect(r * 0.1, -r * 0.25, r * 0.55, r * 0.32);
            ctx.strokeStyle = "#0f172a";
            ctx.lineWidth = Math.max(2, r * 0.1);
            ctx.beginPath();
            ctx.arc(0, r * 0.12, r * 0.35, 0.15 * Math.PI, 0.85 * Math.PI);
            ctx.stroke();
            break;
        }
        case "cat": {
            ctx.fillStyle = "#fb923c";
            ctx.beginPath();
            ctx.arc(0, r * 0.1, r * 0.72, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.moveTo(-r * 0.65, -r * 0.15);
            ctx.lineTo(-r * 0.72, -r * 0.8);
            ctx.lineTo(-r * 0.2, -r * 0.5);
            ctx.closePath();
            ctx.fill();
            ctx.beginPath();
            ctx.moveTo(r * 0.65, -r * 0.15);
            ctx.lineTo(r * 0.72, -r * 0.8);
            ctx.lineTo(r * 0.2, -r * 0.5);
            ctx.closePath();
            ctx.fill();
            break;
        }
        case "smile":
        default: {
            ctx.fillStyle = "#facc15";
            ctx.beginPath();
            ctx.arc(0, 0, r * 0.9, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = "#0f172a";
            ctx.beginPath();
            ctx.arc(-r * 0.3, -r * 0.2, r * 0.1, 0, Math.PI * 2);
            ctx.arc(r * 0.3, -r * 0.2, r * 0.1, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = "#0f172a";
            ctx.lineWidth = Math.max(2, r * 0.1);
            ctx.beginPath();
            ctx.arc(0, r * 0.05, r * 0.42, 0.15 * Math.PI, 0.85 * Math.PI);
            ctx.stroke();
            break;
        }
    }
    ctx.restore();
}

export function applyFacePrivacyRegionsToContext(
    ctx: CanvasRenderingContext2D,
    canvasWidth: number,
    canvasHeight: number,
    regions: FacePrivacyRegion[],
): void {
    for (const region of regions) {
        if (region.style === "stamp") {
            const cx = (region.x + region.width / 2) * canvasWidth;
            const cy = (region.y + region.height / 2) * canvasHeight;
            const boxPx = Math.max(region.width * canvasWidth, region.height * canvasHeight);
            drawVectorSticker(ctx, region.stamp || "smile", cx, cy, Math.max(24, boxPx));
        } else {
            applyMosaicRegionToContext(ctx, canvasWidth, canvasHeight, {
                x: region.x,
                y: region.y,
                width: region.width,
                height: region.height,
                mode: region.style,
                strength: region.strength,
            });
        }
    }
}

export function resizeFaceRegionAroundCenter(
    region: FacePrivacyRegion,
    nextWidthNorm: number,
): FacePrivacyRegion {
    const safeOrigW = Math.max(0.02, region.width);
    const safeOrigH = Math.max(0.02, region.height);
    const aspect = safeOrigH / safeOrigW;
    const cx = region.x + safeOrigW / 2;
    const cy = region.y + safeOrigH / 2;

    let width = clampNumber(nextWidthNorm, 0.03, 0.75, safeOrigW);
    let height = width * aspect;
    if (height > 0.75) {
        height = 0.75;
        width = clampNumber(height / aspect, 0.03, 0.75, width);
    }
    const x = clampNumber(cx - width / 2, 0, Math.max(0, 1 - width), region.x);
    const y = clampNumber(cy - height / 2, 0, Math.max(0, 1 - height), region.y);
    return {
        ...region,
        x,
        y,
        width,
        height,
    };
}

export function detectFaceRegionsFromRgba(
    data: Uint8ClampedArray,
    sampleW: number,
    sampleH: number,
    srcW: number,
    srcH: number,
): Array<{ x: number; y: number; width: number; height: number }> {
    const total = sampleW * sampleH;
    const isSkin = new Uint8Array(total);
    const luma = new Float32Array(total);

    for (let i = 0; i < total; i++) {
        const r = data[i * 4];
        const g = data[i * 4 + 1];
        const b = data[i * 4 + 2];
        luma[i] = 0.299 * r + 0.587 * g + 0.114 * b;
        const cb = 128 - 0.168736 * r - 0.331264 * g + 0.5 * b;
        const cr = 128 + 0.5 * r - 0.418688 * g - 0.081312 * b;
        if (
            r > 80 &&
            g > 45 &&
            b > 25 &&
            r > g &&
            r > b &&
            r - g >= 15 &&
            r - b >= 20 &&
            cb >= 82 &&
            cb <= 125 &&
            cr >= 136 &&
            cr <= 170
        ) {
            isSkin[i] = 1;
        }
    }

    const visited = new Uint8Array(total);
    const boxes: Array<{ x: number; y: number; width: number; height: number; area: number }> = [];
    const stack: number[] = [];

    for (let idx = 0; idx < total; idx++) {
        if (!isSkin[idx] || visited[idx]) continue;
        let minX = sampleW;
        let minY = sampleH;
        let maxX = 0;
        let maxY = 0;
        let count = 0;
        let skinLumaSum = 0;
        stack.push(idx);
        visited[idx] = 1;

        while (stack.length > 0) {
            const cur = stack.pop()!;
            const cx = cur % sampleW;
            const cy = Math.floor(cur / sampleW);
            count++;
            skinLumaSum += luma[cur];
            if (cx < minX) minX = cx;
            if (cx > maxX) maxX = cx;
            if (cy < minY) minY = cy;
            if (cy > maxY) maxY = cy;

            const neighbors = [cur - 1, cur + 1, cur - sampleW, cur + sampleW];
            for (const n of neighbors) {
                if (n >= 0 && n < total && !visited[n] && isSkin[n]) {
                    visited[n] = 1;
                    stack.push(n);
                }
            }
        }

        const boxW = maxX - minX + 1;
        const boxH = maxY - minY + 1;
        const boxArea = boxW * boxH;
        const bw = boxW / sampleW;
        const bh = boxH / sampleH;
        const actualAspect = (bw * srcW) / Math.max(1, bh * srcH);
        const fillRatio = count / Math.max(1, boxArea);

        if (
            count < 36 ||
            bw < 0.05 ||
            bh < 0.05 ||
            bw > 0.48 ||
            bh > 0.52 ||
            actualAspect < 0.55 ||
            actualAspect > 1.55 ||
            fillRatio < 0.45
        ) {
            continue;
        }

        // 左右の目の暗部ペア・鼻梁の肌領域・左右対称性を検証し、木目・壁・手など非顔領域の誤検出を除外
        const skinMeanY = skinLumaSum / count;
        const eyeTop = minY + boxH * 0.18;
        const eyeBottom = minY + boxH * 0.58;
        const leftEyeMinX = minX + boxW * 0.15;
        const leftEyeMaxX = minX + boxW * 0.44;
        const rightEyeMinX = minX + boxW * 0.56;
        const rightEyeMaxX = minX + boxW * 0.85;
        const bridgeMinX = minX + boxW * 0.44;
        const bridgeMaxX = minX + boxW * 0.56;

        let leftEyeDark = 0;
        let rightEyeDark = 0;
        let leftEyeMinY = 255;
        let rightEyeMinY = 255;
        let bridgeSumY = 0;
        let bridgeCount = 0;
        let bridgeDark = 0;

        for (let py = minY; py <= maxY; py++) {
            for (let px = minX; px <= maxX; px++) {
                const idxPx = py * sampleW + px;
                const yVal = luma[idxPx];
                if (py >= eyeTop && py <= eyeBottom) {
                    if (px >= leftEyeMinX && px <= leftEyeMaxX) {
                        if (yVal < leftEyeMinY) leftEyeMinY = yVal;
                        if (!isSkin[idxPx] && yVal < skinMeanY - 20) leftEyeDark++;
                    } else if (px >= rightEyeMinX && px <= rightEyeMaxX) {
                        if (yVal < rightEyeMinY) rightEyeMinY = yVal;
                        if (!isSkin[idxPx] && yVal < skinMeanY - 20) rightEyeDark++;
                    } else if (px >= bridgeMinX && px <= bridgeMaxX) {
                        bridgeSumY += yVal;
                        bridgeCount++;
                        if (!isSkin[idxPx] && yVal < skinMeanY - 20) bridgeDark++;
                    }
                }
            }
        }

        if (
            leftEyeDark < 1 ||
            rightEyeDark < 1 ||
            bridgeCount === 0 ||
            bridgeDark > Math.floor(bridgeCount * 0.15)
        ) {
            continue;
        }
        const bridgeMeanY = bridgeSumY / bridgeCount;
        if (bridgeMeanY <= Math.max(leftEyeMinY, rightEyeMinY) + 12) {
            continue;
        }

        let symDiffSum = 0;
        let symCount = 0;
        const halfW = Math.floor(boxW / 2);
        for (let py = minY; py <= maxY; py++) {
            for (let dx = 0; dx < halfW; dx++) {
                const lVal = luma[py * sampleW + (minX + dx)];
                const rVal = luma[py * sampleW + (maxX - dx)];
                symDiffSum += Math.abs(lVal - rVal);
                symCount++;
            }
        }
        const symDiffMean = symCount > 0 ? symDiffSum / symCount : 255;
        if (symDiffMean > 38) {
            continue;
        }

        boxes.push({
            ...clampCropRect({ x: minX / sampleW, y: minY / sampleH, width: bw, height: bh }, 0.04),
            area: count,
        });
    }

    return boxes
        .sort((a, b) => b.area - a.area)
        .slice(0, 6)
        .map(({ x, y, width, height }) => ({ x, y, width, height }));
}

export interface UltraFaceLetterbox {
    offsetX: number;
    offsetY: number;
    scaleX: number;
    scaleY: number;
}

export function parseUltraFaceDetections(
    scores: Float32Array,
    boxes: Float32Array,
    scoreThreshold = 0.82,
    maxFaces = 10,
    letterbox?: UltraFaceLetterbox,
): Array<{ x: number; y: number; width: number; height: number }> {
    const count = Math.min(Math.floor(scores.length / 2), Math.floor(boxes.length / 4));
    const candidates: Array<{ x1: number; y1: number; x2: number; y2: number; score: number }> = [];
    const ox = letterbox?.offsetX ?? 0;
    const oy = letterbox?.offsetY ?? 0;
    const sx = letterbox?.scaleX ?? 1;
    const sy = letterbox?.scaleY ?? 1;

    for (let i = 0; i < count; i++) {
        const score = scores[i * 2 + 1];
        if (!Number.isFinite(score) || score < scoreThreshold) continue;
        const rawX1 = clampNumber(boxes[i * 4], 0, 1, 0);
        const rawY1 = clampNumber(boxes[i * 4 + 1], 0, 1, 0);
        const rawX2 = clampNumber(boxes[i * 4 + 2], 0, 1, 0);
        const rawY2 = clampNumber(boxes[i * 4 + 3], 0, 1, 0);
        const x1 = clampNumber((rawX1 - ox) / Math.max(0.01, sx), 0, 1, 0);
        const y1 = clampNumber((rawY1 - oy) / Math.max(0.01, sy), 0, 1, 0);
        const x2 = clampNumber((rawX2 - ox) / Math.max(0.01, sx), 0, 1, 0);
        const y2 = clampNumber((rawY2 - oy) / Math.max(0.01, sy), 0, 1, 0);
        if (x2 - x1 < 0.02 || y2 - y1 < 0.02) continue;
        candidates.push({ x1, y1, x2, y2, score });
    }

    candidates.sort((a, b) => b.score - a.score);
    const picked: Array<{ x1: number; y1: number; x2: number; y2: number }> = [];

    for (const c of candidates) {
        const overlaps = picked.some((p) => {
            const ix0 = Math.max(p.x1, c.x1);
            const iy0 = Math.max(p.y1, c.y1);
            const ix1 = Math.min(p.x2, c.x2);
            const iy1 = Math.min(p.y2, c.y2);
            const inter = Math.max(0, ix1 - ix0) * Math.max(0, iy1 - iy0);
            const union = (p.x2 - p.x1) * (p.y2 - p.y1) + (c.x2 - c.x1) * (c.y2 - c.y1) - inter;
            return inter / Math.max(1e-6, union) > 0.3;
        });
        if (!overlaps) {
            picked.push({ x1: c.x1, y1: c.y1, x2: c.x2, y2: c.y2 });
            if (picked.length >= maxFaces) break;
        }
    }

    return picked.map((p) =>
        clampCropRect(
            {
                x: p.x1,
                y: p.y1,
                width: p.x2 - p.x1,
                height: p.y2 - p.y1,
            },
            0.03,
        ),
    );
}

let ultraFaceSessionPromise: Promise<{
    ort: typeof import("onnxruntime-web");
    session: import("onnxruntime-web").InferenceSession;
} | null> | null = null;

const ORT_WASM_CDN_PATH =
    "https://cdn.jsdelivr.net/npm/onnxruntime-web@1.31.0-dev.20260914-8d85527a0/dist/";

async function getUltraFaceSession() {
    if (ultraFaceSessionPromise) return ultraFaceSessionPromise;
    ultraFaceSessionPromise = (async () => {
        try {
            const ort = await import("onnxruntime-web");
            ort.env.wasm.wasmPaths = ORT_WASM_CDN_PATH;
            ort.env.wasm.numThreads = 1;
            const res = await fetch("/models/ultraface-320.onnx");
            if (!res.ok) {
                ultraFaceSessionPromise = null;
                return null;
            }
            const modelBuffer = await res.arrayBuffer();
            const session = await ort.InferenceSession.create(new Uint8Array(modelBuffer), {
                executionProviders: ["wasm"],
            });
            return { ort, session };
        } catch {
            ultraFaceSessionPromise = null;
            return null;
        }
    })();
    return ultraFaceSessionPromise;
}

async function detectFacesWithUltraFace(
    source: CanvasImageSource,
    srcW: number,
    srcH: number,
): Promise<Array<{ x: number; y: number; width: number; height: number }> | null> {
    const loaded = await getUltraFaceSession();
    if (!loaded) return null;
    const { ort, session } = loaded;

    const modelW = 320;
    const modelH = 240;
    const canvas = document.createElement("canvas");
    canvas.width = modelW;
    canvas.height = modelH;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;

    const fitScale = Math.min(modelW / Math.max(1, srcW), modelH / Math.max(1, srcH));
    const drawW = Math.max(1, Math.round(srcW * fitScale));
    const drawH = Math.max(1, Math.round(srcH * fitScale));
    const padX = Math.floor((modelW - drawW) / 2);
    const padY = Math.floor((modelH - drawH) / 2);

    ctx.fillStyle = "rgb(127, 127, 127)";
    ctx.fillRect(0, 0, modelW, modelH);
    ctx.drawImage(source, padX, padY, drawW, drawH);
    const rgba = ctx.getImageData(0, 0, modelW, modelH).data;

    const hw = modelW * modelH;
    const inputData = new Float32Array(3 * hw);
    for (let i = 0; i < hw; i++) {
        inputData[i] = (rgba[i * 4] - 127) / 128;
        inputData[hw + i] = (rgba[i * 4 + 1] - 127) / 128;
        inputData[hw * 2 + i] = (rgba[i * 4 + 2] - 127) / 128;
    }

    const inputTensor = new ort.Tensor("float32", inputData, [1, 3, modelH, modelW]);
    const outputs = await session.run({ [session.inputNames[0]]: inputTensor });
    const scores = outputs[session.outputNames[0]]?.data as Float32Array | undefined;
    const boxes = outputs[session.outputNames[1]]?.data as Float32Array | undefined;
    if (!scores || !boxes) return null;

    return parseUltraFaceDetections(scores, boxes, 0.82, 10, {
        offsetX: padX / modelW,
        offsetY: padY / modelH,
        scaleX: drawW / modelW,
        scaleY: drawH / modelH,
    });
}

export async function detectFaceRegionsInImage(
    source: CanvasImageSource & { naturalWidth?: number; width: number; naturalHeight?: number; height: number },
): Promise<Array<{ x: number; y: number; width: number; height: number }>> {
    const srcW = source.naturalWidth || source.width || 1;
    const srcH = source.naturalHeight || source.height || 1;

    // 1. Native Shape Detection API (FaceDetector) where available
    if (typeof window !== "undefined" && "FaceDetector" in window) {
        try {
            const DetectorCtor = (window as unknown as {
                FaceDetector: new (opts?: { fastMode?: boolean; maxDetectedFaces?: number }) => {
                    detect: (img: CanvasImageSource) => Promise<Array<{ boundingBox: DOMRectReadOnly }>>;
                };
            }).FaceDetector;
            const detector = new DetectorCtor({ fastMode: true, maxDetectedFaces: 10 });
            const detected = await detector.detect(source);
            if (detected.length > 0) {
                return detected.map((d) =>
                    clampCropRect({
                        x: d.boundingBox.x / srcW,
                        y: d.boundingBox.y / srcH,
                        width: d.boundingBox.width / srcW,
                        height: d.boundingBox.height / srcH,
                    }, 0.03),
                );
            }
        } catch {
            // Fall through to UltraFace ONNX
        }
    }

    // 2. UltraFace-RFB-320 ONNX (1.2MB local same-origin model via onnxruntime-web)
    try {
        const onnxFaces = await detectFacesWithUltraFace(source, srcW, srcH);
        if (onnxFaces !== null) {
            return onnxFaces;
        }
    } catch {
        // Fall back to lightweight heuristic only if ONNX runtime is unavailable
    }

    // 3. Lightweight client-side face-region heuristic (offline/fallback)
    const sampleW = 128;
    const sampleH = 128;
    const canvas = document.createElement("canvas");
    canvas.width = sampleW;
    canvas.height = sampleH;
    const ctx = canvas.getContext("2d");
    if (!ctx) return [];
    ctx.drawImage(source, 0, 0, sampleW, sampleH);
    const data = ctx.getImageData(0, 0, sampleW, sampleH).data;
    return detectFaceRegionsFromRgba(data, sampleW, sampleH, srcW, srcH);
}

export function drawPenStrokesToContext(
    ctx: CanvasRenderingContext2D,
    canvasWidth: number,
    canvasHeight: number,
    strokes: PenStroke[],
): void {
    if (strokes.length === 0) return;
    const layer = document.createElement("canvas");
    layer.width = canvasWidth;
    layer.height = canvasHeight;
    const lCtx = layer.getContext("2d");
    if (!lCtx) return;

    const scale = Math.max(0.4, canvasWidth / 1000);
    for (const stroke of strokes) {
        if (stroke.points.length === 0) continue;
        lCtx.save();
        lCtx.lineCap = "round";
        lCtx.lineJoin = "round";
        lCtx.lineWidth = Math.max(1, stroke.size * scale);
        if (stroke.isEraser) {
            lCtx.globalCompositeOperation = "destination-out";
            lCtx.strokeStyle = "rgba(0,0,0,1)";
        } else {
            lCtx.globalCompositeOperation = "source-over";
            lCtx.strokeStyle = stroke.color;
        }
        lCtx.beginPath();
        const first = stroke.points[0];
        lCtx.moveTo(first.x * canvasWidth, first.y * canvasHeight);
        if (stroke.points.length === 1) {
            lCtx.lineTo(first.x * canvasWidth + 0.01, first.y * canvasHeight + 0.01);
        } else {
            for (let i = 1; i < stroke.points.length; i++) {
                lCtx.lineTo(stroke.points[i].x * canvasWidth, stroke.points[i].y * canvasHeight);
            }
        }
        lCtx.stroke();
        lCtx.restore();
    }
    ctx.drawImage(layer, 0, 0);
}

export function hitTestShapeLayer(
    shape: ShapeLayer,
    px: number,
    py: number,
    tolerance = 0.045,
): boolean {
    if (shape.kind === "arrow") {
        const vx = shape.x2 - shape.x1;
        const vy = shape.y2 - shape.y1;
        const lenSq = vx * vx + vy * vy;
        if (lenSq < 1e-6) {
            return Math.hypot(px - shape.x1, py - shape.y1) <= tolerance;
        }
        const t = Math.max(0, Math.min(1, ((px - shape.x1) * vx + (py - shape.y1) * vy) / lenSq));
        const projX = shape.x1 + t * vx;
        const projY = shape.y1 + t * vy;
        return Math.hypot(px - projX, py - projY) <= tolerance;
    }

    const minX = Math.min(shape.x1, shape.x2) - tolerance;
    const maxX = Math.max(shape.x1, shape.x2) + tolerance;
    const minY = Math.min(shape.y1, shape.y2) - tolerance;
    const maxY = Math.max(shape.y1, shape.y2) + tolerance;
    return px >= minX && px <= maxX && py >= minY && py <= maxY;
}

export function getBubbleTailGeometry(
    bx: number,
    by: number,
    bw: number,
    bh: number,
    scale: number,
    shape: Pick<ShapeLayer, "tailEdge" | "tailOffset" | "tailLength">,
): {
    base1: { x: number; y: number };
    base2: { x: number; y: number };
    tip: { x: number; y: number };
} {
    const edge: BubbleTailEdge = shape.tailEdge ?? "bottom";
    const offset = clampNumber(shape.tailOffset ?? 0.25, 0.12, 0.88, 0.25);
    const length = clampNumber(shape.tailLength ?? 18, 6, 120, 18) * scale;
    const edgeSpan = edge === "bottom" || edge === "top" ? bw : bh;
    const halfBase = Math.min(14 * scale, edgeSpan * 0.14);

    switch (edge) {
        case "top": {
            const cx = bx + bw * offset;
            return {
                base1: { x: cx - halfBase * 0.5, y: by + 1 },
                base2: { x: cx + halfBase * 1.1, y: by + 1 },
                tip: { x: cx - halfBase * 0.6, y: by - length },
            };
        }
        case "left": {
            const cy = by + bh * offset;
            return {
                base1: { x: bx + 1, y: cy - halfBase * 0.5 },
                base2: { x: bx + 1, y: cy + halfBase * 1.1 },
                tip: { x: bx - length, y: cy - halfBase * 0.6 },
            };
        }
        case "right": {
            const cy = by + bh * offset;
            return {
                base1: { x: bx + bw - 1, y: cy - halfBase * 0.5 },
                base2: { x: bx + bw - 1, y: cy + halfBase * 1.1 },
                tip: { x: bx + bw + length, y: cy - halfBase * 0.6 },
            };
        }
        case "bottom":
        default: {
            const cx = bx + bw * offset;
            return {
                base1: { x: cx - halfBase * 0.5, y: by + bh - 1 },
                base2: { x: cx + halfBase * 1.1, y: by + bh - 1 },
                tip: { x: cx - halfBase * 0.6, y: by + bh + length },
            };
        }
    }
}

export function drawShapeLayersToContext(
    ctx: CanvasRenderingContext2D,
    canvasWidth: number,
    canvasHeight: number,
    shapes: ShapeLayer[],
): void {
    if (shapes.length === 0) return;
    const scale = Math.max(0.4, canvasWidth / 1000);
    for (const shape of shapes) {
        const x1 = shape.x1 * canvasWidth;
        const y1 = shape.y1 * canvasHeight;
        const x2 = shape.x2 * canvasWidth;
        const y2 = shape.y2 * canvasHeight;
        const lw = Math.max(2, shape.strokeWidth * scale);

        ctx.save();
        ctx.strokeStyle = shape.color;
        ctx.fillStyle = shape.color;
        ctx.lineWidth = lw;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";

        if (shape.kind === "arrow") {
            const angle = Math.atan2(y2 - y1, x2 - x1);
            const headLen = Math.max(12, lw * 3.5);
            ctx.beginPath();
            ctx.moveTo(x1, y1);
            ctx.lineTo(x2, y2);
            ctx.stroke();

            ctx.beginPath();
            ctx.moveTo(x2, y2);
            ctx.lineTo(x2 - headLen * Math.cos(angle - Math.PI / 6), y2 - headLen * Math.sin(angle - Math.PI / 6));
            ctx.lineTo(x2 - headLen * Math.cos(angle + Math.PI / 6), y2 - headLen * Math.sin(angle + Math.PI / 6));
            ctx.closePath();
            ctx.fill();
        } else if (shape.kind === "rect") {
            const rx = Math.min(x1, x2);
            const ry = Math.min(y1, y2);
            const rw = Math.max(4, Math.abs(x2 - x1));
            const rh = Math.max(4, Math.abs(y2 - y1));
            ctx.strokeRect(rx, ry, rw, rh);
        } else if (shape.kind === "circle") {
            const cx = (x1 + x2) / 2;
            const cy = (y1 + y2) / 2;
            const rx = Math.max(4, Math.abs(x2 - x1) / 2);
            const ry = Math.max(4, Math.abs(y2 - y1) / 2);
            ctx.beginPath();
            ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
            ctx.stroke();
        } else if (shape.kind === "bubble") {
            const bx = Math.min(x1, x2);
            const by = Math.min(y1, y2);
            const bw = Math.max(40 * scale, Math.abs(x2 - x1));
            const bh = Math.max(28 * scale, Math.abs(y2 - y1));
            const radius = Math.min(18 * scale, bw * 0.25, bh * 0.35);

            ctx.fillStyle = "rgba(255, 255, 255, 0.94)";
            ctx.beginPath();
            ctx.roundRect(bx, by, bw, bh, radius);
            ctx.fill();
            ctx.stroke();

            // Bubble tail (customizable edge, offset, and length)
            const geom = getBubbleTailGeometry(bx, by, bw, bh, scale, shape);
            ctx.beginPath();
            ctx.moveTo(geom.base1.x, geom.base1.y);
            ctx.lineTo(geom.tip.x, geom.tip.y);
            ctx.lineTo(geom.base2.x, geom.base2.y);
            ctx.closePath();
            ctx.fill();

            ctx.beginPath();
            ctx.moveTo(geom.base1.x, geom.base1.y);
            ctx.lineTo(geom.tip.x, geom.tip.y);
            ctx.lineTo(geom.base2.x, geom.base2.y);
            ctx.stroke();

            const label = shape.label?.trim();
            if (label) {
                const fontSize = Math.max(12, Math.round(bh * 0.32));
                ctx.fillStyle = "#0f172a";
                ctx.font = `700 ${fontSize}px system-ui, -apple-system, sans-serif`;
                ctx.textAlign = "center";
                ctx.textBaseline = "middle";
                ctx.fillText(label, bx + bw / 2, by + bh / 2, bw - 12 * scale);
            }
        }
        ctx.restore();
    }
}

export function drawTextLayersToContext(
    ctx: CanvasRenderingContext2D,
    canvasWidth: number,
    canvasHeight: number,
    layers: TextLayer[],
): void {
    if (layers.length === 0) return;
    const scale = Math.max(0.4, canvasWidth / 1000);
    for (const layer of layers) {
        const text = layer.text.trim();
        if (!text) continue;
        const pxSize = Math.max(12, Math.round(layer.fontSize * scale));
        ctx.save();
        ctx.font = `700 ${pxSize}px ${resolveTextFontFamily(layer.fontFamily)}`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.shadowColor = "rgba(0, 0, 0, 0.45)";
        ctx.shadowBlur = Math.max(2, pxSize * 0.12);
        ctx.fillStyle = layer.color;
        ctx.fillText(text, layer.x * canvasWidth, layer.y * canvasHeight);
        ctx.restore();
    }
}

export function drawStickerLayersToContext(
    ctx: CanvasRenderingContext2D,
    canvasWidth: number,
    canvasHeight: number,
    stickers: StickerLayer[],
): void {
    if (stickers.length === 0) return;
    const scale = Math.max(0.4, canvasWidth / 1000);
    for (const sticker of stickers) {
        const pxSize = Math.max(20, Math.round(sticker.size * scale));
        drawVectorSticker(
            ctx,
            sticker.emoji,
            sticker.x * canvasWidth,
            sticker.y * canvasHeight,
            pxSize,
        );
    }
}

export function drawConcentrationLinesToContext(
    ctx: CanvasRenderingContext2D,
    canvasWidth: number,
    canvasHeight: number,
    config: ConcentrationLinesConfig,
): void {
    if (!config.enabled) return;
    const count = clampNumber(Math.round(config.density), 12, 90, 36);
    const innerPct = clampNumber(config.innerRadius, 15, 80, 42) / 100;
    const opacity = clampNumber(config.opacity, 0.1, 1, 0.75);

    const cx = canvasWidth / 2;
    const cy = canvasHeight / 2;
    const outerR = Math.hypot(cx, cy) * 1.1;
    const baseInnerR = Math.min(canvasWidth, canvasHeight) * 0.5 * innerPct;

    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.fillStyle = config.color || "#0f172a";

    for (let i = 0; i < count; i++) {
        const angle = (i / count) * Math.PI * 2;
        const jitter = ((i * 37) % 11) / 11;
        const innerR = baseInnerR * (0.88 + jitter * 0.24);
        const halfSpread = (0.012 + jitter * 0.018) * (36 / count) * 1.4;

        const ix = cx + Math.cos(angle) * innerR;
        const iy = cy + Math.sin(angle) * innerR;
        const ox1 = cx + Math.cos(angle - halfSpread) * outerR;
        const oy1 = cy + Math.sin(angle - halfSpread) * outerR;
        const ox2 = cx + Math.cos(angle + halfSpread) * outerR;
        const oy2 = cy + Math.sin(angle + halfSpread) * outerR;

        ctx.beginPath();
        ctx.moveTo(ix, iy);
        ctx.lineTo(ox1, oy1);
        ctx.lineTo(ox2, oy2);
        ctx.closePath();
        ctx.fill();
    }
    ctx.restore();
}

export function drawWatermarkToContext(
    ctx: CanvasRenderingContext2D,
    canvasWidth: number,
    canvasHeight: number,
    config: WatermarkConfig,
): void {
    const text = config.text.trim();
    if (!config.enabled || !text) return;

    const scale = Math.max(0.4, Math.min(canvasWidth, canvasHeight) / 800);
    const fontSize = Math.max(14, Math.round(clampNumber(config.size, 12, 120, 28) * scale));
    const opacity = clampNumber(config.opacity, 0.05, 0.9, 0.28);

    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = "rgba(0, 0, 0, 0.35)";
    ctx.lineWidth = Math.max(1, fontSize * 0.06);
    ctx.font = `700 ${fontSize}px system-ui, -apple-system, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    if (config.pattern === "center") {
        ctx.translate(canvasWidth / 2, canvasHeight / 2);
        ctx.rotate((-25 * Math.PI) / 180);
        const bigSize = Math.round(fontSize * 1.8);
        ctx.font = `800 ${bigSize}px system-ui, -apple-system, sans-serif`;
        ctx.strokeText(text, 0, 0);
        ctx.fillText(text, 0, 0);
        ctx.restore();
        return;
    }

    const stepX = Math.max(fontSize * 4.5, ctx.measureText(text).width + fontSize * 2);
    const stepY = Math.max(fontSize * 3, 72 * scale);

    if (config.pattern === "diagonal") {
        ctx.translate(canvasWidth / 2, canvasHeight / 2);
        ctx.rotate((-30 * Math.PI) / 180);
        const span = Math.hypot(canvasWidth, canvasHeight);
        for (let y = -span; y <= span; y += stepY) {
            for (let x = -span; x <= span; x += stepX) {
                ctx.strokeText(text, x, y);
                ctx.fillText(text, x, y);
            }
        }
    } else {
        for (let y = stepY / 2; y < canvasHeight; y += stepY) {
            for (let x = stepX / 2; x < canvasWidth; x += stepX) {
                ctx.strokeText(text, x, y);
                ctx.fillText(text, x, y);
            }
        }
    }
    ctx.restore();
}

export function drawSignatureToContext(
    ctx: CanvasRenderingContext2D,
    canvasWidth: number,
    canvasHeight: number,
    config: SignatureConfig,
): void {
    const text = config.text.trim();
    if (!config.enabled || !text) return;

    const scale = Math.max(0.4, Math.min(canvasWidth, canvasHeight) / 800);
    const fontSize = Math.max(12, Math.round(clampNumber(config.size, 12, 96, 24) * scale));
    const padding = Math.max(12, Math.round(24 * scale));

    ctx.save();
    ctx.globalAlpha = clampNumber(config.opacity, 0.1, 1, 0.85);
    ctx.font = `600 ${fontSize}px system-ui, -apple-system, sans-serif`;
    ctx.fillStyle = "#ffffff";
    ctx.shadowColor = "rgba(0, 0, 0, 0.65)";
    ctx.shadowBlur = Math.max(3, fontSize * 0.18);

    let x = canvasWidth - padding;
    let y = canvasHeight - padding;
    switch (config.position) {
        case "bottom-right":
            ctx.textAlign = "right";
            ctx.textBaseline = "bottom";
            x = canvasWidth - padding;
            y = canvasHeight - padding;
            break;
        case "bottom-left":
            ctx.textAlign = "left";
            ctx.textBaseline = "bottom";
            x = padding;
            y = canvasHeight - padding;
            break;
        case "top-right":
            ctx.textAlign = "right";
            ctx.textBaseline = "top";
            x = canvasWidth - padding;
            y = padding;
            break;
        case "top-left":
            ctx.textAlign = "left";
            ctx.textBaseline = "top";
            x = padding;
            y = padding;
            break;
        case "center":
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            x = canvasWidth / 2;
            y = canvasHeight / 2;
            break;
    }

    ctx.fillText(text, x, y);
    ctx.restore();
}

const DATE_TIME_0TH_TAGS = new Set<number>(
    [piexif.ImageIFD.DateTime].filter((v): v is number => typeof v === "number"),
);

const DATE_TIME_EXIF_TAGS = new Set<number>(
    [
        piexif.ExifIFD.DateTimeOriginal,
        piexif.ExifIFD.DateTimeDigitized,
        piexif.ExifIFD.SubSecTime,
        piexif.ExifIFD.SubSecTimeOriginal,
        piexif.ExifIFD.SubSecTimeDigitized,
        piexif.ExifIFD.OffsetTime,
        piexif.ExifIFD.OffsetTimeOriginal,
        piexif.ExifIFD.OffsetTimeDigitized,
    ].filter((v): v is number => typeof v === "number"),
);

const CAMERA_0TH_TAGS = new Set<number>(
    [piexif.ImageIFD.Make, piexif.ImageIFD.Model].filter((v): v is number => typeof v === "number"),
);

const CAMERA_EXIF_TAGS = new Set<number>(
    [
        piexif.ExifIFD.ExposureTime,
        piexif.ExifIFD.FNumber,
        piexif.ExifIFD.ExposureProgram,
        piexif.ExifIFD.ISOSpeedRatings,
        piexif.ExifIFD.SensitivityType,
        piexif.ExifIFD.ShutterSpeedValue,
        piexif.ExifIFD.ApertureValue,
        piexif.ExifIFD.BrightnessValue,
        piexif.ExifIFD.ExposureBiasValue,
        piexif.ExifIFD.MaxApertureValue,
        piexif.ExifIFD.MeteringMode,
        piexif.ExifIFD.LightSource,
        piexif.ExifIFD.Flash,
        piexif.ExifIFD.FocalLength,
        piexif.ExifIFD.FocalLengthIn35mmFilm,
        piexif.ExifIFD.ExposureMode,
        piexif.ExifIFD.WhiteBalance,
        piexif.ExifIFD.SceneCaptureType,
        piexif.ExifIFD.LensSpecification,
        piexif.ExifIFD.LensMake,
        piexif.ExifIFD.LensModel,
        piexif.ExifIFD.CameraOwnerName,
        piexif.ExifIFD.BodySerialNumber,
        piexif.ExifIFD.LensSerialNumber,
    ].filter((v): v is number => typeof v === "number"),
);

const STRUCTURAL_0TH_TAGS = new Set<number>(
    [
        piexif.ImageIFD.Orientation,
        piexif.ImageIFD.ImageWidth,
        piexif.ImageIFD.ImageLength,
        piexif.ImageIFD.ExifTag,
        piexif.ImageIFD.GPSTag,
    ].filter((v): v is number => typeof v === "number"),
);

const STRUCTURAL_EXIF_TAGS = new Set<number>(
    [
        piexif.ExifIFD.PixelXDimension,
        piexif.ExifIFD.PixelYDimension,
    ].filter((v): v is number => typeof v === "number"),
);

function countExifCategories(exifObj: Record<string, unknown>): ExifCategoryCounts {
    const ifd0 = (exifObj["0th"] as Record<string, unknown> | undefined) || {};
    const exifIfd = (exifObj.Exif as Record<string, unknown> | undefined) || {};
    const gpsIfd = (exifObj.GPS as Record<string, unknown> | undefined) || {};
    const ifd1 = (exifObj["1st"] as Record<string, unknown> | undefined) || {};
    const interop = (exifObj.Interop as Record<string, unknown> | undefined) || {};

    let dateTime = 0;
    let camera = 0;
    let other = 0;

    for (const key of Object.keys(ifd0)) {
        const tag = Number(key);
        if (DATE_TIME_0TH_TAGS.has(tag)) dateTime++;
        else if (CAMERA_0TH_TAGS.has(tag)) camera++;
        else if (!STRUCTURAL_0TH_TAGS.has(tag)) other++;
    }
    for (const key of Object.keys(exifIfd)) {
        const tag = Number(key);
        if (DATE_TIME_EXIF_TAGS.has(tag)) dateTime++;
        else if (CAMERA_EXIF_TAGS.has(tag)) camera++;
        else if (!STRUCTURAL_EXIF_TAGS.has(tag)) other++;
    }
    other += Object.keys(ifd1).length + Object.keys(interop).length;
    if (exifObj.thumbnail) other += 1;

    return {
        gps: Object.keys(gpsIfd).length,
        dateTime,
        camera,
        other,
    };
}

export function filterExifObject(
    rawExifObj: Record<string, unknown>,
    selection: ExifRemovalSelection,
    exportWidth: number,
    exportHeight: number,
): Record<string, unknown> | null {
    if (selection.gps && selection.dateTime && selection.camera && selection.other) {
        return null;
    }

    const ifd0Src = (rawExifObj["0th"] as Record<string, unknown> | undefined) || {};
    const exifSrc = (rawExifObj.Exif as Record<string, unknown> | undefined) || {};
    const gpsSrc = (rawExifObj.GPS as Record<string, unknown> | undefined) || {};
    const ifd1Src = (rawExifObj["1st"] as Record<string, unknown> | undefined) || {};
    const interopSrc = (rawExifObj.Interop as Record<string, unknown> | undefined) || {};

    const next0th: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(ifd0Src)) {
        const tag = Number(key);
        if (tag === piexif.ImageIFD.GPSTag && selection.gps) continue;
        if (DATE_TIME_0TH_TAGS.has(tag)) {
            if (!selection.dateTime) next0th[key] = val;
        } else if (CAMERA_0TH_TAGS.has(tag)) {
            if (!selection.camera) next0th[key] = val;
        } else if (STRUCTURAL_0TH_TAGS.has(tag)) {
            next0th[key] = val;
        } else if (!selection.other) {
            next0th[key] = val;
        }
    }

    const nextExif: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(exifSrc)) {
        const tag = Number(key);
        if (DATE_TIME_EXIF_TAGS.has(tag)) {
            if (!selection.dateTime) nextExif[key] = val;
        } else if (CAMERA_EXIF_TAGS.has(tag)) {
            if (!selection.camera) nextExif[key] = val;
        } else if (STRUCTURAL_EXIF_TAGS.has(tag)) {
            nextExif[key] = val;
        } else if (!selection.other) {
            nextExif[key] = val;
        }
    }

    const nextGps: Record<string, unknown> = selection.gps ? {} : { ...gpsSrc };
    const next1st: Record<string, unknown> = selection.other ? {} : { ...ifd1Src };
    const nextInterop: Record<string, unknown> = selection.other ? {} : { ...interopSrc };

    const hasRemainingNonStructural =
        Object.keys(next0th).some((k) => !STRUCTURAL_0TH_TAGS.has(Number(k))) ||
        Object.keys(nextExif).some((k) => !STRUCTURAL_EXIF_TAGS.has(Number(k))) ||
        Object.keys(nextGps).length > 0 ||
        Object.keys(next1st).length > 0 ||
        Object.keys(nextInterop).length > 0;

    if (!hasRemainingNonStructural) {
        return null;
    }

    next0th[String(piexif.ImageIFD.Orientation)] = 1;
    next0th[String(piexif.ImageIFD.ImageWidth)] = Math.max(1, Math.round(exportWidth));
    next0th[String(piexif.ImageIFD.ImageLength)] = Math.max(1, Math.round(exportHeight));
    if (Object.keys(nextExif).length > 0) {
        nextExif[String(piexif.ExifIFD.PixelXDimension)] = Math.max(1, Math.round(exportWidth));
        nextExif[String(piexif.ExifIFD.PixelYDimension)] = Math.max(1, Math.round(exportHeight));
    }

    const result: Record<string, unknown> = {
        "0th": next0th,
        Exif: nextExif,
        GPS: nextGps,
        "1st": next1st,
        Interop: nextInterop,
    };
    if (!selection.other && rawExifObj.thumbnail) {
        result.thumbnail = rawExifObj.thumbnail;
    }
    return result;
}

export async function applySelectiveExifToJpegBlob(
    blob: Blob,
    rawExifObj: Record<string, unknown> | null | undefined,
    selection: ExifRemovalSelection,
    exportWidth: number,
    exportHeight: number,
): Promise<Blob> {
    if (!rawExifObj) return blob;
    const filtered = filterExifObject(rawExifObj, selection, exportWidth, exportHeight);
    if (!filtered) return blob;

    try {
        const bytes = new Uint8Array(await blob.arrayBuffer());
        if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) {
            return blob;
        }
        let binary = "";
        for (let i = 0; i < bytes.length; i++) {
            binary += String.fromCharCode(bytes[i]);
        }
        const exifDump = piexif.dump(filtered as unknown as Parameters<typeof piexif.dump>[0]);
        const updatedBinary = piexif.insert(exifDump, binary);
        const outBytes = new Uint8Array(updatedBinary.length);
        for (let i = 0; i < updatedBinary.length; i++) {
            outBytes[i] = updatedBinary.charCodeAt(i) & 0xff;
        }
        return new Blob([outBytes], { type: "image/jpeg" });
    } catch {
        return blob;
    }
}

export async function inspectImageExif(file: File): Promise<ExifInspectionResult> {
    const empty: ExifInspectionResult = {
        hasExif: false,
        hasGps: false,
        camera: "なし",
        dateTime: "なし",
        gpsSummary: "位置情報なし",
        tagCount: 0,
        categoryCounts: { gps: 0, dateTime: 0, camera: 0, other: 0 },
        rawExifObj: null,
    };

    try {
        const buffer = await file.arrayBuffer();
        const bytes = new Uint8Array(buffer);
        // Only JPEG starts with 0xFF 0xD8
        if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) {
            return empty;
        }
        let binary = "";
        for (let i = 0; i < bytes.length; i++) {
            binary += String.fromCharCode(bytes[i]);
        }
        const exifObj = piexif.load(binary);
        const ifd0 = exifObj["0th"] || {};
        const exifIfd = exifObj.Exif || {};
        const gpsIfd = exifObj.GPS || {};

        const tagCount =
            Object.keys(ifd0).length +
            Object.keys(exifIfd).length +
            Object.keys(gpsIfd).length;

        const make = String(ifd0[piexif.ImageIFD.Make] ?? "").trim();
        const model = String(ifd0[piexif.ImageIFD.Model] ?? "").trim();
        const camera = [make, model].filter(Boolean).join(" ") || "なし";
        const dateTime =
            String(exifIfd[piexif.ExifIFD.DateTimeOriginal] ?? ifd0[piexif.ImageIFD.DateTime] ?? "").trim() ||
            "なし";
        const hasGps = Object.keys(gpsIfd).length > 0;
        const categoryCounts = countExifCategories(exifObj as unknown as Record<string, unknown>);

        return {
            hasExif: tagCount > 0,
            hasGps,
            camera,
            dateTime,
            gpsSummary: hasGps ? "GPS 位置情報あり" : "位置情報なし",
            tagCount,
            categoryCounts,
            rawExifObj: exifObj as unknown as Record<string, unknown>,
        };
    } catch {
        return empty;
    }
}

export function getSnsSplitRegions(preset: SnsSplitPreset): Array<{ x: number; y: number; width: number; height: number }> {
    switch (preset) {
        case "h2":
            return [
                { x: 0, y: 0, width: 0.5, height: 1 },
                { x: 0.5, y: 0, width: 0.5, height: 1 },
            ];
        case "h3":
            return [
                { x: 0, y: 0, width: 1 / 3, height: 1 },
                { x: 1 / 3, y: 0, width: 1 / 3, height: 1 },
                { x: 2 / 3, y: 0, width: 1 / 3, height: 1 },
            ];
        case "h4":
            return [
                { x: 0, y: 0, width: 0.25, height: 1 },
                { x: 0.25, y: 0, width: 0.25, height: 1 },
                { x: 0.5, y: 0, width: 0.25, height: 1 },
                { x: 0.75, y: 0, width: 0.25, height: 1 },
            ];
        case "grid2x2":
            return [
                { x: 0, y: 0, width: 0.5, height: 0.5 },
                { x: 0.5, y: 0, width: 0.5, height: 0.5 },
                { x: 0, y: 0.5, width: 0.5, height: 0.5 },
                { x: 0.5, y: 0.5, width: 0.5, height: 0.5 },
            ];
        default:
            return [];
    }
}

export async function sliceCanvasForSns(
    sourceCanvas: HTMLCanvasElement,
    preset: SnsSplitPreset,
    baseName: string,
    mime: "image/png" | "image/jpeg" | "image/webp",
    quality: number,
): Promise<Array<{ blob: Blob; fileName: string }>> {
    const regions = getSnsSplitRegions(preset);
    if (regions.length === 0) return [];
    const ext = mime === "image/jpeg" ? "jpg" : mime === "image/webp" ? "webp" : "png";
    const results: Array<{ blob: Blob; fileName: string }> = [];

    for (let i = 0; i < regions.length; i++) {
        const r = regions[i];
        const sx = Math.round(r.x * sourceCanvas.width);
        const sy = Math.round(r.y * sourceCanvas.height);
        const sw = Math.max(1, Math.round(r.width * sourceCanvas.width));
        const sh = Math.max(1, Math.round(r.height * sourceCanvas.height));

        const sliceCanvas = document.createElement("canvas");
        sliceCanvas.width = sw;
        sliceCanvas.height = sh;
        const sCtx = sliceCanvas.getContext("2d");
        if (!sCtx) continue;
        sCtx.drawImage(sourceCanvas, sx, sy, sw, sh, 0, 0, sw, sh);

        const blob = await new Promise<Blob | null>((resolve) => {
            sliceCanvas.toBlob((b) => resolve(b), mime, mime === "image/png" ? undefined : quality);
        });
        if (blob) {
            results.push({
                blob,
                fileName: `${baseName}_part${i + 1}.${ext}`,
            });
        }
    }
    return results;
}

const CRC32_TABLE = (() => {
    const table = new Uint32Array(256);
    for (let i = 0; i < 256; i++) {
        let c = i;
        for (let k = 0; k < 8; k++) {
            c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
        }
        table[i] = c >>> 0;
    }
    return table;
})();

function crc32(data: Uint8Array): number {
    let crc = 0xffffffff;
    for (let i = 0; i < data.length; i++) {
        crc = CRC32_TABLE[(crc ^ data[i]) & 0xff] ^ (crc >>> 8);
    }
    return (crc ^ 0xffffffff) >>> 0;
}

export async function createStoredZipBlob(
    files: Array<{ fileName: string; blob: Blob }>,
): Promise<Blob> {
    const encoder = new TextEncoder();
    const localParts: Uint8Array[] = [];
    const centralParts: Uint8Array[] = [];
    let offset = 0;

    for (const file of files) {
        const nameBytes = encoder.encode(file.fileName);
        const data = new Uint8Array(await file.blob.arrayBuffer());
        const checksum = crc32(data);

        const localHeader = new Uint8Array(30 + nameBytes.length);
        const lv = new DataView(localHeader.buffer);
        lv.setUint32(0, 0x04034b50, true);
        lv.setUint16(4, 20, true);
        lv.setUint16(6, 0x0800, true);
        lv.setUint16(8, 0, true);
        lv.setUint16(10, 0, true);
        lv.setUint16(12, 0, true);
        lv.setUint32(14, checksum, true);
        lv.setUint32(18, data.length, true);
        lv.setUint32(22, data.length, true);
        lv.setUint16(26, nameBytes.length, true);
        lv.setUint16(28, 0, true);
        localHeader.set(nameBytes, 30);

        localParts.push(localHeader, data);

        const centralHeader = new Uint8Array(46 + nameBytes.length);
        const cv = new DataView(centralHeader.buffer);
        cv.setUint32(0, 0x02014b50, true);
        cv.setUint16(4, 20, true);
        cv.setUint16(6, 20, true);
        cv.setUint16(8, 0x0800, true);
        cv.setUint16(10, 0, true);
        cv.setUint16(12, 0, true);
        cv.setUint16(14, 0, true);
        cv.setUint32(16, checksum, true);
        cv.setUint32(20, data.length, true);
        cv.setUint32(24, data.length, true);
        cv.setUint16(28, nameBytes.length, true);
        cv.setUint16(30, 0, true);
        cv.setUint16(32, 0, true);
        cv.setUint16(34, 0, true);
        cv.setUint16(36, 0, true);
        cv.setUint32(38, 0, true);
        cv.setUint32(42, offset, true);
        centralHeader.set(nameBytes, 46);

        centralParts.push(centralHeader);
        offset += localHeader.length + data.length;
    }

    const centralSize = centralParts.reduce((acc, p) => acc + p.length, 0);
    const eocd = new Uint8Array(22);
    const ev = new DataView(eocd.buffer);
    ev.setUint32(0, 0x06054b50, true);
    ev.setUint16(4, 0, true);
    ev.setUint16(6, 0, true);
    ev.setUint16(8, files.length, true);
    ev.setUint16(10, files.length, true);
    ev.setUint32(12, centralSize, true);
    ev.setUint32(16, offset, true);
    ev.setUint16(20, 0, true);

    return new Blob([...localParts, ...centralParts, eocd] as BlobPart[], { type: "application/zip" });
}

export function renderEditedCanvas(
    source: CanvasImageSource & { naturalWidth?: number; width: number; naturalHeight?: number; height: number },
    state: ImageEditorState,
    options: { applyCrop: boolean; targetCanvas?: HTMLCanvasElement },
): HTMLCanvasElement {
    const srcW = source.naturalWidth || source.width || 1;
    const srcH = source.naturalHeight || source.height || 1;
    const { width: tw, height: th } = getTransformedDimensions(srcW, srcH, state.rotation);

    const workCanvas = document.createElement("canvas");
    workCanvas.width = tw;
    workCanvas.height = th;
    const wCtx = workCanvas.getContext("2d");
    if (!wCtx) return options.targetCanvas ?? workCanvas;

    wCtx.save();
    wCtx.filter = buildCssFilterString(state.adjustments);
    wCtx.translate(tw / 2, th / 2);
    if (state.flipX) {
        wCtx.scale(-1, 1);
    }
    wCtx.rotate((state.rotation * Math.PI) / 180);
    wCtx.drawImage(source, -srcW / 2, -srcH / 2, srcW, srcH);
    wCtx.restore();

    drawVignetteToContext(wCtx, tw, th, state.adjustments.vignette);

    for (const region of state.mosaicRegions) {
        applyMosaicRegionToContext(wCtx, tw, th, region);
    }
    applyFacePrivacyRegionsToContext(wCtx, tw, th, state.faceRegions);
    drawPenStrokesToContext(wCtx, tw, th, state.penStrokes);
    drawShapeLayersToContext(wCtx, tw, th, state.shapeLayers);
    drawTextLayersToContext(wCtx, tw, th, state.textLayers);
    drawStickerLayersToContext(wCtx, tw, th, state.stickerLayers);

    const shouldCrop = options.applyCrop && !isFullCrop(state.crop);
    const crop = shouldCrop ? clampCropRect(state.crop) : DEFAULT_CROP_RECT;
    const sx = Math.round(crop.x * tw);
    const sy = Math.round(crop.y * th);
    const sw = Math.max(1, Math.min(tw - sx, Math.round(crop.width * tw)));
    const sh = Math.max(1, Math.min(th - sy, Math.round(crop.height * th)));

    const outCanvas = options.targetCanvas ?? document.createElement("canvas");
    outCanvas.width = sw;
    outCanvas.height = sh;
    const oCtx = outCanvas.getContext("2d");
    if (!oCtx) return outCanvas;

    oCtx.clearRect(0, 0, sw, sh);
    oCtx.drawImage(workCanvas, sx, sy, sw, sh, 0, 0, sw, sh);

    drawConcentrationLinesToContext(oCtx, sw, sh, state.concentrationLines);
    drawWatermarkToContext(oCtx, sw, sh, state.watermark);
    drawSignatureToContext(oCtx, sw, sh, state.signature);

    return outCanvas;
}
