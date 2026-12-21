export type MockupBgPresetId =
    | "sunset"
    | "ocean"
    | "aurora"
    | "emerald"
    | "dark"
    | "light"
    | "transparent";

export type MockupFrameStyle = "none" | "window_dots" | "window_classic" | "browser" | "phone";
export type MockupAspectRatio = "auto" | "16:9" | "4:3" | "1:1" | "9:16";

export interface MockupBgPreset {
    id: MockupBgPresetId;
    label: string;
    stops: [string, string];
    transparent?: boolean;
}

export const MOCKUP_BG_PRESETS: MockupBgPreset[] = [
    { id: "sunset", label: "サンセット", stops: ["#ff6b6b", "#f59e0b"] },
    { id: "ocean", label: "オーシャン", stops: ["#2563eb", "#06b6d4"] },
    { id: "aurora", label: "オーロラ", stops: ["#7c3aed", "#ec4899"] },
    { id: "emerald", label: "エメラルド", stops: ["#059669", "#10b981"] },
    { id: "dark", label: "ダーク", stops: ["#1e293b", "#0f172a"] },
    { id: "light", label: "ライト", stops: ["#f8fafc", "#e2e8f0"] },
    { id: "transparent", label: "透明", stops: ["#ffffff", "#ffffff"], transparent: true },
];

export const MOCKUP_FRAME_STYLES: Array<{ id: MockupFrameStyle; label: string }> = [
    { id: "window_dots", label: "丸ボタン枠" },
    { id: "window_classic", label: "標準ウィンドウ枠" },
    { id: "browser", label: "ブラウザ枠" },
    { id: "phone", label: "スマホ枠" },
    { id: "none", label: "枠なし" },
];

export const MOCKUP_ASPECT_RATIOS: Array<{ id: MockupAspectRatio; label: string }> = [
    { id: "auto", label: "自動" },
    { id: "16:9", label: "16:9" },
    { id: "4:3", label: "4:3" },
    { id: "1:1", label: "1:1" },
    { id: "9:16", label: "9:16" },
];

export interface MockupConfig {
    bgPreset: MockupBgPresetId;
    frameStyle: MockupFrameStyle;
    aspectRatio: MockupAspectRatio;
    paddingPercent: number;
    cornerRadius: number;
    shadowStrength: number;
    browserUrl: string;
}

export function createDefaultMockupConfig(): MockupConfig {
    return {
        bgPreset: "ocean",
        frameStyle: "window_dots",
        aspectRatio: "auto",
        paddingPercent: 12,
        cornerRadius: 16,
        shadowStrength: 24,
        browserUrl: "tools.blossomsarchive.com",
    };
}

export function clampMockupNumber(
    val: number,
    min: number,
    max: number,
    fallback: number,
): number {
    if (!Number.isFinite(val)) return fallback;
    return Math.max(min, Math.min(max, val));
}

export function calculateMockupDimensions(
    imgW: number,
    imgH: number,
    aspectRatio: MockupAspectRatio,
    paddingPercent: number,
    frameHeaderHeight: number,
): { canvasWidth: number; canvasHeight: number; contentWidth: number; contentHeight: number } {
    const safeW = Math.max(100, Math.min(4096, Math.round(Number.isFinite(imgW) ? imgW : 1200)));
    const safeH = Math.max(100, Math.min(4096, Math.round(Number.isFinite(imgH) ? imgH : 800)));
    const padRatio = clampMockupNumber(paddingPercent, 0, 30, 12) / 100;

    const totalInnerW = safeW;
    const totalInnerH = safeH + frameHeaderHeight;

    const baseCanvasW = Math.round(totalInnerW / Math.max(0.4, 1 - padRatio * 2));
    const baseCanvasH = Math.round(totalInnerH / Math.max(0.4, 1 - padRatio * 2));

    if (aspectRatio === "auto") {
        return {
            canvasWidth: baseCanvasW,
            canvasHeight: baseCanvasH,
            contentWidth: safeW,
            contentHeight: safeH,
        };
    }

    const [rw, rh] =
        aspectRatio === "16:9"
            ? [16, 9]
            : aspectRatio === "4:3"
              ? [4, 3]
              : aspectRatio === "1:1"
                ? [1, 1]
                : [9, 16];

    const targetRatio = rw / rh;
    let canvasWidth = baseCanvasW;
    let canvasHeight = Math.round(canvasWidth / targetRatio);
    if (canvasHeight < baseCanvasH) {
        canvasHeight = baseCanvasH;
        canvasWidth = Math.round(canvasHeight * targetRatio);
    }

    return {
        canvasWidth,
        canvasHeight,
        contentWidth: safeW,
        contentHeight: safeH,
    };
}

function drawRoundedPath(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    r: number,
) {
    const rad = Math.max(0, Math.min(r, w / 2, h / 2));
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.lineTo(x + w - rad, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
    ctx.lineTo(x + w, y + h - rad);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    ctx.lineTo(x + rad, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
    ctx.lineTo(x, y + rad);
    ctx.quadraticCurveTo(x, y, x + rad, y);
    ctx.closePath();
}

export function renderScreenshotMockup(
    ctx: CanvasRenderingContext2D,
    image: CanvasImageSource,
    imgWidth: number,
    imgHeight: number,
    config: MockupConfig,
): { width: number; height: number } {
    const headerH =
        config.frameStyle === "window_dots" || config.frameStyle === "window_classic"
            ? Math.max(28, Math.round(imgWidth * 0.032))
            : config.frameStyle === "browser"
              ? Math.max(38, Math.round(imgWidth * 0.044))
              : 0;
    const phoneBezel = config.frameStyle === "phone" ? Math.max(12, Math.round(imgWidth * 0.03)) : 0;

    const dims = calculateMockupDimensions(
        imgWidth + phoneBezel * 2,
        imgHeight + phoneBezel * 2,
        config.aspectRatio,
        config.paddingPercent,
        headerH,
    );

    const canvas = ctx.canvas;
    canvas.width = dims.canvasWidth;
    canvas.height = dims.canvasHeight;
    ctx.clearRect(0, 0, dims.canvasWidth, dims.canvasHeight);

    const bg = MOCKUP_BG_PRESETS.find((p) => p.id === config.bgPreset) || MOCKUP_BG_PRESETS[0];
    if (!bg.transparent) {
        const grad = ctx.createLinearGradient(0, 0, dims.canvasWidth, dims.canvasHeight);
        grad.addColorStop(0, bg.stops[0]);
        grad.addColorStop(1, bg.stops[1]);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, dims.canvasWidth, dims.canvasHeight);
    }

    const padX = dims.canvasWidth * (clampMockupNumber(config.paddingPercent, 0, 30, 12) / 100);
    const padY = dims.canvasHeight * (clampMockupNumber(config.paddingPercent, 0, 30, 12) / 100);
    const availW = Math.max(40, dims.canvasWidth - padX * 2);
    const availH = Math.max(40, dims.canvasHeight - padY * 2);

    const totalFrameW = imgWidth + phoneBezel * 2;
    const totalFrameH = imgHeight + phoneBezel * 2 + headerH;
    const scale = Math.min(availW / totalFrameW, availH / totalFrameH);

    const drawFrameW = totalFrameW * scale;
    const drawFrameH = totalFrameH * scale;
    const frameX = (dims.canvasWidth - drawFrameW) / 2;
    const frameY = (dims.canvasHeight - drawFrameH) / 2;
    const radius = clampMockupNumber(config.cornerRadius, 0, 48, 16) * scale * (imgWidth / 800);
    const shadow = clampMockupNumber(config.shadowStrength, 0, 60, 24);

    // Shadow pass
    ctx.save();
    if (shadow > 0) {
        ctx.shadowColor = "rgba(15, 23, 42, 0.36)";
        ctx.shadowBlur = shadow * 1.6;
        ctx.shadowOffsetY = shadow * 0.65;
    }
    drawRoundedPath(ctx, frameX, frameY, drawFrameW, drawFrameH, radius);
    ctx.fillStyle = config.frameStyle === "phone" ? "#0f172a" : "#ffffff";
    ctx.fill();
    ctx.restore();

    // Clipped content pass
    ctx.save();
    drawRoundedPath(ctx, frameX, frameY, drawFrameW, drawFrameH, radius);
    ctx.clip();

    const scaledHeaderH = headerH * scale;
    const scaledBezel = phoneBezel * scale;

    if (
        config.frameStyle === "window_dots" ||
        config.frameStyle === "window_classic" ||
        config.frameStyle === "browser"
    ) {
        ctx.fillStyle = "#f1f5f9";
        ctx.fillRect(frameX, frameY, drawFrameW, scaledHeaderH);

        const dotY = frameY + scaledHeaderH / 2;

        if (config.frameStyle === "window_classic") {
            // Classic right-aligned minimize, maximize, close vector controls
            ctx.strokeStyle = "#e2e8f0";
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(frameX, frameY + scaledHeaderH);
            ctx.lineTo(frameX + drawFrameW, frameY + scaledHeaderH);
            ctx.stroke();

            const iconSize = Math.max(6, scaledHeaderH * 0.28);
            const btnGap = iconSize * 2.4;
            const rightPad = scaledHeaderH * 0.65;
            const closeX = frameX + drawFrameW - rightPad;
            const maxX = closeX - btnGap;
            const minX = maxX - btnGap;
            const half = iconSize / 2;

            ctx.strokeStyle = "#475569";
            ctx.lineWidth = Math.max(1.2, scaledHeaderH * 0.055);
            ctx.lineCap = "round";

            // Minimize (─)
            ctx.beginPath();
            ctx.moveTo(minX - half, dotY);
            ctx.lineTo(minX + half, dotY);
            ctx.stroke();

            // Maximize (□)
            ctx.strokeRect(maxX - half, dotY - half, iconSize, iconSize);

            // Close (×)
            ctx.beginPath();
            ctx.moveTo(closeX - half, dotY - half);
            ctx.lineTo(closeX + half, dotY + half);
            ctx.moveTo(closeX + half, dotY - half);
            ctx.lineTo(closeX - half, dotY + half);
            ctx.stroke();
        } else {
            const dotR = Math.max(3, scaledHeaderH * 0.16);
            const dotStartX = frameX + scaledHeaderH * 0.55;
            const dotColors = ["#ef4444", "#f59e0b", "#22c55e"];
            for (let i = 0; i < 3; i++) {
                ctx.beginPath();
                ctx.arc(dotStartX + i * dotR * 3.1, dotY, dotR, 0, Math.PI * 2);
                ctx.fillStyle = dotColors[i];
                ctx.fill();
            }
        }

        if (config.frameStyle === "browser") {
            const barW = Math.max(60, drawFrameW * 0.52);
            const barH = scaledHeaderH * 0.62;
            const barX = frameX + (drawFrameW - barW) / 2;
            const barY = frameY + (scaledHeaderH - barH) / 2;
            drawRoundedPath(ctx, barX, barY, barW, barH, barH / 2);
            ctx.fillStyle = "#ffffff";
            ctx.fill();
            ctx.strokeStyle = "#cbd5e1";
            ctx.lineWidth = 1;
            ctx.stroke();

            ctx.fillStyle = "#475569";
            ctx.font = `600 ${Math.max(10, Math.round(barH * 0.48))}px sans-serif`;
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText(
                (config.browserUrl || "example.com").slice(0, 40),
                frameX + drawFrameW / 2,
                dotY,
            );
        }
    }

    ctx.drawImage(
        image,
        frameX + scaledBezel,
        frameY + scaledHeaderH + scaledBezel,
        imgWidth * scale,
        imgHeight * scale,
    );

    ctx.restore();
    return { width: dims.canvasWidth, height: dims.canvasHeight };
}
