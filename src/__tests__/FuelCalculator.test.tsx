import { describe, it, expect } from "vitest";
import { render, screen, fireEvent } from "@solidjs/testing-library";
import FuelCalculator from "../pages/FuelCalculator";

describe("FuelCalculator Page", () => {
    it("初期描画で見出しとガソリン代が表示されること", () => {
        render(() => <FuelCalculator />);
        expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
            "ガソリン代・燃費・ドライブ費用計算機",
        );
        expect(screen.getByTestId("fuel-cost")).toHaveTextContent("¥1,400");
        expect(screen.getByTestId("fuel-per-person")).toHaveTextContent("¥700");
    });

    it("空欄入力とプリセット押下で安全に再計算されること", () => {
        render(() => <FuelCalculator />);
        const distInput = screen.getByLabelText("走行距離 (km)") as HTMLInputElement;
        fireEvent.input(distInput, { target: { value: "" } });
        expect(distInput.value).toBe("");
        expect(screen.getByTestId("fuel-cost")).toHaveTextContent("¥0");

        fireEvent.click(screen.getByRole("button", { name: "300km" }));
        expect(screen.getByTestId("fuel-cost")).toHaveTextContent("¥3,500");
    });
});
