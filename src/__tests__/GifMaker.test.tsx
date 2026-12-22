import { render, screen, fireEvent } from "@solidjs/testing-library";
import { describe, it, expect } from "vitest";
import GifMaker from "../pages/GifMaker";

describe("GifMaker Page", () => {
    it("初期描画で見出し・GIF作成タブ・サイズプリセットが表示されること", () => {
        render(() => <GifMaker />);
        expect(screen.getByRole("heading", { level: 1 })).toBeInTheDocument();
        expect(screen.getByRole("group", { name: "GIF機能モード" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "480px" })).toHaveClass("ba-btn--primary");
    });

    it("GIFコマ抜き分解タブに切り替えられること", () => {
        render(() => <GifMaker />);
        const splitTab = screen.getByRole("button", { name: "GIFコマ抜き分解" });
        fireEvent.click(splitTab);
        expect(splitTab).toHaveClass("is-active");
        expect(screen.getByRole("button", { name: "GIFファイルを選択してコマ抜き" })).toBeInTheDocument();
    });
});
