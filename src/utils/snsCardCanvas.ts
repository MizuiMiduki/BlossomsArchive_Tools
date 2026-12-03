export type AspectRatioId = "16:9" | "1:1" | "4:5";

export interface AspectRatioOption {
    id: AspectRatioId;
    label: string;
    sublabel: string;
    width: number;
    height: number;
}

export const ASPECT_RATIO_OPTIONS: AspectRatioOption[] = [
    {
        id: "16:9",
        label: "16:9 横長",
        sublabel: "X (Twitter) 推奨 (1600×900)",
        width: 1600,
        height: 900,
    },
    {
        id: "1:1",
        label: "1:1 正方形",
        sublabel: "Instagram / 汎用 (1080×1080)",
        width: 1080,
        height: 1080,
    },
    {
        id: "4:5",
        label: "4:5 縦長",
        sublabel: "スマホ閲覧・フライヤー (1080×1350)",
        width: 1080,
        height: 1350,
    },
];

export interface ColorPalette {
    id: string;
    name: string;
    accent: string;
    background: string;
    surface: string;
    text: string;
    muted: string;
}

export const COLOR_PALETTE_PRESETS: ColorPalette[] = [
    {
        id: "sakura",
        name: "さくらピンク",
        accent: "#e11d74",
        background: "#fff5f8",
        surface: "#ffffff",
        text: "#2a1520",
        muted: "#6e475b",
    },
    {
        id: "ocean",
        name: "オーシャンブルー",
        accent: "#0284c7",
        background: "#f0f7ff",
        surface: "#ffffff",
        text: "#0f2942",
        muted: "#476582",
    },
    {
        id: "lavender",
        name: "ラベンダー",
        accent: "#7c3aed",
        background: "#f5f3ff",
        surface: "#ffffff",
        text: "#221640",
        muted: "#5f5085",
    },
    {
        id: "mint",
        name: "ミントグリーン",
        accent: "#059669",
        background: "#ecfdf5",
        surface: "#ffffff",
        text: "#0d3326",
        muted: "#3d6b5b",
    },
    {
        id: "sunset",
        name: "サンセット",
        accent: "#ea580c",
        background: "#fff7ed",
        surface: "#ffffff",
        text: "#3b1a08",
        muted: "#75482e",
    },
    {
        id: "midnight",
        name: "ミッドナイト",
        accent: "#38bdf8",
        background: "#0f172a",
        surface: "#1e293b",
        text: "#f8fafc",
        muted: "#94a3b8",
    },
    {
        id: "noir",
        name: "ノワール",
        accent: "#f43f5e",
        background: "#111827",
        surface: "#1f2937",
        text: "#f9fafb",
        muted: "#9ca3af",
    },
    {
        id: "cream",
        name: "ナチュラル",
        accent: "#b45309",
        background: "#faf7f2",
        surface: "#ffffff",
        text: "#292524",
        muted: "#6b6560",
    },
];

export function getAspectRatioOption(id: AspectRatioId): AspectRatioOption {
    return ASPECT_RATIO_OPTIONS.find((opt) => opt.id === id) || ASPECT_RATIO_OPTIONS[0];
}

export function normalizeHexColor(input: string, fallback: string): string {
    const trimmed = input.trim();
    if (/^#[0-9a-fA-F]{6}$/.test(trimmed)) {
        return trimmed.toLowerCase();
    }
    if (/^#[0-9a-fA-F]{3}$/.test(trimmed)) {
        const r = trimmed[1];
        const g = trimmed[2];
        const b = trimmed[3];
        return `#${r}${r}${g}${g}${b}${b}`.toLowerCase();
    }
    return fallback;
}

export function hexToRgb(hex: string): { r: number; g: number; b: number } {
    const normalized = normalizeHexColor(hex, "#000000");
    return {
        r: Number.parseInt(normalized.slice(1, 3), 16),
        g: Number.parseInt(normalized.slice(3, 5), 16),
        b: Number.parseInt(normalized.slice(5, 7), 16),
    };
}

export function rgba(hex: string, alpha: number): string {
    const { r, g, b } = hexToRgb(hex);
    const clampedAlpha = Number.isFinite(alpha) ? Math.max(0, Math.min(1, alpha)) : 1;
    return `rgba(${r}, ${g}, ${b}, ${clampedAlpha})`;
}

export function getRelativeLuminance(hex: string): number {
    const { r, g, b } = hexToRgb(hex);
    const toLinear = (c: number) => {
        const s = c / 255;
        return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    };
    return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

export function getContrastTextColor(bgHex: string): string {
    return getRelativeLuminance(bgHex) > 0.36 ? "#111827" : "#ffffff";
}

export function mixHexColors(hexA: string, hexB: string, ratioB: number): string {
    const a = hexToRgb(hexA);
    const b = hexToRgb(hexB);
    const t = Number.isFinite(ratioB) ? Math.max(0, Math.min(1, ratioB)) : 0.5;
    const r = Math.round(a.r + (b.r - a.r) * t);
    const g = Math.round(a.g + (b.g - a.g) * t);
    const bl = Math.round(a.b + (b.b - a.b) * t);
    return `#${r.toString(16).padStart(2, "0")}${g.toString(16).padStart(2, "0")}${bl.toString(16).padStart(2, "0")}`;
}

export function derivePaletteFromCustom(
    accent: string,
    background: string,
    text: string,
): ColorPalette {
    const safeAccent = normalizeHexColor(accent, "#e11d74");
    const safeBg = normalizeHexColor(background, "#fff5f8");
    const safeText = normalizeHexColor(text, "#2a1520");
    const isDarkBg = getRelativeLuminance(safeBg) < 0.25;
    const surface = isDarkBg
        ? mixHexColors(safeBg, "#ffffff", 0.08)
        : mixHexColors(safeBg, "#ffffff", 0.85);
    const muted = mixHexColors(safeText, safeBg, 0.35);

    return {
        id: "custom",
        name: "カスタム",
        accent: safeAccent,
        background: safeBg,
        surface,
        text: safeText,
        muted,
    };
}

export function clampFinite(value: number, min: number, max: number, fallback: number): number {
    if (!Number.isFinite(value)) return fallback;
    return Math.max(min, Math.min(max, value));
}

export function drawRoundedRectPath(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    radius: number,
): void {
    const r = Math.max(0, Math.min(radius, Math.min(w, h) / 2));
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
}

export function fillRoundedRect(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    radius: number,
    fillStyle: string | CanvasGradient,
): void {
    drawRoundedRectPath(ctx, x, y, w, h, radius);
    ctx.fillStyle = fillStyle;
    ctx.fill();
}

export function strokeRoundedRect(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    radius: number,
    strokeStyle: string,
    lineWidth: number,
): void {
    drawRoundedRectPath(ctx, x, y, w, h, radius);
    ctx.strokeStyle = strokeStyle;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
}

export interface DrawImageCoverOptions {
    radius?: number;
    zoom?: number;
    offsetXPercent?: number;
    offsetYPercent?: number;
}

export function drawImageCover(
    ctx: CanvasRenderingContext2D,
    img: HTMLImageElement | HTMLCanvasElement,
    x: number,
    y: number,
    w: number,
    h: number,
    options?: DrawImageCoverOptions,
): void {
    const imgWidth = img instanceof HTMLImageElement ? img.naturalWidth || img.width : img.width;
    const imgHeight = img instanceof HTMLImageElement ? img.naturalHeight || img.height : img.height;
    if (imgWidth <= 0 || imgHeight <= 0 || w <= 0 || h <= 0) return;

    const radius = options?.radius ?? 0;
    const zoom = clampFinite(options?.zoom ?? 1, 0.5, 3, 1);
    const offsetXPercent = clampFinite(options?.offsetXPercent ?? 0, -50, 50, 0);
    const offsetYPercent = clampFinite(options?.offsetYPercent ?? 0, -50, 50, 0);

    const baseScale = Math.max(w / imgWidth, h / imgHeight);
    const scale = baseScale * zoom;
    const drawW = imgWidth * scale;
    const drawH = imgHeight * scale;
    const drawX = x + (w - drawW) / 2 + (w * offsetXPercent) / 100;
    const drawY = y + (h - drawH) / 2 + (h * offsetYPercent) / 100;

    ctx.save();
    drawRoundedRectPath(ctx, x, y, w, h, radius);
    ctx.clip();
    ctx.drawImage(img, drawX, drawY, drawW, drawH);
    ctx.restore();
}

export function wrapTextLines(
    ctx: CanvasRenderingContext2D,
    text: string,
    maxWidth: number,
    maxLines?: number,
): string[] {
    if (!text) return [];
    const safeMaxWidth = Math.max(20, maxWidth);
    const paragraphs = text.split(/\r?\n/);
    const lines: string[] = [];

    for (const para of paragraphs) {
        if (para === "") {
            lines.push("");
            if (maxLines && lines.length >= maxLines) break;
            continue;
        }
        if (ctx.measureText(para).width <= safeMaxWidth) {
            lines.push(para);
            if (maxLines && lines.length >= maxLines) break;
            continue;
        }
        let current = "";
        for (const char of Array.from(para)) {
            const next = current + char;
            if (ctx.measureText(next).width > safeMaxWidth && current.length > 0) {
                lines.push(current);
                current = char;
                if (maxLines && lines.length >= maxLines) {
                    break;
                }
            } else {
                current = next;
            }
        }
        if (maxLines && lines.length >= maxLines) {
            if (lines.length > 0) {
                const last = lines[lines.length - 1];
                if (current.length > 0 && !last.endsWith("…")) {
                    lines[lines.length - 1] =
                        last.length > 1 ? `${last.slice(0, -1)}…` : "…";
                }
            }
            break;
        }
        if (current.length > 0) {
            lines.push(current);
        }
        if (maxLines && lines.length >= maxLines) break;
    }

    return maxLines ? lines.slice(0, maxLines) : lines;
}

export function drawWrappedText(
    ctx: CanvasRenderingContext2D,
    text: string,
    x: number,
    y: number,
    maxWidth: number,
    lineHeight: number,
    maxLines?: number,
): number {
    const lines = wrapTextLines(ctx, text, maxWidth, maxLines);
    lines.forEach((line, idx) => {
        ctx.fillText(line, x, y + idx * lineHeight);
    });
    return lines.length * lineHeight;
}

export function drawWatermark(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    mutedColor: string,
    showWatermark: boolean,
): void {
    if (!showWatermark) return;
    ctx.save();
    ctx.font = '600 18px "Noto Sans JP", "Hiragino Sans", "Yu Gothic", sans-serif';
    ctx.fillStyle = rgba(mutedColor, 0.72);
    ctx.textAlign = "right";
    ctx.textBaseline = "bottom";
    ctx.fillText("BlossomsArchive Tools", width - 28, height - 20);
    ctx.restore();
}

export function createSafeObjectUrl(blob: Blob): string {
    const url = URL.createObjectURL(blob);
    if (!url.startsWith("blob:")) {
        throw new Error("Unsafe object URL scheme");
    }
    return url;
}

export async function exportCanvasToPngBlob(canvas: HTMLCanvasElement): Promise<Blob | null> {
    return new Promise((resolve) => {
        if (typeof canvas.toBlob !== "function") {
            resolve(null);
            return;
        }
        canvas.toBlob((blob) => resolve(blob), "image/png");
    });
}
