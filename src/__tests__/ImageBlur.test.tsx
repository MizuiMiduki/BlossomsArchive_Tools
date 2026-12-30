import { describe, it, expect } from "vitest";
import { render, screen, fireEvent } from "@solidjs/testing-library";
import ImageBlur from "../pages/ImageBlur";

describe("ImageBlur Page", () => {
    it("初期描画で見出し・加工種類ボタン・保存ボタンが表示されること", () => {
        render(() => <ImageBlur />);
        expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("写真モザイク・ぼかし加工");
        expect(screen.getByRole("button", { name: "モザイク" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "ぼかし" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "黒塗り" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: /加工済み画像を保存/ })).toBeDisabled();
    });

    it("黒塗り選択時は強さスライダーが非表示になり、ぼかし選択時は表示されること", () => {
        render(() => <ImageBlur />);
        expect(screen.getByLabelText(/強さ/)).toBeInTheDocument();
        fireEvent.click(screen.getByRole("button", { name: "黒塗り" }));
        expect(screen.queryByLabelText(/強さ/)).not.toBeInTheDocument();
        fireEvent.click(screen.getByRole("button", { name: "ぼかし" }));
        expect(screen.getByLabelText(/強さ/)).toBeInTheDocument();
    });
});
