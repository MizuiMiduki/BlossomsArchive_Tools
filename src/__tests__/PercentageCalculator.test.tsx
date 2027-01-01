import { describe, it, expect } from "vitest";
import { render, screen, fireEvent } from "@solidjs/testing-library";
import PercentageCalculator from "../pages/PercentageCalculator";

describe("PercentageCalculator Page", () => {
    it("初期描画で見出しと4種類の計算結果が表示されること", () => {
        render(() => <PercentageCalculator />);
        expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("パーセント・割合計算機");
        expect(screen.getByTestId("pct-res-1")).toHaveTextContent("12.5%");
        expect(screen.getByTestId("pct-res-2")).toHaveTextContent("1,500");
        expect(screen.getByTestId("pct-res-3")).toHaveTextContent("4,000");
        expect(screen.getByTestId("pct-res-4")).toHaveTextContent("+25%");
    });

    it("増減切替とプリセットで結果が更新されること", () => {
        render(() => <PercentageCalculator />);
        fireEvent.click(screen.getByRole("button", { name: "増 (+)" }));
        fireEvent.click(screen.getByRole("button", { name: "50%" }));
        expect(screen.getByTestId("pct-res-3")).toHaveTextContent("7,500");
    });
});
