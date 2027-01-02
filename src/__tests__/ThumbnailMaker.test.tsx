import { render, screen, fireEvent } from "@solidjs/testing-library";
import { describe, expect, it } from "vitest";
import ThumbnailMaker from "../pages/ThumbnailMaker";

describe("ThumbnailMaker Page", () => {
    it("初期描画で見出し・キャンバス・保存ボタン・関連ツール導線が表示されること", () => {
        render(() => <ThumbnailMaker />);
        expect(screen.getByRole("heading", { level: 1 })).toBeInTheDocument();
        expect(screen.getByLabelText("サムネイル編集キャンバス")).toBeInTheDocument();
        expect(screen.getByRole("button", { name: /PNGで保存/ })).toBeInTheDocument();
        expect(screen.getByRole("link", { name: /立ち絵・人物 写真合成/ })).toHaveAttribute(
            "href",
            "/photo-composite/",
        );
    });

    it("任意のフォント名を指定して適用でき、サイズプリセットを切り替えられること", () => {
        render(() => <ThumbnailMaker />);
        const fontInput = screen.getByLabelText("任意のフォント名");
        fireEvent.input(fontInput, { target: { value: "Dela Gothic One" } });
        fireEvent.click(screen.getByRole("button", { name: "適用" }));

        expect(screen.getByRole("button", { name: "Dela Gothic One" })).toHaveClass("ba-btn--primary");

        fireEvent.click(screen.getByRole("button", { name: "縦型ショート (1080×1920)" }));
        expect(screen.getByRole("button", { name: /PNGで保存 \(1080×1920\)/ })).toBeInTheDocument();

        fireEvent.click(screen.getByRole("button", { name: "ゲーム配信" }));
        expect(screen.getByLabelText("上部バッジ")).toHaveValue("【参加型】");
    });
});
