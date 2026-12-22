import { loadPdfJs } from "./pdfStudio";

export type PdfCompressionPresetId = "light" | "balanced" | "high";

export interface PdfCompressionPreset {
    id: PdfCompressionPresetId;
    label: string;
    dpi: number;
    jpegQuality: number;
    hint: string;
}

export const PDF_COMPRESSION_PRESETS: ReadonlyArray<PdfCompressionPreset> = [
    {
        id: "light",
        label: "最大圧縮 (72dpi)",
        dpi: 72,
        jpegQuality: 0.55,
        hint: "Web提出・メール添付向け",
    },
    {
        id: "balanced",
        label: "標準バランス (120dpi)",
        dpi: 120,
        jpegQuality: 0.72,
        hint: "視認性と容量の両立",
    },
    {
        id: "high",
        label: "高画質軽量 (150dpi)",
        dpi: 150,
        jpegQuality: 0.85,
        hint: "印刷・文字の鮮明さ重視",
    },
];

export interface PdfCompressOptions {
    dpi: number;
    jpegQuality: number;
    grayscale?: boolean;
    onProgress?: (current: number, total: number) => void;
}

export interface PdfCompressResult {
    bytes: Uint8Array;
    pageCount: number;
    originalBytes: number;
    compressedBytes: number;
}

export function clampPdfDpi(dpi: number): number {
    if (!Number.isFinite(dpi)) return 120;
    return Math.max(50, Math.min(220, Math.round(dpi)));
}

export function clampPdfQuality(quality: number): number {
    if (!Number.isFinite(quality)) return 0.72;
    return Math.max(0.2, Math.min(0.95, quality));
}

export function buildCompressedPdfFileName(originalName: string): string {
    const lower = originalName.toLowerCase();
    const base = lower.endsWith(".pdf")
        ? originalName.slice(0, -4)
        : originalName;
    return `${base || "document"}-compressed.pdf`;
}

/**
 * 複数ページのPNG/JPEG画像バイト列から新規PDFを組み立てる純粋ヘルパー（テスト容易性のため分離）
 */
export async function packJpegPagesIntoPdf(
    pages: ReadonlyArray<{
        jpegBytes: Uint8Array;
        widthPt: number;
        heightPt: number;
    }>,
): Promise<Uint8Array> {
    const { PDFDocument } = await import("pdf-lib");
    const outDoc = await PDFDocument.create();
    for (const pageData of pages) {
        const image = await outDoc.embedJpg(pageData.jpegBytes);
        const page = outDoc.addPage([pageData.widthPt, pageData.heightPt]);
        page.drawImage(image, {
            x: 0,
            y: 0,
            width: pageData.widthPt,
            height: pageData.heightPt,
        });
    }
    return outDoc.save({ useObjectStreams: true });
}

/**
 * pdfjs-dist で各ページをレンダリングし、JPEG再圧縮＋pdf-libで再構築してPDFを軽量化する
 */
export async function compressPdfBytes(
    inputBytes: Uint8Array,
    options: PdfCompressOptions,
): Promise<PdfCompressResult> {
    const dpi = clampPdfDpi(options.dpi);
    const quality = clampPdfQuality(options.jpegQuality);
    const scale = dpi / 72;

    const pdfjsLib = await loadPdfJs();
    const loadingTask = pdfjsLib.getDocument({ data: inputBytes.slice() });
    const pdf = await loadingTask.promise;

    const packedPages: Array<{
        jpegBytes: Uint8Array;
        widthPt: number;
        heightPt: number;
    }> = [];

    try {
        const total = pdf.numPages;
        for (let pageNo = 1; pageNo <= total; pageNo++) {
            options.onProgress?.(pageNo, total);
            const page = await pdf.getPage(pageNo);
            const baseViewport = page.getViewport({ scale: 1 });
            const renderViewport = page.getViewport({ scale });

            const canvas = document.createElement("canvas");
            canvas.width = Math.max(1, Math.round(renderViewport.width));
            canvas.height = Math.max(1, Math.round(renderViewport.height));
            const ctx = canvas.getContext("2d");
            if (!ctx) {
                throw new Error("Canvas context unavailable");
            }

            ctx.fillStyle = "#ffffff";
            ctx.fillRect(0, 0, canvas.width, canvas.height);

            await page.render({
                canvasContext: ctx,
                viewport: renderViewport,
                canvas,
            }).promise;

            if (options.grayscale) {
                const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
                const d = imgData.data;
                for (let i = 0; i < d.length; i += 4) {
                    const lum = Math.round(0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]);
                    d[i] = lum;
                    d[i + 1] = lum;
                    d[i + 2] = lum;
                }
                ctx.putImageData(imgData, 0, 0);
            }

            const blob = await new Promise<Blob | null>((resolve) =>
                canvas.toBlob((b) => resolve(b), "image/jpeg", quality),
            );
            if (!blob) {
                throw new Error("JPEG encoding failed");
            }

            packedPages.push({
                jpegBytes: new Uint8Array(await blob.arrayBuffer()),
                widthPt: baseViewport.width,
                heightPt: baseViewport.height,
            });
        }
    } finally {
        await loadingTask.destroy();
    }

    const outBytes = await packJpegPagesIntoPdf(packedPages);
    return {
        bytes: outBytes,
        pageCount: packedPages.length,
        originalBytes: inputBytes.byteLength,
        compressedBytes: outBytes.byteLength,
    };
}
