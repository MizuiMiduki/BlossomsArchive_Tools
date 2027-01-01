import { describe, it, expect } from "vitest";
import { render, screen, fireEvent } from "@solidjs/testing-library";
import RoomSizeCalculator from "../pages/RoomSizeCalculator";

describe("RoomSizeCalculator Page", () => {
    it("初期描画で見出しと換算結果が表示されること", () => {
        render(() => <RoomSizeCalculator />);
        expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
            "畳・平米(㎡)・坪 換算＆間取り計算機",
        );
        expect(screen.getByTestId("room-sqm")).toHaveTextContent("12.96 ㎡");
    });

    it("空欄入力と単位切替で安全に再計算されること", () => {
        render(() => <RoomSizeCalculator />);
        fireEvent.click(screen.getByRole("button", { name: "㎡ (平米)" }));
        expect(screen.getByTestId("room-sqm")).toHaveTextContent("8.00 ㎡");

        const areaInput = screen.getByLabelText("部屋の広さ") as HTMLInputElement;
        fireEvent.input(areaInput, { target: { value: "" } });
        expect(areaInput.value).toBe("");
        expect(screen.getByTestId("room-sqm")).toHaveTextContent("0.00 ㎡");
    });
});
