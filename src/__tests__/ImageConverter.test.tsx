import { describe, it, expect } from "vitest";
import { render, screen, fireEvent } from "@solidjs/testing-library";
import ImageConverter from "../pages/ImageConverter";

describe("ImageConverter Page", () => {
    it("初期描画で見出し・フォーマットボタン・保存ボタンが表示されること", () => {
        render(() => <ImageConverter />);
        expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("画像フォーマット一括変換");
        expect(screen.getByRole("button", { name: "PNG" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "JPEG" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "WebP" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "変換して保存" })).toBeDisabled();
    });

    it("出力フォーマット切替で画質スライダーやJPEG背景色設定が表示されること", () => {
        render(() => <ImageConverter />);
        fireEvent.click(screen.getByRole("button", { name: "JPEG" }));
        expect(screen.getByLabelText(/画質/)).toBeInTheDocument();
        expect(screen.getByLabelText("JPEG変換時の背景色:")).toBeInTheDocument();
    });
});
