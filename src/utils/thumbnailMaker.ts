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

export interface ThumbnailBgPreset {
    id: string;
    label: string;
    colorA: string;
    colorB: string;
    accent: string;
}

export const THUMBNAIL_BG_PRESETS: ThumbnailBgPreset[] = [
    { id: "sakura", label: "桜グラデ", colorA: "#ffe4ec", colorB: "#f472b6", accent: "#be185d" },
    { id: "cyber", label: "サイバー", colorA: "#0f172a", colorB: "#1e1b4b", accent: "#38bdf8" },
    { id: "sunset", label: "サンセット", colorA: "#7c2d12", colorB: "#db2777", accent: "#fbbf24" },
    { id: "mint", label: "爽やかミント", colorA: "#ecfeff", colorB: "#34d399", accent: "#047857" },
    { id: "dark", label: "ダーク", colorA: "#111827", colorB: "#374151", accent: "#f43f5e" },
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
    bgPresetId: string;
    fontId: string;
    showSpeedLines: boolean;
    badgeText: string;
    titleText: string;
    subtitleText: string;
    titleColor: string;
    titleUseGradient: boolean;
    titleGradientEnd: string;
    titleOutlineColor: string;
    titleSkewDeg: number;
}

export const THUMBNAIL_TEMPLATES: ThumbnailTemplatePreset[] = [
    {
        id: "chat-sing",
        label: "雑談・歌枠",
        bgPresetId: "sakura",
        fontId: "rounded",
        showSpeedLines: true,
        badgeText: "【初見歓迎】",
        titleText: "まったり雑談＆\nリクエスト歌枠！",
        subtitleText: "コメント大歓迎・作業用にもどうぞ",
        titleColor: "#ffffff",
        titleUseGradient: false,
        titleGradientEnd: "#fbcfe8",
        titleOutlineColor: "#be185d",
        titleSkewDeg: -4,
    },
    {
        id: "gaming",
        label: "ゲーム配信",
        bgPresetId: "cyber",
        fontId: "gothic",
        showSpeedLines: true,
        badgeText: "【参加型】",
        titleText: "深夜のガチ対戦\n連勝チャレンジ！",
        subtitleText: "初見さん・フレンド申請歓迎",
        titleColor: "#ffffff",
        titleUseGradient: true,
        titleGradientEnd: "#38bdf8",
        titleOutlineColor: "#0f172a",
        titleSkewDeg: -8,
    },
    {
        id: "guide",
        label: "解説・レビュー",
        bgPresetId: "dark",
        fontId: "gothic",
        showSpeedLines: false,
        badgeText: "【保存版】",
        titleText: "失敗しない選び方\n3つのポイント",
        subtitleText: "初心者向けにわかりやすく徹底解説",
        titleColor: "#fde047",
        titleUseGradient: false,
        titleGradientEnd: "#fde047",
        titleOutlineColor: "#111827",
        titleSkewDeg: 0,
    },
];

export interface ThumbnailCharacterLayer {
    id: string;
    name: string;
    imgElement: HTMLImageElement;
    width: number;
    height: number;
    /** 中心X座標 (0..1 の正規化比率) */
    normX: number;
    /** 中心Y座標 (0..1 の正規化比率) */
    normY: number;
    /** キャンバス高さに対する高さ比率 (0.2..2.0) */
    scale: number;
    /** 回転角度 (-45..45 deg) */
    rotationDeg: number;
    flipX: boolean;
    /** 不透明度 (0.1..1) */
    opacity: number;
    /** 立ち絵のフチ太さ (px, 0=なし) */
    outlinePx: number;
    outlineColor: string;
    /** ドロップシャドウの濃さ (0..1) */
    shadowAlpha: number;
}

export interface ThumbnailRenderState {
    width: number;
    height: number;
    bgColorA: string;
    bgColorB: string;
    accentColor: string;
    bgImage: HTMLImageElement | null;
    bgBlurPx: number;
    bgDimAlpha: number;
    vignetteAlpha: number;
    showSpeedLines: boolean;
    speedLineAlpha: number;
    characters: ThumbnailCharacterLayer[];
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

export function hitTestThumbnailCharacter(
    layers: ReadonlyArray<ThumbnailCharacterLayer>,
    canvasWidth: number,
    canvasHeight: number,
    px: number,
    py: number,
): string | null {
    for (let i = layers.length - 1; i >= 0; i--) {
        const layer = layers[i];
        const drawH = canvasHeight * layer.scale;
        const aspect = layer.height > 0 ? layer.width / layer.height : 1;
        const drawW = drawH * aspect;
        const cx = layer.normX * canvasWidth;
        const cy = layer.normY * canvasHeight;
        if (
            px >= cx - drawW / 2 &&
            px <= cx + drawW / 2 &&
            py >= cy - drawH / 2 &&
            py <= cy + drawH / 2
        ) {
            return layer.id;
        }
    }
    return null;
}

function drawSpeedLines(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    color: string,
    alpha: number,
): void {
    const cx = width * 0.5;
    const cy = height * 0.5;
    const maxR = Math.hypot(width, height) * 0.65;
    const innerR = Math.min(width, height) * 0.34;
    const count = 48;

    ctx.save();
    ctx.fillStyle = color;
    ctx.globalAlpha = clampThumbnailNumber(alpha, 0, 0.8, 0.16);
    for (let i = 0; i < count; i++) {
        const angle = (i / count) * Math.PI * 2;
        const spread = i % 3 === 0 ? 0.025 : 0.012;
        const rStart = innerR + (i % 4) * (innerR * 0.08);
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(angle) * rStart, cy + Math.sin(angle) * rStart);
        ctx.lineTo(cx + Math.cos(angle - spread) * maxR, cy + Math.sin(angle - spread) * maxR);
        ctx.lineTo(cx + Math.cos(angle + spread) * maxR, cy + Math.sin(angle + spread) * maxR);
        ctx.closePath();
        ctx.fill();
    }
    ctx.restore();
}

export function renderThumbnailToCanvas(
    ctx: CanvasRenderingContext2D,
    state: ThumbnailRenderState,
): void {
    const { width, height } = state;
    ctx.save();
    ctx.clearRect(0, 0, width, height);

    // 1. 背景
    const grad = ctx.createLinearGradient(0, 0, width, height);
    grad.addColorStop(0, state.bgColorA);
    grad.addColorStop(1, state.bgColorB);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    if (state.bgImage && state.bgImage.naturalWidth > 0) {
        const imgAspect = state.bgImage.naturalWidth / state.bgImage.naturalHeight;
        const canvasAspect = width / height;
        let dw = width;
        let dh = height;
        let dx = 0;
        let dy = 0;
        if (imgAspect > canvasAspect) {
            dw = height * imgAspect;
            dx = (width - dw) / 2;
        } else {
            dh = width / imgAspect;
            dy = (height - dh) / 2;
        }
        ctx.save();
        if (state.bgBlurPx > 0) {
            ctx.filter = `blur(${state.bgBlurPx}px)`;
        }
        ctx.drawImage(
            state.bgImage,
            dx - state.bgBlurPx,
            dy - state.bgBlurPx,
            dw + state.bgBlurPx * 2,
            dh + state.bgBlurPx * 2,
        );
        ctx.restore();
    }

    if (state.bgDimAlpha > 0) {
        ctx.fillStyle = `rgba(0, 0, 0, ${clampThumbnailNumber(state.bgDimAlpha, 0, 0.85, 0)})`;
        ctx.fillRect(0, 0, width, height);
    }

    if (state.vignetteAlpha > 0) {
        const rOuter = Math.hypot(width, height) * 0.58;
        const vig = ctx.createRadialGradient(width / 2, height / 2, rOuter * 0.35, width / 2, height / 2, rOuter);
        vig.addColorStop(0, "rgba(0,0,0,0)");
        vig.addColorStop(1, `rgba(0,0,0,${clampThumbnailNumber(state.vignetteAlpha, 0, 0.9, 0)})`);
        ctx.fillStyle = vig;
        ctx.fillRect(0, 0, width, height);
    }

    if (state.showSpeedLines) {
        drawSpeedLines(ctx, width, height, state.accentColor, state.speedLineAlpha);
    }

    // 2. 立ち絵レイヤー合成
    for (const layer of state.characters) {
        const drawH = height * layer.scale;
        const aspect = layer.height > 0 ? layer.width / layer.height : 1;
        const drawW = drawH * aspect;
        const cx = layer.normX * width;
        const cy = layer.normY * height;

        ctx.save();
        ctx.globalAlpha = clampThumbnailNumber(layer.opacity, 0.1, 1, 1);
        ctx.translate(cx, cy);
        ctx.rotate((layer.rotationDeg * Math.PI) / 180);
        if (layer.flipX) ctx.scale(-1, 1);

        if (layer.shadowAlpha > 0) {
            ctx.shadowColor = `rgba(0, 0, 0, ${layer.shadowAlpha})`;
            ctx.shadowBlur = Math.round(height * 0.035);
            ctx.shadowOffsetX = Math.round(height * 0.012);
            ctx.shadowOffsetY = Math.round(height * 0.016);
        }

        if (layer.outlinePx > 0) {
            const offsets = [
                [-1, 0], [1, 0], [0, -1], [0, 1],
                [-0.7, -0.7], [0.7, -0.7], [-0.7, 0.7], [0.7, 0.7],
            ];
            ctx.save();
            ctx.shadowColor = layer.outlineColor;
            ctx.shadowBlur = 0;
            for (const [ox, oy] of offsets) {
                ctx.shadowOffsetX = ox * layer.outlinePx;
                ctx.shadowOffsetY = oy * layer.outlinePx;
                ctx.drawImage(layer.imgElement, -drawW / 2, -drawH / 2, drawW, drawH);
            }
            ctx.restore();
        }

        ctx.drawImage(layer.imgElement, -drawW / 2, -drawH / 2, drawW, drawH);
        ctx.restore();
    }

    // 3. タイトル・バッジ・サブタイトル描画
    const padX = Math.round(width * 0.05);
    const padY = Math.round(height * 0.07);
    const titlePx = Math.round(height * clampThumbnailNumber(state.titleSizeRatio, 0.05, 0.24, 0.11));
    const subPx = Math.round(titlePx * 0.44);
    const badgePx = Math.round(titlePx * 0.36);
    const fontFam = state.fontFamily || THUMBNAIL_FONT_PRESETS[0].fontFamily;
    const weight = clampThumbnailNumber(state.titleWeight, 400, 900, 900);
    const lhRatio = clampThumbnailNumber(state.titleLineHeight, 0.9, 1.8, 1.18);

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

    // バッジ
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

    // メインタイトル（袋文字・二重フチ・グラデーション・傾き対応）
    if (titleLines.length > 0) {
        const skewRad = (clampThumbnailNumber(state.titleSkewDeg, -20, 20, 0) * Math.PI) / 180;
        const innerStrokeWidth = Math.max(4, Math.round(titlePx * 0.14));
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
                ctx.shadowBlur = Math.round(titlePx * 0.18);
                ctx.shadowOffsetY = Math.round(titlePx * 0.08);
                ctx.lineWidth = outerStrokeWidth;
                ctx.strokeStyle = state.titleOuterOutlineColor;
                ctx.strokeText(line, 0, 0);
                ctx.restore();
            }

            ctx.save();
            if (state.titleOuterOutlinePx <= 0) {
                ctx.shadowColor = "rgba(0, 0, 0, 0.55)";
                ctx.shadowBlur = Math.round(titlePx * 0.18);
                ctx.shadowOffsetY = Math.round(titlePx * 0.08);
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

    // サブタイトル
    if (state.subtitleText.trim()) {
        cursorY += Math.round(height * 0.012);
        ctx.save();
        ctx.font = `700 ${subPx}px ${fontFam}`;
        ctx.textAlign = state.textAlign;
        ctx.textBaseline = "top";
        ctx.lineJoin = "round";
        ctx.lineWidth = Math.max(4, Math.round(subPx * 0.2));
        ctx.strokeStyle = state.titleOutlineColor;
        ctx.strokeText(state.subtitleText.trim(), anchorX, cursorY);
        ctx.fillStyle = "#ffffff";
        ctx.fillText(state.subtitleText.trim(), anchorX, cursorY);
        ctx.restore();
    }

    ctx.restore();
}
