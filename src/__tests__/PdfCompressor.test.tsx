import { describe, it, expect, vi } from "vitest";
import { render, fireEvent } from "@solidjs/testing-library";
import PdfCompressor from "../pages/PdfCompressor";

describe("PdfCompressor page", () => {
    it("初期描画でタイトル・圧縮プリセット・ボタンが表示されること", () => {
        const { getByRole, getByText } = render(() => <PdfCompressor />);

        expect(getByRole("heading", { level: 1 })).toHaveTextContent("PDF圧縮");
        expect(getByRole("button", { name: "最大圧縮 (72dpi)" })).toBeInTheDocument();
        expect(getByRole("button", { name: "標準バランス (120dpi)" })).toBeInTheDocument();
        expect(getByRole("button", { name: "高画質軽量 (150dpi)" })).toBeInTheDocument();
        expect(getByText("PDFファイルを選択")).toBeInTheDocument();
    });

    it("プリセット切替とモノクロトグルが動作すること", async () => {
        const { getByRole } = render(() => <PdfCompressor />);

        const lightBtn = getByRole("button", { name: "最大圧縮 (72dpi)" });
        await fireEvent.click(lightBtn);
        expect(lightBtn.className).toContain("ba-btn--primary");

        const checkbox = getByRole("checkbox") as HTMLInputElement;
        expect(checkbox.checked).toBe(false);
        await fireEvent.click(checkbox);
        expect(checkbox.checked).toBe(true);
    });

    it("URLコピーボタンで現在の圧縮プリセットURLをコピーできること", async () => {
        const writeText = vi.fn().mockResolvedValue(undefined);
        Object.assign(navigator, { clipboard: { writeText } });

        const { getByRole } = render(() => <PdfCompressor />);
        await fireEvent.click(getByRole("button", { name: "最大圧縮 (72dpi)" }));
        await fireEvent.click(getByRole("button", { name: "この圧縮プリセットのURLをコピー" }));

        expect(writeText).toHaveBeenCalledWith(
            "https://tools.blossomsarchive.com/pdf-compressor/?preset=light",
        );
    });
});
