import { render, screen, fireEvent } from "@solidjs/testing-library";
import { describe, it, expect } from "vitest";
import RegexTester from "../pages/RegexTester";

describe("RegexTester Page", () => {
    it("初期描画で見出し・一致数バッジ・プリセット群が表示されること", () => {
        render(() => <RegexTester />);
        expect(screen.getByRole("heading", { level: 1 })).toBeInTheDocument();
        expect(screen.getByText(/2 件一致/)).toBeInTheDocument();
        expect(screen.getByRole("group", { name: "正規表現プリセット" })).toBeInTheDocument();
    });

    it("プリセット切り替えや不正パターン入力時のエラー表示が動作すること", () => {
        render(() => <RegexTester />);
        fireEvent.click(screen.getByRole("button", { name: "メールアドレス" }));
        expect(screen.getByText(/2 件一致/)).toBeInTheDocument();

        const patternInput = screen.getByLabelText("正規表現パターン");
        fireEvent.input(patternInput, { target: { value: "[invalid" } });
        expect(screen.getByRole("alert")).toBeInTheDocument();
    });
});
