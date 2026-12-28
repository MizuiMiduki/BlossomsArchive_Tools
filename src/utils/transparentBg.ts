export type BgMode = "solid" | "gradient" | "image";
export type GradientDirection = "vertical" | "horizontal" | "diagonal";
export type OutputFormat = "image/png" | "image/jpeg" | "image/webp";

export interface SolidPreset {
    id: string;
    label: string;
    color: string;
}

export interface GradientPreset {
    id: string;
    label: string;
    startColor: string;
    endColor: string;
    direction: GradientDirection;
}

export const SOLID_BG_PRESETS: ReadonlyArray<SolidPreset> = [
    { id: "white", label: "白", color: "#ffffff" },
    { id: "black", label: "黒", color: "#000000" },
    { id: "slate", label: "グレー", color: "#e2e8f0" },
    { id: "sakura", label: "桜ピンク", color: "#fce7f3" },
    { id: "sky", label: "空色", color: "#e0f2fe" },
    { id: "cream", label: "クリーム", color: "#fef3c7" },
];

export const GRADIENT_BG_PRESETS: ReadonlyArray<GradientPreset> = [
    { id: "sakura", label: "桜パステル", startColor: "#fbcfe8", endColor: "#e0e7ff", direction: "diagonal" },
    { id: "ocean", label: "オーシャン", startColor: "#38bdf8", endColor: "#6366f1", direction: "diagonal" },
    { id: "sunset", label: "サンセット", startColor: "#fb7185", endColor: "#fbbf24", direction: "diagonal" },
    { id: "mint", label: "ミント", startColor: "#6ee7b7", endColor: "#3b82f6", direction: "vertical" },
    { id: "night", label: "ナイト", startColor: "#0f172a", endColor: "#312e81", direction: "vertical" },
];

export function clampPaddingPercent(val: number): number {
    if (!Number.isFinite(val)) return 0;
    return Math.max(0, Math.min(40, Math.round(val)));
}

export function buildBgOutputFilename(originalName: string, format: OutputFormat): string {
    const ext = format === "image/jpeg" ? "jpg" : format === "image/webp" ? "webp" : "png";
    const base = originalName.trim().replace(/\.[^/.]+$/, "").trim() || "image";
    return `${base}_bg.${ext}`;
}

export function calcForegroundPlacement(
    canvasWidth: number,
    canvasHeight: number,
    paddingPercent: number,
): { x: number; y: number; width: number; height: number } {
    const safeW = Math.max(1, Number.isFinite(canvasWidth) ? Math.round(canvasWidth) : 512);
    const safeH = Math.max(1, Number.isFinite(canvasHeight) ? Math.round(canvasHeight) : 512);
    const padRatio = clampPaddingPercent(paddingPercent) / 100;
    const padX = Math.round(safeW * padRatio);
    const padY = Math.round(safeH * padRatio);
    const drawW = Math.max(1, safeW - padX * 2);
    const drawH = Math.max(1, safeH - padY * 2);
    return { x: padX, y: padY, width: drawW, height: drawH };
}

export function calcCoverPlacement(
    srcW: number,
    srcH: number,
    dstW: number,
    dstH: number,
): { x: number; y: number; width: number; height: number } {
    const sw = Math.max(1, Number.isFinite(srcW) ? srcW : 1);
    const sh = Math.max(1, Number.isFinite(srcH) ? srcH : 1);
    const dw = Math.max(1, Number.isFinite(dstW) ? dstW : 1);
    const dh = Math.max(1, Number.isFinite(dstH) ? dstH : 1);
    const scale = Math.max(dw / sw, dh / sh);
    const w = sw * scale;
    const h = sh * scale;
    return {
        x: (dw - w) / 2,
        y: (dh - h) / 2,
        width: w,
        height: h,
    };
}

export interface RenderBgOptions {
    mode: BgMode;
    solidColor: string;
    gradStart: string;
    gradEnd: string;
    gradDirection: GradientDirection;
    paddingPercent: number;
    bgBlurPx: number;
    bgImage: HTMLImageElement | null;
}

export function renderTransparentWithBackground(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    foreground: HTMLImageElement,
    options: RenderBgOptions,
): void {
    const w = Math.max(1, Math.round(width));
    const h = Math.max(1, Math.round(height));

    ctx.clearRect(0, 0, w, h);

    if (options.mode === "solid") {
        ctx.fillStyle = options.solidColor || "#ffffff";
        ctx.fillRect(0, 0, w, h);
    } else if (options.mode === "gradient") {
        const x1 = options.gradDirection === "horizontal" || options.gradDirection === "diagonal" ? w : 0;
        const y1 = options.gradDirection === "vertical" || options.gradDirection === "diagonal" ? h : 0;
        const grad = ctx.createLinearGradient(0, 0, x1, y1);
        grad.addColorStop(0, options.gradStart || "#fbcfe8");
        grad.addColorStop(1, options.gradEnd || "#e0e7ff");
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);
    } else if (options.mode === "image") {
        if (options.bgImage) {
            const cover = calcCoverPlacement(
                options.bgImage.naturalWidth || w,
                options.bgImage.naturalHeight || h,
                w,
                h,
            );
            ctx.save();
            const blurPx = Number.isFinite(options.bgBlurPx) ? Math.max(0, Math.min(40, options.bgBlurPx)) : 0;
            if (blurPx > 0 && "filter" in ctx) {
                ctx.filter = `blur(${blurPx}px)`;
            }
            ctx.drawImage(options.bgImage, cover.x, cover.y, cover.width, cover.height);
            ctx.restore();
        } else {
            ctx.fillStyle = "#ffffff";
            ctx.fillRect(0, 0, w, h);
        }
    }

    const fgPlace = calcForegroundPlacement(w, h, options.paddingPercent);
    ctx.drawImage(foreground, fgPlace.x, fgPlace.y, fgPlace.width, fgPlace.height);
}
