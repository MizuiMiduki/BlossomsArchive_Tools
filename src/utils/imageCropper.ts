export type CropAspectId = "free" | "1:1" | "16:9" | "4:3" | "1.91:1" | "9:16" | "3:1";

export interface CropAspectPreset {
    id: CropAspectId;
    label: string;
    ratio: number | null;
}

export const CROP_ASPECT_PRESETS: ReadonlyArray<CropAspectPreset> = [
    { id: "free", label: "自由", ratio: null },
    { id: "1:1", label: "1:1 (SNSアイコン)", ratio: 1 },
    { id: "16:9", label: "16:9 (YouTube)", ratio: 16 / 9 },
    { id: "4:3", label: "4:3", ratio: 4 / 3 },
    { id: "1.91:1", label: "1.91:1 (OGP)", ratio: 1.91 },
    { id: "9:16", label: "9:16 (縦長)", ratio: 9 / 16 },
    { id: "3:1", label: "3:1 (Xヘッダー)", ratio: 3 },
];

export interface CropRect {
    x: number;
    y: number;
    width: number;
    height: number;
}

export function clampCropRect(rect: CropRect, imgW: number, imgH: number): CropRect {
    const safeImgW = Math.max(1, Number.isFinite(imgW) ? Math.round(imgW) : 1);
    const safeImgH = Math.max(1, Number.isFinite(imgH) ? Math.round(imgH) : 1);
    const x = Math.min(safeImgW - 1, Math.max(0, Number.isFinite(rect.x) ? Math.round(rect.x) : 0));
    const y = Math.min(safeImgH - 1, Math.max(0, Number.isFinite(rect.y) ? Math.round(rect.y) : 0));
    const width = Math.min(
        safeImgW - x,
        Math.max(1, Number.isFinite(rect.width) ? Math.round(rect.width) : safeImgW),
    );
    const height = Math.min(
        safeImgH - y,
        Math.max(1, Number.isFinite(rect.height) ? Math.round(rect.height) : safeImgH),
    );
    return { x, y, width, height };
}

export function computeAspectCropRect(
    imgW: number,
    imgH: number,
    ratio: number | null,
): CropRect {
    const safeW = Math.max(1, Number.isFinite(imgW) ? Math.round(imgW) : 1);
    const safeH = Math.max(1, Number.isFinite(imgH) ? Math.round(imgH) : 1);
    if (!ratio || !Number.isFinite(ratio) || ratio <= 0) {
        return { x: 0, y: 0, width: safeW, height: safeH };
    }

    let width = safeW;
    let height = Math.round(width / ratio);
    if (height > safeH) {
        height = safeH;
        width = Math.round(height * ratio);
    }
    width = Math.min(safeW, Math.max(1, width));
    height = Math.min(safeH, Math.max(1, height));
    const x = Math.floor((safeW - width) / 2);
    const y = Math.floor((safeH - height) / 2);
    return { x, y, width, height };
}

export function renderCroppedCanvas(
    canvas: HTMLCanvasElement,
    source: CanvasImageSource,
    rect: CropRect,
    imgW: number,
    imgH: number,
): void {
    const safe = clampCropRect(rect, imgW, imgH);
    canvas.width = safe.width;
    canvas.height = safe.height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, safe.width, safe.height);
    ctx.drawImage(
        source,
        safe.x,
        safe.y,
        safe.width,
        safe.height,
        0,
        0,
        safe.width,
        safe.height,
    );
}
