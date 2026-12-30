import { describe, it, expect } from "vitest";
import { render, screen, fireEvent } from "@solidjs/testing-library";
import BmiCalculator from "../pages/BmiCalculator";

describe("BmiCalculator Page", () => {
    it("初期描画で見出し・BMI値・適正体重が表示されること", () => {
        render(() => <BmiCalculator />);
        expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("BMI・適正体重・基礎代謝計算");
        expect(screen.getByTestId("bmi-value")).toHaveTextContent("21.5");
        expect(screen.getByTestId("bmi-category")).toHaveTextContent("普通体重");
    });

    it("身長プリセット選択で適正体重が再計算されること", () => {
        render(() => <BmiCalculator />);
        fireEvent.click(screen.getByRole("button", { name: "180cm" }));
        expect(screen.getByTestId("bmi-standard-weight")).toHaveTextContent("71.3 kg");
    });
});
