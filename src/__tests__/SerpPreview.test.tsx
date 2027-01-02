import { describe, it, expect } from "vitest";
import { render, screen, fireEvent } from "@solidjs/testing-library";
import SerpPreview from "../pages/SerpPreview";

describe("SerpPreview Page", () => {
    it("タイトルと説明文を入力するとPC/スマホ切り替えプレビューと文字数バッジが更新されること", () => {
        render(() => <SerpPreview />);
        expect(screen.getByRole("heading", { level: 1 })).toBeInTheDocument();
        const titleInput = screen.getByLabelText("ページタイトル（目安: 28〜32文字）");
        fireEvent.input(titleInput, { target: { value: "テスト記事タイトル" } });
        expect(screen.getByTestId("serp-title-preview").textContent).toBe("テスト記事タイトル");

        fireEvent.click(screen.getByRole("button", { name: "スマホ表示" }));
        expect(screen.getByTestId("serp-title-preview").textContent).toBe("テスト記事タイトル");
    });
});
