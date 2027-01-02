export type ThumbnailSizeId = "yt-hd" | "yt-fhd" | "shorts" | "ogp";
export type ThumbnailTextAlign = "left" | "center" | "right";
export type ThumbnailTextVertical = "top" | "middle" | "bottom";

export interface ThumbnailSizePreset {
    id: ThumbnailSizeId;
    label: string;
    width: number;
    height: number;
}

export const THUMBNAIL_SIZE_PRESETS: ThumbnailSizePreset[] = [
    { id: "yt-hd", label: "YouTube (1280×720)", width: 1280, height: 720 },
    { id: "yt-fhd", label: "FHD (1920×1080)", width: 1920, height: 1080 },
    { id: "shorts", label: "縦型ショート (1080×1920)", width: 1080, height: 1920 },
    { id: "ogp", label: "記事・X (1200×630)", width: 1200, height: 630 },
];

export interface ThumbnailFontPreset {
    id: string;
    label: string;
    fontFamily: string;
}

export const THUMBNAIL_FONT_PRESETS: ThumbnailFontPreset[] = [
    {
        id: "gothic",
        label: "極太ゴシック",
        fontFamily: '"Hiragino Kaku Gothic ProN", "Yu Gothic", "Meiryo", system-ui, sans-serif',
    },
    {
        id: "mincho",
        label: "明朝体",
        fontFamily: '"Yu Mincho", "YuMincho", "Hiragino Mincho ProN", Georgia, serif',
    },
    {
        id: "rounded",
        label: "丸ゴシック",
        fontFamily: '"Hiragino Maru Gothic ProN", "Yu Gothic", ui-rounded, sans-serif',
    },
    {
        id: "mono",
        label: "等幅・テック",
        fontFamily: 'ui-monospace, "SFMono-Regular", Menlo, Consolas, monospace',
    },
];

export interface ThumbnailTemplatePreset {
    id: string;
    label: string;
    fontId: string;
    badgeText: string;
    titleText: string;
    subtitleText: string;
    titleColor: string;
    titleUseGradient: boolean;
    titleGradientEnd: string;
    titleOutlineColor: string;
    titleSkewDeg: number;
    textVertical: ThumbnailTextVertical;
}

export const THUMBNAIL_TEMPLATES: ThumbnailTemplatePreset[] = [
    {
        id: "magazine",
        label: "雑誌・人物カバー",
        fontId: "gothic",
        badgeText: "SPECIAL",
        titleText: "BEHIND\nSUBJECT",
        subtitleText: "被写体の背後に文字が回り込む立体サムネ",
        titleColor: "#ffffff",
        titleUseGradient: false,
        titleGradientEnd: "#fde047",
        titleOutlineColor: "#0f172a",
        titleSkewDeg: 0,
        textVertical: "middle",
    },
    {
        id: "vlog",
        label: "Vlog・ガジェット",
        fontId: "rounded",
        badgeText: "REVIEW",
        titleText: "圧倒的\nクオリティ",
        subtitleText: "2027年最新モデルを徹底チェック",
        titleColor: "#fde047",
        titleUseGradient: true,
        titleGradientEnd: "#f97316",
        titleOutlineColor: "#111827",
        titleSkewDeg: -6,
        textVertical: "top",
    },
    {
        id: "cinema",
        label: "シネマ・明朝",
        fontId: "mincho",
        badgeText: "ARCHIVE",
        titleText: "静寂の瞬間",
        subtitleText: "Photo & Typography Composition",
        titleColor: "#ffffff",
        titleUseGradient: false,
        titleGradientEnd: "#ffffff",
        titleOutlineColor: "#1f2937",
        titleSkewDeg: 0,
        textVertical: "middle",
    },
];

export interface DepthMapData {
    width: number;
    height: number;
    data: Float32Array;
}

export interface ThumbnailRenderState {
    width: number;
    height: number;
    sourceImage: HTMLImageElement | null;
    subjectCanvas: HTMLCanvasElement | null;
    textBehindSubject: boolean;
    bgDimAlpha: number;
    vignetteAlpha: number;
    fontFamily: string;
    badgeText: string;
    badgeBgColor: string;
    badgeTextColor: string;
    titleText: string;
    subtitleText: string;
    titleColor: string;
    titleUseGradient: boolean;
    titleGradientEnd: string;
    titleOutlineColor: string;
    titleOuterOutlineColor: string;
    titleOuterOutlinePx: number;
    titleSizeRatio: number;
    titleWeight: number;
    titleLineHeight: number;
    titleSkewDeg: number;
    textAlign: ThumbnailTextAlign;
    textVertical: ThumbnailTextVertical;
    textOffsetXPercent: number;
    textOffsetYPercent: number;
}

export function clampThumbnailNumber(
    val: number,
    min: number,
    max: number,
    fallback: number,
): number {
    if (!Number.isFinite(val)) return fallback;
    return Math.max(min, Math.min(max, val));
}

/**
 * 深度値 (0=奥..1=手前) に対する前景アルファ (0..255) を計算する
 */
export function computeMaskAlpha(depth: number, threshold: number, feather: number): number {
    const safeThresh = clampThumbnailNumber(threshold, 0.05, 0.95, 0.55);
    const safeFeather = clampThumbnailNumber(feather, 0.005, 0.25, 0.04);
    const low = safeThresh - safeFeather;
    const high = safeThresh + safeFeather;
    if (depth <= low) return 0;
    if (depth >= high) return 255;
    const t = (depth - low) / (high - low);
    const smooth = t * t * (3 - 2 * t);
    return Math.round(smooth * 255);
}

/**
 * カバーフィットで画像を描画する範囲を計算する
 */
export function computeCoverDrawRect(
    imgW: number,
    imgH: number,
    canvasW: number,
    canvasH: number,
): { dx: number; dy: number; dw: number; dh: number } {
    const safeImgW = Math.max(1, imgW);
    const safeImgH = Math.max(1, imgH);
    const imgAspect = safeImgW / safeImgH;
    const canvasAspect = canvasW / Math.max(1, canvasH);
    let dw = canvasW;
    let dh = canvasH;
    let dx = 0;
    let dy = 0;
    if (imgAspect > canvasAspect) {
        dw = canvasH * imgAspect;
        dx = (canvasW - dw) / 2;
    } else {
        dh = canvasW / imgAspect;
        dy = (canvasH - dh) / 2;
    }
    return { dx, dy, dw, dh };
}

/**
 * 深度マップを用いて元画像から手前の被写体（人物・モノ）だけを切り抜いた前景キャンバスを生成する
 */
export function buildSubjectForegroundCanvas(
    sourceImage: HTMLImageElement,
    depthMap: DepthMapData,
    threshold: number,
    feather: number,
    targetWidth: number,
    targetHeight: number,
): HTMLCanvasElement | null {
    if (!sourceImage || sourceImage.naturalWidth <= 0) return null;
    const canvas = document.createElement("canvas");
    canvas.width = targetWidth;
    canvas.height = targetHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;

    const { dx, dy, dw, dh } = computeCoverDrawRect(
        sourceImage.naturalWidth,
        sourceImage.naturalHeight,
        targetWidth,
        targetHeight,
    );
    ctx.drawImage(sourceImage, dx, dy, dw, dh);

    const imgData = ctx.getImageData(0, 0, targetWidth, targetHeight);
    const pixels = imgData.data;
    const mw = depthMap.width;
    const mh = depthMap.height;
    const mdata = depthMap.data;

    for (let y = 0; y < targetHeight; y++) {
        // カバーフィット元画像座標系 (0..1) へマッピング
        const normY = (y - dy) / dh;
        const my = Math.max(0, Math.min(mh - 1, Math.round(normY * (mh - 1))));
        const rowOffset = my * mw;

        for (let x = 0; x < targetWidth; x++) {
            const normX = (x - dx) / dw;
            const mx = Math.max(0, Math.min(mw - 1, Math.round(normX * (mw - 1))));
            const depth = mdata[rowOffset + mx] ?? 0;
            const alpha = computeMaskAlpha(depth, threshold, feather);
            const pIdx = (y * targetWidth + x) * 4;
            pixels[pIdx + 3] = Math.round((pixels[pIdx + 3] * alpha) / 255);
        }
    }

    ctx.putImageData(imgData, 0, 0);
    return canvas;
}

export function renderThumbnailToCanvas(
    ctx: CanvasRenderingContext2D,
    state: ThumbnailRenderState,
): void {
    const { width, height } = state;
    ctx.save();
    ctx.clearRect(0, 0, width, height);

    // 1. 背景（写真またはデフォルトグラデーション）
    if (state.sourceImage && state.sourceImage.naturalWidth > 0) {
        const { dx, dy, dw, dh } = computeCoverDrawRect(
            state.sourceImage.naturalWidth,
            state.sourceImage.naturalHeight,
            width,
            height,
        );
        ctx.drawImage(state.sourceImage, dx, dy, dw, dh);
    } else {
        const grad = ctx.createLinearGradient(0, 0, width, height);
        grad.addColorStop(0, "#1e293b");
        grad.addColorStop(1, "#0f172a");
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, width, height);
    }

    if (state.bgDimAlpha > 0) {
        ctx.fillStyle = `rgba(0, 0, 0, ${clampThumbnailNumber(state.bgDimAlpha, 0, 0.85, 0)})`;
        ctx.fillRect(0, 0, width, height);
    }

    if (state.vignetteAlpha > 0) {
        const rOuter = Math.hypot(width, height) * 0.58;
        const vig = ctx.createRadialGradient(
            width / 2,
            height / 2,
            rOuter * 0.35,
            width / 2,
            height / 2,
            rOuter,
        );
        vig.addColorStop(0, "rgba(0,0,0,0)");
        vig.addColorStop(1, `rgba(0,0,0,${clampThumbnailNumber(state.vignetteAlpha, 0, 0.9, 0)})`);
        ctx.fillStyle = vig;
        ctx.fillRect(0, 0, width, height);
    }

    // 2. タイトル・バッジ・サブタイトル描画（中間レイヤー）
    const padX = Math.round(width * 0.05);
    const padY = Math.round(height * 0.07);
    const titlePx = Math.round(height * clampThumbnailNumber(state.titleSizeRatio, 0.05, 0.28, 0.16));
    const subPx = Math.round(titlePx * 0.34);
    const badgePx = Math.round(titlePx * 0.26);
    const fontFam = state.fontFamily || THUMBNAIL_FONT_PRESETS[0].fontFamily;
    const weight = clampThumbnailNumber(state.titleWeight, 400, 900, 900);
    const lhRatio = clampThumbnailNumber(state.titleLineHeight, 0.85, 1.8, 1.08);

    const offsetX = (clampThumbnailNumber(state.textOffsetXPercent, -40, 40, 0) / 100) * width;
    const offsetY = (clampThumbnailNumber(state.textOffsetYPercent, -40, 40, 0) / 100) * height;

    const anchorX =
        (state.textAlign === "left"
            ? padX
            : state.textAlign === "right"
              ? width - padX
              : width / 2) + offsetX;

    const titleLines = state.titleText
        .split(/\r?\n/)
        .map((s) => s.trimEnd())
        .filter((s) => s.length > 0);

    const lineHeight = Math.round(titlePx * lhRatio);
    const totalTextHeight =
        (state.badgeText.trim() ? badgePx * 1.9 + 12 : 0) +
        titleLines.length * lineHeight +
        (state.subtitleText.trim() ? subPx * 1.5 + 10 : 0);

    let startY = padY;
    if (state.textVertical === "middle") {
        startY = Math.max(padY, (height - totalTextHeight) / 2);
    } else if (state.textVertical === "bottom") {
        startY = Math.max(padY, height - padY - totalTextHeight);
    }
    let cursorY = startY + offsetY;

    if (state.badgeText.trim()) {
        ctx.save();
        ctx.font = `800 ${badgePx}px ${fontFam}`;
        const bText = state.badgeText.trim();
        const metrics = ctx.measureText(bText);
        const bw = metrics.width + badgePx * 1.4;
        const bh = badgePx * 1.75;
        let bx = anchorX;
        if (state.textAlign === "center") bx = anchorX - bw / 2;
        else if (state.textAlign === "right") bx = anchorX - bw;

        ctx.fillStyle = state.badgeBgColor;
        ctx.beginPath();
        ctx.roundRect(bx, cursorY, bw, bh, bh / 2);
        ctx.fill();

        ctx.fillStyle = state.badgeTextColor;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(bText, bx + bw / 2, cursorY + bh / 2);
        ctx.restore();
        cursorY += bh + Math.round(height * 0.02);
    }

    if (titleLines.length > 0) {
        const skewRad = (clampThumbnailNumber(state.titleSkewDeg, -20, 20, 0) * Math.PI) / 180;
        const innerStrokeWidth = Math.max(4, Math.round(titlePx * 0.1));
        const outerStrokeWidth = innerStrokeWidth + Math.max(0, state.titleOuterOutlinePx) * 2;

        for (const line of titleLines) {
            ctx.save();
            ctx.font = `${weight} ${titlePx}px ${fontFam}`;
            ctx.textAlign = state.textAlign;
            ctx.textBaseline = "top";
            ctx.lineJoin = "round";
            ctx.miterLimit = 2;

            ctx.translate(anchorX, cursorY);
            if (skewRad !== 0) {
                ctx.transform(1, 0, Math.tan(skewRad), 1, 0, 0);
            }

            if (state.titleOuterOutlinePx > 0) {
                ctx.save();
                ctx.shadowColor = "rgba(0, 0, 0, 0.55)";
                ctx.shadowBlur = Math.round(titlePx * 0.14);
                ctx.shadowOffsetY = Math.round(titlePx * 0.06);
                ctx.lineWidth = outerStrokeWidth;
                ctx.strokeStyle = state.titleOuterOutlineColor;
                ctx.strokeText(line, 0, 0);
                ctx.restore();
            }

            ctx.save();
            if (state.titleOuterOutlinePx <= 0) {
                ctx.shadowColor = "rgba(0, 0, 0, 0.45)";
                ctx.shadowBlur = Math.round(titlePx * 0.14);
                ctx.shadowOffsetY = Math.round(titlePx * 0.06);
            }
            ctx.lineWidth = innerStrokeWidth;
            ctx.strokeStyle = state.titleOutlineColor;
            ctx.strokeText(line, 0, 0);
            ctx.restore();

            if (state.titleUseGradient) {
                const tg = ctx.createLinearGradient(0, 0, 0, titlePx);
                tg.addColorStop(0, state.titleColor);
                tg.addColorStop(1, state.titleGradientEnd);
                ctx.fillStyle = tg;
            } else {
                ctx.fillStyle = state.titleColor;
            }
            ctx.fillText(line, 0, 0);
            ctx.restore();
            cursorY += lineHeight;
        }
    }

    if (state.subtitleText.trim()) {
        cursorY += Math.round(height * 0.012);
        ctx.save();
        ctx.font = `700 ${subPx}px ${fontFam}`;
        ctx.textAlign = state.textAlign;
        ctx.textBaseline = "top";
        ctx.lineJoin = "round";
        ctx.lineWidth = Math.max(3, Math.round(subPx * 0.18));
        ctx.strokeStyle = state.titleOutlineColor;
        ctx.strokeText(state.subtitleText.trim(), anchorX, cursorY);
        ctx.fillStyle = "#ffffff";
        ctx.fillText(state.subtitleText.trim(), anchorX, cursorY);
        ctx.restore();
    }

    // 3. 被写体（人物・モノ）を前面に重ねて文字を背後に回り込ませる
    if (state.textBehindSubject && state.subjectCanvas) {
        ctx.drawImage(state.subjectCanvas, 0, 0, width, height);
    }

    ctx.restore();
}
