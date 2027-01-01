import { describe, it, expect } from "vitest";
import { render, screen, fireEvent } from "@solidjs/testing-library";
import SplitBillCalculator from "../pages/SplitBillCalculator";

describe("SplitBillCalculator Page", () => {
    it("初期描画で見出しと1人あたり金額が表示されること", () => {
        render(() => <SplitBillCalculator />);
        expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
            "割り勘・傾斜配分 精算計算機",
        );
        expect(screen.getByTestId("split-normal")).toHaveTextContent("¥4,800");
        expect(screen.getByTestId("split-high")).toHaveTextContent("¥6,300");
    });

    it("空欄入力と端数単位切替で安全に再計算されること", () => {
        render(() => <SplitBillCalculator />);
        const totalInput = screen.getByLabelText("合計金額 (円)") as HTMLInputElement;
        fireEvent.input(totalInput, { target: { value: "" } });
        expect(totalInput.value).toBe("");
        expect(screen.getByTestId("split-normal")).toHaveTextContent("¥0");

        fireEvent.input(totalInput, { target: { value: "10000" } });
        fireEvent.click(screen.getByRole("button", { name: "500円" }));
        expect(screen.getByTestId("split-collected")).toHaveTextContent("回収合計:");
    });
});
