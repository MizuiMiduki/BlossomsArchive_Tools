import { render, screen } from "@solidjs/testing-library";
import { describe, it, expect } from "vitest";
import AudioDeviceTest from "../pages/AudioDeviceTest";

describe("AudioDeviceTest Page", () => {
    it("初期描画で見出し・左右テストプリセット・マイクテストボタンが表示されること", () => {
        render(() => <AudioDeviceTest />);
        expect(screen.getByRole("heading", { level: 1 })).toBeInTheDocument();
        expect(screen.getByRole("group", { name: "スピーカーテストプリセット" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "左 (L) テスト" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "右 (R) テスト" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "レベル確認開始" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "テスト録音開始" })).toBeInTheDocument();
    });
});
