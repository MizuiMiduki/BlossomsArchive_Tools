import { render, screen, fireEvent } from "@solidjs/testing-library";
import { describe, it, expect } from "vitest";
import PriceCompare from "../pages/PriceCompare";

describe("PriceCompare Page", () => {
    it("初期描画で見出し・比較カード・一番お得バッジ・クイック計算が表示される", () => {
        render(() => <PriceCompare />);
        expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
            "割引・ポイント・単価比較計算機",
        );
        expect(screen.getByText("一番お得")).toBeInTheDocument();
        expect(screen.getAllByText(/1gあたり/)).toHaveLength(2);
    });

    it("比較商品の追加とクイック割引率ボタンの操作ができる", () => {
        render(() => <PriceCompare />);

        fireEvent.click(screen.getByRole("button", { name: "+ 比較商品を追加" }));
        expect(screen.getByLabelText("商品名 3")).toBeInTheDocument();

        fireEvent.click(screen.getByRole("button", { name: "50% OFF" }));
        expect((screen.getByLabelText("クイック割引率") as HTMLInputElement).value).toBe("50");
    });
});
