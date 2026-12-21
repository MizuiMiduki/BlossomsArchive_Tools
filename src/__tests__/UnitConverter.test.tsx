import { render, screen, fireEvent } from "@solidjs/testing-library";
import { describe, it, expect } from "vitest";
import UnitConverter from "../pages/UnitConverter";

describe("UnitConverter Page", () => {
    it("初期描画で見出し・単位カテゴリ・換算結果一覧が表示されること", () => {
        render(() => <UnitConverter />);
        expect(screen.getByRole("heading", { level: 1 })).toBeInTheDocument();
        expect(screen.getByLabelText("換算結果一覧")).toBeInTheDocument();
        expect(screen.getByRole("group", { name: "単位カテゴリ" })).toBeInTheDocument();
    });

    it("カテゴリ切り替えで紙サイズ一覧や温度変換に切り替わること", () => {
        render(() => <UnitConverter />);
        const paperBtn = screen.getByRole("button", { name: /紙サイズ/ });
        fireEvent.click(paperBtn);
        expect(paperBtn).toHaveClass("ba-btn--primary");
        expect(screen.getByText("A4")).toBeInTheDocument();

        const tempBtn = screen.getByRole("button", { name: /温度/ });
        fireEvent.click(tempBtn);
        expect(tempBtn).toHaveClass("ba-btn--primary");
    });
});
