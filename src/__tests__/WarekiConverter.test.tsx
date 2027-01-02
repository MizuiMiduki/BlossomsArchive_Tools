import { render, screen, fireEvent } from "@solidjs/testing-library";
import { describe, expect, it } from "vitest";
import WarekiConverter from "../pages/WarekiConverter";

describe("WarekiConverter Page", () => {
    it("初期描画で見出し・和暦結果・学歴年表・関連ツール導線が表示されること", () => {
        render(() => <WarekiConverter />);
        expect(screen.getByRole("heading", { level: 1 })).toBeInTheDocument();
        expect(screen.getByText(/平成12年/)).toBeInTheDocument();
        expect(screen.getByRole("link", { name: /履歴書PDFメーカー/ })).toHaveAttribute(
            "href",
            "/resume-builder/",
        );
    });

    it("早生まれボタンと元号ボタンで計算結果が更新されること", () => {
        render(() => <WarekiConverter />);
        fireEvent.click(screen.getByRole("button", { name: /早生まれ/ }));
        expect(screen.getAllByText(/2018年（平成30年）/).length).toBeGreaterThanOrEqual(1);

        fireEvent.click(screen.getByRole("button", { name: "令和" }));
        expect(screen.getByText(/令和12年/)).toBeInTheDocument();
    });
});
