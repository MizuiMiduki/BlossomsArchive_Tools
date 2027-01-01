import { render, screen, fireEvent } from "@solidjs/testing-library";
import { describe, it, expect } from "vitest";
import FontPreview from "../pages/FontPreview";
import { formatCustomFontFamily, sanitizeFontFamilyInput } from "../utils/fontPreview";

describe("FontPreview Page", () => {
    it("初期描画で見出し・フォント比較一覧・サンプル文章ボタンが表示されること", () => {
        render(() => <FontPreview />);
        expect(screen.getByRole("heading", { level: 1 })).toBeInTheDocument();
        expect(screen.getByLabelText("フォント比較一覧")).toBeInTheDocument();
        expect(screen.getByText(/游ゴシック体/)).toBeInTheDocument();
    });

    it("サンプル文章と太さボタンを切り替えられること", () => {
        render(() => <FontPreview />);
        fireEvent.click(screen.getByRole("button", { name: "見出し・バナー" }));
        expect(screen.getByLabelText("比較するテキスト")).toHaveValue("完全無料・登録不要のWebツール集");

        const w900 = screen.getByRole("button", { name: "900" });
        fireEvent.click(w900);
        expect(w900).toHaveClass("ba-btn--primary");

        expect(screen.getByRole("link", { name: /コントラストチェッカー/ })).toHaveAttribute(
            "href",
            "/contrast-checker/",
        );
    });

    it("任意のフォント名を追加・削除でき、危険文字がサニタイズされること", () => {
        expect(sanitizeFontFamilyInput("Noto Sans JP; <script>")).toBe("Noto Sans JP script");
        expect(formatCustomFontFamily("Noto Sans JP")).toBe('"Noto Sans JP"');
        expect(formatCustomFontFamily("Roboto")).toBe("Roboto");

        render(() => <FontPreview />);
        const input = screen.getByLabelText("任意のフォント名");
        fireEvent.input(input, { target: { value: "BIZ UDPGothic" } });
        fireEvent.click(screen.getByRole("button", { name: "追加" }));

        expect(screen.getByText("BIZ UDPGothic")).toBeInTheDocument();
        expect(screen.getByText("指定フォント")).toBeInTheDocument();

        fireEvent.click(screen.getByRole("button", { name: "BIZ UDPGothic を一覧から削除" }));
        expect(screen.queryByText("BIZ UDPGothic")).not.toBeInTheDocument();
    });
});
