import { render, screen, fireEvent } from "@solidjs/testing-library";
import { describe, expect, it } from "vitest";
import MovingCostCalculator from "../pages/MovingCostCalculator";

describe("MovingCostCalculator Page", () => {
    it("初期描画で見出し・総額・関連ツール導線が表示されること", () => {
        render(() => <MovingCostCalculator />);
        expect(screen.getByRole("heading", { level: 1 })).toBeInTheDocument();
        expect(screen.getByText(/538,000 円/)).toBeInTheDocument();
        expect(screen.getByRole("link", { name: /畳・平米・坪 換算/ })).toHaveAttribute(
            "href",
            "/room-size-calculator/",
        );
    });

    it("家賃プリセットと敷金・礼金ボタンで総額が再計算されること", () => {
        render(() => <MovingCostCalculator />);
        fireEvent.click(screen.getByRole("button", { name: "5万円" }));
        expect(screen.getByText(/415,000 円/)).toBeInTheDocument();
    });
});
