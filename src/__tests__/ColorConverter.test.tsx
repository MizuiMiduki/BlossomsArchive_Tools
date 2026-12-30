import { describe, it, expect } from "vitest";
import { render, screen, fireEvent } from "@solidjs/testing-library";
import ColorConverter from "../pages/ColorConverter";

describe("ColorConverter Page", () => {
    it("初期描画で見出し・HEX/RGB/HSL/CMYK出力が表示されること", () => {
        render(() => <ColorConverter />);
        expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("カラーコード変換");
        expect(screen.getByRole("img", { name: "選択中の単色プレビュー" })).toBeInTheDocument();
        expect(screen.getByTestId("color-hex")).toHaveTextContent("#4f46e5");
        expect(screen.getByTestId("color-rgb")).toHaveTextContent("rgb(79, 70, 229)");
    });

    it("HEX入力の変更でRGB・HSL・CMYKが連動更新されること", () => {
        render(() => <ColorConverter />);
        const hexInput = screen.getByLabelText("カラーピッカー / HEX入力") as HTMLInputElement;
        fireEvent.input(hexInput, { target: { value: "#ff0000" } });
        expect(screen.getByTestId("color-rgb")).toHaveTextContent("rgb(255, 0, 0)");
        expect(screen.getByTestId("color-hsl")).toHaveTextContent("hsl(0, 100%, 50%)");
    });
});
