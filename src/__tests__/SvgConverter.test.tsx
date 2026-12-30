import { describe, it, expect } from "vitest";
import { render, screen, fireEvent } from "@solidjs/testing-library";
import SvgConverter from "../pages/SvgConverter";

describe("SvgConverter Page", () => {
    it("初期描画で見出し・倍率ボタン・保存ボタンが表示されること", () => {
        render(() => <SvgConverter />);
        expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("SVG → PNG / WebP 高解像度変換");
        expect(screen.getByRole("button", { name: "2x" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "4x" })).toBeInTheDocument();
        expect(screen.getByText(/480 × 480 px/)).toBeInTheDocument();
    });

    it("倍率とフォーマット変更で出力サイズ表示と保存ボタンラベルが更新されること", () => {
        render(() => <SvgConverter />);
        fireEvent.click(screen.getByRole("button", { name: "4x" }));
        expect(screen.getByText(/960 × 960 px/)).toBeInTheDocument();
        fireEvent.click(screen.getByRole("button", { name: "WEBP" }));
        expect(screen.getByRole("button", { name: /WEBP として保存/ })).toBeInTheDocument();
    });
});
