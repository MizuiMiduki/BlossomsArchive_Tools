import { render, screen, fireEvent } from "@solidjs/testing-library";
import { describe, it, expect } from "vitest";
import ScreenTest from "../pages/ScreenTest";

describe("ScreenTest Page", () => {
    it("初期描画で見出し・表示パネル・パターン選択ボタンが表示されること", () => {
        render(() => <ScreenTest />);
        expect(screen.getByRole("heading", { level: 1 })).toBeInTheDocument();
        expect(screen.getByLabelText("画面テスト表示パネル")).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "赤 (Red)" })).toHaveClass("ba-btn--primary");
    });

    it("次のパターンやパターンボタンで切り替えられること", () => {
        render(() => <ScreenTest />);
        const greenBtn = screen.getByRole("button", { name: "緑 (Green)" });
        fireEvent.click(greenBtn);
        expect(greenBtn).toHaveClass("ba-btn--primary");

        fireEvent.click(screen.getByRole("button", { name: "次のパターン" }));
        expect(screen.getByRole("button", { name: "青 (Blue)" })).toHaveClass("ba-btn--primary");
    });
});
