import { render, screen, fireEvent } from "@solidjs/testing-library";
import { describe, it, expect } from "vitest";
import ContrastChecker from "../pages/ContrastChecker";

describe("ContrastChecker Page", () => {
    it("初期描画で見出し・コントラスト比・関連ツール・FAQが表示されること", () => {
        render(() => <ContrastChecker />);
        expect(screen.getByRole("heading", { level: 1 })).toBeInTheDocument();
        expect(screen.getByText(/17\.85 : 1/)).toBeInTheDocument();
        expect(screen.getByLabelText("関連ツール")).toBeInTheDocument();
        expect(screen.getByLabelText("よくある質問")).toBeInTheDocument();
    });

    it("低コントラスト配色を選択してAA自動補正すると合格になること", () => {
        render(() => <ContrastChecker />);
        fireEvent.click(screen.getByRole("button", { name: "低コントラスト例" }));
        expect(screen.getAllByText("不合格").length).toBeGreaterThan(0);

        fireEvent.click(screen.getByRole("button", { name: /AA基準 \(4\.5:1\)/ }));
        expect(screen.getAllByText("合格").length).toBeGreaterThanOrEqual(2);
    });
});
