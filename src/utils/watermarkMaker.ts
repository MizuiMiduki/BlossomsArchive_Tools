export type WatermarkLayout = "tile" | "center" | "bottom-right";

export interface WatermarkOptions {
    text: string;
    layout: WatermarkLayout;
    opacity: number; // 0.05..0.9
    fontSizeScale: number; // 1..10 (% of min(width, height))
    angleDeg: number; // -60..60
    color: string;
}

export const WATERMARK_PRESET_TEXTS = [
    "無断転載禁止",
    "SAMPLE",
    "本人確認書類提出用",
    "CONFIDENTIAL",
] as const;

export function clampWatermarkOpacity(val: number): number {
    if (!Number.isFinite(val)) return 0.3;
    return Math.min(0.9, Math.max(0.05, Math.round(val * 100) / 100));
}

export function clampWatermarkScale(val: number): number {
    if (!Number.isFinite(val)) return 4;
    return Math.min(10, Math.max(1, Math.round(val * 10) / 10));
}

export function clampWatermarkAngle(val: number): number {
    if (!Number.isFinite(val)) return -30;
    return Math.min(60, Math.max(-60, Math.round(val)));
}

export function sanitizeWatermarkColor(color: string): string {
    return /^#[0-9a-fA-F]{6}$/.test(color.trim()) ? color.trim() : "#ffffff";
}

export function computeWatermarkFontPx(
    width: number,
    height: number,
    scale: number,
): number {
    const safeW = Number.isFinite(width) && width > 0 ? width : 800;
    const safeH = Number.isFinite(height) && height > 0 ? height : 600;
    const base = Math.min(safeW, safeH);
    const px = Math.round((base * clampWatermarkScale(scale)) / 100);
    return Math.max(12, px);
}

export function renderWatermarkToCanvas(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    source: CanvasImageSource,
    options: WatermarkOptions,
): void {
    const safeW = Math.max(1, Math.floor(Number.isFinite(width) ? width : 1));
    const safeH = Math.max(1, Math.floor(Number.isFinite(height) ? height : 1));
    ctx.clearRect(0, 0, safeW, safeH);
    ctx.drawImage(source, 0, 0, safeW, safeH);

    const text = (options.text || "SAMPLE").trim() || "SAMPLE";
    const opacity = clampWatermarkOpacity(options.opacity);
    const fontPx = computeWatermarkFontPx(safeW, safeH, options.fontSizeScale);
    const angleRad = (clampWatermarkAngle(options.angleDeg) * Math.PI) / 180;
    const color = sanitizeWatermarkColor(options.color);

    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.fillStyle = color;
    ctx.font = `700 ${fontPx}px system-ui, -apple-system, sans-serif`;
    ctx.textBaseline = "middle";

    if (options.layout === "tile") {
        ctx.textAlign = "center";
        const stepX = Math.max(fontPx * Math.max(4, text.length * 0.9), 140);
        const stepY = Math.max(fontPx * 3.2, 100);
        const diag = Math.hypot(safeW, safeH);
        ctx.translate(safeW / 2, safeH / 2);
        ctx.rotate(angleRad);
        for (let y = -diag; y <= diag; y += stepY) {
            for (let x = -diag; x <= diag; x += stepX) {
                ctx.fillText(text, x, y);
            }
        }
    } else if (options.layout === "center") {
        ctx.textAlign = "center";
        ctx.translate(safeW / 2, safeH / 2);
        ctx.rotate(angleRad);
        ctx.fillText(text, 0, 0);
    } else {
        ctx.textAlign = "right";
        const pad = Math.max(16, Math.round(fontPx * 0.7));
        ctx.fillText(text, safeW - pad, safeH - pad);
    }

    ctx.restore();
}
