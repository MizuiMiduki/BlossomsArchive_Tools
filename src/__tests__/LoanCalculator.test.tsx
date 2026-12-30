import { describe, it, expect } from "vitest";
import { render, screen, fireEvent } from "@solidjs/testing-library";
import LoanCalculator from "../pages/LoanCalculator";

describe("LoanCalculator Page", () => {
    it("初期描画で見出し・月額結果・返済方式ボタンが表示されること", () => {
        render(() => <LoanCalculator />);
        expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("ローン返済・金利シミュレーター");
        expect(screen.getByTestId("loan-monthly")).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "元利均等" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "元金均等" })).toBeInTheDocument();
    });

    it("プリセットや元金均等への切り替えで数値が更新されること", () => {
        render(() => <LoanCalculator />);
        const initialText = screen.getByTestId("loan-total").textContent;
        fireEvent.click(screen.getByRole("button", { name: "5000万円" }));
        expect(screen.getByTestId("loan-total").textContent).not.toBe(initialText);

        fireEvent.click(screen.getByRole("button", { name: "元金均等" }));
        expect(screen.getByText(/最終回月額:/)).toBeInTheDocument();
        expect(screen.getByText(/元金 \d+%/)).toBeInTheDocument();
    });
});
