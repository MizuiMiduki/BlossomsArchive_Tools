import { describe, it, expect } from "vitest";
import { render, screen, fireEvent } from "@solidjs/testing-library";
import PointCalculator from "../pages/PointCalculator";

describe("PointCalculator Page", () => {
    it("初期描画で見出しと比較結果が表示されること", () => {
        render(() => <PointCalculator />);
        expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
            "ポイント還元 vs 現金値引き 比較計算機",
        );
        expect(screen.getByTestId("point-winner")).toHaveTextContent("ポイント還元が ¥200 お得");
    });

    it("空欄入力と上限ボタンで安全に再計算されること", () => {
        render(() => <PointCalculator />);
        fireEvent.click(screen.getByRole("button", { name: "1,000pt" }));
        expect(screen.getByTestId("point-winner")).toHaveTextContent("現金値引きが ¥800 お得");

        const priceInput = screen.getByLabelText("商品価格 (円)") as HTMLInputElement;
        fireEvent.input(priceInput, { target: { value: "" } });
        expect(priceInput.value).toBe("");
        expect(screen.getByTestId("point-eff")).toHaveTextContent("¥0");
    });
});
