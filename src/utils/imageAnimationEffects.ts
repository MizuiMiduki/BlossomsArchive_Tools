import { buildAnimatedGifFromFrames, calcFitDimensions } from "./gifMaker";
import type { GifFrameInput } from "./gifEncoder";

export type ImageEffectId =
    | "sparkle"
    | "sakura"
    | "snow"
    | "heart"
    | "shimmer"
    | "float"
    | "zoom"
    | "pulse"
    | "focus-lines";

export type EffectIntensity = "subtle" | "normal" | "rich";
export type EffectSpeed = "slow" | "normal" | "fast";

export const IMAGE_EFFECT_PRESETS: ReadonlyArray<{
    id: ImageEffectId;
    label: string;
}> = [
    { id: "sparkle", label: "キラキラ" },
    { id: "sakura", label: "桜吹雪" },
    { id: "snow", label: "雪" },
    { id: "heart", label: "ハート" },
    { id: "shimmer", label: "シマー光沢" },
    { id: "float", label: "ゆらゆら浮遊" },
    { id: "zoom", label: "ゆるやかズーム" },
    { id: "pulse", label: "パルス(鼓動)" },
    { id: "focus-lines", label: "集中線" },
];

function pseudoRandom(seed: number): number {
    const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
    return x - Math.floor(x);
}

function getParticleCount(intensity: EffectIntensity): number {
    if (intensity === "subtle") return 10;
    if (intensity === "rich") return 28;
    return 18;
}

export function getEffectDelayMs(speed: EffectSpeed): number {
    if (speed === "slow") return 110;
    if (speed === "fast") return 55;
    return 80;
}

function drawStar(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    radius: number,
    alpha: number,
) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
    ctx.fillStyle = "#fffbeb";
    ctx.strokeStyle = "#fde68a";
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 0; i < 4; i++) {
        const angle = (i * Math.PI) / 2;
        const ox = cx + Math.cos(angle) * radius;
        const oy = cy + Math.sin(angle) * radius;
        const ix = cx + Math.cos(angle + Math.PI / 4) * (radius * 0.28);
        const iy = cy + Math.sin(angle + Math.PI / 4) * (radius * 0.28);
        if (i === 0) ctx.moveTo(ox, oy);
        else ctx.lineTo(ox, oy);
        ctx.lineTo(ix, iy);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
}

function drawHeart(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    size: number,
    alpha: number,
) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
    ctx.fillStyle = "#fb7185";
    ctx.beginPath();
    const s = size * 0.5;
    ctx.moveTo(cx, cy + s * 0.6);
    ctx.bezierCurveTo(cx - s * 1.4, cy - s * 0.3, cx - s * 0.7, cy - s * 1.4, cx, cy - s * 0.4);
    ctx.bezierCurveTo(cx + s * 0.7, cy - s * 1.4, cx + s * 1.4, cy - s * 0.3, cx, cy + s * 0.6);
    ctx.fill();
    ctx.restore();
}

/**
 * 1フレーム分のエフェクト付き画像をCanvasへ描画する（progressは0..1のループ位相）
 */
export function renderEffectFrame(
    ctx: CanvasRenderingContext2D,
    source: CanvasImageSource,
    srcW: number,
    srcH: number,
    width: number,
    height: number,
    effect: ImageEffectId,
    progress: number,
    intensity: EffectIntensity = "normal",
): void {
    const p = ((progress % 1) + 1) % 1;
    const scaleBase = Math.min(width / Math.max(1, srcW), height / Math.max(1, srcH));
    const baseDrawW = srcW * scaleBase;
    const baseDrawH = srcH * scaleBase;

    ctx.clearRect(0, 0, width, height);

    const amp = intensity === "subtle" ? 0.6 : intensity === "rich" ? 1.4 : 1.0;

    let drawScale = 1;
    let offsetX = 0;
    let offsetY = 0;

    if (effect === "float") {
        offsetY = Math.sin(p * Math.PI * 2) * (height * 0.03 * amp);
        offsetX = Math.cos(p * Math.PI * 2) * (width * 0.015 * amp);
        drawScale = 0.94;
    } else if (effect === "zoom") {
        drawScale = 1 + (0.5 - 0.5 * Math.cos(p * Math.PI * 2)) * (0.12 * amp);
    } else if (effect === "pulse") {
        drawScale = 1 + Math.pow(Math.max(0, Math.sin(p * Math.PI * 2)), 2) * (0.08 * amp);
    }

    const dw = baseDrawW * drawScale;
    const dh = baseDrawH * drawScale;
    const dx = (width - dw) / 2 + offsetX;
    const dy = (height - dh) / 2 + offsetY;
    ctx.drawImage(source, dx, dy, dw, dh);

    const count = getParticleCount(intensity);

    if (effect === "sparkle") {
        for (let i = 0; i < count; i++) {
            const x = pseudoRandom(i * 3 + 1) * width;
            const y = pseudoRandom(i * 3 + 2) * height;
            const phase = (p + pseudoRandom(i * 3 + 3)) % 1;
            const alpha = Math.sin(phase * Math.PI);
            const r = (4 + pseudoRandom(i * 7) * 7) * (0.6 + 0.5 * alpha);
            drawStar(ctx, x, y, r, alpha);
        }
    } else if (effect === "sakura") {
        for (let i = 0; i < count; i++) {
            const startX = pseudoRandom(i * 5 + 1) * width;
            const startY = pseudoRandom(i * 5 + 2) * height;
            const x = (startX + p * width * 0.45 + Math.sin((p + i) * Math.PI * 2) * 14) % width;
            const y = (startY + p * height) % height;
            ctx.save();
            ctx.translate(x, y);
            ctx.rotate(p * Math.PI * 2 + i);
            ctx.globalAlpha = 0.82;
            ctx.fillStyle = i % 2 === 0 ? "#fbcfe8" : "#f9a8d4";
            ctx.beginPath();
            ctx.ellipse(0, 0, 5.5, 3.2, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }
    } else if (effect === "snow") {
        for (let i = 0; i < count; i++) {
            const startX = pseudoRandom(i * 7 + 1) * width;
            const startY = pseudoRandom(i * 7 + 2) * height;
            const x = (startX + Math.sin((p + i * 0.2) * Math.PI * 2) * 10 + width) % width;
            const y = (startY + p * height) % height;
            const r = 2 + pseudoRandom(i * 7 + 3) * 3.2;
            ctx.save();
            ctx.globalAlpha = 0.85;
            ctx.fillStyle = "#ffffff";
            ctx.beginPath();
            ctx.arc(x, y, r, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }
    } else if (effect === "heart") {
        for (let i = 0; i < count; i++) {
            const startX = pseudoRandom(i * 11 + 1) * width;
            const startY = pseudoRandom(i * 11 + 2) * height;
            const x = startX + Math.sin((p + i) * Math.PI * 2) * 8;
            const y = (startY - p * height + height) % height;
            const s = 6 + pseudoRandom(i * 11 + 3) * 6;
            const alpha = 0.4 + 0.5 * Math.sin(((p + pseudoRandom(i)) % 1) * Math.PI);
            drawHeart(ctx, x, y, s, alpha);
        }
    } else if (effect === "shimmer") {
        const sweep = -width * 0.5 + p * (width * 2);
        const grad = ctx.createLinearGradient(sweep - 40, 0, sweep + 40, height);
        grad.addColorStop(0, "rgba(255,255,255,0)");
        grad.addColorStop(0.5, `rgba(255,255,255,${0.32 * amp})`);
        grad.addColorStop(1, "rgba(255,255,255,0)");
        ctx.save();
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, width, height);
        ctx.restore();
    } else if (effect === "focus-lines") {
        const cx = width / 2;
        const cy = height / 2;
        const maxR = Math.hypot(cx, cy);
        const lineCount = Math.round(24 * amp);
        ctx.save();
        ctx.strokeStyle = "rgba(15, 23, 42, 0.45)";
        ctx.lineWidth = 2;
        for (let i = 0; i < lineCount; i++) {
            const angle = (i / lineCount) * Math.PI * 2 + Math.sin(p * Math.PI * 2) * 0.04;
            const inner = maxR * (0.48 + 0.12 * pseudoRandom(i + Math.floor(p * 8)));
            ctx.beginPath();
            ctx.moveTo(cx + Math.cos(angle) * inner, cy + Math.sin(angle) * inner);
            ctx.lineTo(cx + Math.cos(angle) * maxR, cy + Math.sin(angle) * maxR);
            ctx.stroke();
        }
        ctx.restore();
    }
}

export function generateAnimatedEffectGif(
    source: CanvasImageSource,
    srcWidth: number,
    srcHeight: number,
    options: {
        effect: ImageEffectId;
        maxSize: number;
        intensity: EffectIntensity;
        speed: EffectSpeed;
        frameCount?: number;
    },
): Blob {
    const dims = calcFitDimensions(srcWidth, srcHeight, options.maxSize);
    const canvas = document.createElement("canvas");
    canvas.width = dims.width;
    canvas.height = dims.height;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
        throw new Error("Canvas 2D コンテキストが利用できません。");
    }

    const totalFrames = Math.max(8, Math.min(24, options.frameCount ?? 14));
    const delayMs = getEffectDelayMs(options.speed);
    const frames: GifFrameInput[] = [];

    for (let i = 0; i < totalFrames; i++) {
        renderEffectFrame(
            ctx,
            source,
            srcWidth,
            srcHeight,
            dims.width,
            dims.height,
            options.effect,
            i / totalFrames,
            options.intensity,
        );
        const imgData = ctx.getImageData(0, 0, dims.width, dims.height);
        frames.push({ rgba: imgData.data, delayMs });
    }

    return buildAnimatedGifFromFrames(frames, dims.width, dims.height, delayMs, 0);
}
