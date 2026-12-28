import { encodeGifBlob } from "./gifEncoder";

export type EmojiPlatform = "slack" | "misskey" | "discord";
export type EmojiMode = "text" | "image";
export type EmojiAnimation =
    | "none"
    | "shake"
    | "bounce"
    | "spin"
    | "pulse"
    | "scroll"
    | "blink";

export type EmojiFontPresetId = "sans" | "rounded" | "serif" | "mono" | "impact";
export type EmojiImageFit = "contain" | "cover";
export type EmojiImageShape = "square" | "rounded" | "circle";
export type EmojiTextAlign = "left" | "center" | "right";
export type EmojiStaticFormat = "image/png" | "image/webp";
export type EmojiDecoration = "none" | "sparkles" | "burst" | "hearts";

export const EMOJI_DECORATIONS: Array<{ id: EmojiDecoration; label: string }> = [
    { id: "none", label: "なし" },
    { id: "sparkles", label: "キラキラ" },
    { id: "burst", label: "集中線" },
    { id: "hearts", label: "ハート" },
];

export interface PlatformSpec {
    id: EmojiPlatform;
    label: string;
    recommendedSize: number;
    maxBytes: number;
    maxSizeLabel: string;
    defaultStaticFormat: EmojiStaticFormat;
    note: string;
}

export const EMOJI_PLATFORMS: Record<EmojiPlatform, PlatformSpec> = {
    slack: {
        id: "slack",
        label: "Slack",
        recommendedSize: 128,
        maxBytes: 128 * 1024,
        maxSizeLabel: "128 KB",
        defaultStaticFormat: "image/png",
        note: "128×128px・128KB以下推奨（PNG / アニメGIF）",
    },
    misskey: {
        id: "misskey",
        label: "Misskey",
        recommendedSize: 256,
        maxBytes: 512 * 1024,
        maxSizeLabel: "512 KB",
        defaultStaticFormat: "image/webp",
        note: "256×256px推奨（WebP / PNG / アニメGIF・横長も可）",
    },
    discord: {
        id: "discord",
        label: "Discord",
        recommendedSize: 128,
        maxBytes: 256 * 1024,
        maxSizeLabel: "256 KB",
        defaultStaticFormat: "image/png",
        note: "128×128px・256KB以下推奨（PNG / GIF）",
    },
};

export interface FontPreset {
    id: EmojiFontPresetId;
    label: string;
    fontFamily: string;
    fontWeight: string;
}

export const EMOJI_FONT_PRESETS: FontPreset[] = [
    {
        id: "sans",
        label: "ゴシック太字",
        fontFamily: '"Hiragino Kaku Gothic ProN", "Noto Sans JP", "Yu Gothic", sans-serif',
        fontWeight: "900",
    },
    {
        id: "rounded",
        label: "丸ゴシック",
        fontFamily: '"Hiragino Maru Gothic ProN", "Zen Maru Gothic", "M PLUS Rounded 1c", sans-serif',
        fontWeight: "800",
    },
    {
        id: "serif",
        label: "明朝体",
        fontFamily: '"Hiragino Mincho ProN", "Noto Serif JP", "Yu Mincho", serif',
        fontWeight: "800",
    },
    {
        id: "mono",
        label: "等幅コード",
        fontFamily: 'ui-monospace, "SFMono-Regular", Menlo, Consolas, monospace',
        fontWeight: "700",
    },
    {
        id: "impact",
        label: "英字インパクト",
        fontFamily: 'Impact, "Arial Black", "Helvetica Neue", sans-serif',
        fontWeight: "900",
    },
];

export interface AnimationOption {
    id: EmojiAnimation;
    label: string;
}

export const EMOJI_ANIMATIONS: AnimationOption[] = [
    { id: "none", label: "静止画" },
    { id: "shake", label: "ぷるぷる" },
    { id: "bounce", label: "ぴょんぴょん" },
    { id: "spin", label: "くるくる" },
    { id: "pulse", label: "どーん" },
    { id: "scroll", label: "流れる" },
    { id: "blink", label: "きらきら" },
];

export interface EmojiConfig {
    platform: EmojiPlatform;
    mode: EmojiMode;
    shortcode: string;
    size: number;
    staticFormat: EmojiStaticFormat;
    // Background
    transparentBg: boolean;
    backgroundColor: string;
    roundedBadgeBg: boolean;
    // Text mode
    text: string;
    fontPreset: EmojiFontPresetId;
    textColor: string;
    useGradient: boolean;
    gradientEndColor: string;
    outlineWidth: number;
    outlineColor: string;
    textAlign: EmojiTextAlign;
    stretchToFit: boolean;
    paddingPercent: number;
    textShadow: boolean;
    textTiltDeg: number;
    decoration: EmojiDecoration;
    // Image mode
    imageFit: EmojiImageFit;
    imageShape: EmojiImageShape;
    imageScale: number;
    imageOffsetX: number;
    imageOffsetY: number;
    // Animation
    animation: EmojiAnimation;
    animationSpeed: number; // 0.5 ~ 2.5
    gifFrames: number; // 8 ~ 24
}

export function createDefaultEmojiConfig(): EmojiConfig {
    return {
        platform: "slack",
        mode: "text",
        shortcode: "lgtm",
        size: 128,
        staticFormat: "image/png",
        transparentBg: true,
        backgroundColor: "#4f46e5",
        roundedBadgeBg: false,
        text: "LGTM",
        fontPreset: "sans",
        textColor: "#ec4899",
        useGradient: false,
        gradientEndColor: "#f59e0b",
        outlineWidth: 6,
        outlineColor: "#ffffff",
        textAlign: "center",
        stretchToFit: true,
        paddingPercent: 8,
        textShadow: false,
        textTiltDeg: 0,
        decoration: "none",
        imageFit: "contain",
        imageShape: "rounded",
        imageScale: 1,
        imageOffsetX: 0,
        imageOffsetY: 0,
        animation: "none",
        animationSpeed: 1,
        gifFrames: 16,
    };
}

export function clampFiniteNumber(
    value: number,
    min: number,
    max: number,
    fallback: number,
): number {
    if (!Number.isFinite(value)) return fallback;
    return Math.max(min, Math.min(max, value));
}

export function normalizeHexColor(raw: string, fallback = "#ffffff"): string {
    const trimmed = raw.trim();
    const withoutHash = trimmed.startsWith("#") ? trimmed.slice(1) : trimmed;
    if (/^[0-9a-fA-F]{6}$/.test(withoutHash)) {
        return `#${withoutHash.toLowerCase()}`;
    }
    if (/^[0-9a-fA-F]{3}$/.test(withoutHash)) {
        const expanded = withoutHash
            .split("")
            .map((ch) => `${ch}${ch}`)
            .join("");
        return `#${expanded.toLowerCase()}`;
    }
    return fallback;
}

export function sanitizeShortcode(raw: string, platform: EmojiPlatform): string {
    const trimmed = raw.trim().replace(/^:+|:+$/g, "");
    let out = "";
    for (let i = 0; i < trimmed.length; i++) {
        const ch = trimmed[i];
        const code = ch.charCodeAt(0);
        const isLower = code >= 97 && code <= 122;
        const isUpper = code >= 65 && code <= 90;
        const isDigit = code >= 48 && code <= 57;
        const isUnderscore = ch === "_";
        const isHyphen = ch === "-";

        if (platform === "slack") {
            if (isLower || isDigit || isUnderscore || isHyphen) {
                out += ch;
            } else if (isUpper) {
                out += ch.toLowerCase();
            } else if (ch === " ") {
                out += "_";
            }
        } else {
            if (isLower || isUpper || isDigit || isUnderscore || (platform === "misskey" && isHyphen)) {
                out += ch;
            } else if (ch === " " || ch === "-") {
                out += "_";
            }
        }
    }
    return out.slice(0, 64) || "custom_emoji";
}

/** OS で禁止されたファイル名文字・制御文字を除去しつつ、日本語や英数字を残した安全なベース名を生成する */
export function sanitizeEmojiFilename(raw: string): string {
    const collapsed = raw.trim().replace(/[\r\n]+/g, "_");
    let out = "";
    for (let i = 0; i < collapsed.length && out.length < 64; i++) {
        const ch = collapsed[i];
        const code = ch.charCodeAt(0);
        if (code < 0x20 || code === 0x7f) continue;
        if ('/\\:*?"<>|'.includes(ch)) {
            out += "_";
        } else {
            out += ch;
        }
    }
    const cleaned = out.replace(/^_+|_+$/g, "").replace(/^\.+/, "").toLowerCase();
    return cleaned || "custom_emoji";
}

/** 現在の設定・入力テキスト・画像ファイル名から保存用ファイル名（拡張子なし）を決定する */
export function buildEmojiDownloadBaseName(
    config: Pick<EmojiConfig, "mode" | "text" | "shortcode">,
    isShortcodeCustomized: boolean,
    imageFileName: string,
): string {
    if (isShortcodeCustomized && config.shortcode.trim()) {
        return sanitizeEmojiFilename(config.shortcode);
    }
    if (config.mode === "image" && imageFileName.trim()) {
        const base = imageFileName.replace(/\.[^.]+$/, "");
        if (base.trim()) {
            return sanitizeEmojiFilename(base);
        }
    }
    if (config.text.trim()) {
        return sanitizeEmojiFilename(config.text);
    }
    if (config.shortcode.trim()) {
        return sanitizeEmojiFilename(config.shortcode);
    }
    return "custom_emoji";
}

export function hslToHex(h: number, s: number, l: number): string {
    const hue = ((h % 360) + 360) % 360;
    const sat = clampFiniteNumber(s, 0, 100, 90) / 100;
    const light = clampFiniteNumber(l, 0, 100, 55) / 100;

    const c = (1 - Math.abs(2 * light - 1)) * sat;
    const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
    const m = light - c / 2;

    let r = 0, g = 0, b = 0;
    if (hue < 60) {
        r = c; g = x; b = 0;
    } else if (hue < 120) {
        r = x; g = c; b = 0;
    } else if (hue < 180) {
        r = 0; g = c; b = x;
    } else if (hue < 240) {
        r = 0; g = x; b = c;
    } else if (hue < 300) {
        r = x; g = 0; b = c;
    } else {
        r = c; g = 0; b = x;
    }

    const toHex = (v: number) =>
        Math.round((v + m) * 255)
            .toString(16)
            .padStart(2, "0");

    return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

export interface FrameTransform {
    dx: number;
    dy: number;
    scale: number;
    rotationRad: number;
    alpha: number;
    hueShiftDeg: number;
}

export function computeAnimationFrameTransform(
    animation: EmojiAnimation,
    progress: number,
    size: number,
): FrameTransform {
    const t = ((progress % 1) + 1) % 1;
    const angle = t * Math.PI * 2;
    const safeSize = clampFiniteNumber(size, 16, 1024, 128);

    switch (animation) {
        case "shake": {
            const dx = Math.sin(angle * 2) * (safeSize * 0.045);
            const dy = Math.cos(angle * 3) * (safeSize * 0.035);
            const rotationRad = Math.sin(angle * 2) * 0.07;
            return { dx, dy, scale: 1, rotationRad, alpha: 1, hueShiftDeg: 0 };
        }
        case "bounce": {
            const jump = Math.abs(Math.sin(angle));
            const dy = -jump * (safeSize * 0.14) + safeSize * 0.04;
            const scale = 1 + (1 - jump) * 0.05;
            return { dx: 0, dy, scale, rotationRad: 0, alpha: 1, hueShiftDeg: 0 };
        }
        case "spin": {
            return {
                dx: 0,
                dy: 0,
                scale: 1,
                rotationRad: angle,
                alpha: 1,
                hueShiftDeg: 0,
            };
        }
        case "pulse": {
            const scale = 0.86 + Math.sin(angle) * 0.14;
            return { dx: 0, dy: 0, scale, rotationRad: 0, alpha: 1, hueShiftDeg: 0 };
        }
        case "scroll": {
            // Moves from +size to -size smoothly across the loop
            const dx = (0.5 - t) * safeSize * 1.4;
            return { dx, dy: 0, scale: 1, rotationRad: 0, alpha: 1, hueShiftDeg: 0 };
        }
        case "blink": {
            const alpha = 0.35 + 0.65 * (0.5 + 0.5 * Math.cos(angle * 2));
            return { dx: 0, dy: 0, scale: 1, rotationRad: 0, alpha, hueShiftDeg: 0 };
        }
        case "none":
        default:
            return { dx: 0, dy: 0, scale: 1, rotationRad: 0, alpha: 1, hueShiftDeg: 0 };
    }
}

function drawRoundedRectPath(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    width: number,
    height: number,
    radius: number,
) {
    const r = Math.max(0, Math.min(radius, width / 2, height / 2));
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + width - r, y);
    ctx.quadraticCurveTo(x + width, y, x + width, y + r);
    ctx.lineTo(x + width, y + height - r);
    ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
    ctx.lineTo(x + r, y + height);
    ctx.quadraticCurveTo(x, y + height, x, y + height - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
}

function getSourceImageDimensions(source: CanvasImageSource): { width: number; height: number } {
    if ("naturalWidth" in source && "naturalHeight" in source) {
        return {
            width: Number(source.naturalWidth) || 128,
            height: Number(source.naturalHeight) || 128,
        };
    }
    if ("width" in source && "height" in source) {
        return {
            width: Number(source.width) || 128,
            height: Number(source.height) || 128,
        };
    }
    return { width: 128, height: 128 };
}

function drawSparkleStar(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    r: number,
) {
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
        const angle = (i * Math.PI) / 4;
        const rad = i % 2 === 0 ? r : r * 0.28;
        const x = cx + Math.cos(angle) * rad;
        const y = cy + Math.sin(angle) * rad;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
}

function drawHeartShape(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    size: number,
) {
    ctx.beginPath();
    const topCurveHeight = size * 0.3;
    ctx.moveTo(cx, cy + size * 0.35);
    ctx.bezierCurveTo(
        cx - size * 0.55,
        cy - size * 0.05,
        cx - size * 0.5,
        cy - topCurveHeight * 1.8,
        cx,
        cy - topCurveHeight * 0.4,
    );
    ctx.bezierCurveTo(
        cx + size * 0.5,
        cy - topCurveHeight * 1.8,
        cx + size * 0.55,
        cy - size * 0.05,
        cx,
        cy + size * 0.35,
    );
    ctx.closePath();
    ctx.fill();
}

function drawDecorationOverlay(
    ctx: CanvasRenderingContext2D,
    decoration: EmojiDecoration,
    size: number,
    progress: number,
) {
    if (decoration === "none") return;
    const phase = progress * Math.PI * 2;
    ctx.save();

    if (decoration === "sparkles") {
        const spots = [
            { x: 0.18, y: 0.2, r: 0.1, color: "#facc15", shift: 0 },
            { x: 0.84, y: 0.22, r: 0.085, color: "#fde047", shift: 2.1 },
            { x: 0.82, y: 0.8, r: 0.095, color: "#facc15", shift: 4.2 },
            { x: 0.16, y: 0.78, r: 0.07, color: "#fef08a", shift: 1.1 },
        ];
        for (const s of spots) {
            const pulse = 0.75 + 0.35 * Math.sin(phase + s.shift);
            ctx.fillStyle = s.color;
            ctx.strokeStyle = "rgba(0,0,0,0.25)";
            ctx.lineWidth = Math.max(1, size * 0.012);
            drawSparkleStar(ctx, s.x * size, s.y * size, s.r * size * pulse);
            ctx.stroke();
        }
    } else if (decoration === "burst") {
        const lines = 16;
        ctx.strokeStyle = "rgba(239, 68, 68, 0.8)";
        ctx.lineWidth = Math.max(1.5, size * 0.02);
        ctx.lineCap = "round";
        for (let i = 0; i < lines; i++) {
            const angle = (i / lines) * Math.PI * 2 + (progress > 0 ? Math.sin(phase) * 0.06 : 0);
            const innerR = size * (0.34 + ((i % 2) * 0.06));
            const outerR = size * 0.56;
            ctx.beginPath();
            ctx.moveTo(size / 2 + Math.cos(angle) * innerR, size / 2 + Math.sin(angle) * innerR);
            ctx.lineTo(size / 2 + Math.cos(angle) * outerR, size / 2 + Math.sin(angle) * outerR);
            ctx.stroke();
        }
    } else if (decoration === "hearts") {
        const hearts = [
            { x: 0.18, y: 0.22, s: 0.19, color: "#f43f5e", shift: 0 },
            { x: 0.83, y: 0.2, s: 0.16, color: "#ec4899", shift: 2.0 },
            { x: 0.82, y: 0.78, s: 0.18, color: "#fb7185", shift: 4.0 },
        ];
        for (const h of hearts) {
            const dy = Math.sin(phase + h.shift) * size * 0.03;
            ctx.fillStyle = h.color;
            drawHeartShape(ctx, h.x * size, h.y * size + dy, h.s * size);
        }
    }

    ctx.restore();
}

export function renderEmojiFrame(
    ctx: CanvasRenderingContext2D,
    config: EmojiConfig,
    size: number,
    progress = 0,
    imageSource?: CanvasImageSource | null,
): void {
    const safeSize = clampFiniteNumber(size, 16, 1024, 128);
    ctx.clearRect(0, 0, safeSize, safeSize);

    // 1. Background
    if (!config.transparentBg) {
        const bgColor = normalizeHexColor(config.backgroundColor, "#4f46e5");
        ctx.save();
        ctx.fillStyle = bgColor;
        if (config.roundedBadgeBg) {
            drawRoundedRectPath(ctx, 0, 0, safeSize, safeSize, safeSize * 0.22);
            ctx.fill();
        } else {
            ctx.fillRect(0, 0, safeSize, safeSize);
        }
        ctx.restore();
    }

    const transform = computeAnimationFrameTransform(config.animation, progress, safeSize);

    ctx.save();
    ctx.globalAlpha = clampFiniteNumber(transform.alpha, 0, 1, 1);
    ctx.translate(safeSize / 2 + transform.dx, safeSize / 2 + transform.dy);
    if (transform.rotationRad !== 0) {
        ctx.rotate(transform.rotationRad);
    }
    if (transform.scale !== 1) {
        ctx.scale(transform.scale, transform.scale);
    }
    ctx.translate(-safeSize / 2, -safeSize / 2);

    const pad = (clampFiniteNumber(config.paddingPercent, 0, 30, 8) / 100) * safeSize;
    const innerWidth = Math.max(8, safeSize - pad * 2);
    const innerHeight = Math.max(8, safeSize - pad * 2);

    if (config.mode === "image" && imageSource) {
        // Clip shape
        if (config.imageShape === "circle") {
            ctx.beginPath();
            ctx.arc(safeSize / 2, safeSize / 2, innerWidth / 2, 0, Math.PI * 2);
            ctx.closePath();
            ctx.clip();
        } else if (config.imageShape === "rounded") {
            drawRoundedRectPath(ctx, pad, pad, innerWidth, innerHeight, safeSize * 0.18);
            ctx.clip();
        } else {
            ctx.beginPath();
            ctx.rect(pad, pad, innerWidth, innerHeight);
            ctx.clip();
        }

        const { width: srcW, height: srcH } = getSourceImageDimensions(imageSource);
        const safeSrcW = Math.max(1, srcW);
        const safeSrcH = Math.max(1, srcH);

        const baseScale =
            config.imageFit === "cover"
                ? Math.max(innerWidth / safeSrcW, innerHeight / safeSrcH)
                : Math.min(innerWidth / safeSrcW, innerHeight / safeSrcH);

        const zoom = clampFiniteNumber(config.imageScale, 0.4, 3, 1);
        const drawW = safeSrcW * baseScale * zoom;
        const drawH = safeSrcH * baseScale * zoom;

        const offsetX = (clampFiniteNumber(config.imageOffsetX, -50, 50, 0) / 100) * safeSize;
        const offsetY = (clampFiniteNumber(config.imageOffsetY, -50, 50, 0) / 100) * safeSize;

        const drawX = (safeSize - drawW) / 2 + offsetX;
        const drawY = (safeSize - drawH) / 2 + offsetY;

        if (transform.hueShiftDeg > 0 && "filter" in ctx) {
            ctx.filter = `hue-rotate(${Math.round(transform.hueShiftDeg)}deg)`;
        }

        ctx.drawImage(imageSource, drawX, drawY, drawW, drawH);
        ctx.filter = "none";
    } else {
        // Text mode (also used as fallback if image mode has no image loaded yet)
        const rawLines = (config.text || " ")
            .replace(/\r\n/g, "\n")
            .split("\n")
            .slice(0, 6);
        const lines = rawLines.length > 0 ? rawLines : [" "];

        const preset =
            EMOJI_FONT_PRESETS.find((p) => p.id === config.fontPreset) || EMOJI_FONT_PRESETS[0];

        const lineCount = lines.length;
        const lineHeight = innerHeight / lineCount;
        const baseFontSize = Math.max(10, lineHeight * 0.88);
        ctx.font = `${preset.fontWeight} ${baseFontSize}px ${preset.fontFamily}`;
        ctx.textBaseline = "middle";
        ctx.textAlign = config.textAlign;

        // Fill style (supports gradient)
        const primaryColor = normalizeHexColor(config.textColor, "#ec4899");

        if (config.useGradient) {
            const grad = ctx.createLinearGradient(pad, pad, pad, safeSize - pad);
            grad.addColorStop(0, primaryColor);
            grad.addColorStop(1, normalizeHexColor(config.gradientEndColor, "#f59e0b"));
            ctx.fillStyle = grad;
        } else {
            ctx.fillStyle = primaryColor;
        }

        const outlineScaled =
            (clampFiniteNumber(config.outlineWidth, 0, 20, 0) / 128) * safeSize;
        const hasOutline = outlineScaled > 0.2;
        if (hasOutline) {
            ctx.strokeStyle = normalizeHexColor(config.outlineColor, "#ffffff");
            ctx.lineWidth = outlineScaled;
            ctx.lineJoin = "round";
            ctx.miterLimit = 2;
        }

        // Uniform fit scale when stretchToFit is disabled
        let uniformScale = 1;
        if (!config.stretchToFit) {
            let maxMeasuredWidth = 1;
            for (const line of lines) {
                const measured = ctx.measureText(line || " ").width;
                if (measured > maxMeasuredWidth) maxMeasuredWidth = measured;
            }
            const availableW = Math.max(4, innerWidth - outlineScaled);
            if (maxMeasuredWidth > availableW) {
                uniformScale = availableW / maxMeasuredWidth;
            }
        }

        for (let idx = 0; idx < lineCount; idx++) {
            const line = lines[idx] || " ";
            const centerY = pad + lineHeight * (idx + 0.5);
            const measuredW = Math.max(1, ctx.measureText(line).width);
            const availableW = Math.max(4, innerWidth - outlineScaled);

            ctx.save();
            const anchorX =
                config.textAlign === "left"
                    ? pad
                    : config.textAlign === "right"
                      ? safeSize - pad
                      : safeSize / 2;
            ctx.translate(anchorX, centerY);
            if (config.textTiltDeg) {
                ctx.rotate((clampFiniteNumber(config.textTiltDeg, -35, 35, 0) * Math.PI) / 180);
            }
            if (config.stretchToFit) {
                const scaleX = availableW / measuredW;
                ctx.scale(scaleX, 1);
            } else {
                ctx.scale(uniformScale, uniformScale);
            }
            if (config.textShadow) {
                ctx.shadowColor = "rgba(0, 0, 0, 0.45)";
                ctx.shadowBlur = Math.max(2, safeSize * 0.04);
                ctx.shadowOffsetX = Math.max(1, safeSize * 0.025);
                ctx.shadowOffsetY = Math.max(1, safeSize * 0.035);
            }
            if (hasOutline) {
                ctx.strokeText(line, 0, 0);
            }
            ctx.fillText(line, 0, 0);
            ctx.restore();
        }
    }

    ctx.restore();

    // Decoration overlay (sparkles, burst, hearts)
    drawDecorationOverlay(ctx, config.decoration, safeSize, progress);
}

export interface EmojiExportResult {
    blob: Blob;
    mimeType: string;
    extension: string;
    width: number;
    height: number;
    frameCount: number;
}

function canvasToBlobAsync(
    canvas: HTMLCanvasElement,
    mimeType: string,
    quality?: number,
): Promise<Blob> {
    return new Promise((resolve, reject) => {
        if (typeof canvas.toBlob !== "function") {
            reject(new Error("Canvas toBlob API is unavailable."));
            return;
        }
        canvas.toBlob(
            (blob) => {
                if (blob) {
                    resolve(blob);
                } else {
                    reject(new Error("Failed to encode emoji image."));
                }
            },
            mimeType,
            quality,
        );
    });
}

export async function exportEmojiBlob(
    config: EmojiConfig,
    imageSource?: CanvasImageSource | null,
): Promise<EmojiExportResult> {
    const size = clampFiniteNumber(Math.round(config.size), 32, 512, 128);
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) {
        throw new Error("2D Canvas context is unavailable.");
    }

    if (config.animation === "none") {
        renderEmojiFrame(ctx, config, size, 0, imageSource);
        const mime = config.staticFormat === "image/webp" ? "image/webp" : "image/png";
        const blob = await canvasToBlobAsync(canvas, mime, 0.92);
        return {
            blob,
            mimeType: blob.type || mime,
            extension: mime === "image/webp" ? "webp" : "png",
            width: size,
            height: size,
            frameCount: 1,
        };
    }

    const frameCount = clampFiniteNumber(Math.round(config.gifFrames), 6, 30, 16);
    const speed = clampFiniteNumber(config.animationSpeed, 0.4, 3, 1);
    const totalCycleMs = 1000 / speed;
    const delayMs = Math.max(20, Math.round(totalCycleMs / frameCount));

    const frames = [];
    for (let i = 0; i < frameCount; i++) {
        const progress = i / frameCount;
        renderEmojiFrame(ctx, config, size, progress, imageSource);
        const imageData = ctx.getImageData(0, 0, size, size);
        frames.push({
            rgba: new Uint8ClampedArray(imageData.data),
            delayMs,
        });
    }

    const blob = encodeGifBlob({
        width: size,
        height: size,
        frames,
        loopCount: 0,
    });

    return {
        blob,
        mimeType: "image/gif",
        extension: "gif",
        width: size,
        height: size,
        frameCount,
    };
}

export interface PlatformCompliance {
    ok: boolean;
    limitBytes: number;
    ratio: number;
    label: string;
}

export function checkPlatformCompliance(
    byteSize: number,
    platform: EmojiPlatform,
): PlatformCompliance {
    const spec = EMOJI_PLATFORMS[platform];
    const safeBytes = Math.max(0, Number.isFinite(byteSize) ? byteSize : 0);
    const ratio = safeBytes / spec.maxBytes;
    const kb = (safeBytes / 1024).toFixed(1);
    if (safeBytes <= spec.maxBytes) {
        return {
            ok: true,
            limitBytes: spec.maxBytes,
            ratio,
            label: `${kb} KB / ${spec.maxSizeLabel} (${spec.label} 基準クリア)`,
        };
    }
    return {
        ok: false,
        limitBytes: spec.maxBytes,
        ratio,
        label: `${kb} KB / ${spec.maxSizeLabel} (${spec.label} 上限超過: サイズやフレーム数を下げてください)`,
    };
}

export const EMOJI_HISTORY_STORAGE_KEY = "ba_emoji_history_v1";

export interface EmojiHistoryEntry {
    id: string;
    savedAt: number;
    label: string;
    config: EmojiConfig;
}

export function applyStampPreset(prev: EmojiConfig): EmojiConfig {
    return {
        ...prev,
        mode: "text",
        transparentBg: true,
        roundedBadgeBg: false,
        outlineWidth: 10,
        outlineColor: "#ffffff",
        textShadow: true,
        stretchToFit: false,
        textAlign: "center",
        paddingPercent: 6,
    };
}

export function loadEmojiHistory(): EmojiHistoryEntry[] {
    if (typeof localStorage === "undefined") return [];
    try {
        const raw = localStorage.getItem(EMOJI_HISTORY_STORAGE_KEY);
        if (!raw) return [];
        const parsed = JSON.parse(raw);
        if (!Array.isArray(parsed)) return [];
        return parsed.filter(
            (item): item is EmojiHistoryEntry =>
                Boolean(item) &&
                typeof item.id === "string" &&
                typeof item.label === "string" &&
                typeof item.config === "object" &&
                item.config !== null,
        );
    } catch {
        return [];
    }
}

export function saveEmojiToHistory(config: EmojiConfig): EmojiHistoryEntry[] {
    const current = loadEmojiHistory();
    const label = (config.text.trim() || config.shortcode || "emoji").slice(0, 16);
    const randArr = new Uint32Array(1);
    if (typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function") {
        crypto.getRandomValues(randArr);
    }
    const entry: EmojiHistoryEntry = {
        id: `${Date.now().toString(36)}-${randArr[0].toString(36)}`,
        savedAt: Date.now(),
        label,
        config: { ...config },
    };
    const next = [entry, ...current].slice(0, 12);
    if (typeof localStorage !== "undefined") {
        try {
            localStorage.setItem(EMOJI_HISTORY_STORAGE_KEY, JSON.stringify(next));
        } catch {
            // ignore quota errors
        }
    }
    return next;
}

export function removeEmojiHistoryItem(id: string): EmojiHistoryEntry[] {
    const next = loadEmojiHistory().filter((item) => item.id !== id);
    if (typeof localStorage !== "undefined") {
        try {
            localStorage.setItem(EMOJI_HISTORY_STORAGE_KEY, JSON.stringify(next));
        } catch {
            // ignore storage errors
        }
    }
    return next;
}
