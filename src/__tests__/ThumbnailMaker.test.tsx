import { render, screen, fireEvent } from "@solidjs/testing-library";
import { describe, expect, it } from "vitest";
import ThumbnailMaker from "../pages/ThumbnailMaker";

describe("ThumbnailMaker Page", () => {
    it("初期描画で見出し・写真選択・キャンバス・保存ボタンが表示されること", () => {
        render(() => <ThumbnailMaker />);
        expect(screen.getByRole("heading", { level: 1 })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: /写真を選ぶ/ })).toBeInTheDocument();
        expect(screen.getByLabelText("サムネイル編集キャンバス")).toBeInTheDocument();
        expect(screen.getByRole("button", { name: /PNGで保存/ })).toBeInTheDocument();
        expect(screen.getByRole("link", { name: /フォント見比べ/ })).toHaveAttribute(
            "href",
            "/font-preview/",
        );
    });

    it("任意のフォント名・サイズ・テンプレートを切り替えられること", () => {
        render(() => <ThumbnailMaker />);
        const fontInput = screen.getByLabelText("任意のフォント名");
        fireEvent.input(fontInput, { target: { value: "Dela Gothic One" } });
        fireEvent.click(screen.getByRole("button", { name: "適用" }));

        expect(screen.getByRole("button", { name: "Dela Gothic One" })).toHaveClass("ba-btn--primary");

        fireEvent.click(screen.getByRole("button", { name: "縦型ショート (1080×1920)" }));
        expect(screen.getByRole("button", { name: /PNGで保存 \(1080×1920\)/ })).toBeInTheDocument();

        fireEvent.click(screen.getByRole("button", { name: "Vlog・ガジェット" }));
        expect(screen.getByLabelText("上部バッジ")).toHaveValue("REVIEW");
    });
});
