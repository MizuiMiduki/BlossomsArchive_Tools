import { describe, it, expect } from "vitest";
import { render, screen } from "@solidjs/testing-library";
import ColorPicker from "../pages/ColorPicker";

describe("ColorPicker Page", () => {
    it("初期描画で見出し・HEX表示・画像選択ボタンが表示されること", () => {
        render(() => <ColorPicker />);
        expect(screen.getByRole("heading", { level: 1 })).toBeInTheDocument();
        expect(screen.getByTestId("picked-hex").textContent).toBe("#4338CA");
        expect(screen.getByRole("button", { name: "別の画像を選ぶ" })).toBeInTheDocument();
    });
});
