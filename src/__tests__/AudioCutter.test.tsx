import { describe, it, expect } from "vitest";
import { render, screen, fireEvent } from "@solidjs/testing-library";
import AudioCutter from "../pages/AudioCutter";

describe("AudioCutter Page", () => {
    it("初期描画で見出しと開始・終了入力欄が表示されること", () => {
        render(() => <AudioCutter />);
        expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
            "音声カット・トリミング（MP3/WAV切り出し）",
        );
        expect(screen.getByLabelText("開始時間 (秒)")).toBeInTheDocument();
        expect(screen.getByLabelText("終了時間 (秒)")).toBeInTheDocument();
    });

    it("空欄入力を行ってもクラッシュしないこと", () => {
        render(() => <AudioCutter />);
        const startInput = screen.getByLabelText("開始時間 (秒)") as HTMLInputElement;
        fireEvent.input(startInput, { target: { value: "" } });
        expect(startInput.value).toBe("");
    });
});
