import { describe, it, expect } from "vitest";
import { render, screen, fireEvent } from "@solidjs/testing-library";
import DividendCalculator from "../pages/DividendCalculator";

describe("DividendCalculator Page", () => {
    it("初期描画で見出しと必要投資元本が表示されること", () => {
        render(() => <DividendCalculator />);
        expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
            "配当金・目標利回り 必要資金シミュレーター",
        );
        expect(screen.getByTestId("div-primary")).toHaveTextContent("¥15,000,000");
    });

    it("モード切替と空欄入力が安全に動作すること", () => {
        render(() => <DividendCalculator />);
        fireEvent.click(screen.getByRole("button", { name: "投資元本から配当試算" }));
        expect(screen.getByTestId("div-annual")).toHaveTextContent("¥400,000");

        const input = screen.getByLabelText("投資元本 (円)") as HTMLInputElement;
        fireEvent.input(input, { target: { value: "" } });
        expect(input.value).toBe("");
        expect(screen.getByTestId("div-primary")).toHaveTextContent("¥0");
    });
});
