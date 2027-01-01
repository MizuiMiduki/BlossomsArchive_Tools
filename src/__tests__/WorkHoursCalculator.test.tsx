import { describe, it, expect } from "vitest";
import { render, screen, fireEvent } from "@solidjs/testing-library";
import WorkHoursCalculator from "../pages/WorkHoursCalculator";

describe("WorkHoursCalculator Page", () => {
    it("初期描画で見出し・実働時間・プリセットが表示されること", () => {
        render(() => <WorkHoursCalculator />);
        expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("経過時間・勤務時間計算機");
        expect(screen.getByTestId("wh-net")).toHaveTextContent("8時間0分");
        expect(screen.getByTestId("wh-decimal")).toHaveTextContent("8.00 時間");
    });

    it("休憩変更と空欄入力で実働時間が正しく更新されること", () => {
        render(() => <WorkHoursCalculator />);
        fireEvent.click(screen.getByRole("button", { name: "0分" }));
        expect(screen.getByTestId("wh-net")).toHaveTextContent("9時間0分");

        const breakInput = screen.getByLabelText("休憩時間 (分)") as HTMLInputElement;
        fireEvent.input(breakInput, { target: { value: "" } });
        expect(breakInput.value).toBe("");
        expect(screen.getByTestId("wh-net")).toHaveTextContent("9時間0分");
    });
});
