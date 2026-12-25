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

    it("converts PDF pages to images via convertPdfPagesToImages and configures Blob worker when fetch succeeds", async () => {
        const doc = await PDFDocument.create();
        doc.addPage([200, 100]);
        const pdfBytes = await doc.save();

        const sources = new Map<string, PdfSourceFile>([
            ["src1", { id: "src1", name: "sample.pdf", bytes: pdfBytes, pageCount: 1 }],
        ]);
        const pages: PdfPageItem[] = [
            {
                id: "p1",
                sourceId: "src1",
                sourceName: "sample.pdf",
                sourcePageIndex: 0,
                rotationDeg: 0,
                selected: true,
                thumbnailUrl: null,
            },
        ];

        const { convertPdfPagesToImages } = await import("../utils/pdfStudio");
        vi.stubGlobal("URL", {
            ...URL,
            createObjectURL: vi.fn(() => "blob:http://localhost/worker-or-img"),
            revokeObjectURL: vi.fn(),
        });
        vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:http://localhost/locked-img");
        vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});
        vi.stubGlobal(
            "fetch",
            vi.fn().mockResolvedValue({
                ok: true,
                text: async () => "/* pdf worker */",
            }),
        );
        vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({
            fillStyle: "",
            fillRect: vi.fn(),
        } as unknown as CanvasRenderingContext2D);
        vi.spyOn(HTMLCanvasElement.prototype, "toBlob").mockImplementation((cb) => {
            cb(new Blob(["img"], { type: "image/png" }));
        });

        vi.doMock("pdfjs-dist", () => ({
            GlobalWorkerOptions: { workerSrc: "" },
            getDocument: vi.fn(() => ({
                promise: Promise.resolve({
                    numPages: 1,
                    getPage: vi.fn().mockResolvedValue({
                        getViewport: () => ({ width: 200, height: 100 }),
                        render: () => ({ promise: Promise.resolve() }),
                    }),
                }),
                destroy: vi.fn(),
            })),
        }));

        const images = await convertPdfPagesToImages(sources, pages, "image/png", 1.5);
        expect(images).toHaveLength(1);
        expect(images[0].fileName).toBe("pdf-page-1.png");
        expect(images[0].width).toBe(200);
        expect(images[0].height).toBe(100);
        vi.doUnmock("pdfjs-dist");
    });

    it("パスワード付きPDFのパスワードをpdfjs-distへ渡して回転付き画像変換できること", async () => {
        vi.unstubAllGlobals();
        vi.resetModules();
        const { convertPdfPagesToImages, isPdfPasswordException } = await import("../utils/pdfStudio");

        expect(isPdfPasswordException({ name: "PasswordException", code: 1 })).toEqual({
            isPasswordError: true,
            incorrect: false,
        });
        expect(isPdfPasswordException({ name: "PasswordException", code: 2 })).toEqual({
            isPasswordError: true,
            incorrect: true,
        });
        expect(isPdfPasswordException({ message: "Incorrect Password" })).toEqual({
            isPasswordError: true,
            incorrect: true,
        });

        const sources = new Map([
            [
                "src-pw",
                {
                    id: "src-pw",
                    name: "locked.pdf",
                    bytes: new Uint8Array([37, 80, 68, 70]),
                    pageCount: 1,
                    isEncrypted: true,
                    password: "secret-pw",
                },
            ],
        ]);
        const pages = [
            {
                id: "p1",
                sourceId: "src-pw",
                sourceName: "locked.pdf",
                sourcePageIndex: 0,
                rotationDeg: 90 as const,
                selected: true,
                thumbnailUrl: null,
            },
        ];

        const getDocumentSpy = vi.fn(() => ({
            promise: Promise.resolve({
                numPages: 1,
                getPage: vi.fn().mockResolvedValue({
                    rotate: 0,
                    getViewport: vi.fn(() => ({ width: 300, height: 200 })),
                    render: () => ({ promise: Promise.resolve() }),
                }),
            }),
            destroy: vi.fn(),
        }));

        vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:http://localhost/locked-img");
        vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});
        vi.stubGlobal(
            "fetch",
            vi.fn().mockResolvedValue({
                ok: true,
                text: async () => "/* pdf worker */",
            }),
        );
        vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({
            fillStyle: "",
            fillRect: vi.fn(),
        } as unknown as CanvasRenderingContext2D);
        vi.spyOn(HTMLCanvasElement.prototype, "toBlob").mockImplementation((cb) => {
            cb(new Blob(["img"], { type: "image/png" }));
        });
        vi.doMock("pdfjs-dist", () => ({
            GlobalWorkerOptions: { workerSrc: "" },
            getDocument: getDocumentSpy,
        }));

        const images = await convertPdfPagesToImages(sources, pages, "image/png", 1.5);
        expect(getDocumentSpy).toHaveBeenCalledWith(
            expect.objectContaining({ password: "secret-pw" }),
        );
        expect(images).toHaveLength(1);
        expect(images[0].width).toBe(300);
        vi.doUnmock("pdfjs-dist");
        vi.unstubAllGlobals();
    });
});
