import { describe, it, expect, vi } from "vitest";
import { render, fireEvent } from "@solidjs/testing-library";
import IdPhotoMaker from "../pages/IdPhotoMaker";

describe("IdPhotoMaker page", () => {
    it("初期描画でタイトル・サイズプリセット・L判枚数ボタンが表示されること", () => {
        const { getByRole, getByText } = render(() => <IdPhotoMaker />);

        expect(getByRole("heading", { level: 1 })).toHaveTextContent("証明写真");
        expect(getByRole("button", { name: "履歴書 (30×40mm)" })).toBeInTheDocument();
        expect(getByRole("button", { name: "マイナンバー・パスポート (35×45mm)" })).toBeInTheDocument();
        expect(getByRole("button", { name: "4枚配置 (2×2)" })).toBeInTheDocument();
        expect(getByRole("button", { name: "6枚配置 (3×2)" })).toBeInTheDocument();
        expect(getByText("顔写真を選択")).toBeInTheDocument();
    });

    it("プリセット・枚数・スライダー入力が状態に反映されること", async () => {
        const { getByRole, getByLabelText } = render(() => <IdPhotoMaker />);

        const passportBtn = getByRole("button", { name: "マイナンバー・パスポート (35×45mm)" });
        await fireEvent.click(passportBtn);
        expect(passportBtn.className).toContain("ba-btn--primary");

        const btn6 = getByRole("button", { name: "6枚配置 (3×2)" });
        await fireEvent.click(btn6);
        expect(btn6.className).toContain("ba-btn--primary");

        const zoomInput = getByLabelText(/拡大率:/) as HTMLInputElement;
        await fireEvent.input(zoomInput, { target: { value: "1.5" } });
        expect(zoomInput.value).toBe("1.5");
    });

    it("URLコピーボタンで現在の証明写真サイズURLをコピーできること", async () => {
        const writeText = vi.fn().mockResolvedValue(undefined);
        Object.assign(navigator, { clipboard: { writeText } });

        const { getByRole } = render(() => <IdPhotoMaker />);
        await fireEvent.click(getByRole("button", { name: "マイナンバー・パスポート (35×45mm)" }));
        await fireEvent.click(getByRole("button", { name: "この証明写真サイズのURLをコピー" }));

        expect(writeText).toHaveBeenCalledWith(
            "https://tools.blossomsarchive.com/id-photo-maker/?preset=passport",
        );
    });
});
