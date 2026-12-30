import { describe, it, expect } from "vitest";
import { render, screen, fireEvent } from "@solidjs/testing-library";
import SqlFormatter from "../pages/SqlFormatter";

describe("SqlFormatter Page", () => {
    it("初期描画で見出し・整形結果・コピーボタンが表示されること", () => {
        render(() => <SqlFormatter />);
        expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("SQL整形・フォーマットツール");
        expect(screen.getByTestId("sql-output")).toHaveTextContent("SELECT u.id");
        expect(screen.getByRole("button", { name: "整形SQLをコピー" })).toBeInTheDocument();
    });

    it("1行圧縮モードに切り替えできること", () => {
        render(() => <SqlFormatter />);
        fireEvent.click(screen.getByRole("button", { name: "1行圧縮 (Minify)" }));
        expect(screen.getByTestId("sql-output").textContent).not.toContain("\n");
    });
});
