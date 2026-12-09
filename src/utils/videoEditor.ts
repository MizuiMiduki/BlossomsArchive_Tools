import { ArrayBufferTarget, Muxer } from "mp4-muxer";
import {
    createSafeObjectUrl,
    extractVideoMetadata,
    formatBytes,
    formatDuration,
    getSupportedVideoCodecs,
    type SupportedCodec,
    type VideoMetadata,
} from "./videoCompressor";

export {
    createSafeObjectUrl,
    extractVideoMetadata,
    formatBytes,
    formatDuration,
    getSupportedVideoCodecs,
    type SupportedCodec,
    type VideoMetadata,
};

export type VideoAspectPreset = "original" | "16:9" | "9:16" | "1:1" | "4:5";
export type VideoFitMode = "blur-pad" | "contain" | "cover";
export type VideoFilterPreset = "none" | "vivid" | "cinematic" | "monochrome" | "warm" | "cool";
export type VideoQualityPreset = "sns-720p" | "hd-1080p" | "compact-480p";
export type WatermarkPattern = "diagonal" | "grid" | "center-huge";
export type CornerPosition = "top-left" | "top-right" | "bottom-left" | "bottom-right" | "center";

export interface VideoPrivacyMask {
    id: string;
    /** 0..1 normalized coordinates relative to output canvas */
    x: number;
    y: number;
    width: number;
    height: number;
    mode: "mosaic" | "blur";
    strength: number;
}

export interface VideoCaptionItem {
    id: string;
    text: string;
    startSec: number;
    endSec: number;
    position: "bottom" | "top";
}

export interface VideoBgmConfig {
    file: File | null;
    name: string;
    volumePercent: number;
    startSec: number;
    fade: boolean;
}

export interface VideoClipSegment {
    id: string;
    startSec: number;
    endSec: number;
}

export interface VideoEditConfig {
    trimStart: number;
    trimEnd: number;
    clips: VideoClipSegment[];
    playbackRate: number;
    aspectRatio: VideoAspectPreset;
    fitMode: VideoFitMode;
    rotation: 0 | 90 | 180 | 270;
    flipH: boolean;
    masks: VideoPrivacyMask[];
    filterPreset: VideoFilterPreset;
    brightness: number;
    contrast: number;
    saturation: number;
    muted: boolean;
    volumePercent: number;
    audioFade: boolean;
    captions: VideoCaptionItem[];
    bgm: VideoBgmConfig;
    watermarkEnabled: boolean;
    watermarkText: string;
    watermarkPattern: WatermarkPattern;
    watermarkOpacity: number;
    signatureEnabled: boolean;
    signatureText: string;
    signaturePosition: CornerPosition;
    signatureOpacity: number;
    qualityPreset: VideoQualityPreset;
}

export const ASPECT_RATIO_OPTIONS: { id: VideoAspectPreset; label: string; ratio: number | null }[] = [
    { id: "original", label: "元の比率", ratio: null },
    { id: "16:9", label: "16:9 (横長・X/YouTube)", ratio: 16 / 9 },
    { id: "9:16", label: "9:16 (縦長・Shorts/Reels)", ratio: 9 / 16 },
    { id: "1:1", label: "1:1 (正方形)", ratio: 1 },
    { id: "4:5", label: "4:5 (フィード縦長)", ratio: 4 / 5 },
];

export const FIT_MODE_OPTIONS: { id: VideoFitMode; label: string }[] = [
    { id: "blur-pad", label: "余白ぼかし (SNS定番)" },
    { id: "contain", label: "黒帯フィット" },
    { id: "cover", label: "画面いっぱい (クロップ)" },
];

export const FILTER_PRESET_OPTIONS: { id: VideoFilterPreset; label: string }[] = [
    { id: "none", label: "標準" },
    { id: "vivid", label: "鮮やか (Vivid)" },
    { id: "cinematic", label: "シネマ風" },
    { id: "warm", label: "ウォーム" },
    { id: "cool", label: "クール" },
    { id: "monochrome", label: "モノクロ" },
];

export const QUALITY_PRESET_MAP: Record<
    VideoQualityPreset,
    { label: string; maxDimension: number; videoBitrateKbps: number; fps: number }
> = {
    "sns-720p": {
        label: "SNS軽量 (720p / 30fps)",
        maxDimension: 1280,
        videoBitrateKbps: 2200,
        fps: 30,
    },
    "hd-1080p": {
        label: "高画質 (1080p / 30fps)",
        maxDimension: 1920,
        videoBitrateKbps: 4500,
        fps: 30,
    },
    "compact-480p": {
        label: "超軽量 (480p / 24fps)",
        maxDimension: 854,
        videoBitrateKbps: 1000,
        fps: 24,
    },
};

export const PLAYBACK_SPEED_OPTIONS = [0.5, 0.75, 1, 1.25, 1.5, 2] as const;

export function clampFinite(value: number, min: number, max: number, fallback: number): number {
    if (!Number.isFinite(value)) return fallback;
    return Math.min(max, Math.max(min, value));
}

export function createDefaultVideoEditConfig(durationSec = 0): VideoEditConfig {
    const safeDuration = Math.max(0, Number.isFinite(durationSec) ? durationSec : 0);
    return {
        trimStart: 0,
        trimEnd: safeDuration,
        clips: safeDuration > 0 ? [{ id: "clip-0", startSec: 0, endSec: safeDuration }] : [],
        playbackRate: 1,
        aspectRatio: "original",
        fitMode: "blur-pad",
        rotation: 0,
        flipH: false,
        masks: [],
        filterPreset: "none",
        brightness: 100,
        contrast: 100,
        saturation: 100,
        muted: false,
        volumePercent: 100,
        audioFade: false,
        captions: [],
        bgm: {
            file: null,
            name: "",
            volumePercent: 45,
            startSec: 0,
            fade: true,
        },
        watermarkEnabled: false,
        watermarkText: "",
        watermarkPattern: "diagonal",
        watermarkOpacity: 0.25,
        signatureEnabled: false,
        signatureText: "",
        signaturePosition: "bottom-right",
        signatureOpacity: 0.75,
        qualityPreset: "sns-720p",
    };
}

export function clampTrimRange(
    startSec: number,
    endSec: number,
    durationSec: number,
    minGap = 0.2,
): { trimStart: number; trimEnd: number } {
    const safeDur = Math.max(0, Number.isFinite(durationSec) ? durationSec : 0);
    if (safeDur <= 0) return { trimStart: 0, trimEnd: 0 };
    const effectiveGap = Math.min(minGap, safeDur);
    let s = clampFinite(startSec, 0, Math.max(0, safeDur - effectiveGap), 0);
    let e = clampFinite(endSec, effectiveGap, safeDur, safeDur);
    if (e - s < effectiveGap) {
        if (s + effectiveGap <= safeDur) {
            e = s + effectiveGap;
        } else {
            s = Math.max(0, safeDur - effectiveGap);
            e = safeDur;
        }
    }
    return {
        trimStart: Number(s.toFixed(2)),
        trimEnd: Number(e.toFixed(2)),
    };
}

export function snapTimeToAnchor(
    candidateSec: number,
    anchorSec: number | null,
    durationSec: number,
    thresholdRatio = 0.035,
): { timeSec: number; snapped: boolean } {
    const safeDur = Math.max(0, Number.isFinite(durationSec) ? durationSec : 0);
    const safeCand = clampFinite(candidateSec, 0, safeDur, 0);
    if (anchorSec === null || !Number.isFinite(anchorSec) || safeDur <= 0) {
        return { timeSec: safeCand, snapped: false };
    }
    const safeAnchor = clampFinite(anchorSec, 0, safeDur, 0);
    const threshold = Math.max(0.18, safeDur * clampFinite(thresholdRatio, 0.005, 0.2, 0.035));
    if (Math.abs(safeCand - safeAnchor) <= threshold) {
        return { timeSec: Number(safeAnchor.toFixed(2)), snapped: true };
    }
    return { timeSec: safeCand, snapped: false };
}

export function getVisibleCaptionsAtTime(
    captions: VideoCaptionItem[],
    currentTimeSec: number,
): VideoCaptionItem[] {
    const t = Number.isFinite(currentTimeSec) ? currentTimeSec : 0;
    return captions.filter((c) => {
        if (!c.text.trim()) return false;
        const start = Math.min(c.startSec, c.endSec);
        const end = Math.max(c.startSec, c.endSec);
        return t >= start - 0.02 && t <= end + 0.02;
    });
}

export function splitClipsAtTime(
    clips: VideoClipSegment[],
    splitSec: number,
    minClipSec = 0.2,
): VideoClipSegment[] {
    const safeSplit = Number.isFinite(splitSec) ? splitSec : 0;
    const result: VideoClipSegment[] = [];
    for (const clip of clips) {
        if (safeSplit >= clip.startSec + minClipSec && safeSplit <= clip.endSec - minClipSec) {
            const cutPoint = Number(safeSplit.toFixed(2));
            result.push({
                id: `${clip.id}-a-${Date.now()}`,
                startSec: clip.startSec,
                endSec: cutPoint,
            });
            result.push({
                id: `${clip.id}-b-${Date.now()}`,
                startSec: cutPoint,
                endSec: clip.endSec,
            });
        } else {
            result.push(clip);
        }
    }
    return result;
}

export function removeClipSegment(
    clips: VideoClipSegment[],
    clipId: string,
): VideoClipSegment[] {
    if (clips.length <= 1) return clips;
    const filtered = clips.filter((c) => c.id !== clipId);
    return filtered.length > 0 ? filtered : clips;
}

export function getActiveClips(config: VideoEditConfig, durationSec: number): VideoClipSegment[] {
    const safeDur = Math.max(0.2, Number.isFinite(durationSec) ? durationSec : 1);
    if (config.clips && config.clips.length > 0) {
        return config.clips
            .map((c) => ({
                ...c,
                startSec: clampFinite(c.startSec, 0, safeDur, 0),
                endSec: clampFinite(c.endSec, 0, safeDur, safeDur),
            }))
            .filter((c) => c.endSec - c.startSec >= 0.05)
            .sort((a, b) => a.startSec - b.startSec);
    }
    const { trimStart, trimEnd } = clampTrimRange(config.trimStart, config.trimEnd, safeDur);
    return [{ id: "clip-0", startSec: trimStart, endSec: trimEnd }];
}

export function getTotalClipsDuration(
    clips: VideoClipSegment[],
    playbackRate = 1,
): number {
    const rate = clampFinite(playbackRate, 0.25, 4, 1);
    const totalSrc = clips.reduce((acc, c) => acc + Math.max(0, c.endSec - c.startSec), 0);
    return totalSrc / rate;
}

function makeEven(n: number): number {
    const rounded = Math.max(2, Math.round(n));
    return rounded % 2 === 0 ? rounded : rounded + 1;
}

export function calculateCanvasOutputSize(
    srcWidth: number,
    srcHeight: number,
    aspectRatio: VideoAspectPreset,
    rotation: 0 | 90 | 180 | 270,
    maxDimension: number,
): { width: number; height: number } {
    const safeSrcW = Math.max(2, Number.isFinite(srcWidth) ? srcWidth : 1280);
    const safeSrcH = Math.max(2, Number.isFinite(srcHeight) ? srcHeight : 720);
    const rotatedW = rotation === 90 || rotation === 270 ? safeSrcH : safeSrcW;
    const rotatedH = rotation === 90 || rotation === 270 ? safeSrcW : safeSrcH;

    const ratioObj = ASPECT_RATIO_OPTIONS.find((a) => a.id === aspectRatio);
    const targetRatio = ratioObj?.ratio ?? rotatedW / rotatedH;
    const safeMax = Math.max(128, Number.isFinite(maxDimension) ? maxDimension : 1280);

    let outW: number;
    let outH: number;
    if (targetRatio >= 1) {
        outW = Math.min(safeMax, Math.max(rotatedW, Math.round(rotatedH * targetRatio)));
        if (outW > safeMax) outW = safeMax;
        outH = outW / targetRatio;
        if (outH > safeMax) {
            outH = safeMax;
            outW = outH * targetRatio;
        }
    } else {
        outH = Math.min(safeMax, Math.max(rotatedH, Math.round(rotatedW / targetRatio)));
        if (outH > safeMax) outH = safeMax;
        outW = outH * targetRatio;
        if (outW > safeMax) {
            outW = safeMax;
            outH = outW / targetRatio;
        }
    }

    return {
        width: makeEven(outW),
        height: makeEven(outH),
    };
}

export function buildCanvasFilterString(
    preset: VideoFilterPreset,
    brightness: number,
    contrast: number,
    saturation: number,
): string {
    const b = clampFinite(brightness, 40, 180, 100);
    const c = clampFinite(contrast, 40, 180, 100);
    const s = clampFinite(saturation, 0, 200, 100);
    const parts: string[] = [`brightness(${b}%)`, `contrast(${c}%)`, `saturate(${s}%)`];

    if (preset === "vivid") {
        parts.push("saturate(130%)", "contrast(108%)");
    } else if (preset === "cinematic") {
        parts.push("contrast(114%)", "saturate(88%)", "sepia(14%)");
    } else if (preset === "monochrome") {
        parts.push("grayscale(100%)", "contrast(110%)");
    } else if (preset === "warm") {
        parts.push("sepia(24%)", "saturate(112%)");
    } else if (preset === "cool") {
        parts.push("hue-rotate(12deg)", "saturate(95%)");
    }
    return parts.join(" ");
}

let maskWorkCanvas: HTMLCanvasElement | null = null;

function getMaskWorkCanvas(w: number, h: number): HTMLCanvasElement | null {
    if (typeof document === "undefined") return null;
    if (!maskWorkCanvas) {
        maskWorkCanvas = document.createElement("canvas");
    }
    maskWorkCanvas.width = Math.max(2, w);
    maskWorkCanvas.height = Math.max(2, h);
    return maskWorkCanvas;
}

function drawTransformedVideo(
    ctx: CanvasRenderingContext2D,
    video: HTMLVideoElement,
    srcW: number,
    srcH: number,
    dstW: number,
    dstH: number,
    fitMode: "contain" | "cover",
    rotation: 0 | 90 | 180 | 270,
    flipH: boolean,
) {
    const effW = rotation === 90 || rotation === 270 ? srcH : srcW;
    const effH = rotation === 90 || rotation === 270 ? srcW : srcH;
    const scale =
        fitMode === "cover"
            ? Math.max(dstW / effW, dstH / effH)
            : Math.min(dstW / effW, dstH / effH);

    const drawW = srcW * scale;
    const drawH = srcH * scale;

    ctx.save();
    ctx.translate(dstW / 2, dstH / 2);
    if (rotation !== 0) {
        ctx.rotate((rotation * Math.PI) / 180);
    }
    if (flipH) {
        ctx.scale(-1, 1);
    }
    ctx.drawImage(video, -drawW / 2, -drawH / 2, drawW, drawH);
    ctx.restore();
}

export function renderVideoFrameToCanvas(
    ctx: CanvasRenderingContext2D,
    video: HTMLVideoElement,
    dstW: number,
    dstH: number,
    config: VideoEditConfig,
): void {
    const srcW = video.videoWidth || dstW;
    const srcH = video.videoHeight || dstH;

    ctx.save();
    ctx.fillStyle = "#09090b";
    ctx.fillRect(0, 0, dstW, dstH);

    // 1. 背景（余白ぼかしモード）
    if (config.fitMode === "blur-pad") {
        ctx.save();
        ctx.filter = "blur(24px) brightness(0.6)";
        drawTransformedVideo(ctx, video, srcW, srcH, dstW, dstH, "cover", config.rotation, config.flipH);
        ctx.restore();
    }

    // 2. メイン映像 + 色調フィルター
    ctx.save();
    ctx.filter = buildCanvasFilterString(
        config.filterPreset,
        config.brightness,
        config.contrast,
        config.saturation,
    );
    const mainFit = config.fitMode === "cover" ? "cover" : "contain";
    drawTransformedVideo(ctx, video, srcW, srcH, dstW, dstH, mainFit, config.rotation, config.flipH);
    ctx.restore();

    // 3. モザイク・ぼかしマスク
    for (const mask of config.masks) {
        const mx = Math.round(clampFinite(mask.x, 0, 1, 0) * dstW);
        const my = Math.round(clampFinite(mask.y, 0, 1, 0) * dstH);
        const mw = Math.max(8, Math.round(clampFinite(mask.width, 0.02, 1, 0.2) * dstW));
        const mh = Math.max(8, Math.round(clampFinite(mask.height, 0.02, 1, 0.2) * dstH));
        const clampedW = Math.min(mw, dstW - mx);
        const clampedH = Math.min(mh, dstH - my);
        if (clampedW <= 2 || clampedH <= 2) continue;

        if (mask.mode === "mosaic") {
            const blockSize = Math.max(6, Math.round(clampFinite(mask.strength, 6, 48, 18)));
            const tinyW = Math.max(2, Math.round(clampedW / blockSize));
            const tinyH = Math.max(2, Math.round(clampedH / blockSize));
            const work = getMaskWorkCanvas(tinyW, tinyH);
            const wctx = work?.getContext("2d");
            if (work && wctx) {
                wctx.imageSmoothingEnabled = true;
                wctx.drawImage(ctx.canvas, mx, my, clampedW, clampedH, 0, 0, tinyW, tinyH);
                ctx.save();
                ctx.imageSmoothingEnabled = false;
                ctx.drawImage(work, 0, 0, tinyW, tinyH, mx, my, clampedW, clampedH);
                ctx.restore();
            }
        } else {
            const blurPx = Math.max(4, Math.round(clampFinite(mask.strength, 4, 40, 16)));
            const work = getMaskWorkCanvas(clampedW, clampedH);
            const wctx = work?.getContext("2d");
            if (work && wctx) {
                wctx.drawImage(ctx.canvas, mx, my, clampedW, clampedH, 0, 0, clampedW, clampedH);
                ctx.save();
                ctx.beginPath();
                ctx.rect(mx, my, clampedW, clampedH);
                ctx.clip();
                ctx.filter = `blur(${blurPx}px)`;
                ctx.drawImage(work, 0, 0, clampedW, clampedH, mx, my, clampedW, clampedH);
                ctx.restore();
            }
        }
    }

    // 4. ウォーターマーク（透かし文字）
    if (config.watermarkEnabled && config.watermarkText.trim()) {
        const text = config.watermarkText.trim();
        const opacity = clampFinite(config.watermarkOpacity, 0.05, 0.9, 0.25);
        const fontSize = Math.max(16, Math.round(Math.min(dstW, dstH) * 0.055));
        ctx.save();
        ctx.globalAlpha = opacity;
        ctx.fillStyle = "#ffffff";
        ctx.strokeStyle = "rgba(0, 0, 0, 0.55)";
        ctx.lineWidth = Math.max(2, Math.round(fontSize * 0.1));
        ctx.font = `700 ${fontSize}px system-ui, -apple-system, sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";

        if (config.watermarkPattern === "center-huge") {
            const bigSize = Math.max(24, Math.round(Math.min(dstW, dstH) * 0.11));
            ctx.font = `700 ${bigSize}px system-ui, -apple-system, sans-serif`;
            ctx.translate(dstW / 2, dstH / 2);
            ctx.rotate(-Math.PI / 10);
            ctx.strokeText(text, 0, 0, dstW * 0.9);
            ctx.fillText(text, 0, 0, dstW * 0.9);
        } else if (config.watermarkPattern === "grid") {
            const measuredW = ctx.measureText(text).width;
            const stepX = Math.max(160, Math.round(dstW / 3), Math.ceil(measuredW + fontSize * 1.6));
            const stepY = Math.max(120, Math.round(dstH / 3), Math.ceil(fontSize * 3));
            for (let gx = stepX / 2; gx < dstW + stepX * 0.25; gx += stepX) {
                for (let gy = stepY / 2; gy < dstH + stepY * 0.25; gy += stepY) {
                    ctx.save();
                    ctx.translate(gx, gy);
                    ctx.rotate(-Math.PI / 8);
                    ctx.strokeText(text, 0, 0);
                    ctx.fillText(text, 0, 0);
                    ctx.restore();
                }
            }
        } else {
            const measuredW = ctx.measureText(text).width;
            const stepX = Math.max(160, Math.ceil(measuredW + fontSize * 2.4));
            const stepY = Math.max(110, Math.ceil(fontSize * 3.4));
            const diag = Math.ceil(Math.hypot(dstW, dstH) * 0.65);
            ctx.translate(dstW / 2, dstH / 2);
            ctx.rotate(-Math.PI / 6);
            let rowIdx = 0;
            for (let oy = -diag; oy <= diag; oy += stepY) {
                const xOffset = rowIdx % 2 === 1 ? stepX * 0.5 : 0;
                for (let ox = -diag - xOffset; ox <= diag + stepX; ox += stepX) {
                    ctx.strokeText(text, ox, oy);
                    ctx.fillText(text, ox, oy);
                }
                rowIdx += 1;
            }
        }
        ctx.restore();
    }

    // 5. テロップ・字幕（タイミング指定の複数テロップ対応）
    const currentVideoSec = Number.isFinite(video.currentTime) ? video.currentTime : 0;
    const visibleCaptions = getVisibleCaptionsAtTime(config.captions, currentVideoSec);
    if (visibleCaptions.length > 0) {
        const fontSize = Math.max(16, Math.round(Math.min(dstW, dstH) * 0.048));
        const padX = Math.round(fontSize * 0.75);
        const padY = Math.round(fontSize * 0.42);
        const boxH = fontSize + padY * 2;
        const gap = Math.round(fontSize * 0.35);
        let topIdx = 0;
        let bottomIdx = 0;

        for (const cap of visibleCaptions) {
            const capText = cap.text.trim();
            ctx.save();
            ctx.font = `700 ${fontSize}px system-ui, -apple-system, sans-serif`;
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            const textWidth = Math.min(dstW * 0.88, ctx.measureText(capText).width);
            const boxW = textWidth + padX * 2;
            const boxX = (dstW - boxW) / 2;
            const boxY =
                cap.position === "top"
                    ? Math.round(dstH * 0.06) + topIdx++ * (boxH + gap)
                    : Math.round(dstH * 0.88 - boxH) - bottomIdx++ * (boxH + gap);

            ctx.fillStyle = "rgba(0, 0, 0, 0.72)";
            ctx.beginPath();
            ctx.roundRect(boxX, boxY, boxW, boxH, Math.round(fontSize * 0.35));
            ctx.fill();

            ctx.fillStyle = "#ffffff";
            ctx.fillText(capText, dstW / 2, boxY + boxH / 2, dstW * 0.85);
            ctx.restore();
        }
    }

    // 6. 署名・クレジット
    if (config.signatureEnabled && config.signatureText.trim()) {
        const sigText = config.signatureText.trim();
        const fontSize = Math.max(14, Math.round(Math.min(dstW, dstH) * 0.036));
        const margin = Math.max(14, Math.round(Math.min(dstW, dstH) * 0.03));
        ctx.save();
        ctx.globalAlpha = clampFinite(config.signatureOpacity, 0.1, 1, 0.75);
        ctx.font = `600 ${fontSize}px system-ui, -apple-system, sans-serif`;
        ctx.fillStyle = "#ffffff";
        ctx.strokeStyle = "rgba(0, 0, 0, 0.75)";
        ctx.lineWidth = Math.max(2, Math.round(fontSize * 0.15));

        let x = dstW - margin;
        let y = dstH - margin;
        if (config.signaturePosition === "top-left") {
            ctx.textAlign = "left";
            ctx.textBaseline = "top";
            x = margin;
            y = margin;
        } else if (config.signaturePosition === "top-right") {
            ctx.textAlign = "right";
            ctx.textBaseline = "top";
            x = dstW - margin;
            y = margin;
        } else if (config.signaturePosition === "bottom-left") {
            ctx.textAlign = "left";
            ctx.textBaseline = "bottom";
            x = margin;
            y = dstH - margin;
        } else if (config.signaturePosition === "center") {
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            x = dstW / 2;
            y = dstH / 2;
        } else {
            ctx.textAlign = "right";
            ctx.textBaseline = "bottom";
            x = dstW - margin;
            y = dstH - margin;
        }
        ctx.strokeText(sigText, x, y);
        ctx.fillText(sigText, x, y);
        ctx.restore();
    }

    ctx.restore();
}

export interface ExportEditedVideoOptions {
    file: File;
    config: VideoEditConfig;
    mimeType: string;
    onProgress: (percent: number) => void;
    signal?: AbortSignal;
}

async function seekVideoElement(video: HTMLVideoElement, targetSec: number): Promise<void> {
    if (Math.abs((video.currentTime || 0) - targetSec) < 0.005) {
        return;
    }
    return new Promise((resolve, reject) => {
        const onSeeked = () => {
            video.removeEventListener("seeked", onSeeked);
            video.removeEventListener("error", onError);
            resolve();
        };
        const onError = () => {
            video.removeEventListener("seeked", onSeeked);
            video.removeEventListener("error", onError);
            reject(new Error("動画のシークに失敗しました。"));
        };
        video.addEventListener("seeked", onSeeked, { once: true });
        video.addEventListener("error", onError, { once: true });
        video.currentTime = targetSec;
    });
}

async function renderOfflineMixedAudio(
    file: File,
    clips: VideoClipSegment[],
    playbackRate: number,
    config: VideoEditConfig,
): Promise<AudioBuffer | null> {
    const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx || typeof OfflineAudioContext === "undefined") return null;

    const wantVideoAudio = !config.muted && config.volumePercent > 0;
    const wantBgmAudio = Boolean(config.bgm.file) && config.bgm.volumePercent > 0;
    if (!wantVideoAudio && !wantBgmAudio) return null;

    let tempCtx: AudioContext | null = null;
    try {
        tempCtx = new AudioCtx();
        let decodedVideo: AudioBuffer | null = null;
        if (wantVideoAudio) {
            try {
                const buf = await file.arrayBuffer();
                decodedVideo = await tempCtx.decodeAudioData(buf);
            } catch {
                decodedVideo = null;
            }
        }

        let decodedBgm: AudioBuffer | null = null;
        if (wantBgmAudio && config.bgm.file) {
            try {
                const bgmBuf = await config.bgm.file.arrayBuffer();
                decodedBgm = await tempCtx.decodeAudioData(bgmBuf);
            } catch {
                decodedBgm = null;
            }
        }

        if (!decodedVideo && !decodedBgm) return null;

        const outputDuration = Math.max(0.1, getTotalClipsDuration(clips, playbackRate));
        const sampleRate = decodedVideo?.sampleRate || decodedBgm?.sampleRate || 44100;
        const channels = Math.min(
            2,
            Math.max(1, decodedVideo?.numberOfChannels || decodedBgm?.numberOfChannels || 2),
        );
        const frameLength = Math.max(1024, Math.ceil(outputDuration * sampleRate));
        const offline = new OfflineAudioContext(channels, frameLength, sampleRate);

        if (decodedVideo) {
            const gain = offline.createGain();
            const baseVol = clampFinite(config.volumePercent / 100, 0, 1.5, 1);
            if (config.audioFade) {
                const fadeSec = Math.min(0.8, outputDuration * 0.25);
                gain.gain.setValueAtTime(0, 0);
                gain.gain.linearRampToValueAtTime(baseVol, fadeSec);
                gain.gain.setValueAtTime(baseVol, Math.max(fadeSec, outputDuration - fadeSec));
                gain.gain.linearRampToValueAtTime(0, outputDuration);
            } else {
                gain.gain.setValueAtTime(baseVol, 0);
            }
            gain.connect(offline.destination);

            let outCursor = 0;
            for (const clip of clips) {
                const span = Math.max(0, clip.endSec - clip.startSec);
                if (span <= 0.02) continue;
                const source = offline.createBufferSource();
                source.buffer = decodedVideo;
                source.playbackRate.value = playbackRate;
                source.connect(gain);
                source.start(outCursor, clip.startSec, span);
                outCursor += span / playbackRate;
            }
        }

        if (decodedBgm) {
            const firstStart = clips[0]?.startSec ?? 0;
            const bgmSource = offline.createBufferSource();
            bgmSource.buffer = decodedBgm;
            bgmSource.loop = true;

            const bgmGain = offline.createGain();
            const bgmVol = clampFinite(config.bgm.volumePercent / 100, 0, 1.5, 0.45);
            const bgmDelayOut = Math.max(0, (config.bgm.startSec - firstStart) / playbackRate);
            const bgmOffset = Math.max(0, (firstStart - config.bgm.startSec) % Math.max(0.1, decodedBgm.duration));
            const bgmPlayLen = Math.max(0.05, outputDuration - bgmDelayOut);

            if (bgmPlayLen > 0.05) {
                if (config.bgm.fade) {
                    const fadeSec = Math.min(0.8, bgmPlayLen * 0.25);
                    bgmGain.gain.setValueAtTime(0, bgmDelayOut);
                    bgmGain.gain.linearRampToValueAtTime(bgmVol, bgmDelayOut + fadeSec);
                    bgmGain.gain.setValueAtTime(bgmVol, Math.max(bgmDelayOut + fadeSec, outputDuration - fadeSec));
                    bgmGain.gain.linearRampToValueAtTime(0, outputDuration);
                } else {
                    bgmGain.gain.setValueAtTime(bgmVol, bgmDelayOut);
                }
                bgmSource.connect(bgmGain);
                bgmGain.connect(offline.destination);
                bgmSource.start(bgmDelayOut, bgmOffset, bgmPlayLen);
            }
        }

        return await offline.startRendering();
    } catch {
        return null;
    } finally {
        if (tempCtx && tempCtx.state !== "closed") {
            tempCtx.close().catch(() => {});
        }
    }
}

export async function exportEditedVideoWithWebCodecs(
    options: ExportEditedVideoOptions,
): Promise<Blob | null> {
    if (
        typeof window === "undefined" ||
        typeof VideoEncoder === "undefined" ||
        typeof VideoFrame === "undefined"
    ) {
        return null;
    }

    const { file, config, onProgress, signal } = options;
    if (signal?.aborted) {
        throw new Error("動画の書き出しがキャンセルされました。");
    }

    const video = document.createElement("video");
    let objectUrl = "";
    try {
        objectUrl = createSafeObjectUrl(file);
    } catch {
        return null;
    }
    video.src = objectUrl;
    video.muted = true;
    video.playsInline = true;
    video.preload = "auto";

    try {
        await new Promise<void>((resolve, reject) => {
            video.onloadeddata = () => resolve();
            video.onerror = () => reject(new Error("動画の読み込みに失敗しました。"));
        });

        const quality = QUALITY_PRESET_MAP[config.qualityPreset] ?? QUALITY_PRESET_MAP["sns-720p"];
        const { width: outW, height: outH } = calculateCanvasOutputSize(
            video.videoWidth || 1280,
            video.videoHeight || 720,
            config.aspectRatio,
            config.rotation,
            quality.maxDimension,
        );

        const codecCandidates = ["avc1.4d002a", "avc1.42001f", "avc1.640028"];
        let selectedVideoCodec: string | null = null;
        for (const c of codecCandidates) {
            try {
                const support = await VideoEncoder.isConfigSupported({
                    codec: c,
                    width: outW,
                    height: outH,
                    bitrate: quality.videoBitrateKbps * 1000,
                    framerate: quality.fps,
                });
                if (support.supported) {
                    selectedVideoCodec = c;
                    break;
                }
            } catch {
                // try next
            }
        }
        if (!selectedVideoCodec) {
            return null;
        }

        const activeClips = getActiveClips(config, video.duration || 1);
        const playbackRate = clampFinite(config.playbackRate, 0.25, 4, 1);

        let renderedAudio: AudioBuffer | null = null;
        let audioEncoderSupported = false;
        if (
            ((!config.muted && config.volumePercent > 0) || (config.bgm.file && config.bgm.volumePercent > 0)) &&
            typeof AudioEncoder !== "undefined" &&
            typeof AudioData !== "undefined"
        ) {
            renderedAudio = await renderOfflineMixedAudio(
                file,
                activeClips,
                playbackRate,
                config,
            );
            if (renderedAudio) {
                try {
                    const audioSupport = await AudioEncoder.isConfigSupported({
                        codec: "mp4a.40.2",
                        numberOfChannels: renderedAudio.numberOfChannels,
                        sampleRate: renderedAudio.sampleRate,
                        bitrate: 128_000,
                    });
                    audioEncoderSupported = Boolean(audioSupport.supported);
                } catch {
                    audioEncoderSupported = false;
                }
            }
        }

        const target = new ArrayBufferTarget();
        const muxer = new Muxer({
            target,
            video: {
                codec: "avc",
                width: outW,
                height: outH,
            },
            ...(audioEncoderSupported && renderedAudio
                ? {
                      audio: {
                          codec: "aac",
                          numberOfChannels: renderedAudio.numberOfChannels,
                          sampleRate: renderedAudio.sampleRate,
                      },
                  }
                : {}),
            fastStart: "in-memory",
        });

        let encoderError: Error | null = null;
        const videoEncoder = new VideoEncoder({
            output: (chunk, meta) => muxer.addVideoChunk(chunk, meta),
            error: (err) => {
                encoderError = err instanceof Error ? err : new Error(String(err));
            },
        });
        videoEncoder.configure({
            codec: selectedVideoCodec,
            width: outW,
            height: outH,
            bitrate: quality.videoBitrateKbps * 1000,
            framerate: quality.fps,
        });

        let audioEncoder: AudioEncoder | null = null;
        if (audioEncoderSupported && renderedAudio) {
            audioEncoder = new AudioEncoder({
                output: (chunk, meta) => muxer.addAudioChunk(chunk, meta),
                error: (err) => {
                    encoderError = err instanceof Error ? err : new Error(String(err));
                },
            });
            audioEncoder.configure({
                codec: "mp4a.40.2",
                numberOfChannels: renderedAudio.numberOfChannels,
                sampleRate: renderedAudio.sampleRate,
                bitrate: 128_000,
            });
        }

        const canvas = document.createElement("canvas");
        canvas.width = outW;
        canvas.height = outH;
        const ctx = canvas.getContext("2d", { alpha: false });
        if (!ctx) {
            videoEncoder.close();
            audioEncoder?.close();
            return null;
        }

        const fps = quality.fps;
        const frameDurationUs = Math.round(1_000_000 / fps);
        const clipFramePlans: number[] = [];
        for (const clip of activeClips) {
            const clipOutSec = Math.max(0.05, (clip.endSec - clip.startSec) / playbackRate);
            const count = Math.max(1, Math.round(clipOutSec * fps));
            for (let k = 0; k < count; k++) {
                clipFramePlans.push(Math.min(clip.endSec, clip.startSec + (k / fps) * playbackRate));
            }
        }
        const totalFrames = Math.max(1, clipFramePlans.length);
        let lastReportedPct = -1;

        for (let i = 0; i < totalFrames; i++) {
            if (signal?.aborted) {
                videoEncoder.close();
                audioEncoder?.close();
                throw new Error("動画の書き出しがキャンセルされました。");
            }
            if (encoderError) {
                videoEncoder.close();
                audioEncoder?.close();
                throw encoderError;
            }

            const srcTime = clipFramePlans[i] ?? 0;
            await seekVideoElement(video, srcTime);
            renderVideoFrameToCanvas(ctx, video, outW, outH, config);

            const frame = new VideoFrame(canvas, {
                timestamp: i * frameDurationUs,
                duration: frameDurationUs,
            });
            videoEncoder.encode(frame, { keyFrame: i % (fps * 2) === 0 });
            frame.close();

            if (videoEncoder.encodeQueueSize > 8) {
                await new Promise((r) => window.setTimeout(r, 4));
            }

            const pct = Math.min(92, Math.round(((i + 1) / totalFrames) * 92));
            if (pct !== lastReportedPct) {
                lastReportedPct = pct;
                onProgress(pct);
            }
        }

        if (audioEncoder && renderedAudio) {
            const numCh = renderedAudio.numberOfChannels;
            const sr = renderedAudio.sampleRate;
            const totalSamples = renderedAudio.length;
            const chunkSamples = 1024;
            for (let offset = 0; offset < totalSamples; offset += chunkSamples) {
                if (signal?.aborted) {
                    videoEncoder.close();
                    audioEncoder.close();
                    throw new Error("動画の書き出しがキャンセルされました。");
                }
                const count = Math.min(chunkSamples, totalSamples - offset);
                const planar = new Float32Array(count * numCh);
                for (let ch = 0; ch < numCh; ch++) {
                    const channelData = renderedAudio.getChannelData(ch);
                    planar.set(channelData.subarray(offset, offset + count), ch * count);
                }
                const audioData = new AudioData({
                    format: "f32-planar",
                    sampleRate: sr,
                    numberOfFrames: count,
                    numberOfChannels: numCh,
                    timestamp: Math.round((offset / sr) * 1_000_000),
                    data: planar,
                });
                audioEncoder.encode(audioData);
                audioData.close();
            }
            await audioEncoder.flush();
            audioEncoder.close();
        }

        onProgress(96);
        await videoEncoder.flush();
        videoEncoder.close();
        muxer.finalize();
        onProgress(100);

        return new Blob([target.buffer], { type: "video/mp4" });
    } catch (err) {
        if (signal?.aborted || (err instanceof Error && err.message.includes("キャンセル"))) {
            throw err;
        }
        return null;
    } finally {
        URL.revokeObjectURL(objectUrl);
    }
}

export async function exportEditedVideo(options: ExportEditedVideoOptions): Promise<Blob> {
    const fastBlob = await exportEditedVideoWithWebCodecs(options);
    if (fastBlob) {
        return fastBlob;
    }
    return exportEditedVideoWithMediaRecorder(options);
}

async function exportEditedVideoWithMediaRecorder(options: ExportEditedVideoOptions): Promise<Blob> {
    const { file, config, mimeType, onProgress, signal } = options;

    return new Promise(async (resolve, reject) => {
        if (signal?.aborted) {
            return reject(new Error("動画の書き出しがキャンセルされました。"));
        }

        const video = document.createElement("video");
        let objectUrl = "";
        try {
            objectUrl = createSafeObjectUrl(file);
        } catch (err) {
            return reject(err instanceof Error ? err : new Error("動画URLの生成に失敗しました。"));
        }
        video.src = objectUrl;
        video.playsInline = true;
        video.muted = false;

        let rafId = 0;
        let audioCtx: AudioContext | null = null;
        let recorder: MediaRecorder | null = null;
        let finished = false;

        const cleanup = () => {
            if (rafId) cancelAnimationFrame(rafId);
            video.pause();
            URL.revokeObjectURL(objectUrl);
            if (audioCtx && audioCtx.state !== "closed") {
                audioCtx.close().catch(() => {});
            }
        };

        if (signal) {
            signal.addEventListener("abort", () => {
                if (finished) return;
                finished = true;
                cleanup();
                if (recorder && recorder.state !== "inactive") {
                    recorder.stop();
                }
                reject(new Error("動画の書き出しがキャンセルされました。"));
            });
        }

        video.onloadedmetadata = async () => {
            try {
                const quality = QUALITY_PRESET_MAP[config.qualityPreset] ?? QUALITY_PRESET_MAP["sns-720p"];
                const { width: outW, height: outH } = calculateCanvasOutputSize(
                    video.videoWidth || 1280,
                    video.videoHeight || 720,
                    config.aspectRatio,
                    config.rotation,
                    quality.maxDimension,
                );

                const canvas = document.createElement("canvas");
                canvas.width = outW;
                canvas.height = outH;
                const ctx = canvas.getContext("2d", { alpha: false });
                if (!ctx) {
                    cleanup();
                    return reject(new Error("Canvasコンテキストの初期化に失敗しました。"));
                }

                const { trimStart, trimEnd } = clampTrimRange(
                    config.trimStart,
                    config.trimEnd,
                    video.duration || 1,
                );
                const span = Math.max(0.2, trimEnd - trimStart);
                const playbackRate = clampFinite(config.playbackRate, 0.25, 4, 1);

                const canvasStream = canvas.captureStream(quality.fps);
                const tracks = [...canvasStream.getVideoTracks()];

                let audioGain: GainNode | null = null;
                const wantVideoAudio = !config.muted && config.volumePercent > 0;
                const wantBgmAudio = Boolean(config.bgm.file) && config.bgm.volumePercent > 0;
                if (wantVideoAudio || wantBgmAudio) {
                    try {
                        const AudioCtx =
                            window.AudioContext ||
                            (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
                        if (AudioCtx) {
                            audioCtx = new AudioCtx();
                            if (audioCtx.state === "suspended") {
                                await audioCtx.resume();
                            }
                            const dest = audioCtx.createMediaStreamDestination();
                            if (wantVideoAudio) {
                                const source = audioCtx.createMediaElementSource(video);
                                audioGain = audioCtx.createGain();
                                const targetVol = clampFinite(config.volumePercent / 100, 0, 1.5, 1);
                                audioGain.gain.value = config.audioFade ? 0 : targetVol;
                                source.connect(audioGain);
                                audioGain.connect(dest);
                            }
                            if (wantBgmAudio && config.bgm.file) {
                                try {
                                    const bgmBuf = await config.bgm.file.arrayBuffer();
                                    const decodedBgm = await audioCtx.decodeAudioData(bgmBuf);
                                    const bgmSrc = audioCtx.createBufferSource();
                                    bgmSrc.buffer = decodedBgm;
                                    bgmSrc.loop = true;
                                    const bgmGain = audioCtx.createGain();
                                    bgmGain.gain.value = clampFinite(config.bgm.volumePercent / 100, 0, 1.5, 0.45);
                                    bgmSrc.connect(bgmGain);
                                    bgmGain.connect(dest);
                                    const delaySec = Math.max(0, (config.bgm.startSec - trimStart) / playbackRate);
                                    const offsetSec = Math.max(
                                        0,
                                        (trimStart - config.bgm.startSec) % Math.max(0.1, decodedBgm.duration),
                                    );
                                    bgmSrc.start(audioCtx.currentTime + delaySec, offsetSec);
                                } catch {
                                    // BGMデコード失敗時はスキップ
                                }
                            }
                            const audioTracks = dest.stream.getAudioTracks();
                            if (audioTracks.length > 0) {
                                tracks.push(audioTracks[0]);
                            }
                        }
                    } catch {
                        // 音声トラックなし動画等の場合は映像のみで続行
                    }
                }

                const combinedStream = new MediaStream(tracks);
                const recorderOptions: MediaRecorderOptions = {
                    mimeType: MediaRecorder.isTypeSupported(mimeType) ? mimeType : undefined,
                    videoBitsPerSecond: quality.videoBitrateKbps * 1000,
                    audioBitsPerSecond: 128_000,
                };

                recorder = new MediaRecorder(combinedStream, recorderOptions);
                const chunks: Blob[] = [];

                recorder.ondataavailable = (ev) => {
                    if (ev.data && ev.data.size > 0) {
                        chunks.push(ev.data);
                    }
                };

                recorder.onstop = () => {
                    if (finished) return;
                    finished = true;
                    cleanup();
                    if (chunks.length === 0) {
                        return reject(new Error("書き出された動画データが空です。"));
                    }
                    resolve(new Blob(chunks, { type: recorderOptions.mimeType || mimeType }));
                };

                recorder.onerror = () => {
                    if (finished) return;
                    finished = true;
                    cleanup();
                    reject(new Error("動画エンコード中にエラーが発生しました。"));
                };

                const stopExport = () => {
                    onProgress(100);
                    video.pause();
                    window.setTimeout(() => {
                        if (recorder && recorder.state !== "inactive") {
                            recorder.stop();
                        }
                    }, 180);
                };

                const renderLoop = () => {
                    if (finished || signal?.aborted) return;
                    renderVideoFrameToCanvas(ctx, video, outW, outH, config);

                    const current = Math.max(trimStart, Math.min(video.currentTime, trimEnd));
                    const elapsed = current - trimStart;
                    const percent = Math.min(99, Math.round((elapsed / span) * 100));
                    onProgress(percent);

                    if (audioGain && audioCtx && config.audioFade) {
                        const baseVol = clampFinite(config.volumePercent / 100, 0, 1.5, 1);
                        const fadeSec = Math.min(0.8, span * 0.25);
                        let mul = 1;
                        if (elapsed < fadeSec) {
                            mul = elapsed / fadeSec;
                        } else if (trimEnd - current < fadeSec) {
                            mul = Math.max(0, (trimEnd - current) / fadeSec);
                        }
                        audioGain.gain.setTargetAtTime(baseVol * mul, audioCtx.currentTime, 0.03);
                    }

                    if (video.currentTime >= trimEnd - 0.04 || video.ended) {
                        stopExport();
                        return;
                    }
                    if (!video.paused) {
                        rafId = requestAnimationFrame(renderLoop);
                    }
                };

                video.onseeked = async () => {
                    video.onseeked = null;
                    video.playbackRate = playbackRate;
                    recorder?.start(250);
                    await video.play();
                    renderLoop();
                };

                video.onended = () => {
                    if (!finished) {
                        stopExport();
                    }
                };

                video.currentTime = trimStart;
            } catch (err) {
                if (!finished) {
                    finished = true;
                    cleanup();
                    reject(err instanceof Error ? err : new Error(String(err)));
                }
            }
        };

        video.onerror = () => {
            if (!finished) {
                finished = true;
                cleanup();
                reject(new Error("動画の読み込みに失敗しました。対応フォーマットかご確認ください。"));
            }
        };
    });
}

export async function extractTimelineThumbnails(file: File, count = 8): Promise<string[]> {
    if (typeof document === "undefined" || typeof window === "undefined") return [];
    const safeCount = Math.max(1, Math.min(16, Math.round(count)));
    let objectUrl = "";
    try {
        objectUrl = createSafeObjectUrl(file);
    } catch {
        return [];
    }

    return new Promise((resolve) => {
        const video = document.createElement("video");
        video.src = objectUrl;
        video.muted = true;
        video.playsInline = true;
        video.preload = "auto";

        const finish = (thumbs: string[]) => {
            video.onloadeddata = null;
            video.onseeked = null;
            video.onerror = null;
            URL.revokeObjectURL(objectUrl);
            resolve(thumbs);
        };

        const timeoutId = window.setTimeout(() => finish([]), 4500);

        video.onerror = () => {
            window.clearTimeout(timeoutId);
            finish([]);
        };

        video.onloadeddata = () => {
            const dur = video.duration;
            if (!Number.isFinite(dur) || dur <= 0) {
                window.clearTimeout(timeoutId);
                return finish([]);
            }

            const canvas = document.createElement("canvas");
            canvas.width = 96;
            canvas.height = 54;
            const ctx = canvas.getContext("2d", { alpha: false });
            if (!ctx) {
                window.clearTimeout(timeoutId);
                return finish([]);
            }

            const thumbs: string[] = [];
            let idx = 0;

            const seekNext = () => {
                if (idx >= safeCount) {
                    window.clearTimeout(timeoutId);
                    return finish(thumbs);
                }
                const t = ((idx + 0.5) / safeCount) * dur;
                video.currentTime = clampFinite(t, 0, dur, 0);
            };

            video.onseeked = () => {
                try {
                    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
                    thumbs.push(canvas.toDataURL("image/jpeg", 0.55));
                } catch {
                    // ignore taint or unsupported canvas export
                }
                idx += 1;
                seekNext();
            };

            seekNext();
        };
    });
}
