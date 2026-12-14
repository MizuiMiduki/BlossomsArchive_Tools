export type AspectRatioPresetId =
    | "1:1"
    | "4:5"
    | "3:4"
    | "4:3"
    | "16:9"
    | "9:16"
    | "3:2"
    | "2:3"
    | "custom";

export type PaddingAlignment = "center" | "start" | "end";

export type PaddingOutputFormat = "image/png" | "image/jpeg" | "image/webp";

export interface AspectRatioPreset {
    id: AspectRatioPresetId;
    label: string;
    description: string;
    widthRatio: number;
    heightRatio: number;
}

export const ASPECT_RATIO_PRESETS: AspectRatioPreset[] = [
    { id: "1:1", label: "1:1", description: "正方形 (SNS標準)", widthRatio: 1, heightRatio: 1 },
    { id: "4:5", label: "4:5", description: "縦長 (Instagram / X)", widthRatio: 4, heightRatio: 5 },
    { id: "3:4", label: "3:4", description: "ポートレート", widthRatio: 3, heightRatio: 4 },
    { id: "4:3", label: "4:3", description: "標準横長", widthRatio: 4, heightRatio: 3 },
    { id: "16:9", label: "16:9", description: "ワイド (YouTube)", widthRatio: 16, heightRatio: 9 },
    { id: "9:16", label: "9:16", description: "縦動画 / ストーリー", widthRatio: 9, heightRatio: 16 },
    { id: "3:2", label: "3:2", description: "カメラ横", widthRatio: 3, heightRatio: 2 },
    { id: "2:3", label: "2:3", description: "カメラ縦", widthRatio: 2, heightRatio: 3 },
];

export interface ColorPreset {
    label: string;
    value: string;
}

export const PADDING_COLOR_PRESETS: ColorPreset[] = [
    { label: "白", value: "#ffffff" },
    { label: "黒", value: "#000000" },
    { label: "ライトグレー", value: "#f3f4f6" },
    { label: "ダークグレー", value: "#18181b" },
    { label: "クリーム", value: "#faf5ee" },
    { label: "ネイビー", value: "#0f172a" },
];

export interface PaddedCanvasLayout {
    canvasWidth: number;
    canvasHeight: number;
    drawX: number;
    drawY: number;
    drawWidth: number;
    drawHeight: number;
    paddingTop: number;
    paddingBottom: number;
    paddingLeft: number;
    paddingRight: number;
    direction: "vertical" | "horizontal" | "both" | "none";
}

export function clampFiniteNumber(value: number, min: number, max: number, fallback: number): number {
    if (!Number.isFinite(value)) return fallback;
    return Math.min(max, Math.max(min, value));
}

export function normalizeHexColor(input: string, fallback = "#ffffff"): string {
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

export function resolveTargetAspectRatio(
    presetId: AspectRatioPresetId,
    customWidthRatio: number,
    customHeightRatio: number,
): { widthRatio: number; heightRatio: number; ratio: number } {
    if (presetId !== "custom") {
        const found = ASPECT_RATIO_PRESETS.find((p) => p.id === presetId);
        if (found) {
            return {
                widthRatio: found.widthRatio,
                heightRatio: found.heightRatio,
                ratio: found.widthRatio / found.heightRatio,
            };
        }
    }
    const w = clampFiniteNumber(customWidthRatio, 0.1, 1000, 1);
    const h = clampFiniteNumber(customHeightRatio, 0.1, 1000, 1);
    return {
        widthRatio: w,
        heightRatio: h,
        ratio: w / h,
    };
}

/**
 * 元画像を切り抜かずに目標アスペクト比に収めるためのキャンバスサイズと描画位置を計算する
 */
export function calculatePaddedCanvasLayout(params: {
    sourceWidth: number;
    sourceHeight: number;
    targetWidthRatio: number;
    targetHeightRatio: number;
    extraMarginPercent?: number;
    alignment?: PaddingAlignment;
    maxCanvasDimension?: number;
}): PaddedCanvasLayout {
    const srcW = Math.max(1, Math.round(clampFiniteNumber(params.sourceWidth, 1, 16384, 1)));
    const srcH = Math.max(1, Math.round(clampFiniteNumber(params.sourceHeight, 1, 16384, 1)));
    const ratioW = clampFiniteNumber(params.targetWidthRatio, 0.1, 1000, 1);
    const ratioH = clampFiniteNumber(params.targetHeightRatio, 0.1, 1000, 1);
    const targetRatio = ratioW / ratioH;
    const marginPct = clampFiniteNumber(params.extraMarginPercent ?? 0, 0, 40, 0);
    const alignment: PaddingAlignment = params.alignment ?? "center";
    const maxDim = Math.max(64, Math.round(clampFiniteNumber(params.maxCanvasDimension ?? 8192, 64, 16384, 8192)));

    // まず元画像をそのまま収める最小の目標比キャンバスサイズを求める
    const srcRatio = srcW / srcH;
    let baseW = srcW;
    let baseH = srcH;
    if (srcRatio > targetRatio) {
        // 元画像が目標より横長 -> 上下に余白
        baseW = srcW;
        baseH = Math.max(srcH, Math.round(srcW / targetRatio));
    } else if (srcRatio < targetRatio) {
        // 元画像が目標より縦長 -> 左右に余白
        baseH = srcH;
        baseW = Math.max(srcW, Math.round(srcH * targetRatio));
    }

    // 追加外周余白（%）を適用
    const marginScale = marginPct > 0 ? 1 / (1 - (marginPct * 2) / 100) : 1;
    let canvasW = Math.max(srcW, Math.round(baseW * marginScale));
    let canvasH = Math.max(srcH, Math.round(baseH * marginScale));

    // 最大解像度を超えた場合は比率を維持して縮小
    let drawW = srcW;
    let drawH = srcH;
    const longest = Math.max(canvasW, canvasH);
    if (longest > maxDim) {
        const downScale = maxDim / longest;
        canvasW = Math.max(1, Math.round(canvasW * downScale));
        canvasH = Math.max(1, Math.round(canvasH * downScale));
        drawW = Math.max(1, Math.round(srcW * downScale));
        drawH = Math.max(1, Math.round(srcH * downScale));
    }

    const totalPadX = Math.max(0, canvasW - drawW);
    const totalPadY = Math.max(0, canvasH - drawH);

    let drawX = Math.floor(totalPadX / 2);
    let drawY = Math.floor(totalPadY / 2);
    if (alignment === "start") {
        drawX = marginPct > 0 ? Math.round((canvasW * marginPct) / 100) : 0;
        drawY = marginPct > 0 ? Math.round((canvasH * marginPct) / 100) : 0;
        drawX = Math.min(totalPadX, Math.max(0, drawX));
        drawY = Math.min(totalPadY, Math.max(0, drawY));
    } else if (alignment === "end") {
        const edgePadX = marginPct > 0 ? Math.round((canvasW * marginPct) / 100) : 0;
        const edgePadY = marginPct > 0 ? Math.round((canvasH * marginPct) / 100) : 0;
        drawX = Math.max(0, totalPadX - Math.min(totalPadX, edgePadX));
        drawY = Math.max(0, totalPadY - Math.min(totalPadY, edgePadY));
    }

    const paddingLeft = drawX;
    const paddingRight = Math.max(0, canvasW - drawW - drawX);
    const paddingTop = drawY;
    const paddingBottom = Math.max(0, canvasH - drawH - drawY);

    let direction: PaddedCanvasLayout["direction"] = "none";
    const hasX = paddingLeft > 0 || paddingRight > 0;
    const hasY = paddingTop > 0 || paddingBottom > 0;
    if (hasX && hasY) {
        direction = "both";
    } else if (hasY) {
        direction = "vertical";
    } else if (hasX) {
        direction = "horizontal";
    }

    return {
        canvasWidth: canvasW,
        canvasHeight: canvasH,
        drawX,
        drawY,
        drawWidth: drawW,
        drawHeight: drawH,
        paddingTop,
        paddingBottom,
        paddingLeft,
        paddingRight,
        direction,
    };
}

/**
 * Canvas へ余白付き画像をレンダリングする
 */
export function renderPaddedImageToCanvas(
    canvas: HTMLCanvasElement,
    image: CanvasImageSource,
    layout: PaddedCanvasLayout,
    options: {
        backgroundColor: string;
        transparent: boolean;
        outputFormat?: PaddingOutputFormat;
    },
): void {
    canvas.width = layout.canvasWidth;
    canvas.height = layout.canvasHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.clearRect(0, 0, layout.canvasWidth, layout.canvasHeight);

    const forceOpaque = options.outputFormat === "image/jpeg";
    if (!options.transparent || forceOpaque) {
        ctx.fillStyle = options.transparent ? "#ffffff" : normalizeHexColor(options.backgroundColor, "#ffffff");
        ctx.fillRect(0, 0, layout.canvasWidth, layout.canvasHeight);
    }

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(image, layout.drawX, layout.drawY, layout.drawWidth, layout.drawHeight);
}

/**
 * 画像外周ピクセルの平均色（16進数HEX）を抽出する
 */
export function extractEdgeAverageHexColor(image: CanvasImageSource, width: number, height: number): string {
    const sampleSize = 32;
    const canvas = document.createElement("canvas");
    canvas.width = sampleSize;
    canvas.height = sampleSize;
    const ctx = canvas.getContext("2d");
    if (!ctx || width <= 0 || height <= 0) return "#ffffff";

    ctx.drawImage(image, 0, 0, sampleSize, sampleSize);
    const data = ctx.getImageData(0, 0, sampleSize, sampleSize).data;

    let rSum = 0;
    let gSum = 0;
    let bSum = 0;
    let count = 0;

    for (let y = 0; y < sampleSize; y++) {
        for (let x = 0; x < sampleSize; x++) {
            const isEdge = x === 0 || y === 0 || x === sampleSize - 1 || y === sampleSize - 1;
            if (!isEdge) continue;
            const idx = (y * sampleSize + x) * 4;
            const alpha = data[idx + 3];
            if (alpha < 16) continue;
            rSum += data[idx];
            gSum += data[idx + 1];
            bSum += data[idx + 2];
            count++;
        }
    }

    if (count === 0) return "#ffffff";
    const toHex = (n: number) => Math.round(clampFiniteNumber(n, 0, 255, 255)).toString(16).padStart(2, "0");
    return `#${toHex(rSum / count)}${toHex(gSum / count)}${toHex(bSum / count)}`;
}

export function buildPaddedFileName(
    originalName: string,
    presetId: AspectRatioPresetId,
    outputFormat: PaddingOutputFormat,
): string {
    const base = originalName.replace(/\.[^/.]+$/, "") || "image";
    const ratioTag = presetId === "custom" ? "custom" : presetId.replace(":", "x");
    const ext = outputFormat === "image/jpeg" ? "jpg" : outputFormat === "image/webp" ? "webp" : "png";
    return `${base}_padded_${ratioTag}.${ext}`;
}
