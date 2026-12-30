import { describe, it, expect } from "vitest";
import { render, screen, fireEvent } from "@solidjs/testing-library";
import TextListTools from "../pages/TextListTools";

describe("TextListTools Page", () => {
    it("初期描画で見出し・重複除去済み出力・並び替えボタンが表示されること", () => {
        render(() => <TextListTools />);
        expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("テキスト行操作");
        expect(screen.getByTestId("list-line-count")).toHaveTextContent("7行 → 4行");
        expect(screen.getByRole("button", { name: "昇順 (A→Z)" })).toBeInTheDocument();
    });

    it("連番付与オプションで結果に行番号が付くこと", () => {
        render(() => <TextListTools />);
        const cb = screen.getByLabelText("先頭に連番（1. 2. 3.）を付ける") as HTMLInputElement;
        expect(cb.style.width).toBe("24px");
        expect(cb.style.height).toBe("24px");
        fireEvent.click(cb);
        const out = screen.getByTestId("list-output") as HTMLTextAreaElement;
        expect(out.value).toContain("1. りんご");
    });
});
