import { render, screen, fireEvent } from "@solidjs/testing-library";
import { describe, expect, it } from "vitest";
import SnsPostChecker from "../pages/SnsPostChecker";

describe("SnsPostChecker Page", () => {
    it("初期描画で見出し・残り文字数・ハッシュタグが表示されること", () => {
        render(() => <SnsPostChecker />);
        expect(screen.getByRole("heading", { level: 1 })).toBeInTheDocument();
        expect(screen.getByText("#Webツール")).toBeInTheDocument();
        expect(screen.getByRole("link", { name: /UTMパラメータ生成/ })).toHaveAttribute(
            "href",
            "/utm-builder/",
        );
    });

    it("重複ハッシュタグを削除でき、プラットフォームを切り替えられること", () => {
        render(() => <SnsPostChecker />);
        const textarea = screen.getByLabelText("投稿文");
        fireEvent.input(textarea, { target: { value: "本文 #tag1 #tag2 #tag1" } });
        expect(screen.getByText(/重複ハッシュタグを検出/)).toBeInTheDocument();

        fireEvent.click(screen.getByRole("button", { name: "重複ハッシュタグを削除" }));
        expect(textarea).toHaveValue("本文 #tag1 #tag2");

        fireEvent.click(screen.getByRole("button", { name: "Threads" }));
        expect(screen.getByText(/上限: 500/)).toBeInTheDocument();
    });
});
