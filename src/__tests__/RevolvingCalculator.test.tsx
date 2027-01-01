import { describe, it, expect } from "vitest";
import { render, screen, fireEvent } from "@solidjs/testing-library";
import RevolvingCalculator from "../pages/RevolvingCalculator";

describe("RevolvingCalculator Page", () => {
    it("初期描画で見出し・完済期間・利息が表示されること", () => {
        render(() => <RevolvingCalculator />);
        expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
            "リボ払い・分割払い 利息シミュレーター",
        );
        expect(screen.getByTestId("rev-months")).toHaveTextContent("ヶ月");
        expect(screen.getByTestId("rev-interest")).toHaveTextContent("支払利息合計");
    });

    it("元金定額への切替と空欄入力でクラッシュせず再計算されること", () => {
        render(() => <RevolvingCalculator />);
        fireEvent.click(screen.getByRole("button", { name: "元金定額（元金＋利息）" }));
        expect(screen.getByTestId("rev-months")).toHaveTextContent("30ヶ月");

        const balInput = screen.getByLabelText("利用残高 (円)") as HTMLInputElement;
        fireEvent.input(balInput, { target: { value: "" } });
        expect(balInput.value).toBe("");
        expect(screen.getByTestId("rev-months")).toHaveTextContent("0ヶ月");
    });
});
