import { describe, it, expect } from "vitest";
import { render, screen, fireEvent } from "@solidjs/testing-library";
import TimeCalculator from "../pages/TimeCalculator";

describe("TimeCalculator Page", () => {
    it("初期描画で見出し・プリセット・結果時刻が表示されること", () => {
        render(() => <TimeCalculator />);
        expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("時間計算・〇〇分後／時間後");
        expect(screen.getByTestId("time-result")).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "+30分" })).toBeInTheDocument();
    });

    it("時刻指定モードと+2時間プリセット・前（引く）切替で結果が更新されること", () => {
        render(() => <TimeCalculator />);
        fireEvent.click(screen.getByRole("button", { name: "時刻を指定する" }));
        const timeInput = screen.getByLabelText("指定時刻:") as HTMLInputElement;
        fireEvent.input(timeInput, { target: { value: "10:15" } });
        fireEvent.click(screen.getByRole("button", { name: "+2時間" }));
        expect(screen.getByTestId("time-result")).toHaveTextContent("12:15");

        fireEvent.click(screen.getByRole("button", { name: "前（引く）" }));
        expect(screen.getByTestId("time-result")).toHaveTextContent("08:15");
    });
});
