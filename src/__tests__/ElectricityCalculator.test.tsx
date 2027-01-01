import { describe, it, expect } from "vitest";
import { render, screen, fireEvent } from "@solidjs/testing-library";
import ElectricityCalculator from "../pages/ElectricityCalculator";

describe("ElectricityCalculator Page", () => {
    it("初期描画で見出しと月間電気代が表示されること", () => {
        render(() => <ElectricityCalculator />);
        expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
            "電気代・消費電力コスト計算機",
        );
        expect(screen.getByTestId("elec-month")).toHaveTextContent("¥3,720");
    });

    it("プリセット選択と空欄入力で安全に再計算されること", () => {
        render(() => <ElectricityCalculator />);
        fireEvent.click(screen.getByRole("button", { name: "電気ストーブ (1200W)" }));
        fireEvent.click(screen.getByRole("button", { name: "1時間" }));
        // 1.2kW * 1h * 31 * 30 = 1116
        expect(screen.getByTestId("elec-month")).toHaveTextContent("¥1,116");

        const wattsInput = screen.getByLabelText("消費電力 (W)") as HTMLInputElement;
        fireEvent.input(wattsInput, { target: { value: "" } });
        expect(wattsInput.value).toBe("");
        expect(screen.getByTestId("elec-month")).toHaveTextContent("¥0");
    });
});
