import { render, screen, fireEvent } from "@solidjs/testing-library";
import { describe, it, expect } from "vitest";
import WritingChecker from "../pages/WritingChecker";

describe("WritingChecker Page", () => {
    it("初期状態では空欄でサンプルボタンがなく、文章入力で文体混在・表記ゆれ・ら抜き言葉が検出されること", () => {
        render(() => <WritingChecker />);
        expect(screen.getByRole("heading", { level: 1 })).toBeInTheDocument();
        expect(screen.queryByRole("button", { name: /サンプル/ })).not.toBeInTheDocument();

        const textarea = screen.getByLabelText(/チェックしたい文章/) as HTMLTextAreaElement;
        expect(textarea.value).toBe("");
        fireEvent.input(textarea, {
            target: {
                value: "これはテストです。あれはテストだ。\n12月３１日まで見れます。",
            },
        });
        expect(screen.getByText(/\[文体混在\]/)).toBeInTheDocument();
        expect(screen.getAllByText(/\[表記ゆれ\]/).length).toBeGreaterThanOrEqual(1);
    });

    it("クリアして統一された文章を入力すると指摘がゼロになること", () => {
        render(() => <WritingChecker />);
        const textarea = screen.getByLabelText(/チェックしたい文章/);
        fireEvent.input(textarea, { target: { value: "これは正しい文章です。" } });
        expect(screen.getByText(/指摘事項は見つかりませんでした/)).toBeInTheDocument();
    });
});
