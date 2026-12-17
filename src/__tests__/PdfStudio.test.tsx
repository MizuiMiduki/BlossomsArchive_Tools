import { render, screen, fireEvent, waitFor } from "@solidjs/testing-library";
import { describe, it, expect, vi, afterEach } from "vitest";
import { PDFDocument } from "pdf-lib";
import * as pdfjsLib from "pdfjs-dist";
import PdfStudio from "../pages/PdfStudio";

vi.mock("pdfjs-dist", () => ({
    GlobalWorkerOptions: { workerSrc: "" },
    getDocument: vi.fn(() => ({
        promise: Promise.resolve({
            numPages: 2,
            getPage: async () => ({
                getViewport: () => ({ width: 200, height: 300 }),
                render: () => ({ promise: Promise.resolve() }),
            }),
            destroy: async () => {},
        }),
    })),
}));

async function makeTestPdfFile(name: string, pageCount: number): Promise<File> {
    const doc = await PDFDocument.create();
    for (let i = 0; i < pageCount; i++) {
        doc.addPage([200, 300]);
    }
    const bytes = await doc.save();
    return new File([new Uint8Array(bytes)], name, { type: "application/pdf" });
}

describe("PdfStudio Page", () => {
    afterEach(() => {
        vi.restoreAllMocks();
    });

    it("初期描画で見出しとPDFファイル選択入力が表示される", () => {
        render(() => <PdfStudio />);
        expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
            "PDF結合・分割・並べ替え・画像変換",
        );
        expect(screen.getByLabelText("PDFファイルを選択")).toBeInTheDocument();
    });

    it("PDF読み込み・画像変換後に2回目以降も画像ダウンロードが動作する", async () => {
        let blobSeq = 0;
        if (!URL.createObjectURL) {
            URL.createObjectURL = vi.fn(() => `blob:http://localhost/pdf-${++blobSeq}`);
        } else {
            vi.spyOn(URL, "createObjectURL").mockImplementation(
                () => `blob:http://localhost/pdf-${++blobSeq}`,
            );
        }
        if (!URL.revokeObjectURL) {
            URL.revokeObjectURL = vi.fn();
        } else {
            vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});
        }

        const mockCtx = {
            fillStyle: "",
            fillRect: vi.fn(),
        } as unknown as CanvasRenderingContext2D;
        vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(mockCtx);
        vi.spyOn(HTMLCanvasElement.prototype, "toBlob").mockImplementation((cb, type) => {
            cb(new Blob(["img"], { type: type || "image/png" }));
        });
        const clickSpy = vi
            .spyOn(HTMLAnchorElement.prototype, "click")
            .mockImplementation(() => {});

        render(() => <PdfStudio />);
        const pdfFile = await makeTestPdfFile("sample.pdf", 2);
        const input = screen.getByLabelText("PDFファイルを選択") as HTMLInputElement;
        Object.defineProperty(pdfFile, "arrayBuffer", {
            value: async () => {
                const doc = await PDFDocument.create();
                doc.addPage([200, 300]);
                doc.addPage([200, 300]);
                return (await doc.save()).buffer;
            },
        });
        fireEvent.change(input, { target: { files: [pdfFile] } });

        await waitFor(() => {
            expect(screen.getByText("読込済み: 2 ページ")).toBeInTheDocument();
        });

        fireEvent.click(screen.getByRole("button", { name: "選択ページを画像に変換する" }));

        await waitFor(() => {
            expect(
                screen.getByText(/変換済み画像（2枚・何度でもダウンロード可能）/),
            ).toBeInTheDocument();
        });

        const downloadButtons = screen.getAllByRole("button", { name: "ダウンロード" });
        expect(downloadButtons).toHaveLength(2);

        // 1回目・2回目・3回目のダウンロードがすべて発火すること
        fireEvent.click(downloadButtons[0]);
        fireEvent.click(downloadButtons[0]);
        fireEvent.click(downloadButtons[1]);
        expect(clickSpy).toHaveBeenCalledTimes(3);
    });

    it("パスワード保護PDFを読み込むとパスワード入力UIが表示され、解除後に画像変換できること", async () => {
        if (!URL.createObjectURL) {
            URL.createObjectURL = vi.fn(() => "blob:http://localhost/locked-pdf");
        } else {
            vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:http://localhost/locked-pdf");
        }
        vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(
            () =>
                ({
                    fillStyle: "",
                    fillRect: vi.fn(),
                    drawImage: vi.fn(),
                }) as unknown as CanvasRenderingContext2D,
        );
        vi.spyOn(HTMLCanvasElement.prototype, "toBlob").mockImplementation((cb) => {
            cb(new Blob(["img"], { type: "image/png" }));
        });

        vi.mocked(pdfjsLib.getDocument).mockImplementation(((opts: { password?: string }) => {
            if (opts?.password !== "secret123") {
                return {
                    promise: Promise.reject({
                        name: "PasswordException",
                        code: opts?.password ? 2 : 1,
                    }),
                };
            }
            return {
                promise: Promise.resolve({
                    numPages: 2,
                    getPage: async () => ({
                        getViewport: () => ({ width: 200, height: 300 }),
                        render: () => ({ promise: Promise.resolve() }),
                    }),
                    destroy: async () => {},
                }),
            };
        }) as unknown as typeof pdfjsLib.getDocument);

        render(() => <PdfStudio />);
        const pdfFile = await makeTestPdfFile("protected.pdf", 2);
        Object.defineProperty(pdfFile, "arrayBuffer", {
            value: async () => new Uint8Array([37, 80, 68, 70]).buffer,
        });

        const input = screen.getByLabelText("PDFファイルを選択") as HTMLInputElement;
        fireEvent.change(input, { target: { files: [pdfFile] } });

        const pwInput = (await screen.findByLabelText("protected.pdf のPDFパスワード")) as HTMLInputElement;
        fireEvent.input(pwInput, { target: { value: "wrong-pw" } });
        fireEvent.click(screen.getByRole("button", { name: "ロック解除して読み込む" }));
        expect(await screen.findByText("パスワードが一致しません。もう一度ご確認ください。")).toBeInTheDocument();

        fireEvent.input(pwInput, { target: { value: "secret123" } });
        fireEvent.click(screen.getByRole("button", { name: "ロック解除して読み込む" }));

        await waitFor(() => {
            expect(screen.getByText("読込済み: 2 ページ")).toBeInTheDocument();
        });

        fireEvent.click(screen.getByRole("button", { name: "選択ページを画像に変換する" }));
        await waitFor(() => {
            expect(
                screen.getByText(/変換済み画像（2枚・何度でもダウンロード可能）/),
            ).toBeInTheDocument();
        });
    });
});
