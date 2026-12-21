import { render, screen, fireEvent } from "@solidjs/testing-library";
import { describe, it, expect } from "vitest";
import VideoToAudio from "../pages/VideoToAudio";

describe("VideoToAudio Page", () => {
    it("初期描画で見出し・動画ドロップエリア・抽出設定が表示されること", () => {
        render(() => <VideoToAudio />);
        expect(screen.getByRole("heading", { level: 1 })).toBeInTheDocument();
        expect(screen.getByLabelText("抽出結果とダウンロード")).toBeInTheDocument();
        expect(screen.getByLabelText("動画ドロップエリア")).toBeInTheDocument();
    });

    it("チャンネルモードやノーマライズをワンタップで切り替えられること", () => {
        render(() => <VideoToAudio />);
        const monoBtn = screen.getByRole("button", { name: /モノラル/ });
        fireEvent.click(monoBtn);
        expect(monoBtn).toHaveClass("ba-btn--primary");
    });
});
