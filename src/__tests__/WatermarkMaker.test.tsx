import { describe, it, expect } from "vitest";
import { render, screen, fireEvent } from "@solidjs/testing-library";
import WatermarkMaker from "../pages/WatermarkMaker";

describe("WatermarkMaker Page", () => {
    it("初期描画で見出し・透かし文字プリセット・配置ボタンが表示されること", () => {
        render(() => <WatermarkMaker />);
        expect(screen.getByRole("heading", { level: 1 })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "SAMPLE" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "全面タイル" })).toBeInTheDocument();
    });

    it("プリセットをクリックすると透かし文字入力欄が更新されること", () => {
        render(() => <WatermarkMaker />);
        fireEvent.click(screen.getByRole("button", { name: "CONFIDENTIAL" }));
        const input = screen.getByLabelText("透かし文字") as HTMLInputElement;
        expect(input.value).toBe("CONFIDENTIAL");
    });
});
