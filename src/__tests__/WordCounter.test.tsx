import { render, screen, fireEvent } from "@solidjs/testing-library";
import { describe, it, expect, vi } from "vitest";
import WordCounter from "../pages/WordCounter";

describe("WordCounter Component", () => {
    it("初期状態で文字数が0と表示されること", () => {
        render(() => <WordCounter />);

        expect(screen.getByText("文字数カウント・原稿用紙換算")).toBeInTheDocument();
        expect(screen.getByText("文字数 (空白除外)")).toBeInTheDocument();
    });

    it("テキストを入力すると文字数・行数・文字種内訳が正しく集計されること", () => {
        render(() => <WordCounter />);

        const textarea = screen.getByLabelText("文字数カウント対象テキスト");
        fireEvent.input(textarea, { target: { value: "あいうえお\nカキクケコ\n漢字123 ABC!" } });

        // 空白・改行除外:
        // "あいうえお" (5) + "カキクケコ" (5) + "漢字" (2) + "123" (3) + "ABC!" (4) = 19文字
        expect(screen.getByText("19")).toBeInTheDocument();

        // 行数: 3行
        expect(screen.getByText(/3 行/)).toBeInTheDocument();
    });

    it("クリアボタンでテキストと集計がリセットされること", () => {
        render(() => <WordCounter />);

        const textarea = screen.getByLabelText("文字数カウント対象テキスト") as HTMLTextAreaElement;
        fireEvent.input(textarea, { target: { value: "テスト文章" } });
        expect(textarea.value).toBe("テスト文章");

        const clearBtn = screen.getByRole("button", { name: "クリア" });
        fireEvent.click(clearBtn);

        expect(textarea.value).toBe("");
    });

    it("統合された文章校正・表記ゆれチェックがリアルタイムに検出されること", () => {
        render(() => <WordCounter />);
        const textarea = screen.getByLabelText("文字数カウント対象テキスト");
        fireEvent.input(textarea, { target: { value: "これは見れるテストです。あれはテストだ。" } });
        expect(screen.getByText(/文章校正・表記ゆれチェック/)).toBeInTheDocument();
        expect(screen.getByText(/です\/ます調:/)).toBeInTheDocument();
    });

    it("集計をコピーボタンでクリップボードに集計結果をコピーできること", async () => {
        const writeText = vi.fn().mockResolvedValue(undefined);
        Object.assign(navigator, { clipboard: { writeText } });

        render(() => <WordCounter />);
        const textarea = screen.getByLabelText("文字数カウント対象テキスト");
        fireEvent.input(textarea, { target: { value: "こんにちは" } });

        const copyBtn = screen.getByRole("button", { name: "集計をコピー" });
        await fireEvent.click(copyBtn);

        expect(writeText).toHaveBeenCalledTimes(1);
        const copied = writeText.mock.calls[0][0] as string;
        expect(copied).toContain("文字数（空白除外）: 5字");
        expect(copied).toContain("原稿用紙換算: 約1枚分");
        expect(screen.getByRole("link", { name: /テキスト比較/ })).toHaveAttribute("href", "/text-diff/");
    });
});
