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

    it("出力ファイル形式・チャンネルモードをワンタップで切り替えられること", () => {
        render(() => <VideoToAudio />);
        const formatGroup = screen.getByRole("group", { name: "出力ファイル形式" });
        expect(formatGroup).toBeInTheDocument();

        const mp3Btn = screen.getByRole("button", { name: "MP3" });
        const wavBtn = screen.getByRole("button", { name: "WAV" });
        const m4aBtn = screen.getByRole("button", { name: "M4A" });
        const aiffBtn = screen.getByRole("button", { name: "AIFF" });
        expect(mp3Btn).toHaveClass("ba-btn--primary");

        fireEvent.click(wavBtn);
        expect(wavBtn).toHaveClass("ba-btn--primary");
        expect(mp3Btn).not.toHaveClass("ba-btn--primary");

        fireEvent.click(m4aBtn);
        expect(m4aBtn).toHaveClass("ba-btn--primary");

        fireEvent.click(aiffBtn);
        expect(aiffBtn).toHaveClass("ba-btn--primary");

        const monoBtn = screen.getByRole("button", { name: /モノラル/ });
        fireEvent.click(monoBtn);
        expect(monoBtn).toHaveClass("ba-btn--primary");

        expect(screen.getByLabelText("開始秒")).toBeInTheDocument();
        expect(screen.getByLabelText("終了秒")).toBeInTheDocument();
        fireEvent.click(screen.getByRole("button", { name: "全範囲に戻す" }));
    });
});
