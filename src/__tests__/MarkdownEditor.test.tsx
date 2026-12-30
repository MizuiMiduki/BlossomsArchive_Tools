import { describe, it, expect } from "vitest";
import { render, screen, fireEvent } from "@solidjs/testing-library";
import MarkdownEditor from "../pages/MarkdownEditor";

describe("MarkdownEditor Page", () => {
    it("初期描画で見出し・プレビュー・HTMLコピーボタンが表示されること", () => {
        render(() => <MarkdownEditor />);
        expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Markdown プレビュー＆HTML/PDF変換");
        expect(screen.getByTestId("md-preview")).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "HTMLをコピー" })).toBeInTheDocument();
    });

    it("Markdown入力の変更がリアルタイムにプレビューへ反映されること", () => {
        render(() => <MarkdownEditor />);
        const textarea = screen.getByLabelText("Markdown 入力") as HTMLTextAreaElement;
        fireEvent.input(textarea, { target: { value: "# カスタム見出しテスト" } });
        expect(screen.getByTestId("md-preview")).toHaveTextContent("カスタム見出しテスト");
    });
});
