import { describe, it, expect } from "vitest";
import { render, screen, fireEvent } from "@solidjs/testing-library";
import TransparentBg from "../pages/TransparentBg";

describe("TransparentBg Page", () => {
    it("初期描画で見出し・背景タブ・単色プリセット・保存ボタンが表示されること", () => {
        render(() => <TransparentBg />);
        expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("透過画像・背景追加");
        expect(screen.getByRole("group", { name: "背景の種類" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "白" })).toHaveClass("ba-btn--primary");
        expect(screen.getByRole("button", { name: "背景付き画像を保存" })).toBeDisabled();
    });

    it("グラデーション・背景画像タブと余白・保存形式を切り替えられること", () => {
        render(() => <TransparentBg />);

        fireEvent.click(screen.getByRole("button", { name: "グラデーション" }));
        expect(screen.getByText("グラデーションプリセット")).toBeInTheDocument();
        fireEvent.click(screen.getByRole("button", { name: "オーシャン" }));
        expect(screen.getByRole("button", { name: "オーシャン" })).toHaveClass("ba-btn--primary");

        fireEvent.click(screen.getByRole("button", { name: "背景画像" }));
        expect(screen.getByRole("button", { name: "背景にする画像を選択" })).toBeInTheDocument();

        fireEvent.click(screen.getByRole("button", { name: "10%" }));
        expect(screen.getByRole("button", { name: "10%" })).toHaveClass("ba-btn--primary");

        fireEvent.click(screen.getByRole("button", { name: "JPEG" }));
        expect(screen.getByRole("button", { name: "JPEG" })).toHaveClass("ba-btn--primary");
    });
});
