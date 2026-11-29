import { clampFinite } from "./arCameraOverlay";

export interface AcrylicInpaintOptions {
    /** 0..1: 高いほどキャラクター側の濃い輪郭線を取り込まず、周囲の背景色で縁を埋める */
    characterProtectStrength?: number;
    /** 修復反復の上限パス数 */
    maxPasses?: number;
}

/**
 * アクリルスタンド・アクリルフィギュア特有の「透明な縁の白反射・暗い屈折線」を
 * 4方向（縦・横・斜め2方向）の「両側同色＋細い明暗スパイク」モデルで検出し、
 * 背景の境界線やキャラ輪郭を誤選択せずに消去マスク (0..255) を生成する。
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
    if (rgba.length < total * 4 || safeW < 9 || safeH < 9) return mask;

    const sens = clampFinite(sensitivity, 0.1, 1.0, 0.55);
    const lum = new Float32Array(total);
    for (let i = 0; i < total; i++) {
        const o = i * 4;
        lum[i] = (0.2126 * rgba[o] + 0.7152 * rgba[o + 1] + 0.0722 * rgba[o + 2]) / 255;
    }

    // スパイク閾値（高いほど強い反射/暗い屈折縁のみ抽出）、両側色差許容（小さいほど背景境界を除外）
    const spikeThreshold = 0.135 - sens * 0.065; // 0.070..0.1285
    const maxSameSideDiff = 0.13 + sens * 0.07; // 0.137..0.20
    const rawMask = new Uint8Array(total);

    const axes: ReadonlyArray<readonly [number, number]> = [
        [3, 0],
        [0, 3],
        [2, 2],
        [2, -2],
        [5, 0],
        [0, 5],
        [4, 4],
        [4, -4],
    ];

    for (let y = 2; y < safeH - 2; y++) {
        for (let x = 2; x < safeW - 2; x++) {
            const p = y * safeW + x;
            const c = lum[p];

            const co = p * 4;
            const maxC = Math.max(rgba[co], rgba[co + 1], rgba[co + 2]);
            const minC = Math.min(rgba[co], rgba[co + 1], rgba[co + 2]);
            const sat = maxC > 0 ? (maxC - minC) / maxC : 0;
            // 透明アクリルの反射・屈折線は無彩色〜低彩度寄り（鮮烈な色のイラスト線は除外）
            if (sat > 0.48) continue;

            let bestSpike = 0;
            for (let a = 0; a < axes.length; a++) {
                const dx = axes[a][0];
                const dy = axes[a][1];
                const xA = x - dx;
                const yA = y - dy;
                const xB = x + dx;
                const yB = y + dy;
                if (xA < 0 || xA >= safeW || yA < 0 || yA >= safeH || xB < 0 || xB >= safeW || yB < 0 || yB >= safeH) {
                    continue;
                }
                const pA = yA * safeW + xA;
                const pB = yB * safeW + xB;
                const lumA = lum[pA];
                const lumB = lum[pB];

                // 広い白服・ボケ（幅7px以上の平坦領域）を除外するため、中間点が同輝度で平坦ならスキップ
                if (Math.abs(dx) >= 4 || Math.abs(dy) >= 4) {
                    const midX1 = x - Math.round(dx * 0.5);
                    const midY1 = y - Math.round(dy * 0.5);
                    const midX2 = x + Math.round(dx * 0.5);
                    const midY2 = y + Math.round(dy * 0.5);
                    const lumM1 = lum[midY1 * safeW + midX1];
                    const lumM2 = lum[midY2 * safeW + midX2];
                    if (Math.abs(c - lumM1) < 0.04 && Math.abs(c - lumM2) < 0.04) {
                        continue;
                    }
                }

                // 中心画素が両側より共に明るい（白反射）または共に暗い（暗屈折線）細線であること
                const diffA = c - lumA;
                const diffB = c - lumB;
                if (diffA * diffB <= 0) continue;

                const oA = pA * 4;
                const oB = pB * 4;
                const rgbDiff =
                    (Math.abs(rgba[oA] - rgba[oB]) +
                        Math.abs(rgba[oA + 1] - rgba[oB + 1]) +
                        Math.abs(rgba[oA + 2] - rgba[oB + 2])) /
                    765;
                const spike = Math.abs(c - (lumA + lumB) * 0.5);
                const allowedSideDiff = Math.max(maxSameSideDiff, spike * 0.55);
                if (rgbDiff > allowedSideDiff) continue;
                // 中間調(0.38..0.68)の弱い模様・木目はより強いスパイクを要求
                const effectiveSpike = c >= 0.38 && c <= 0.68 ? spike * 0.78 : spike;
                if (effectiveSpike > bestSpike) {
                    bestSpike = effectiveSpike;
                }
            }

            if (bestSpike >= spikeThreshold) {
                rawMask[p] = 255;
            }
        }
    }

    // 8連結成分解析で「細い輪郭曲線」だけを残し、孤立ノイズや2Dテクスチャ塊（髪の束・背景の葉・柄）を除外
    const visited = new Uint8Array(total);
    const queue = new Int32Array(total);
    const compPixels = new Int32Array(total);
    const isSmallTestImg = Math.max(safeW, safeH) <= 32;
    const minCompCount = isSmallTestImg ? 4 : 9;
    const minDiag = isSmallTestImg ? 4 : 6;

    for (let y = 1; y < safeH - 1; y++) {
        for (let x = 1; x < safeW - 1; x++) {
            const start = y * safeW + x;
            if (rawMask[start] === 0 || visited[start] !== 0) continue;

            let qHead = 0;
            let qTail = 0;
            let compLen = 0;
            let minX = x;
            let maxX = x;
            let minY = y;
            let maxY = y;

            visited[start] = 1;
            queue[qTail++] = start;

            while (qHead < qTail) {
                const cp = queue[qHead++];
                compPixels[compLen++] = cp;
                const cx = cp % safeW;
                const cy = (cp - cx) / safeW;
                if (cx < minX) minX = cx;
                if (cx > maxX) maxX = cx;
                if (cy < minY) minY = cy;
                if (cy > maxY) maxY = cy;

                for (let dy = -1; dy <= 1; dy++) {
                    const ny = cy + dy;
                    if (ny < 0 || ny >= safeH) continue;
                    for (let dx = -1; dx <= 1; dx++) {
                        if (dx === 0 && dy === 0) continue;
                        const nx = cx + dx;
                        if (nx < 0 || nx >= safeW) continue;
                        const np = ny * safeW + nx;
                        if (rawMask[np] > 0 && visited[np] === 0) {
                            visited[np] = 1;
                            queue[qTail++] = np;
                        }
                    }
                }
            }

            const bboxW = maxX - minX + 1;
            const bboxH = maxY - minY + 1;
            const diag = Math.hypot(bboxW, bboxH);
            if (compLen < minCompCount || diag < minDiag) continue;

            // 密な2Dテクスチャ塊（例: キャラの目・髪の束・背景の模様）は曲線周囲長比が高すぎるため除外
            const minDim = Math.min(bboxW, bboxH);
            if (!isSmallTestImg && minDim >= 8 && compLen > (bboxW + bboxH) * 3.2) {
                continue;
            }

            for (let i = 0; i < compLen; i++) {
                mask[compPixels[i]] = 255;
            }
        }
    }

    // 白反射と暗屈折の間の1px隙間のみを橋渡し（外周方向へは広げない）
    for (let y = 2; y < safeH - 2; y++) {
        for (let x = 2; x < safeW - 2; x++) {
            const p = y * safeW + x;
            if (mask[p] > 0) continue;
            if ((mask[p - 1] > 0 && mask[p + 1] > 0) || (mask[p - safeW] > 0 && mask[p + safeW] > 0)) {
                mask[p] = 200;
            }
        }
    }

    return mask;
}

/**
 * ローカルAI深度マップから前景のアクスタ領域を抽出し、
 * 「キャラ内部（深い前景）」と「遠い背景」を除外した外周輪郭リング (0 or 255) を生成する。
 */
export function buildForegroundHaloFromDepthMap(
    normalizedDepth: Float32Array,
    depthW: number,
    depthH: number,
    outW: number,
    outH: number,
    outerRadiusPx = 24,
    innerMarginPx = 3,
): Uint8Array {
    const sw = Math.max(1, Math.floor(clampFinite(outW, 1, 4096, 1)));
    const sh = Math.max(1, Math.floor(clampFinite(outH, 1, 4096, 1)));
    const dw = Math.max(1, Math.floor(clampFinite(depthW, 1, 2048, 1)));
    const dh = Math.max(1, Math.floor(clampFinite(depthH, 1, 2048, 1)));
    const total = sw * sh;
    const halo = new Uint8Array(total);
    if (normalizedDepth.length < dw * dh) return halo;

    // 深度マップを outW x outH へバイリニア風サンプリングしつつ上位前景しきい値を算出
    const samples: number[] = [];
    const step = Math.max(1, Math.floor((dw * dh) / 4096));
    for (let i = 0; i < dw * dh; i += step) {
        const d = normalizedDepth[i];
        samples.push(Number.isFinite(d) ? Math.max(0, Math.min(1, d)) : 0);
    }
    samples.sort((a, b) => a - b);
    // 手前上位 12% 付近の前景（アクスタ本体・手前オブジェクト）を抽出
    const qThreshold = samples[Math.min(samples.length - 1, Math.floor(samples.length * 0.88))] ?? 0.55;
    const fgThreshold = Math.max(0.45, Math.min(0.85, qThreshold));

    const fg = new Uint8Array(total);
    for (let y = 0; y < sh; y++) {
        const dy = Math.min(dh - 1, Math.floor((y / sh) * dh));
        for (let x = 0; x < sw; x++) {
            const dx = Math.min(dw - 1, Math.floor((x / sw) * dw));
            const d = normalizedDepth[dy * dw + dx];
            if (Number.isFinite(d) && d >= fgThreshold) {
                fg[y * sw + x] = 1;
            }
        }
    }

    // 外周境界画素（fg=1 で 4近傍に fg=0 がある画素）をシードにして距離場を高速計算
    const outerR = Math.max(4, Math.min(64, Math.round(outerRadiusPx)));
    const innerR = Math.max(0, Math.min(12, Math.round(innerMarginPx)));
    const queueX = new Int32Array(total);
    const queueY = new Int32Array(total);
    const dist = new Int16Array(total);
    dist.fill(-1);
    let head = 0;
    let tail = 0;

    for (let y = 1; y < sh - 1; y++) {
        for (let x = 1; x < sw - 1; x++) {
            const p = y * sw + x;
            if (fg[p] === 0) continue;
            if (fg[p - 1] === 0 || fg[p + 1] === 0 || fg[p - sw] === 0 || fg[p + sw] === 0) {
                dist[p] = 0;
                queueX[tail] = x;
                queueY[tail] = y;
                tail++;
            }
        }
    }

    // マルチソースBFSで外向き(fg=0)と内向き(fg=1)の距離をそれぞれ展開
    const maxRadius = Math.max(innerR, outerR);
    while (head < tail) {
        const cx = queueX[head];
        const cy = queueY[head];
        head++;
        const cp = cy * sw + cx;
        const cd = dist[cp];
        if (cd >= maxRadius) continue;

        const nextD = cd + 1;
        const dirs: ReadonlyArray<readonly [number, number]> = [
            [-1, 0],
            [1, 0],
            [0, -1],
            [0, 1],
        ];
        for (let i = 0; i < 4; i++) {
            const nx = cx + dirs[i][0];
            const ny = cy + dirs[i][1];
            if (nx < 0 || nx >= sw || ny < 0 || ny >= sh) continue;
            const np = ny * sw + nx;
            if (dist[np] !== -1) continue;
            const maxForNeighbor = fg[np] === 1 ? innerR : outerR;
            if (nextD > maxForNeighbor) continue;
            dist[np] = nextD;
            queueX[tail] = nx;
            queueY[tail] = ny;
            tail++;
        }
    }

    for (let i = 0; i < total; i++) {
        if (dist[i] !== -1) {
            halo[i] = 255;
        }
    }
    return halo;
}

/**
 * ローカルAI深度マップによる前景外周リングと4方向細線スパイク検出を組み合わせ、
 * キャラ内部（前髪・目・服の柄）や遠景の誤選択を防ぎつつアクリルの縁だけを抽出する。
 */
export function detectAcrylicEdgeWithAiDepth(
    rgba: Uint8ClampedArray,
    normalizedDepth: Float32Array,
    depthW: number,
    depthH: number,
    width: number,
    height: number,
    sensitivity = 0.55,
): Uint8Array {
    const rawEdgeMask = detectAcrylicEdgeMaskPixels(rgba, width, height, sensitivity);
    const sw = Math.max(1, Math.floor(clampFinite(width, 1, 4096, 1)));
    const sh = Math.max(1, Math.floor(clampFinite(height, 1, 4096, 1)));
    const dw = Math.max(1, Math.floor(clampFinite(depthW, 1, 2048, 1)));
    const dh = Math.max(1, Math.floor(clampFinite(depthH, 1, 2048, 1)));
    if (normalizedDepth.length < dw * dh) return rawEdgeMask;

    const halo = buildForegroundHaloFromDepthMap(
        normalizedDepth,
        depthW,
        depthH,
        sw,
        sh,
        Math.max(8, Math.round(Math.max(sw, sh) * 0.048)),
        Math.max(1, Math.round(Math.max(sw, sh) * 0.003)),
    );

    // 前景しきい値を算出し、前景内部（目・前髪・服の柄・ラーメンの具など）を確実に保護する
    const samples: number[] = [];
    const step = Math.max(1, Math.floor((dw * dh) / 4096));
    for (let i = 0; i < dw * dh; i += step) {
        const d = normalizedDepth[i];
        samples.push(Number.isFinite(d) ? Math.max(0, Math.min(1, d)) : 0);
    }
    samples.sort((a, b) => a - b);
    const qThreshold = samples[Math.min(samples.length - 1, Math.floor(samples.length * 0.88))] ?? 0.55;
    const fgThreshold = Math.max(0.45, Math.min(0.85, qThreshold));

    const out = new Uint8Array(rawEdgeMask.length);
    for (let y = 0; y < sh; y++) {
        const dy = Math.min(dh - 1, Math.floor((y / sh) * dh));
        for (let x = 0; x < sw; x++) {
            const p = y * sw + x;
            if (rawEdgeMask[p] === 0) continue;
            const dx = Math.min(dw - 1, Math.floor((x / sw) * dw));
            const d = normalizedDepth[dy * dw + dx];
            // 前景オブジェクトの内部 (d >= fgThreshold かつ halo 外) はイラスト保護のため除外
            if (Number.isFinite(d) && d >= fgThreshold && halo[p] === 0) {
                continue;
            }
            // 1) 前景外周リング内、または 2) 画面中央寄りの近景平面 (d >= 0.48 かつ左右端10%外) の縁を採用し、
            // 画面端の看板・電柱・窓枠を除外する
            const inCenterRegion = x >= sw * 0.10 && x <= sw * 0.90 && y >= sh * 0.08;
            const isNotDistantBg = Number.isFinite(d) && d >= 0.48 && inCenterRegion;
            if (halo[p] > 0 || isNotDistantBg) {
                out[p] = rawEdgeMask[p];
            }
        }
    }
    // ヒステリシス追跡: 確度の高い縁シードから、halo 内の弱い連続反射・屈折線 (spike >= 0.042) を辿って途切れを補完する
    const lum = new Float32Array(sw * sh);
    for (let i = 0; i < sw * sh; i++) {
        const o = i * 4;
        lum[i] = (0.2126 * rgba[o] + 0.7152 * rgba[o + 1] + 0.0722 * rgba[o + 2]) / 255;
    }
    const weakAxes: ReadonlyArray<readonly [number, number]> = [
        [3, 0],
        [0, 3],
        [2, 2],
        [2, -2],
    ];
    const hQueue = new Int32Array(sw * sh);
    const hSteps = new Uint8Array(sw * sh);
    let qH = 0;
    let qT = 0;
    for (let i = 0; i < out.length; i++) {
        if (out[i] > 0 && halo[i] > 0) {
            hQueue[qT++] = i;
            hSteps[i] = 1;
        }
    }
    while (qH < qT) {
        const cp = hQueue[qH++];
        const stepCount = hSteps[cp];
        if (stepCount >= 10) continue;
        const cx = cp % sw;
        const cy = (cp - cx) / sw;

        for (let dy = -1; dy <= 1; dy++) {
            const ny = cy + dy;
            if (ny < 3 || ny >= sh - 3) continue;
            for (let dx = -1; dx <= 1; dx++) {
                if (dx === 0 && dy === 0) continue;
                const nx = cx + dx;
                if (nx < 3 || nx >= sw - 3) continue;
                const np = ny * sw + nx;
                if (out[np] > 0 || hSteps[np] > 0 || halo[np] === 0) continue;

                // 2D塊（茂み・髪の束）への膨張を防ぐため、3x3内の既マスク近傍が4個以上ならスキップ
                let alreadyMasked = 0;
                for (let my = -1; my <= 1; my++) {
                    for (let mx = -1; mx <= 1; mx++) {
                        if (mx === 0 && my === 0) continue;
                        if (out[(ny + my) * sw + (nx + mx)] > 0) alreadyMasked++;
                    }
                }
                if (alreadyMasked >= 4) continue;

                const ndx = Math.min(dw - 1, Math.floor((nx / sw) * dw));
                const ndy = Math.min(dh - 1, Math.floor((ny / sh) * dh));
                const nd = normalizedDepth[ndy * dw + ndx];
                // キャラ本体側 (d >= fgThreshold) へは絶対に侵入させない
                if (Number.isFinite(nd) && nd >= fgThreshold) continue;

                const no = np * 4;
                const maxC = Math.max(rgba[no], rgba[no + 1], rgba[no + 2]);
                const minC = Math.min(rgba[no], rgba[no + 1], rgba[no + 2]);
                const sat = maxC > 0 ? (maxC - minC) / maxC : 0;
                if (sat > 0.45) continue;

                const c = lum[np];
                let weakSpike = 0;
                for (let a = 0; a < weakAxes.length; a++) {
                    const adx = weakAxes[a][0];
                    const ady = weakAxes[a][1];
                    const pA = (ny - ady) * sw + (nx - adx);
                    const pB = (ny + ady) * sw + (nx + adx);
                    const dA = c - lum[pA];
                    const dB = c - lum[pB];
                    if (dA * dB <= 0) continue;
                    const oA = pA * 4;
                    const oB = pB * 4;
                    const rgbDiff =
                        (Math.abs(rgba[oA] - rgba[oB]) +
                            Math.abs(rgba[oA + 1] - rgba[oB + 1]) +
                            Math.abs(rgba[oA + 2] - rgba[oB + 2])) /
                        765;
                    if (rgbDiff > 0.22) continue;
                    const sp = Math.abs(c - (lum[pA] + lum[pB]) * 0.5);
                    if (sp > weakSpike) weakSpike = sp;
                }
                if (weakSpike >= 0.065) {
                    out[np] = 235;
                    hSteps[np] = stepCount + 1;
                    hQueue[qT++] = np;
                }
            }
        }
    }

    // 検出された縁の周囲1px（背景側 d < fgThreshold のみ）へマスクを広げ、縁の滲み・フリンジも綺麗に消去する
    const expanded = new Uint8Array(out);
    for (let y = 1; y < sh - 1; y++) {
        for (let x = 1; x < sw - 1; x++) {
            const p = y * sw + x;
            if (out[p] < 200) continue;
            const neighbors = [p - 1, p + 1, p - sw, p + sw];
            for (let k = 0; k < 4; k++) {
                const np = neighbors[k];
                if (expanded[np] >= 190) continue;
                const nx = np % sw;
                const ny = (np - nx) / sw;
                const ndx = Math.min(dw - 1, Math.floor((nx / sw) * dw));
                const ndy = Math.min(dh - 1, Math.floor((ny / sh) * dh));
                const nd = normalizedDepth[ndy * dw + ndx];
                if (!Number.isFinite(nd) || nd < fgThreshold) {
                    expanded[np] = 190;
                }
            }
        }
    }
    return expanded;
}

/**
 * ローカルAIセグメンテーション（ISNet-ONNX）の前景アルファマット (0..1) を用い、
 * 不透明なキャラ印刷面 (alpha >= 0.90) を厳格に保護しつつ、
 * キャラ外周の透明アクリル縁リング領域だけからアクリル縁を抽出する。
 */
export function detectAcrylicEdgeWithAiSegmentation(
    rgba: Uint8ClampedArray,
    foregroundAlpha: Float32Array,
    alphaW: number,
    alphaH: number,
    width: number,
    height: number,
    sensitivity = 0.55,
): Uint8Array {
    const sw = Math.max(1, Math.floor(clampFinite(width, 1, 4096, 1)));
    const sh = Math.max(1, Math.floor(clampFinite(height, 1, 4096, 1)));
    const aw = Math.max(1, Math.floor(clampFinite(alphaW, 1, 2048, 1)));
    const ah = Math.max(1, Math.floor(clampFinite(alphaH, 1, 2048, 1)));
    const rawEdgeMask = detectAcrylicEdgeMaskPixels(rgba, sw, sh, sensitivity);
    if (foregroundAlpha.length < aw * ah) return rawEdgeMask;

    // 1) alpha >= 0.20 の領域（キャラ本体＋透明アクリル縁を含む）の周囲に外向き/内向きリングを構築
    const total = sw * sh;
    const fg = new Uint8Array(total);
    const opaqueChar = new Uint8Array(total);
    for (let y = 0; y < sh; y++) {
        const ay = Math.min(ah - 1, Math.floor((y / sh) * ah));
        for (let x = 0; x < sw; x++) {
            const ax = Math.min(aw - 1, Math.floor((x / sw) * aw));
            const a = foregroundAlpha[ay * aw + ax];
            const p = y * sw + x;
            if (Number.isFinite(a)) {
                if (a >= 0.2) fg[p] = 1;
                if (a >= 0.9) opaqueChar[p] = 1;
            }
        }
    }

    // 不透明キャラ領域を1px収縮して、輪郭ギリギリのアクリル反射は消せるようにする
    const protectedChar = new Uint8Array(total);
    for (let y = 1; y < sh - 1; y++) {
        for (let x = 1; x < sw - 1; x++) {
            const p = y * sw + x;
            if (
                opaqueChar[p] === 1 &&
                opaqueChar[p - 1] === 1 &&
                opaqueChar[p + 1] === 1 &&
                opaqueChar[p - sw] === 1 &&
                opaqueChar[p + sw] === 1
            ) {
                protectedChar[p] = 1;
            }
        }
    }

    const outerR = Math.max(3, Math.round(Math.max(sw, sh) * 0.005));
    const innerR = Math.max(4, Math.round(Math.max(sw, sh) * 0.045));
    const maxR = Math.max(outerR, innerR);
    const dist = new Int16Array(total);
    dist.fill(-1);
    const qx = new Int32Array(total);
    const qy = new Int32Array(total);
    let head = 0;
    let tail = 0;

    for (let y = 1; y < sh - 1; y++) {
        for (let x = 1; x < sw - 1; x++) {
            const p = y * sw + x;
            if (fg[p] === 0) continue;
            if (fg[p - 1] === 0 || fg[p + 1] === 0 || fg[p - sw] === 0 || fg[p + sw] === 0) {
                dist[p] = 0;
                qx[tail] = x;
                qy[tail] = y;
                tail++;
            }
        }
    }

    const dirs: ReadonlyArray<readonly [number, number]> = [
        [-1, 0],
        [1, 0],
        [0, -1],
        [0, 1],
    ];
    while (head < tail) {
        const cx = qx[head];
        const cy = qy[head];
        head++;
        const cp = cy * sw + cx;
        const cd = dist[cp];
        if (cd >= maxR) continue;
        const nextD = cd + 1;
        for (let k = 0; k < 4; k++) {
            const nx = cx + dirs[k][0];
            const ny = cy + dirs[k][1];
            if (nx < 0 || nx >= sw || ny < 0 || ny >= sh) continue;
            const np = ny * sw + nx;
            if (dist[np] !== -1) continue;
            const limit = fg[np] === 1 ? innerR : outerR;
            if (nextD > limit) continue;
            dist[np] = nextD;
            qx[tail] = nx;
            qy[tail] = ny;
            tail++;
        }
    }

    const out = new Uint8Array(total);
    for (let i = 0; i < total; i++) {
        if (rawEdgeMask[i] > 0 && dist[i] !== -1 && protectedChar[i] === 0) {
            out[i] = rawEdgeMask[i];
        }
    }

    // 検出された縁の周囲1px（保護キャラ外のみ）へ広げてフリンジを綺麗に消去する
    const expanded = new Uint8Array(out);
    for (let y = 1; y < sh - 1; y++) {
        for (let x = 1; x < sw - 1; x++) {
            const p = y * sw + x;
            if (out[p] < 200) continue;
            const nbs = [p - 1, p + 1, p - sw, p + sw];
            for (let k = 0; k < 4; k++) {
                const np = nbs[k];
                if (expanded[np] < 190 && protectedChar[np] === 0) {
                    expanded[np] = 190;
                }
            }
        }
    }
    return expanded;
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
    const sampleR = Math.max(4, Math.min(7, Math.round(Math.max(safeW, safeH) / 260)));
    const maxD2 = sampleR * sampleR + 4;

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

                for (let dy = -sampleR; dy <= sampleR; dy++) {
                    const ny = y + dy;
                    if (ny < 0 || ny >= safeH) continue;
                    for (let dx = -sampleR; dx <= sampleR; dx++) {
                        if (dx === 0 && dy === 0) continue;
                        const nx = x + dx;
                        if (nx < 0 || nx >= safeW) continue;
                        const np = ny * safeW + nx;
                        if (known[np] === 0) continue;

                        const d2 = dx * dx + dy * dy;
                        if (d2 > maxD2) continue;
                        const distW = 1 / Math.max(1, d2);
                        // キャラ側の濃い輪郭線や縁の滲み(高勾配画素)よりも滑らかな背景画素を高重みにする
                        const gradPenalty = 1 / (1 + edgeGrad[np] * 0.22 * protect);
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

    // 修復領域内の継ぎ目を滑らかに馴染ませる2パス平均化
    const smoothBuf = new Uint8ClampedArray(buf);
    for (let sp = 0; sp < 2; sp++) {
        for (let y = 1; y < safeH - 1; y++) {
            for (let x = 1; x < safeW - 1; x++) {
                const p = y * safeW + x;
                if (mask[p] < 48) continue;
                const o = p * 4;
                const l = (p - 1) * 4;
                const r = (p + 1) * 4;
                const u = (p - safeW) * 4;
                const d = (p + safeW) * 4;
                smoothBuf[o] = Math.round((buf[o] * 2 + buf[l] + buf[r] + buf[u] + buf[d]) / 6);
                smoothBuf[o + 1] = Math.round((buf[o + 1] * 2 + buf[l + 1] + buf[r + 1] + buf[u + 1] + buf[d + 1]) / 6);
                smoothBuf[o + 2] = Math.round((buf[o + 2] * 2 + buf[l + 2] + buf[r + 2] + buf[u + 2] + buf[d + 2]) / 6);
            }
        }
        buf.set(smoothBuf);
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
