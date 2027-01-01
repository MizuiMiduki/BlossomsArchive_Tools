import { describe, it, expect } from "vitest";
import { render, screen, fireEvent } from "@solidjs/testing-library";
import SleepCalculator from "../pages/SleepCalculator";

describe("SleepCalculator Page", () => {
    it("初期描画で見出しと推奨就寝時刻が表示されること", () => {
        render(() => <SleepCalculator />);
        expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
            "睡眠時間・起床時刻シミュレーター",
        );
        expect(screen.getByTestId("sleep-cycle-6")).toHaveTextContent("21:45");
        expect(screen.getByTestId("sleep-cycle-5")).toHaveTextContent("23:15");
    });

    it("モード切替と空欄入眠時間で正しく再計算されること", () => {
        render(() => <SleepCalculator />);
        fireEvent.click(screen.getByRole("button", { name: "寝る時間から計算" }));
        fireEvent.click(screen.getByRole("button", { name: "23:00" }));
        const latencyInput = screen.getByLabelText("寝つくまでの時間 (分)") as HTMLInputElement;
        fireEvent.input(latencyInput, { target: { value: "" } });
        expect(latencyInput.value).toBe("");
        // 23:00 + 0 + 7h30m = 06:30
        expect(screen.getByTestId("sleep-cycle-5")).toHaveTextContent("06:30");
    });
});
