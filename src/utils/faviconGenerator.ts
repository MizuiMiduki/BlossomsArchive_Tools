export const FAVICON_SIZES = [16, 32, 48, 64, 180, 192, 512] as const;
export const ICO_SIZES = [16, 32, 48] as const;
export const ICO_GENERAL_SIZES = [16, 32, 48, 64, 128, 256] as const;

export type IcoSizePreset = "web" | "general";
export type FaviconBgMode = "transparent" | "solid";

export function sanitizeIcoBaseName(raw: string): string {
    const cleaned = raw
        .trim()
        .replace(/\.ico$/i, "")
        .replace(/[\\/:*?"<>|]/g, "_")
        .replace(/\s+/g, "-");
    return cleaned || "favicon";
}

export interface FaviconRenderOptions {
    size: number;
    bgMode: FaviconBgMode;
    backgroundColor: string;
    cornerRadiusPercent: number;
    paddingPercent: number;
}

export function clampFaviconNumber(
    val: number,
    min: number,
    max: number,
    fallback: number,
): number {
    if (!Number.isFinite(val)) return fallback;
    return Math.max(min, Math.min(max, val));
}

function drawRoundedRect(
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

export function renderFaviconCanvas(
    canvas: HTMLCanvasElement,
    source: CanvasImageSource,
    srcW: number,
    srcH: number,
    options: FaviconRenderOptions,
): void {
    const size = clampFaviconNumber(Math.round(options.size), 16, 512, 64);
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.clearRect(0, 0, size, size);
    const radius = (clampFaviconNumber(options.cornerRadiusPercent, 0, 50, 0) / 100) * size;

    ctx.save();
    if (radius > 0) {
        drawRoundedRect(ctx, 0, 0, size, size, radius);
        ctx.clip();
    }

    if (options.bgMode === "solid") {
        ctx.fillStyle = options.backgroundColor || "#ffffff";
        ctx.fillRect(0, 0, size, size);
    }

    const pad = (clampFaviconNumber(options.paddingPercent, 0, 30, 0) / 100) * size;
    const inner = Math.max(4, size - pad * 2);
    const safeW = Math.max(1, srcW);
    const safeH = Math.max(1, srcH);
    const scale = Math.min(inner / safeW, inner / safeH);
    const drawW = safeW * scale;
    const drawH = safeH * scale;
    const drawX = (size - drawW) / 2;
    const drawY = (size - drawH) / 2;

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(source, drawX, drawY, drawW, drawH);
    ctx.restore();
}

export interface IcoPngEntry {
    size: number;
    pngBytes: Uint8Array;
}

/**
 * 複数の PNG バイト列から標準的なマルチサイズ ICO バイナリ（PNG格納形式）を生成する
 */
export function buildIcoFromPngBuffers(entries: IcoPngEntry[]): Uint8Array {
    if (!entries || entries.length === 0) {
        throw new Error("ICO generation requires at least one PNG entry.");
    }

    const count = entries.length;
    const headerSize = 6;
    const dirEntrySize = 16;
    const dirTotalSize = headerSize + count * dirEntrySize;

    let totalPayloadSize = 0;
    for (const e of entries) {
        totalPayloadSize += e.pngBytes.byteLength;
    }

    const out = new Uint8Array(dirTotalSize + totalPayloadSize);
    const view = new DataView(out.buffer);

    // ICONDIR header: reserved=0, type=1 (ICO), count
    view.setUint16(0, 0, true);
    view.setUint16(2, 1, true);
    view.setUint16(4, count, true);

    let dataOffset = dirTotalSize;
    for (let i = 0; i < count; i++) {
        const entry = entries[i];
        const sz = clampFaviconNumber(Math.round(entry.size), 1, 256, 32);
        const dimByte = sz >= 256 ? 0 : sz;
        const dirPos = headerSize + i * dirEntrySize;

        out[dirPos] = dimByte; // width
        out[dirPos + 1] = dimByte; // height
        out[dirPos + 2] = 0; // color palette count
        out[dirPos + 3] = 0; // reserved
        view.setUint16(dirPos + 4, 1, true); // color planes
        view.setUint16(dirPos + 6, 32, true); // bits per pixel
        view.setUint32(dirPos + 8, entry.pngBytes.byteLength, true); // size in bytes
        view.setUint32(dirPos + 12, dataOffset, true); // offset

        out.set(entry.pngBytes, dataOffset);
        dataOffset += entry.pngBytes.byteLength;
    }

    return out;
}

export function buildIcoBlob(entries: IcoPngEntry[]): Blob {
    const bytes = buildIcoFromPngBuffers(entries);
    const buf = new ArrayBuffer(bytes.byteLength);
    new Uint8Array(buf).set(bytes);
    return new Blob([buf], { type: "image/x-icon" });
}

export function buildWebManifestJson(
    appName: string,
    themeColor: string,
    backgroundColor: string,
): string {
    return JSON.stringify(
        {
            name: appName.trim() || "My Web App",
            short_name: appName.trim() || "App",
            icons: [
                { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
                { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
            ],
            theme_color: themeColor || "#ffffff",
            background_color: backgroundColor || "#ffffff",
            display: "standalone",
        },
        null,
        2,
    );
}

export function buildFaviconHtmlSnippet(): string {
    return [
        '<link rel="icon" href="/favicon.ico" sizes="any" />',
        '<link rel="icon" type="image/png" sizes="32x32" href="/icon-32.png" />',
        '<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" />',
        '<link rel="manifest" href="/site.webmanifest" />',
    ].join("\n");
}
