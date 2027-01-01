import { describe, it, expect } from "vitest";
import { render, screen, fireEvent } from "@solidjs/testing-library";
import GachaProbability from "../pages/GachaProbability";

describe("GachaProbability Page", () => {
    it("初期描画で見出しと1% 100連確率が表示されること", () => {
        render(() => <GachaProbability />);
        expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
            "ガチャ・抽選確率シミュレーター",
        );
        expect(screen.getByTestId("gacha-hit")).toHaveTextContent("63.40%");
    });

    it("プリセット切替と空欄入力で安全に再計算されること", () => {
        render(() => <GachaProbability />);
        fireEvent.click(screen.getByRole("button", { name: "3%" }));
        expect(screen.getByTestId("gacha-hit")).toHaveTextContent("95.24%");

        const drawsInput = screen.getByLabelText("引く回数 (回)") as HTMLInputElement;
        fireEvent.input(drawsInput, { target: { value: "" } });
        expect(drawsInput.value).toBe("");
        expect(screen.getByTestId("gacha-hit")).toHaveTextContent("0.00%");
    });
});
