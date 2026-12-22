export type CompressionFormat = "image/webp" | "image/jpeg" | "image/png";

export interface TargetCompressOptions {
    /** 目標ファイルサイズ（バイト）。指定時はこの値以下を目指して最適化する */
    targetBytes: number;
    /** 出力フォーマット */
    format: CompressionFormat;
    /** 最大長辺（px）。0 または未指定ならリサイズ上限なし */
    maxDimension?: number;
    /** 最低画質でも目標容量を超える場合に自動で解像度を縮小するか */
    allowAutoResize?: boolean;
    /** 手動画質モード（指定時は目標容量ではなく固定画質 0.05..1.0 で圧縮） */
    manualQuality?: number;
    /** Canvas -> Blob 変換（テストでモック差し替え可能） */
    encodeCanvas?: (
        canvas: HTMLCanvasElement,
        format: CompressionFormat,
        quality: number,
    ) => Promise<Blob | null>;
}

export interface TargetCompressResult {
    blob: Blob;
    width: number;
    height: number;
    quality: number;
    format: CompressionFormat;
    reachedTarget: boolean;
    resized: boolean;
}

export const TARGET_SIZE_PRESETS: ReadonlyArray<{
    label: string;
    value: number;
    unit: "KB" | "MB";
    hint: string;
}> = [
    { label: "50 KB", value: 50, unit: "KB", hint: "証明写真・アイコン" },
    { label: "100 KB", value: 100, unit: "KB", hint: "Web・ブログ" },
    { label: "300 KB", value: 300, unit: "KB", hint: "EC・記事画像" },
    { label: "500 KB", value: 500, unit: "KB", hint: "SNS・資料" },
    { label: "1 MB", value: 1, unit: "MB", hint: "汎用アップロード" },
    { label: "2 MB", value: 2, unit: "MB", hint: "申請フォーム" },
    { label: "5 MB", value: 5, unit: "MB", hint: "メール添付" },
];

export function parseTargetBytes(value: number, unit: "KB" | "MB"): number {
    if (!Number.isFinite(value) || value <= 0) {
        return 100 * 1024;
    }
    const multiplier = unit === "MB" ? 1024 * 1024 : 1024;
    const raw = Math.round(value * multiplier);
    return Math.max(5 * 1024, Math.min(100 * 1024 * 1024, raw));
}

export function formatByteSize(bytes: number): string {
    if (!Number.isFinite(bytes) || bytes < 0) return "0 B";
    if (bytes < 1024) return `${Math.round(bytes)} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function computeReductionPercent(
    originalBytes: number,
    compressedBytes: number,
): number {
    if (
        !Number.isFinite(originalBytes) ||
        !Number.isFinite(compressedBytes) ||
        originalBytes <= 0
    ) {
        return 0;
    }
    const diff = ((originalBytes - compressedBytes) / originalBytes) * 100;
    return Math.round(Math.max(-999, Math.min(100, diff)) * 10) / 10;
}

export function computeScaledDimensions(
    width: number,
    height: number,
    maxDimension: number,
): { width: number; height: number } {
    const safeW = Number.isFinite(width) && width > 0 ? Math.round(width) : 1;
    const safeH = Number.isFinite(height) && height > 0 ? Math.round(height) : 1;
    if (!Number.isFinite(maxDimension) || maxDimension <= 0) {
        return { width: safeW, height: safeH };
    }
    const longest = Math.max(safeW, safeH);
    if (longest <= maxDimension) {
        return { width: safeW, height: safeH };
    }
    const ratio = maxDimension / longest;
    return {
        width: Math.max(1, Math.round(safeW * ratio)),
        height: Math.max(1, Math.round(safeH * ratio)),
    };
}

export function buildCompressedFileName(
    originalName: string,
    format: CompressionFormat,
): string {
    const dotIndex = originalName.lastIndexOf(".");
    const baseName = dotIndex > 0 ? originalName.slice(0, dotIndex) : originalName;
    const ext =
        format === "image/webp"
            ? "webp"
            : format === "image/jpeg"
              ? "jpg"
              : "png";
    return `${baseName || "image"}-compressed.${ext}`;
}

async function defaultEncodeCanvas(
    canvas: HTMLCanvasElement,
    format: CompressionFormat,
    quality: number,
): Promise<Blob | null> {
    return new Promise((resolve) => {
        canvas.toBlob(
            (blob) => resolve(blob),
            format,
            format === "image/png" ? undefined : quality,
        );
    });
}

function renderSourceToCanvas(
    source: CanvasImageSource,
    width: number,
    height: number,
    format: CompressionFormat,
): HTMLCanvasElement {
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(width));
    canvas.height = Math.max(1, Math.round(height));
    const ctx = canvas.getContext("2d");
    if (ctx) {
        if (format === "image/jpeg") {
            ctx.fillStyle = "#ffffff";
            ctx.fillRect(0, 0, canvas.width, canvas.height);
        }
        ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
    }
    return canvas;
}

/**
 * 指定された目標ファイルサイズ以下になるように画質二分探索＋必要時リサイズで画像を圧縮する。
 */
export async function compressImageToTargetSize(
    source: CanvasImageSource,
    sourceWidth: number,
    sourceHeight: number,
    options: TargetCompressOptions,
): Promise<TargetCompressResult | null> {
    const encode = options.encodeCanvas ?? defaultEncodeCanvas;
    const maxDim = options.maxDimension && options.maxDimension > 0 ? options.maxDimension : 0;
    const baseSize = computeScaledDimensions(sourceWidth, sourceHeight, maxDim);
    const allowAutoResize = options.allowAutoResize !== false;

    if (
        typeof options.manualQuality === "number" &&
        Number.isFinite(options.manualQuality)
    ) {
        const clampedQ = Math.max(0.05, Math.min(1, options.manualQuality));
        const canvas = renderSourceToCanvas(
            source,
            baseSize.width,
            baseSize.height,
            options.format,
        );
        const blob = await encode(canvas, options.format, clampedQ);
        if (!blob) return null;
        return {
            blob,
            width: baseSize.width,
            height: baseSize.height,
            quality: clampedQ,
            format: options.format,
            reachedTarget: blob.size <= options.targetBytes,
            resized:
                baseSize.width !== Math.round(sourceWidth) ||
                baseSize.height !== Math.round(sourceHeight),
        };
    }

    const scaleFactors = allowAutoResize
        ? [1, 0.85, 0.7, 0.55, 0.4, 0.28, 0.18]
        : [1];

    let bestFallback: TargetCompressResult | null = null;

    for (const scale of scaleFactors) {
        const w = Math.max(16, Math.round(baseSize.width * scale));
        const h = Math.max(16, Math.round(baseSize.height * scale));
        const canvas = renderSourceToCanvas(source, w, h, options.format);
        const isResized =
            w !== Math.round(sourceWidth) || h !== Math.round(sourceHeight);

        if (options.format === "image/png") {
            const blob = await encode(canvas, options.format, 1);
            if (!blob) continue;
            const candidate: TargetCompressResult = {
                blob,
                width: w,
                height: h,
                quality: 1,
                format: options.format,
                reachedTarget: blob.size <= options.targetBytes,
                resized: isResized,
            };
            if (candidate.reachedTarget) {
                return candidate;
            }
            if (!bestFallback || blob.size < bestFallback.blob.size) {
                bestFallback = candidate;
            }
            continue;
        }

        // 高画質側から試し、すでに目標以下ならそのまま採用
        const highQ = 0.92;
        const highBlob = await encode(canvas, options.format, highQ);
        if (!highBlob) continue;
        if (highBlob.size <= options.targetBytes) {
            return {
                blob: highBlob,
                width: w,
                height: h,
                quality: highQ,
                format: options.format,
                reachedTarget: true,
                resized: isResized,
            };
        }

        // 最低画質で目標以下になるか確認（ならなければ次の縮小ステップへ）
        const minQ = 0.08;
        const lowBlob = await encode(canvas, options.format, minQ);
        if (!lowBlob) continue;

        if (lowBlob.size > options.targetBytes) {
            const candidate: TargetCompressResult = {
                blob: lowBlob,
                width: w,
                height: h,
                quality: minQ,
                format: options.format,
                reachedTarget: false,
                resized: isResized,
            };
            if (!bestFallback || lowBlob.size < bestFallback.blob.size) {
                bestFallback = candidate;
            }
            continue;
        }

        // 二分探索で目標以下かつ最大画質を特定
        let lo = minQ;
        let hi = highQ;
        let bestBlob = lowBlob;
        let bestQ = minQ;

        for (let iter = 0; iter < 7; iter++) {
            const mid = (lo + hi) / 2;
            const midBlob = await encode(canvas, options.format, mid);
            if (!midBlob) break;
            if (midBlob.size <= options.targetBytes) {
                bestBlob = midBlob;
                bestQ = mid;
                lo = mid;
            } else {
                hi = mid;
            }
        }

        return {
            blob: bestBlob,
            width: w,
            height: h,
            quality: Math.round(bestQ * 100) / 100,
            format: options.format,
            reachedTarget: true,
            resized: isResized,
        };
    }

    return bestFallback;
}

const CRC32_TABLE = (() => {
    const table = new Uint32Array(256);
    for (let i = 0; i < 256; i++) {
        let c = i;
        for (let k = 0; k < 8; k++) {
            c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
        }
        table[i] = c >>> 0;
    }
    return table;
})();

function computeCrc32(data: Uint8Array): number {
    let crc = 0xffffffff;
    for (let i = 0; i < data.length; i++) {
        crc = CRC32_TABLE[(crc ^ data[i]) & 0xff] ^ (crc >>> 8);
    }
    return (crc ^ 0xffffffff) >>> 0;
}

/**
 * 依存ライブラリなしで無圧縮（STORE）ZIPアーカイブを生成する
 */
export function buildStoreZip(
    entries: ReadonlyArray<{ name: string; data: Uint8Array }>,
): Blob {
    const encoder = new TextEncoder();
    const localParts: Uint8Array[] = [];
    const centralParts: Uint8Array[] = [];
    let offset = 0;

    for (const entry of entries) {
        const nameBytes = encoder.encode(entry.name);
        const crc = computeCrc32(entry.data);
        const size = entry.data.length;

        const localHeader = new Uint8Array(30 + nameBytes.length);
        const lv = new DataView(localHeader.buffer);
        lv.setUint32(0, 0x04034b50, true);
        lv.setUint16(4, 20, true);
        lv.setUint16(6, 0x0800, true);
        lv.setUint16(8, 0, true);
        lv.setUint16(10, 0, true);
        lv.setUint16(12, 0, true);
        lv.setUint32(14, crc, true);
        lv.setUint32(18, size, true);
        lv.setUint32(22, size, true);
        lv.setUint16(26, nameBytes.length, true);
        lv.setUint16(28, 0, true);
        localHeader.set(nameBytes, 30);

        localParts.push(localHeader, entry.data);

        const centralHeader = new Uint8Array(46 + nameBytes.length);
        const cv = new DataView(centralHeader.buffer);
        cv.setUint32(0, 0x02014b50, true);
        cv.setUint16(4, 20, true);
        cv.setUint16(6, 20, true);
        cv.setUint16(8, 0x0800, true);
        cv.setUint16(10, 0, true);
        cv.setUint16(12, 0, true);
        cv.setUint16(14, 0, true);
        cv.setUint32(16, crc, true);
        cv.setUint32(20, size, true);
        cv.setUint32(24, size, true);
        cv.setUint16(28, nameBytes.length, true);
        cv.setUint16(30, 0, true);
        cv.setUint16(32, 0, true);
        cv.setUint16(34, 0, true);
        cv.setUint16(36, 0, true);
        cv.setUint32(38, 0, true);
        cv.setUint32(42, offset, true);
        centralHeader.set(nameBytes, 46);

        centralParts.push(centralHeader);
        offset += localHeader.length + size;
    }

    const centralSize = centralParts.reduce((acc, p) => acc + p.length, 0);
    const eocd = new Uint8Array(22);
    const ev = new DataView(eocd.buffer);
    ev.setUint32(0, 0x06054b50, true);
    ev.setUint16(4, 0, true);
    ev.setUint16(6, 0, true);
    ev.setUint16(8, entries.length, true);
    ev.setUint16(10, entries.length, true);
    ev.setUint32(12, centralSize, true);
    ev.setUint32(16, offset, true);
    ev.setUint16(20, 0, true);

    const blobParts: BlobPart[] = [...localParts, ...centralParts, eocd].map(
        (u8) => u8.slice().buffer as ArrayBuffer,
    );
    return new Blob(blobParts, { type: "application/zip" });
}
