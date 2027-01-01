import { describe, it, expect } from "vitest";
import { render, screen, fireEvent } from "@solidjs/testing-library";
import CompCompleteCalculator from "../pages/CompCompleteCalculator";

describe("CompCompleteCalculator Page", () => {
    it("初期描画で見出しと期待値が表示されること", () => {
        render(() => <CompCompleteCalculator />);
        expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
            "ランダムグッズ コンプ期待値計算機",
        );
        expect(screen.getByTestId("comp-expected")).toHaveTextContent("約 29.3 個");
    });

    it("2個入りプリセットと空欄入力で正しく更新されること", () => {
        render(() => <CompCompleteCalculator />);
        fireEvent.click(screen.getByRole("button", { name: "2個入り" }));
        expect(screen.getByTestId("comp-expected")).not.toHaveTextContent("約 29.3 個");

        const typesInput = screen.getByLabelText("全種類数 (種)") as HTMLInputElement;
        fireEvent.input(typesInput, { target: { value: "" } });
        expect(typesInput.value).toBe("");
        expect(screen.getByTestId("comp-expected")).toHaveTextContent("約 1.0 個");
    });
});
