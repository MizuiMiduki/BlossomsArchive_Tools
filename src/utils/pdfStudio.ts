import type { PDFDocument } from "pdf-lib";

export type PdfImageFormat = "image/png" | "image/jpeg" | "image/webp";

export interface PdfSourceFile {
    id: string;
    name: string;
    bytes: Uint8Array;
    pageCount: number;
    isEncrypted?: boolean;
    password?: string;
}

export class PdfPasswordRequiredError extends Error {
    incorrectPassword: boolean;
    constructor(incorrectPassword = false) {
        super(
            incorrectPassword
                ? "PDFのパスワードが一致しません。"
                : "このPDFはパスワードで保護されています。",
        );
        this.name = "PdfPasswordRequiredError";
        this.incorrectPassword = incorrectPassword;
    }
}

export function isPdfPasswordException(err: unknown): { isPasswordError: boolean; incorrect: boolean } {
    if (!err || typeof err !== "object") {
        return { isPasswordError: false, incorrect: false };
    }
    const e = err as { name?: string; code?: number; message?: string };
    if (e.name === "PasswordException" || e.name === "PdfPasswordRequiredError") {
        return {
            isPasswordError: true,
            incorrect: e.code === 2 || (e instanceof PdfPasswordRequiredError && e.incorrectPassword),
        };
    }
    if (typeof e.message === "string" && e.message.toLowerCase().includes("password")) {
        const lower = e.message.toLowerCase();
        return {
            isPasswordError: true,
            incorrect: e.code === 2 || lower.includes("incorrect") || lower.includes("wrong"),
        };
    }
    return { isPasswordError: false, incorrect: false };
}

export interface PdfPageItem {
    id: string;
    sourceId: string;
    sourceName: string;
    sourcePageIndex: number;
    rotationDeg: 0 | 90 | 180 | 270;
    selected: boolean;
    thumbnailUrl: string | null;
}

export interface ConvertedPdfImage {
    id: string;
    pageNumber: number;
    fileName: string;
    mimeType: PdfImageFormat;
    width: number;
    height: number;
    blob: Blob;
    previewUrl: string;
}

export function createSafeBlobUrl(blob: Blob): string {
    const url = URL.createObjectURL(blob);
    if (!url.startsWith("blob:")) {
        throw new Error("Unsafe object URL scheme");
    }
    return url;
}

/**
 * 任意の Blob を安全にダウンロードする（毎回新しい blob: URL と DOM 接続済み <a> を生成し、2回目以降も確実に動作させる）
 */
export function triggerBlobDownload(blob: Blob, fileName: string): void {
    const url = createSafeBlobUrl(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = fileName;
    a.rel = "noopener noreferrer";
    a.style.display = "none";
    document.body.appendChild(a);
    a.click();
    window.setTimeout(() => a.remove(), 1000);
    window.setTimeout(() => URL.revokeObjectURL(url), 60000);
}

/**
 * "1-3, 5, 8-10" のような1始まりのページ範囲文字列を 0始まりインデックス配列へ変換する
 */
export function parsePageRangeExpression(expression: string, totalPages: number): number[] {
    if (!expression.trim() || !Number.isFinite(totalPages) || totalPages <= 0) {
        return [];
    }
    const max = Math.floor(totalPages);
    const result = new Set<number>();
    const tokens = expression.split(/[,、\s]+/).filter(Boolean);

    for (const token of tokens) {
        const rangeMatch = /^(\d+)-(\d+)$/.exec(token);
        if (rangeMatch) {
            const start = Math.max(1, Math.min(max, Number.parseInt(rangeMatch[1], 10)));
            const end = Math.max(1, Math.min(max, Number.parseInt(rangeMatch[2], 10)));
            const lo = Math.min(start, end);
            const hi = Math.max(start, end);
            for (let p = lo; p <= hi; p++) {
                result.add(p - 1);
            }
            continue;
        }
        if (/^\d+$/.test(token)) {
            const page = Number.parseInt(token, 10);
            if (page >= 1 && page <= max) {
                result.add(page - 1);
            }
        }
    }

    return Array.from(result).sort((a, b) => a - b);
}

export function reorderPageItems(
    items: PdfPageItem[],
    fromIndex: number,
    toIndex: number,
): PdfPageItem[] {
    if (
        fromIndex < 0 ||
        toIndex < 0 ||
        fromIndex >= items.length ||
        toIndex >= items.length ||
        fromIndex === toIndex
    ) {
        return items;
    }
    const next = [...items];
    const [moved] = next.splice(fromIndex, 1);
    next.splice(toIndex, 0, moved);
    return next;
}

export function rotateDegreesCW(current: 0 | 90 | 180 | 270): 0 | 90 | 180 | 270 {
    return ((current + 90) % 360) as 0 | 90 | 180 | 270;
}

export async function getPdfPageCount(bytes: Uint8Array, password?: string): Promise<number> {
    const pdfjsLib = await loadPdfJs();
    const loadingTask = pdfjsLib.getDocument({
        data: bytes.slice(),
        ...(password !== undefined ? { password } : {}),
    });
    try {
        const pdf = await loadingTask.promise;
        return pdf.numPages;
    } catch (err) {
        const pwState = isPdfPasswordException(err);
        if (pwState.isPasswordError) {
            throw new PdfPasswordRequiredError(pwState.incorrect);
        }
        const { PDFDocument } = await import("pdf-lib");
        const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
        if (doc.isEncrypted && password === undefined) {
            throw new PdfPasswordRequiredError(false);
        }
        return doc.getPageCount();
    } finally {
        if (typeof loadingTask.destroy === "function") {
            await loadingTask.destroy();
        }
    }
}

/**
 * 現在のページ配列順・回転角度に従って新しいPDFを生成する（結合・並べ替え・抽出兼用）
 */
export async function buildPdfFromPageItems(
    sources: Map<string, PdfSourceFile>,
    pages: PdfPageItem[],
): Promise<Uint8Array> {
    if (pages.length === 0) {
        throw new Error("出力するページがありません。");
    }

    const { PDFDocument, degrees } = await import("pdf-lib");
    const outDoc = await PDFDocument.create();
    const loadedSources = new Map<string, PDFDocument>();

    for (const pageItem of pages) {
        let srcDoc = loadedSources.get(pageItem.sourceId);
        if (!srcDoc) {
            const srcFile = sources.get(pageItem.sourceId);
            if (!srcFile) {
                throw new Error(`元PDFが見つかりません: ${pageItem.sourceName}`);
            }
            srcDoc = await PDFDocument.load(srcFile.bytes, { ignoreEncryption: true });
            loadedSources.set(pageItem.sourceId, srcDoc);
        }

        const [copiedPage] = await outDoc.copyPages(srcDoc, [pageItem.sourcePageIndex]);
        if (pageItem.rotationDeg !== 0) {
            const existingAngle = copiedPage.getRotation().angle;
            copiedPage.setRotation(degrees((existingAngle + pageItem.rotationDeg) % 360));
        }
        outDoc.addPage(copiedPage);
    }

    return outDoc.save();
}

/**
 * 指定ページを1ページずつ個別のPDFバイナリへ分割する
 */
export async function splitPdfToSinglePageFiles(
    sources: Map<string, PdfSourceFile>,
    pages: PdfPageItem[],
): Promise<Array<{ fileName: string; bytes: Uint8Array }>> {
    const results: Array<{ fileName: string; bytes: Uint8Array }> = [];
    for (let i = 0; i < pages.length; i++) {
        const bytes = await buildPdfFromPageItems(sources, [pages[i]]);
        const baseName = pages[i].sourceName.replace(/\.pdf$/i, "");
        results.push({
            fileName: `${baseName}_page-${i + 1}.pdf`,
            bytes,
        });
    }
    return results;
}

let pdfJsConfigured = false;
let pdfWorkerBlobUrl: string | null = null;

export async function loadPdfJs() {
    const pdfjsLib = await import("pdfjs-dist");
    if (!pdfJsConfigured && typeof window !== "undefined") {
        try {
            const workerModule = await import("pdfjs-dist/build/pdf.worker.min.mjs?url");
            const workerUrl = workerModule.default;
            if (typeof fetch === "function" && typeof workerUrl === "string" && workerUrl) {
                try {
                    const res = await fetch(workerUrl);
                    if (res.ok) {
                        const code = await res.text();
                        const blob = new Blob([code], { type: "application/javascript" });
                        if (pdfWorkerBlobUrl) URL.revokeObjectURL(pdfWorkerBlobUrl);
                        pdfWorkerBlobUrl = createSafeBlobUrl(blob);
                        pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerBlobUrl;
                        pdfJsConfigured = true;
                        return pdfjsLib;
                    }
                } catch {
                    // fetch失敗時は元のworkerUrlへフォールバック
                }
            }
            pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl;
            pdfJsConfigured = true;
        } catch {
            // テスト環境等でワーカーURL解決が不要な場合はフォールバック
        }
    }
    return pdfjsLib;
}

export async function renderPdfPageThumbnails(
    bytes: Uint8Array,
    maxPages = 100,
    password?: string,
): Promise<Array<string | null>> {
    const pdfjsLib = await loadPdfJs();
    const loadingTask = pdfjsLib.getDocument({
        data: bytes.slice(),
        ...(password !== undefined ? { password } : {}),
    });
    let pdf;
    try {
        pdf = await loadingTask.promise;
    } catch (err) {
        const pwState = isPdfPasswordException(err);
        if (pwState.isPasswordError) {
            throw new PdfPasswordRequiredError(pwState.incorrect);
        }
        throw err;
    }
    const count = Math.min(pdf.numPages, maxPages);
    const urls: Array<string | null> = [];

    for (let pageNum = 1; pageNum <= count; pageNum++) {
        try {
            const page = await pdf.getPage(pageNum);
            const viewport = page.getViewport({ scale: 0.45 });
            const canvas = document.createElement("canvas");
            canvas.width = Math.max(1, Math.round(viewport.width));
            canvas.height = Math.max(1, Math.round(viewport.height));
            const ctx = canvas.getContext("2d");
            if (!ctx) {
                urls.push(null);
                continue;
            }
            ctx.fillStyle = "#ffffff";
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            await page.render({ canvasContext: ctx, viewport, canvas }).promise;
            const blob = await new Promise<Blob | null>((resolve) =>
                canvas.toBlob((b) => resolve(b), "image/jpeg", 0.75),
            );
            urls.push(blob ? createSafeBlobUrl(blob) : null);
        } catch {
            urls.push(null);
        }
    }

    if (typeof loadingTask.destroy === "function") {
        await loadingTask.destroy();
    }
    return urls;
}

export async function convertPdfPagesToImages(
    sources: Map<string, PdfSourceFile>,
    pages: PdfPageItem[],
    format: PdfImageFormat,
    scale: number,
): Promise<ConvertedPdfImage[]> {
    if (pages.length === 0) {
        throw new Error("変換するページがありません。");
    }

    const safeScale = Number.isFinite(scale) ? Math.max(0.5, Math.min(3, scale)) : 1.5;
    const pdfjsLib = await loadPdfJs();
    const loadedDocs = new Map<
        string,
        {
            pdf: Awaited<ReturnType<typeof pdfjsLib.getDocument>["promise"]>;
            loadingTask: ReturnType<typeof pdfjsLib.getDocument>;
        }
    >();

    const ext = format === "image/jpeg" ? "jpg" : format === "image/webp" ? "webp" : "png";
    const quality = format === "image/png" ? undefined : 0.92;
    const output: ConvertedPdfImage[] = [];

    try {
        for (let idx = 0; idx < pages.length; idx++) {
            const pageItem = pages[idx];
            let entry = loadedDocs.get(pageItem.sourceId);
            if (!entry) {
                const srcFile = sources.get(pageItem.sourceId);
                if (!srcFile) {
                    throw new Error(`元PDFが見つかりません: ${pageItem.sourceName}`);
                }
                const loadingTask = pdfjsLib.getDocument({
                    data: srcFile.bytes.slice(),
                    ...(srcFile.password !== undefined ? { password: srcFile.password } : {}),
                });
                try {
                    const pdf = await loadingTask.promise;
                    entry = { pdf, loadingTask };
                    loadedDocs.set(pageItem.sourceId, entry);
                } catch (err) {
                    const pwState = isPdfPasswordException(err);
                    if (pwState.isPasswordError) {
                        throw new PdfPasswordRequiredError(pwState.incorrect);
                    }
                    throw err;
                }
            }

            const targetPageNum = Math.max(1, Math.min(entry.pdf.numPages, pageItem.sourcePageIndex + 1));
            const page = await entry.pdf.getPage(targetPageNum);
            const baseRotate = typeof (page as { rotate?: number }).rotate === "number"
                ? (page as { rotate: number }).rotate
                : 0;
            const viewport =
                pageItem.rotationDeg !== 0
                    ? page.getViewport({
                          scale: safeScale,
                          rotation: (baseRotate + pageItem.rotationDeg) % 360,
                      })
                    : page.getViewport({ scale: safeScale });
            const canvas = document.createElement("canvas");
            canvas.width = Math.max(1, Math.round(viewport.width));
            canvas.height = Math.max(1, Math.round(viewport.height));
            const ctx = canvas.getContext("2d");
            if (!ctx) continue;

            if (format === "image/jpeg") {
                ctx.fillStyle = "#ffffff";
                ctx.fillRect(0, 0, canvas.width, canvas.height);
            }

            await page.render({ canvasContext: ctx, viewport, canvas }).promise;
            const blob = await new Promise<Blob | null>((resolve) =>
                canvas.toBlob((b) => resolve(b), format, quality),
            );
            if (!blob) continue;

            const outputPageNumber = idx + 1;
            const previewUrl = createSafeBlobUrl(blob);
            output.push({
                id: `pdf-img-${outputPageNumber}-${Date.now()}`,
                pageNumber: outputPageNumber,
                fileName: `pdf-page-${outputPageNumber}.${ext}`,
                mimeType: format,
                width: canvas.width,
                height: canvas.height,
                blob,
                previewUrl,
            });
        }
    } finally {
        for (const entry of loadedDocs.values()) {
            if (typeof entry.loadingTask.destroy === "function") {
                await entry.loadingTask.destroy();
            }
        }
    }

    return output;
}
