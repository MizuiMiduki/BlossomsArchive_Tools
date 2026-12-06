export type EditorToolTab =
    | "crop"
    | "transform"
    | "adjust"
    | "mosaic"
    | "pen"
    | "text"
    | "watermark"
    | "signature";

export type CropAspectPreset = "free" | "1:1" | "4:3" | "16:9";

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

export interface MosaicStroke {
    id: string;
    mode: "pixelate" | "blur";
    strength: number;
    size: number;
    points: PenPoint[];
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
    mode?: "pen" | "highlighter" | "eraser";
    points: PenPoint[];
}

export type TextLayerStyle = "fill-stroke" | "badge" | "fill";

export interface TextLayer {
    id: string;
    text: string;
    x: number;
    y: number;
    color: string;
    fontSize: number;
    style?: TextLayerStyle;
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

export interface ImageEditorState {
    rotation: 0 | 90 | 180 | 270;
    flipX: boolean;
    crop: CropRect;
    cropAspect: CropAspectPreset;
    adjustments: ColorAdjustments;
    mosaicRegions: MosaicRegion[];
    mosaicStrokes: MosaicStroke[];
    penStrokes: PenStroke[];
    textLayers: TextLayer[];
    watermark: WatermarkConfig;
    signature: SignatureConfig;
}

export const DEFAULT_CROP_RECT: CropRect = { x: 0, y: 0, width: 1, height: 1 };

export const DEFAULT_COLOR_ADJUSTMENTS: ColorAdjustments = {
    brightness: 100,
    contrast: 100,
    saturation: 100,
};

export function createInitialEditorState(): ImageEditorState {
    return {
        rotation: 0,
        flipX: false,
        crop: { ...DEFAULT_CROP_RECT },
        cropAspect: "free",
        adjustments: { ...DEFAULT_COLOR_ADJUSTMENTS },
        mosaicRegions: [],
        mosaicStrokes: [],
        penStrokes: [],
        textLayers: [],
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

export function clampNumber(value: number, min: number, max: number, fallback: number): number {
    if (!Number.isFinite(value)) return fallback;
    return Math.min(max, Math.max(min, value));
}

export function getTransformedDimensions(
    width: number,
    height: number,
    rotation: 0 | 90 | 180 | 270,
): { width: number; height: number } {
    const safeW = Math.max(1, Math.round(Number.isFinite(width) ? width : 1));
    const safeH = Math.max(1, Math.round(Number.isFinite(height) ? height : 1));
    if (rotation === 90 || rotation === 270) {
        return { width: safeH, height: safeW };
    }
    return { width: safeW, height: safeH };
}

export function clampCropRect(rect: CropRect, minSize = 0.05): CropRect {
    const min = clampNumber(minSize, 0.01, 0.5, 0.05);
    const width = clampNumber(rect.width, min, 1, 1);
    const height = clampNumber(rect.height, min, 1, 1);
    const x = clampNumber(rect.x, 0, 1 - width, 0);
    const y = clampNumber(rect.y, 0, 1 - height, 0);
    return { x, y, width, height };
}

export function getAspectRatioValue(aspect: CropAspectPreset): number | null {
    switch (aspect) {
        case "1:1":
            return 1;
        case "4:3":
            return 4 / 3;
        case "16:9":
            return 16 / 9;
        default:
            return null;
    }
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

export function isFullCrop(crop: CropRect): boolean {
    return (
        Math.abs(crop.x) < 0.002 &&
        Math.abs(crop.y) < 0.002 &&
        Math.abs(crop.width - 1) < 0.002 &&
        Math.abs(crop.height - 1) < 0.002
    );
}

export function buildCssFilterString(adj: ColorAdjustments): string {
    const b = clampNumber(adj.brightness, 50, 150, 100);
    const c = clampNumber(adj.contrast, 50, 150, 100);
    const s = clampNumber(adj.saturation, 0, 200, 100);
    if (b === 100 && c === 100 && s === 100) return "none";
    return `brightness(${b}%) contrast(${c}%) saturate(${s}%)`;
}

export function applyMosaicRegionToContext(
    ctx: CanvasRenderingContext2D,
    canvasWidth: number,
    canvasHeight: number,
    region: MosaicRegion,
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

export function applyMosaicStrokesToContext(
    ctx: CanvasRenderingContext2D,
    canvasWidth: number,
    canvasHeight: number,
    strokes: MosaicStroke[],
): void {
    if (strokes.length === 0) return;
    const scale = Math.max(0.4, canvasWidth / 1000);

    for (const stroke of strokes) {
        if (stroke.points.length === 0) continue;

        const filteredCanvas = document.createElement("canvas");
        filteredCanvas.width = canvasWidth;
        filteredCanvas.height = canvasHeight;
        const fCtx = filteredCanvas.getContext("2d");
        if (!fCtx) continue;

        if (stroke.mode === "blur") {
            const blurPx = clampNumber(stroke.strength, 4, 40, 14);
            fCtx.filter = `blur(${blurPx}px)`;
            fCtx.drawImage(ctx.canvas, 0, 0);
            fCtx.filter = "none";
        } else {
            const blockSize = clampNumber(stroke.strength, 4, 40, 14);
            const smallW = Math.max(1, Math.floor(canvasWidth / blockSize));
            const smallH = Math.max(1, Math.floor(canvasHeight / blockSize));
            const small = document.createElement("canvas");
            small.width = smallW;
            small.height = smallH;
            const sCtx = small.getContext("2d");
            if (sCtx) {
                sCtx.imageSmoothingEnabled = false;
                sCtx.drawImage(ctx.canvas, 0, 0, canvasWidth, canvasHeight, 0, 0, smallW, smallH);
                fCtx.imageSmoothingEnabled = false;
                fCtx.drawImage(small, 0, 0, smallW, smallH, 0, 0, canvasWidth, canvasHeight);
            }
        }

        const maskCanvas = document.createElement("canvas");
        maskCanvas.width = canvasWidth;
        maskCanvas.height = canvasHeight;
        const mCtx = maskCanvas.getContext("2d");
        if (!mCtx) continue;

        mCtx.lineCap = "round";
        mCtx.lineJoin = "round";
        mCtx.lineWidth = Math.max(4, stroke.size * scale);
        mCtx.strokeStyle = "#000000";
        mCtx.beginPath();
        const first = stroke.points[0];
        mCtx.moveTo(first.x * canvasWidth, first.y * canvasHeight);
        if (stroke.points.length === 1) {
            mCtx.lineTo(first.x * canvasWidth + 0.01, first.y * canvasHeight + 0.01);
        } else {
            for (let i = 1; i < stroke.points.length; i++) {
                mCtx.lineTo(stroke.points[i].x * canvasWidth, stroke.points[i].y * canvasHeight);
            }
        }
        mCtx.stroke();

        fCtx.globalCompositeOperation = "destination-in";
        fCtx.drawImage(maskCanvas, 0, 0);
        ctx.drawImage(filteredCanvas, 0, 0);
    }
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
        if (stroke.isEraser || stroke.mode === "eraser") {
            lCtx.globalCompositeOperation = "destination-out";
            lCtx.strokeStyle = "rgba(0,0,0,1)";
        } else {
            lCtx.globalCompositeOperation = "source-over";
            lCtx.globalAlpha = stroke.mode === "highlighter" ? 0.42 : 1;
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

function isColorLightHex(hex: string): boolean {
    const clean = hex.replace("#", "");
    if (clean.length !== 6) return true;
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    return (0.299 * r + 0.587 * g + 0.114 * b) > 140;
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
        const style = layer.style ?? "fill-stroke";
        const cx = layer.x * canvasWidth;
        const cy = layer.y * canvasHeight;
        ctx.save();
        ctx.font = `700 ${pxSize}px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";

        if (style === "badge") {
            const metrics = ctx.measureText(text);
            const padX = Math.max(8, pxSize * 0.45);
            const padY = Math.max(4, pxSize * 0.25);
            const bw = metrics.width + padX * 2;
            const bh = pxSize + padY * 2;
            const rx = cx - bw / 2;
            const ry = cy - bh / 2;
            const radius = Math.min(12 * scale, bh / 2);
            ctx.fillStyle = isColorLightHex(layer.color)
                ? "rgba(0, 0, 0, 0.72)"
                : "rgba(255, 255, 255, 0.88)";
            ctx.beginPath();
            ctx.roundRect(rx, ry, bw, bh, radius);
            ctx.fill();
            ctx.fillStyle = layer.color;
            ctx.fillText(text, cx, cy);
        } else if (style === "fill-stroke") {
            ctx.lineJoin = "round";
            ctx.lineWidth = Math.max(2, pxSize * 0.16);
            ctx.strokeStyle = isColorLightHex(layer.color)
                ? "rgba(0, 0, 0, 0.85)"
                : "rgba(255, 255, 255, 0.92)";
            ctx.strokeText(text, cx, cy);
            ctx.fillStyle = layer.color;
            ctx.fillText(text, cx, cy);
        } else {
            ctx.shadowColor = "rgba(0, 0, 0, 0.45)";
            ctx.shadowBlur = Math.max(2, pxSize * 0.12);
            ctx.fillStyle = layer.color;
            ctx.fillText(text, cx, cy);
        }
        ctx.restore();
    }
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

    for (const region of state.mosaicRegions) {
        applyMosaicRegionToContext(wCtx, tw, th, region);
    }
    applyMosaicStrokesToContext(wCtx, tw, th, state.mosaicStrokes);
    drawPenStrokesToContext(wCtx, tw, th, state.penStrokes);
    drawTextLayersToContext(wCtx, tw, th, state.textLayers);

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

    drawWatermarkToContext(oCtx, sw, sh, state.watermark);
    drawSignatureToContext(oCtx, sw, sh, state.signature);

    return outCanvas;
}
