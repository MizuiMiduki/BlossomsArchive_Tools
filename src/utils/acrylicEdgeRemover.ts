import { clampFinite } from "./arCameraOverlay";

export interface AcrylicInpaintOptions {
    /** 0..1: 高いほどキャラクター側の濃い輪郭線を取り込まず、周囲の背景色で縁を埋める */
    characterProtectStrength?: number;
    /** 修復反復の上限パス数 */
    maxPasses?: number;
}

/**
 * アクリルスタンド・アクリルフィギュア特有の「透明な縁の白反射・エッジ二重線」を
 * 画像の輝度勾配・ハイライト細線から自動検出し、消去マスク (0..255) を生成する。
 */
export function detectAcrylicEdgeMaskPixels(
    rgba: Uint8ClampedArray,
    width: number,
    height: number,
    sensitivity = 0.55,
): Uint8Array {
    const safeW = Math.max(1, Math.floor(clampFinite(width, 1, 4096, 1)));
    const safeH = Math.max(1, Math.floor(clampFinite(height, 1, 4096, 1)));
    const total = safeW * safeH;
    const mask = new Uint8Array(total);
    if (rgba.length < total * 4 || safeW < 4 || safeH < 4) return mask;

    const sens = clampFinite(sensitivity, 0.1, 1.0, 0.55);
    const lum = new Float32Array(total);
    for (let i = 0; i < total; i++) {
        const o = i * 4;
        lum[i] = (0.2126 * rgba[o] + 0.7152 * rgba[o + 1] + 0.0722 * rgba[o + 2]) / 255;
    }

    // 1. 局所エッジ強度 + 細線ハイライト(周囲より明るい光沢縁)を検出
    const gradThreshold = 0.16 - sens * 0.09; // 0.07..0.151
    const rimThreshold = 0.075 - sens * 0.04; // 0.035..0.071
    const rawMask = new Uint8Array(total);

    for (let y = 2; y < safeH - 2; y++) {
        for (let x = 2; x < safeW - 2; x++) {
            const p = y * safeW + x;
            const c = lum[p];
            const gx = Math.abs(lum[p + 1] - lum[p - 1]);
            const gy = Math.abs(lum[p + safeW] - lum[p - safeW]);
            const grad = Math.hypot(gx, gy);

            // 少し離れた周囲4近傍との輝度差（細い透明縁の反射は周囲より明るい or 二重輪郭）
            const avgOuter =
                (lum[p - 2] + lum[p + 2] + lum[p - safeW * 2] + lum[p + safeW * 2]) * 0.25;
            const localRidge = c - avgOuter;

            const o = p * 4;
            const maxC = Math.max(rgba[o], rgba[o + 1], rgba[o + 2]);
            const minC = Math.min(rgba[o], rgba[o + 1], rgba[o + 2]);
            const sat = maxC > 0 ? (maxC - minC) / maxC : 0;

            // 無彩色寄りの光沢エッジ、または強い細線輪郭
            if ((grad >= gradThreshold && sat < 0.45 && localRidge >= rimThreshold * 0.4) || localRidge >= rimThreshold) {
                rawMask[p] = 255;
            }
        }
    }

    // 2. 孤立ノイズを除去し、縁の厚みを 2px 膨張させてプラスチック縁を確実に覆う
    for (let y = 2; y < safeH - 2; y++) {
        for (let x = 2; x < safeW - 2; x++) {
            const p = y * safeW + x;
            if (rawMask[p] === 0) continue;
            let neighbors = 0;
            if (rawMask[p - 1] > 0) neighbors++;
            if (rawMask[p + 1] > 0) neighbors++;
            if (rawMask[p - safeW] > 0) neighbors++;
            if (rawMask[p + safeW] > 0) neighbors++;
            if (neighbors < 1) continue;

            for (let dy = -1; dy <= 1; dy++) {
                for (let dx = -1; dx <= 1; dx++) {
                    const np = (y + dy) * safeW + (x + dx);
                    mask[np] = 255;
                }
            }
        }
    }

    return mask;
}

/**
 * ブラシストロークを補間してマスク (0..255) に描画または消去する。
 */
export function paintMaskBrushStroke(
    mask: Uint8Array,
    width: number,
    height: number,
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    radiusPx: number,
    eraseMask = false,
): void {
    const safeW = Math.max(1, Math.floor(clampFinite(width, 1, 4096, 1)));
    const safeH = Math.max(1, Math.floor(clampFinite(height, 1, 4096, 1)));
    if (mask.length < safeW * safeH) return;

    const r = clampFinite(radiusPx, 1, 256, 14);
    const dist = Math.hypot(x1 - x0, y1 - y0);
    const steps = Math.max(1, Math.ceil(dist / Math.max(1, r * 0.35)));
    const rSq = r * r;
    const innerR = r * 0.72;

    for (let s = 0; s <= steps; s++) {
        const t = steps === 0 ? 0 : s / steps;
        const cx = x0 + (x1 - x0) * t;
        const cy = y0 + (y1 - y0) * t;
        const minX = Math.max(0, Math.floor(cx - r));
        const maxX = Math.min(safeW - 1, Math.ceil(cx + r));
        const minY = Math.max(0, Math.floor(cy - r));
        const maxY = Math.min(safeH - 1, Math.ceil(cy + r));

        for (let py = minY; py <= maxY; py++) {
            const dy = py - cy;
            for (let px = minX; px <= maxX; px++) {
                const dx = px - cx;
                const dSq = dx * dx + dy * dy;
                if (dSq > rSq) continue;
                const p = py * safeW + px;
                if (eraseMask) {
                    mask[p] = 0;
                } else {
                    const d = Math.sqrt(dSq);
                    const val =
                        d <= innerR
                            ? 255
                            : Math.round(255 * Math.max(0, (r - d) / Math.max(0.001, r - innerR)));
                    if (val > mask[p]) {
                        mask[p] = val;
                    }
                }
            }
        }
    }
}

/**
 * マスク領域を周辺の背景色で内向きに修復（インペインティング）する。
 * キャラクター側の強い輪郭線や高コントラスト境界からの滲みを抑え、背景側を優先して自然に補間する。
 */
export function inpaintAcrylicEdgeRegion(
    rgba: Uint8ClampedArray,
    mask: Uint8Array,
    width: number,
    height: number,
    options: AcrylicInpaintOptions = {},
): Uint8ClampedArray {
    const safeW = Math.max(1, Math.floor(clampFinite(width, 1, 4096, 1)));
    const safeH = Math.max(1, Math.floor(clampFinite(height, 1, 4096, 1)));
    const total = safeW * safeH;
    const out = new Uint8ClampedArray(rgba);
    if (rgba.length < total * 4 || mask.length < total) return out;

    const protect = clampFinite(options.characterProtectStrength ?? 0.78, 0, 1, 0.78);
    const maxPasses = Math.max(1, Math.min(96, Math.round(options.maxPasses ?? 48)));

    // known[i]: 0=未修復(マスク内), 1=元の有効画素, 2=修復済み画素
    const known = new Uint8Array(total);
    const edgeGrad = new Float32Array(total);
    let remaining = 0;

    for (let i = 0; i < total; i++) {
        if (mask[i] >= 48) {
            known[i] = 0;
            remaining++;
        } else {
            known[i] = 1;
        }
    }
    if (remaining === 0) return out;

    // 元画像の有効画素における局所勾配（強いキャラ輪郭線を検出して取り込みを抑える）
    for (let y = 1; y < safeH - 1; y++) {
        for (let x = 1; x < safeW - 1; x++) {
            const p = y * safeW + x;
            if (known[p] === 0) continue;
            const l = (p - 1) * 4;
            const r = (p + 1) * 4;
            const u = (p - safeW) * 4;
            const d = (p + safeW) * 4;
            const gx =
                Math.abs(rgba[r] - rgba[l]) +
                Math.abs(rgba[r + 1] - rgba[l + 1]) +
                Math.abs(rgba[r + 2] - rgba[l + 2]);
            const gy =
                Math.abs(rgba[d] - rgba[u]) +
                Math.abs(rgba[d + 1] - rgba[u + 1]) +
                Math.abs(rgba[d + 2] - rgba[u + 2]);
            edgeGrad[p] = (gx + gy) / 6;
        }
    }

    const buf = new Uint8ClampedArray(out);
    const nextKnown = new Uint8Array(known);

    for (let pass = 0; pass < maxPasses && remaining > 0; pass++) {
        let filledThisPass = 0;

        for (let y = 0; y < safeH; y++) {
            for (let x = 0; x < safeW; x++) {
                const p = y * safeW + x;
                if (known[p] !== 0) continue;

                let sumR = 0;
                let sumG = 0;
                let sumB = 0;
                let sumW = 0;

                for (let dy = -2; dy <= 2; dy++) {
                    const ny = y + dy;
                    if (ny < 0 || ny >= safeH) continue;
                    for (let dx = -2; dx <= 2; dx++) {
                        if (dx === 0 && dy === 0) continue;
                        const nx = x + dx;
                        if (nx < 0 || nx >= safeW) continue;
                        const np = ny * safeW + nx;
                        if (known[np] === 0) continue;

                        const distW = 1 / Math.max(1, dx * dx + dy * dy);
                        // キャラ側の濃い輪郭線(高勾配画素)よりも滑らかな背景画素を高重みにする
                        const gradPenalty = 1 / (1 + edgeGrad[np] * 0.12 * protect);
                        const w = distW * gradPenalty;
                        const no = np * 4;
                        sumR += buf[no] * w;
                        sumG += buf[no + 1] * w;
                        sumB += buf[no + 2] * w;
                        sumW += w;
                    }
                }

                if (sumW > 0) {
                    const o = p * 4;
                    buf[o] = Math.round(sumR / sumW);
                    buf[o + 1] = Math.round(sumG / sumW);
                    buf[o + 2] = Math.round(sumB / sumW);
                    nextKnown[p] = 2;
                    filledThisPass++;
                    remaining--;
                }
            }
        }

        if (filledThisPass === 0) break;
        known.set(nextKnown);
    }

    // 境界のフェザリング（mask 値 1..255 に応じて滑らかにブレンド）
    for (let i = 0; i < total; i++) {
        const m = mask[i];
        if (m === 0) continue;
        const alpha = m / 255;
        const o = i * 4;
        out[o] = Math.round(rgba[o] * (1 - alpha) + buf[o] * alpha);
        out[o + 1] = Math.round(rgba[o + 1] * (1 - alpha) + buf[o + 1] * alpha);
        out[o + 2] = Math.round(rgba[o + 2] * (1 - alpha) + buf[o + 2] * alpha);
        out[o + 3] = rgba[o + 3];
    }

    return out;
}

/**
 * 消去マスクを視覚確認用の半透明カラーオーバーレイ RGBA に変換する。
 */
export function buildMaskOverlayPixels(
    mask: Uint8Array,
    width: number,
    height: number,
): Uint8ClampedArray {
    const safeW = Math.max(1, Math.floor(clampFinite(width, 1, 4096, 1)));
    const safeH = Math.max(1, Math.floor(clampFinite(height, 1, 4096, 1)));
    const total = safeW * safeH;
    const out = new Uint8ClampedArray(total * 4);
    if (mask.length < total) return out;

    for (let i = 0; i < total; i++) {
        const m = mask[i];
        if (m === 0) continue;
        const o = i * 4;
        out[o] = 244;
        out[o + 1] = 63;
        out[o + 2] = 94;
        out[o + 3] = Math.round(m * 0.55);
    }
    return out;
}
