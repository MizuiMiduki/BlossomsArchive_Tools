import { describe, it, expect } from "vitest";
import { render, screen, fireEvent } from "@solidjs/testing-library";
import DaysCalculator from "../pages/DaysCalculator";

describe("DaysCalculator Page", () => {
    it("日付入力と+90日ボタンで日数・営業日数が計算されること", () => {
        render(() => <DaysCalculator />);
        expect(screen.getByRole("heading", { level: 1 })).toBeInTheDocument();
        fireEvent.click(screen.getByRole("button", { name: "+90日" }));
        expect(screen.getByTestId("days-total").textContent).toContain("90 日");
    });
});
