import {
    clampFinite,
    estimateEnvironmentLighting,
    type EnvironmentLighting,
} from "./arCameraOverlay";

export interface CharacterHitBounds {
    id: string;
    posXPercent: number;
    posYPercent: number;
    scale: number;
    cameraDistanceM: number;
    aspectRatio: number;
    footCenterXRatio: number;
    footBottomYRatio: number;
}

/**
 * 複数キャラクターを奥行き順（カメラ距離が遠い＝大きい順、同距離なら画面上側の奥＝posYPercentが小さい順）に並べる
 */
export function sortCharacterLayersByDepth<T extends { cameraDistanceM: number; posYPercent: number }>(
    layers: readonly T[],
): T[] {
    return [...layers].sort((a, b) => {
        const distDiff = b.cameraDistanceM - a.cameraDistanceM;
        if (Math.abs(distDiff) > 0.05) return distDiff;
        return a.posYPercent - b.posYPercent;
    });
}

/**
 * キャンバス上の正規化座標 (nx, ny: 0..1) から、手前側優先でヒットするキャラクターIDを返す
 */
export function hitTestCharacterLayer(
    orderedLayersBackToFront: readonly CharacterHitBounds[],
    nx: number,
    ny: number,
): string | null {
    const safeX = clampFinite(nx, -1, 2, 0.5);
    const safeY = clampFinite(ny, -1, 2, 0.5);

    // 手前（配列末尾）から順にヒット判定
    for (let i = orderedLayersBackToFront.length - 1; i >= 0; i--) {
        const item = orderedLayersBackToFront[i];
        const drawHRatio = 0.62 * clampFinite(item.scale, 0.1, 4.0, 0.65);
        const drawWRatio = drawHRatio * clampFinite(item.aspectRatio, 0.1, 5.0, 0.5);
        const footX = item.posXPercent / 100;
        const footY = item.posYPercent / 100;

        const left = footX - drawWRatio * item.footCenterXRatio;
        const right = left + drawWRatio;
        const top = footY - drawHRatio * item.footBottomYRatio;
        const bottom = top + drawHRatio;

        // 操作しやすいようわずかに余白を持たせて判定
        const padX = Math.max(0.025, drawWRatio * 0.08);
        const padY = Math.max(0.025, drawHRatio * 0.04);
        if (
            safeX >= left - padX &&
            safeX <= right + padX &&
            safeY >= top - padY &&
            safeY <= bottom + padY
        ) {
            return item.id;
        }
    }
    return null;
}

/**
 * 背景画像の全体環境光と、キャラクター立ち位置周辺の局所環境光をブレンドして推定する
 * （日向と日陰でキャラごとの色味・明るさを自然に変化させるため）
 */
export function estimateLocalEnvironmentLighting(
    rgba: Uint8ClampedArray,
    width: number,
    height: number,
    nx: number,
    ny: number,
): EnvironmentLighting {
    const globalLighting = estimateEnvironmentLighting(rgba, width, height);
    const safeW = Math.max(1, Math.floor(clampFinite(width, 1, 2048, 1)));
    const safeH = Math.max(1, Math.floor(clampFinite(height, 1, 2048, 1)));
    if (rgba.length < safeW * safeH * 4) return globalLighting;

    const cx = clampFinite(nx, 0.05, 0.95, 0.5) * (safeW - 1);
    const cy = clampFinite(ny, 0.05, 0.95, 0.78) * (safeH - 1);
    const rx = Math.max(2, safeW * 0.16);
    const ry = Math.max(2, safeH * 0.22);

    let sumR = 0;
    let sumG = 0;
    let sumB = 0;
    let sumLum = 0;
    let count = 0;

    const y0 = Math.max(0, Math.floor(cy - ry));
    const y1 = Math.min(safeH - 1, Math.ceil(cy + ry * 0.4));
    const x0 = Math.max(0, Math.floor(cx - rx));
    const x1 = Math.min(safeW - 1, Math.ceil(cx + rx));

    for (let y = y0; y <= y1; y++) {
        for (let x = x0; x <= x1; x++) {
            const p = (y * safeW + x) * 4;
            const r = rgba[p];
            const g = rgba[p + 1];
            const b = rgba[p + 2];
            sumR += r;
            sumG += g;
            sumB += b;
            sumLum += (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
            count++;
        }
    }

    if (count === 0) return globalLighting;
    const localR = sumR / count;
    const localG = sumG / count;
    const localB = sumB / count;
    const localLum = sumLum / count;

    // 局所60% + 全体40% で自然にブレンド
    const lum = clampFinite(localLum * 0.6 + globalLighting.luminance * 0.4, 0, 1, 0.55);
    return {
        luminance: lum,
        ambientColor: {
            r: Math.round(localR * 0.6 + globalLighting.ambientColor.r * 0.4),
            g: Math.round(localG * 0.6 + globalLighting.ambientColor.g * 0.4),
            b: Math.round(localB * 0.6 + globalLighting.ambientColor.b * 0.4),
        },
        suggestedAzimuthDeg: globalLighting.suggestedAzimuthDeg,
        suggestedShadowOpacity: clampFinite(0.2 + lum * 0.42, 0.15, 0.75, 0.45),
        brightnessMultiplier: clampFinite(0.8 + lum * 0.44, 0.78, 1.14, 1.0),
    };
}

export interface DepthSegmentedLayer {
    /** 0 = 最前面（手前）、大きいほど奥 */
    index: number;
    label: string;
    regionSummary: string;
    minDepth: number;
    maxDepth: number;
    meanDepth: number;
    pixelRatio: number;
    estimatedDistanceM: number;
    maskRgba: Uint8ClampedArray;
    thumbnailDataUrl?: string;
}

const DEPTH_BAND_NAMES_4 = ["最前面", "近景", "中景", "遠景・背景"] as const;

function describeRegionHint(avgX: number, avgY: number, coverage: number): string {
    if (coverage >= 0.6) return "全体";
    const vPart = avgY < 0.36 ? "上部" : avgY > 0.64 ? "下部" : "中央";
    const hPart = avgX < 0.36 ? "左" : avgX > 0.64 ? "右" : "";
    return hPart ? `${hPart}${vPart}` : vPart;
}

function describeColorToneHint(avgR: number, avgG: number, avgB: number): string {
    const lum = (0.2126 * avgR + 0.7152 * avgG + 0.0722 * avgB) / 255;
    const maxC = Math.max(avgR, avgG, avgB);
    const minC = Math.min(avgR, avgG, avgB);
    const sat = maxC > 0 ? (maxC - minC) / maxC : 0;
    if (sat >= 0.16) {
        if (avgB > avgR + 18 && avgB >= avgG) return "青・空系";
        if (avgG > avgR + 14 && avgG > avgB + 10) return "緑系";
        if (avgR > avgB + 20) return "暖色系";
    }
    if (lum >= 0.72) return "明るめ";
    if (lum <= 0.28) return "暗め";
    return "";
}

function buildLayerLabel(index: number, count: number, regionSummary: string): string {
    const band =
        count === 4 && index >= 0 && index < DEPTH_BAND_NAMES_4.length
            ? DEPTH_BAND_NAMES_4[index]
            : index === 0
              ? "最前面"
              : index === count - 1
                ? "遠景・背景"
                : `中間層${index}`;
    return regionSummary ? `${band}（${regionSummary}）` : band;
}

function buildLayerThumbnailDataUrl(
    maskRgba: Uint8ClampedArray,
    maskW: number,
    maskH: number,
    guideRgba?: Uint8ClampedArray,
    guideW?: number,
    guideH?: number,
): string | undefined {
    if (!guideRgba || !guideW || !guideH || guideW < 2 || guideH < 2) return undefined;
    if (typeof document === "undefined") return undefined;
    try {
        const maxThumb = 64;
        const ratio = Math.min(1, maxThumb / Math.max(maskW, maskH));
        const tw = Math.max(8, Math.round(maskW * ratio));
        const th = Math.max(8, Math.round(maskH * ratio));
        const canvas = document.createElement("canvas");
        canvas.width = tw;
        canvas.height = th;
        const ctx = canvas.getContext("2d");
        if (!ctx) return undefined;
        const out = new Uint8ClampedArray(tw * th * 4);
        for (let ty = 0; ty < th; ty++) {
            const my = Math.min(maskH - 1, Math.floor((ty / th) * maskH));
            const gy = Math.min(guideH - 1, Math.floor((ty / th) * guideH));
            for (let tx = 0; tx < tw; tx++) {
                const mx = Math.min(maskW - 1, Math.floor((tx / tw) * maskW));
                const gx = Math.min(guideW - 1, Math.floor((tx / tw) * guideW));
                const a = maskRgba[(my * maskW + mx) * 4 + 3];
                const go = (gy * guideW + gx) * 4;
                const to = (ty * tw + tx) * 4;
                out[to] = guideRgba[go];
                out[to + 1] = guideRgba[go + 1];
                out[to + 2] = guideRgba[go + 2];
                out[to + 3] = a;
            }
        }
        ctx.putImageData(new ImageData(out, tw, th), 0, 0);
        return canvas.toDataURL("image/png");
    } catch {
        return undefined;
    }
}

/**
 * AI深度マップから写真を「手前→奥」の複数オブジェクトレイヤーに分割し、
 * 各レイヤーの位置・色傾向ラベル、サムネイル、アルファマスク RGBA を生成する。
 */
export function segmentDepthIntoObjectLayers(
    normalizedDepth: Float32Array,
    width: number,
    height: number,
    layerCount = 4,
    guideRgba?: Uint8ClampedArray,
    guideWidth?: number,
    guideHeight?: number,
): DepthSegmentedLayer[] {
    const safeW = Math.max(1, Math.floor(clampFinite(width, 1, 2048, 1)));
    const safeH = Math.max(1, Math.floor(clampFinite(height, 1, 2048, 1)));
    const total = safeW * safeH;
    const count = Math.max(2, Math.min(6, Math.round(clampFinite(layerCount, 2, 6, 4))));
    if (normalizedDepth.length < total) return [];

    // 高速な分位点計算のため最大 16,384 サンプルを均等抽出
    const step = Math.max(1, Math.floor(total / 16384));
    const samples: number[] = [];
    for (let i = 0; i < total; i += step) {
        const d = normalizedDepth[i];
        samples.push(Number.isFinite(d) ? Math.max(0, Math.min(1, d)) : 0.5);
    }
    samples.sort((a, b) => b - a); // 降順（手前 1.0 -> 奥 0.0）

    const boundaries: number[] = [1.0];
    for (let k = 1; k < count; k++) {
        const idx = Math.min(samples.length - 1, Math.max(0, Math.floor((k / count) * samples.length)));
        const prev = boundaries[k - 1];
        const candidate = samples[idx];
        // 単調非増加を保証し、極端に狭い帯域を避ける
        boundaries.push(Math.min(prev - 0.02, Math.max(0.02 * (count - k), candidate)));
    }
    boundaries.push(0.0);

    const feather = 0.025;
    const hasGuide =
        guideRgba &&
        guideWidth &&
        guideHeight &&
        guideRgba.length >= guideWidth * guideHeight * 4;
    const layers: DepthSegmentedLayer[] = [];

    for (let i = 0; i < count; i++) {
        const maxDepth = boundaries[i];
        const minDepth = boundaries[i + 1];
        const maskRgba = new Uint8ClampedArray(total * 4);
        let depthSum = 0;
        let activePixels = 0;
        let sumX = 0;
        let sumY = 0;
        let sumR = 0;
        let sumG = 0;
        let sumB = 0;
        let colorCount = 0;

        for (let py = 0; py < safeH; py++) {
            const ny = (py + 0.5) / safeH;
            const gy = hasGuide
                ? Math.min(guideHeight! - 1, Math.floor((py / safeH) * guideHeight!))
                : 0;
            for (let px = 0; px < safeW; px++) {
                const p = py * safeW + px;
                const raw = normalizedDepth[p];
                const d = Number.isFinite(raw) ? Math.max(0, Math.min(1, raw)) : 0.5;
                let alpha = 0;
                const inBand = i === count - 1 ? d <= maxDepth : d >= minDepth && d <= maxDepth;
                if (i === count - 1) {
                    alpha = 255;
                } else if (d >= minDepth - feather) {
                    const t = d >= minDepth ? 1 : (d - (minDepth - feather)) / feather;
                    alpha = Math.round(Math.max(0, Math.min(1, t)) * 255);
                }
                if (inBand) {
                    depthSum += d;
                    activePixels++;
                    sumX += (px + 0.5) / safeW;
                    sumY += ny;
                    if (hasGuide) {
                        const gx = Math.min(guideWidth! - 1, Math.floor((px / safeW) * guideWidth!));
                        const go = (gy * guideWidth! + gx) * 4;
                        sumR += guideRgba![go];
                        sumG += guideRgba![go + 1];
                        sumB += guideRgba![go + 2];
                        colorCount++;
                    }
                }
                const o = p * 4;
                maskRgba[o] = 255;
                maskRgba[o + 1] = 255;
                maskRgba[o + 2] = 255;
                maskRgba[o + 3] = alpha;
            }
        }

        const meanDepth =
            activePixels > 0
                ? depthSum / activePixels
                : (minDepth + maxDepth) * 0.5;
        const pixelRatio = activePixels / Math.max(1, total);
        const estimatedDistanceM =
            Math.round(clampFinite(0.6 + (1 - meanDepth) * 14, 0.5, 25, 3) * 10) / 10;

        const avgX = activePixels > 0 ? sumX / activePixels : 0.5;
        const avgY = activePixels > 0 ? sumY / activePixels : 0.5;
        const regionHint = describeRegionHint(avgX, avgY, pixelRatio);
        const toneHint =
            colorCount > 0
                ? describeColorToneHint(sumR / colorCount, sumG / colorCount, sumB / colorCount)
                : "";
        const regionSummary = toneHint ? `${regionHint}・${toneHint}` : regionHint;

        layers.push({
            index: i,
            label: buildLayerLabel(i, count, regionSummary),
            regionSummary,
            minDepth: Math.round(minDepth * 1000) / 1000,
            maxDepth: Math.round(maxDepth * 1000) / 1000,
            meanDepth: Math.round(meanDepth * 1000) / 1000,
            pixelRatio: Math.round(pixelRatio * 1000) / 1000,
            estimatedDistanceM,
            maskRgba,
            thumbnailDataUrl: buildLayerThumbnailDataUrl(
                maskRgba,
                safeW,
                safeH,
                guideRgba,
                guideWidth,
                guideHeight,
            ),
        });
    }

    return layers;
}

/**
 * 立ち絵の足元深度（0=最奥, 1=最手前）から、
 * どの背景レイヤーの隙間 (0=最前面 .. layers.length=最背面) に挟み込むべきかを推奨する。
 */
export function recommendInsertSlotForDepth(
    layers: readonly DepthSegmentedLayer[],
    characterDepth: number,
): number {
    if (layers.length === 0) return 0;
    const safeDepth = clampFinite(characterDepth, 0, 1, 0.5);
    let slot = 0;
    for (let i = 0; i < layers.length; i++) {
        if (layers[i].meanDepth > safeDepth + 0.04) {
            slot = i + 1;
        } else {
            break;
        }
    }
    return Math.max(0, Math.min(layers.length, slot));
}

/**
 * 指定距離 (m) から、分割済み背景レイヤーのどこに挟み込むべきかを算出する。
 * 距離を小さくすると手前へ、大きくすると奥のオブジェクト後ろへ移動する。
 */
export function recommendInsertSlotForDistance(
    layers: readonly DepthSegmentedLayer[],
    distanceM: number,
): number {
    if (layers.length === 0) return 0;
    const safeDist = clampFinite(distanceM, 0.05, 100, 2.5);
    let slot = 0;
    for (let i = 0; i < layers.length; i++) {
        if (layers[i].estimatedDistanceM < safeDist - 0.1) {
            slot = i + 1;
        } else {
            break;
        }
    }
    return Math.max(0, Math.min(layers.length, slot));
}

/**
 * 高解像度の背景写真・立ち絵をプレビュー用の適正サイズキャンバスへ1度だけ縮小キャッシュする。
 * プレビュー描画やドラッグ時のメインスレッド負荷を大幅に削減する。
 */
export function buildDownscaledPreviewCanvas(
    source: CanvasImageSource,
    srcW: number,
    srcH: number,
    maxDim = 1280,
): HTMLCanvasElement {
    const safeW = Math.max(1, Math.round(clampFinite(srcW, 1, 16384, 1)));
    const safeH = Math.max(1, Math.round(clampFinite(srcH, 1, 16384, 1)));
    const safeMax = Math.max(64, Math.round(clampFinite(maxDim, 64, 4096, 1280)));
    const ratio = Math.min(1, safeMax / Math.max(safeW, safeH));
    const dstW = Math.max(1, Math.round(safeW * ratio));
    const dstH = Math.max(1, Math.round(safeH * ratio));
    const canvas = document.createElement("canvas");
    canvas.width = dstW;
    canvas.height = dstH;
    const ctx = canvas.getContext("2d");
    if (ctx) {
        ctx.imageSmoothingEnabled = true;
        if ("imageSmoothingQuality" in ctx) {
            ctx.imageSmoothingQuality = "medium";
        }
        ctx.drawImage(source, 0, 0, dstW, dstH);
    }
    return canvas;
}

export interface OpticalBlendParams {
    brightness: number;
    saturate: number;
    edgeBlurPx: number;
    lightWrapBlurPx: number;
    lightWrapAlpha: number;
}

/**
 * 背景輝度と馴染ませ強度から、光学的な回り込み光 (Light Wrap)・エッジ馴染ませ・
 * 夜景〜日中に対応した自然な明度補正を算出する。
 */
export function computeOpticalBlendParams(
    luminance: number,
    ambientStrength: number,
    userEdgeSoftnessPx: number,
    charHeightPx: number,
): OpticalBlendParams {
    const lum = clampFinite(luminance, 0, 1, 0.5);
    const strength = clampFinite(ambientStrength, 0, 1.5, 1.0);
    // 夜景など暗い背景では浮かないように少し輝度を抑え、明るい環境では発色を保つ
    const baseBrightness =
        lum < 0.38
            ? clampFinite(0.72 + (lum / 0.38) * 0.24, 0.72, 0.96, 0.86)
            : clampFinite(0.96 + (lum - 0.38) * 0.22, 0.96, 1.1, 1.0);
    const brightness = 1 + (baseBrightness - 1) * Math.min(1.15, strength);
    const baseSaturate = clampFinite(0.86 + lum * 0.16, 0.84, 1.04, 0.96);
    const saturate = 1 + (baseSaturate - 1) * Math.min(1.1, strength);

    const edgeBlurPx = clampFinite(
        Math.max(userEdgeSoftnessPx, 0.45 * Math.min(1, strength)),
        0,
        1.5,
        0.45,
    );
    const lightWrapBlurPx = clampFinite(
        (charHeightPx / 420) * (8 + (1 - lum) * 6),
        4,
        24,
        10,
    );
    const lightWrapAlpha = clampFinite((0.24 + (1 - lum) * 0.22) * strength, 0, 0.6, 0.3);

    return {
        brightness,
        saturate,
        edgeBlurPx,
        lightWrapBlurPx,
        lightWrapAlpha,
    };
}

/**
 * 距離 (m) に対応する手前遮蔽しきい値 (0.08..0.94) を概算する。
 */
export function estimateOcclusionThresholdForDistance(distanceM: number): number {
    const safeDist = clampFinite(distanceM, 0.05, 100, 2.5);
    const estDepth = clampFinite(1 - (safeDist - 0.6) / 14, 0.02, 0.96, 0.55);
    return Math.round(clampFinite(estDepth + 0.06, 0.08, 0.94, 0.55) * 100) / 100;
}
