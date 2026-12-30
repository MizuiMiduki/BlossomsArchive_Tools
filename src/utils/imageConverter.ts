export type ImageOutputFormat = "image/png" | "image/jpeg" | "image/webp";

export const OUTPUT_FORMAT_OPTIONS: ReadonlyArray<{
    mime: ImageOutputFormat;
    label: string;
    ext: string;
}> = [
    { mime: "image/png", label: "PNG", ext: "png" },
    { mime: "image/jpeg", label: "JPEG", ext: "jpg" },
    { mime: "image/webp", label: "WebP", ext: "webp" },
];

export function clampQualityPercent(val: number): number {
    if (!Number.isFinite(val)) return 90;
    return Math.min(100, Math.max(10, Math.round(val)));
}

export function getExtensionForFormat(mime: ImageOutputFormat): string {
    if (mime === "image/jpeg") return "jpg";
    if (mime === "image/webp") return "webp";
    return "png";
}

export function buildConvertedFilename(
    originalName: string,
    mime: ImageOutputFormat,
    usedNames?: Set<string>,
): string {
    const ext = getExtensionForFormat(mime);
    const base = (originalName || "image").replace(/\.[^.]+$/, "") || "image";
    let candidate = `${base}.${ext}`;
    if (usedNames) {
        let suffix = 2;
        while (usedNames.has(candidate)) {
            candidate = `${base}_${suffix}.${ext}`;
            suffix += 1;
        }
        usedNames.add(candidate);
    }
    return candidate;
}

export function convertCanvasToBlob(
    img: HTMLImageElement,
    mime: ImageOutputFormat,
    qualityPercent: number,
    jpegBgColor = "#ffffff",
): Promise<Blob> {
    return new Promise((resolve, reject) => {
        const w = Math.max(1, img.naturalWidth || img.width || 1);
        const h = Math.max(1, img.naturalHeight || img.height || 1);
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
            reject(new Error("Canvas の初期化に失敗しました"));
            return;
        }
        if (mime === "image/jpeg") {
            ctx.fillStyle = jpegBgColor;
            ctx.fillRect(0, 0, w, h);
        }
        ctx.drawImage(img, 0, 0, w, h);
        const quality = clampQualityPercent(qualityPercent) / 100;
        canvas.toBlob(
            (blob) => {
                if (!blob) {
                    reject(new Error("画像の変換に失敗しました"));
                    return;
                }
                resolve(blob);
            },
            mime,
            mime === "image/png" ? undefined : quality,
        );
    });
}
