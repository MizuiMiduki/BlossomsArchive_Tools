export type BlurMaskMode = "mosaic" | "blur" | "solid";

export interface NormalizedMaskRect {
    id: string;
    /** 0..1 normalized coordinates relative to image width/height */
    x: number;
    y: number;
    w: number;
    h: number;
    mode: BlurMaskMode;
    strength: number;
}

export function clampBlurStrength(val: number): number {
    if (!Number.isFinite(val)) return 16;
    return Math.min(48, Math.max(4, Math.round(val)));
}

export function normalizeRect(
    x1: number,
    y1: number,
    x2: number,
    y2: number,
): { x: number; y: number; w: number; h: number } {
    const cx1 = Math.min(1, Math.max(0, Number.isFinite(x1) ? x1 : 0));
    const cy1 = Math.min(1, Math.max(0, Number.isFinite(y1) ? y1 : 0));
    const cx2 = Math.min(1, Math.max(0, Number.isFinite(x2) ? x2 : 0));
    const cy2 = Math.min(1, Math.max(0, Number.isFinite(y2) ? y2 : 0));
    return {
        x: Math.min(cx1, cx2),
        y: Math.min(cy1, cy2),
        w: Math.abs(cx2 - cx1),
        h: Math.abs(cy2 - cy1),
    };
}

export function buildBlurredFilename(originalName: string, ext: "png" | "jpg" | "webp"): string {
    const base = (originalName || "photo").replace(/\.[^.]+$/, "") || "photo";
    return `${base}_masked.${ext}`;
}

export function renderMaskedImageToCanvas(
    canvas: HTMLCanvasElement,
    img: HTMLImageElement,
    regions: readonly NormalizedMaskRect[],
): void {
    const w = Math.max(1, img.naturalWidth || img.width || 1);
    const h = Math.max(1, img.naturalHeight || img.height || 1);
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0, w, h);

    for (const region of regions) {
        const rx = Math.max(0, Math.round(region.x * w));
        const ry = Math.max(0, Math.round(region.y * h));
        const rw = Math.max(1, Math.min(w - rx, Math.round(region.w * w)));
        const rh = Math.max(1, Math.min(h - ry, Math.round(region.h * h)));
        const strength = clampBlurStrength(region.strength);

        if (region.mode === "solid") {
            ctx.fillStyle = "#111827";
            ctx.fillRect(rx, ry, rw, rh);
            continue;
        }

        if (region.mode === "blur") {
            ctx.save();
            ctx.beginPath();
            ctx.rect(rx, ry, rw, rh);
            ctx.clip();
            ctx.filter = `blur(${strength}px)`;
            ctx.drawImage(img, 0, 0, w, h);
            ctx.restore();
            continue;
        }

        // mosaic
        const block = Math.max(4, Math.round((strength / 48) * Math.max(16, Math.min(w, h) * 0.06)));
        const sampleW = Math.max(1, Math.ceil(rw / block));
        const sampleH = Math.max(1, Math.ceil(rh / block));
        const off = document.createElement("canvas");
        off.width = sampleW;
        off.height = sampleH;
        const offCtx = off.getContext("2d");
        if (!offCtx) continue;
        offCtx.drawImage(img, rx, ry, rw, rh, 0, 0, sampleW, sampleH);
        ctx.save();
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(off, 0, 0, sampleW, sampleH, rx, ry, rw, rh);
        ctx.restore();
    }
}
