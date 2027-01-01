import { describe, it, expect } from "vitest";
import { render, screen, fireEvent } from "@solidjs/testing-library";
import ResignationCalculator from "../pages/ResignationCalculator";

describe("ResignationCalculator Page", () => {
    it("初期描画で見出しと最終出社日が表示されること", () => {
        render(() => <ResignationCalculator />);
        expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
            "退職日・有給消化カレンダー逆算ツール",
        );
        expect(screen.getByTestId("resign-last-work")).toHaveTextContent("2027-03-");
    });

    it("有給プリセットと空欄入力で安全に再計算されること", () => {
        render(() => <ResignationCalculator />);
        fireEvent.click(screen.getByRole("button", { name: "0日" }));
        expect(screen.getByTestId("resign-last-work")).toHaveTextContent("2027-03-31");

        const leaveInput = screen.getByLabelText("残っている有給休暇 (日)") as HTMLInputElement;
        fireEvent.input(leaveInput, { target: { value: "" } });
        expect(leaveInput.value).toBe("");
        expect(screen.getByTestId("resign-last-work")).toHaveTextContent("2027-03-31");
    });
});
