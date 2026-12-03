import { describe, it, expect, vi, afterEach } from "vitest";
import { PDFDocument } from "pdf-lib";
import {
    type PdfSourceFile,
    type PdfPageItem,
    parsePageRangeExpression,
    reorderPageItems,
    rotateDegreesCW,
    getPdfPageCount,
    buildPdfFromPageItems,
    splitPdfToSinglePageFiles,
    triggerBlobDownload,
} from "../utils/pdfStudio";

async function createSamplePdfBytes(pageCount: number): Promise<Uint8Array> {
    const doc = await PDFDocument.create();
    for (let i = 0; i < pageCount; i++) {
        doc.addPage([300 + i * 20, 400]);
    }
    return doc.save();
}

describe("pdfStudio utilities", () => {
    afterEach(() => {
        vi.restoreAllMocks();
    });

    it("parses page range expressions safely", () => {
        expect(parsePageRangeExpression("1-3, 5, 3", 6)).toEqual([0, 1, 2, 4]);
        expect(parsePageRangeExpression("4-2, 99", 5)).toEqual([1, 2, 3]);
        expect(parsePageRangeExpression("", 5)).toEqual([]);
    });

    it("reorders and rotates page items", () => {
        const items: PdfPageItem[] = [
            { id: "a", sourceId: "s1", sourceName: "a.pdf", sourcePageIndex: 0, rotationDeg: 0, selected: true, thumbnailUrl: null },
            { id: "b", sourceId: "s1", sourceName: "a.pdf", sourcePageIndex: 1, rotationDeg: 0, selected: true, thumbnailUrl: null },
            { id: "c", sourceId: "s1", sourceName: "a.pdf", sourcePageIndex: 2, rotationDeg: 0, selected: true, thumbnailUrl: null },
        ];
        expect(reorderPageItems(items, 0, 2).map((i) => i.id)).toEqual(["b", "c", "a"]);
        expect(rotateDegreesCW(0)).toBe(90);
        expect(rotateDegreesCW(270)).toBe(0);
    });

    it("merges, reorders, rotates, and splits real PDFs using pdf-lib", async () => {
        const pdfA = await createSamplePdfBytes(2);
        const pdfB = await createSamplePdfBytes(1);

        expect(await getPdfPageCount(pdfA)).toBe(2);
        expect(await getPdfPageCount(pdfB)).toBe(1);

        const sources = new Map<string, PdfSourceFile>([
            ["sA", { id: "sA", name: "a.pdf", bytes: pdfA, pageCount: 2 }],
            ["sB", { id: "sB", name: "b.pdf", bytes: pdfB, pageCount: 1 }],
        ]);

        const pages: PdfPageItem[] = [
            { id: "p1", sourceId: "sB", sourceName: "b.pdf", sourcePageIndex: 0, rotationDeg: 90, selected: true, thumbnailUrl: null },
            { id: "p2", sourceId: "sA", sourceName: "a.pdf", sourcePageIndex: 1, rotationDeg: 0, selected: true, thumbnailUrl: null },
        ];

        const mergedBytes = await buildPdfFromPageItems(sources, pages);
        const mergedDoc = await PDFDocument.load(mergedBytes);
        expect(mergedDoc.getPageCount()).toBe(2);
        expect(mergedDoc.getPage(0).getRotation().angle).toBe(90);

        const splitFiles = await splitPdfToSinglePageFiles(sources, pages);
        expect(splitFiles).toHaveLength(2);
        expect(await getPdfPageCount(splitFiles[0].bytes)).toBe(1);
        expect(await getPdfPageCount(splitFiles[1].bytes)).toBe(1);
    });

    it("triggers blob downloads reliably on 1st, 2nd, and subsequent clicks", () => {
        let seq = 0;
        vi.stubGlobal("URL", {
            ...URL,
            createObjectURL: vi.fn(() => `blob:http://localhost/file-${++seq}`),
            revokeObjectURL: vi.fn(),
        });
        const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});

        const blob = new Blob(["png-data"], { type: "image/png" });
        triggerBlobDownload(blob, "page-1.png");
        triggerBlobDownload(blob, "page-1.png");
        triggerBlobDownload(blob, "page-1.png");

        expect(clickSpy).toHaveBeenCalledTimes(3);
    });
});
