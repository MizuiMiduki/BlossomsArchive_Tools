import { describe, it, expect } from "vitest";
import { render, fireEvent } from "@solidjs/testing-library";
import ImageCompressor from "../pages/ImageCompressor";

describe("ImageCompressor page", () => {
    it("初期描画でタイトル・目標容量プリセット・出力フォーマットボタンが表示されること", () => {
        const { getByRole, getByText } = render(() => <ImageCompressor />);

        expect(getByRole("heading", { level: 1 })).toHaveTextContent("画像圧縮");
        expect(getByRole("button", { name: "50 KB" })).toBeInTheDocument();
        expect(getByRole("button", { name: "100 KB" })).toBeInTheDocument();
        expect(getByRole("button", { name: "2 MB" })).toBeInTheDocument();
        expect(getByRole("button", { name: "WebP（高圧縮）" })).toBeInTheDocument();
        expect(getByRole("button", { name: "JPEG（汎用）" })).toBeInTheDocument();
        expect(getByText("画像を選択（複数可）")).toBeInTheDocument();
    });

    it("目標容量プリセット・任意数値入力・単位切替・フォーマットボタンが動作すること", async () => {
        const { getByRole, getByLabelText } = render(() => <ImageCompressor />);

        const preset2Mb = getByRole("button", { name: "2 MB" });
        await fireEvent.click(preset2Mb);
        const input = getByLabelText("任意サイズ:") as HTMLInputElement;
        expect(input.value).toBe("2");

        await fireEvent.input(input, { target: { value: "250" } });
        expect(input.value).toBe("250");

        const kbBtn = getByRole("button", { name: "KB以下" });
        await fireEvent.click(kbBtn);
        expect(kbBtn.className).toContain("ba-btn--primary");

        const jpegBtn = getByRole("button", { name: "JPEG（汎用）" });
        await fireEvent.click(jpegBtn);
        expect(jpegBtn.className).toContain("ba-btn--primary");
    });
});
