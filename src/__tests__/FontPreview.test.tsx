import { render, screen, fireEvent } from "@solidjs/testing-library";
import { describe, it, expect } from "vitest";
import FontPreview from "../pages/FontPreview";

describe("FontPreview Page", () => {
    it("初期描画で見出し・フォント比較一覧・サンプル文章ボタンが表示されること", () => {
        render(() => <FontPreview />);
        expect(screen.getByRole("heading", { level: 1 })).toBeInTheDocument();
        expect(screen.getByLabelText("フォント比較一覧")).toBeInTheDocument();
        expect(screen.getByText(/游ゴシック体/)).toBeInTheDocument();
    });

    it("サンプル文章と太さボタンを切り替えられること", () => {
        render(() => <FontPreview />);
        fireEvent.click(screen.getByRole("button", { name: "見出し・バナー" }));
        expect(screen.getByLabelText("比較するテキスト")).toHaveValue("完全無料・登録不要のWebツール集");

        const w900 = screen.getByRole("button", { name: "900" });
        fireEvent.click(w900);
        expect(w900).toHaveClass("ba-btn--primary");

        expect(screen.getByRole("link", { name: /コントラストチェッカー/ })).toHaveAttribute(
            "href",
            "/contrast-checker/",
        );
    });
});
