export interface ResizePreset {
    id: string;
    label: string;
    width: number;
    height: number | null;
}

export const RESIZE_PRESETS: ReadonlyArray<ResizePreset> = [
    { id: "hd", label: "1280×720 (YouTube)", width: 1280, height: 720 },
    { id: "fhd", label: "1920×1080 (Full HD)", width: 1920, height: 1080 },
    { id: "x_header", label: "1500×500 (Xヘッダー)", width: 1500, height: 500 },
    { id: "sq1080", label: "1080×1080 (正方形)", width: 1080, height: 1080 },
    { id: "w1200", label: "横幅 1200px (比率維持)", width: 1200, height: null },
    { id: "w800", label: "横幅 800px (ブログ用)", width: 800, height: null },
];

export function clampPixelDimension(val: number, fallback = 800): number {
    if (!Number.isFinite(val)) return fallback;
    return Math.min(8000, Math.max(16, Math.round(val)));
}

export function calcTargetDimensions(
    srcWidth: number,
    srcHeight: number,
    targetWidth: number,
    targetHeight: number | null,
    keepAspect: boolean,
): { width: number; height: number } {
    const sw = Math.max(1, srcWidth);
    const sh = Math.max(1, srcHeight);
    const tw = clampPixelDimension(targetWidth, sw);

    if (keepAspect || targetHeight === null) {
        return {
            width: tw,
            height: Math.max(1, Math.round((sh * tw) / sw)),
        };
    }

    return {
        width: tw,
        height: clampPixelDimension(targetHeight, sh),
    };
}

export function buildResizedFilename(
    originalName: string,
    width: number,
    height: number,
    ext: "png" | "jpg" | "webp",
    usedNames?: Set<string>,
): string {
    const base = (originalName || "image").replace(/\.[^.]+$/, "") || "image";
    let candidate = `${base}_${width}x${height}.${ext}`;
    if (usedNames) {
        let suffix = 2;
        while (usedNames.has(candidate)) {
            candidate = `${base}_${width}x${height}_${suffix}.${ext}`;
            suffix += 1;
        }
        usedNames.add(candidate);
    }
    return candidate;
}

export function resizeImageToBlob(
    img: HTMLImageElement,
    width: number,
    height: number,
    ext: "png" | "jpg" | "webp",
    quality = 0.92,
): Promise<Blob> {
    return new Promise((resolve, reject) => {
        const w = clampPixelDimension(width);
        const h = clampPixelDimension(height);
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
            reject(new Error("Canvas の初期化に失敗しました"));
            return;
        }
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = "high";
        if (ext === "jpg") {
            ctx.fillStyle = "#ffffff";
            ctx.fillRect(0, 0, w, h);
        }
        ctx.drawImage(img, 0, 0, w, h);
        const mime = ext === "jpg" ? "image/jpeg" : ext === "webp" ? "image/webp" : "image/png";
        canvas.toBlob(
            (blob) => {
                if (!blob) {
                    reject(new Error("リサイズ書き出しに失敗しました"));
                    return;
                }
                resolve(blob);
            },
            mime,
            mime === "image/png" ? undefined : quality,
        );
    });
}
