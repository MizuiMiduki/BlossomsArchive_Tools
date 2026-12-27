import { describe, it, expect, vi, afterEach } from "vitest";
import { render, fireEvent, screen } from "@solidjs/testing-library";
import SalaryCalculator from "../pages/SalaryCalculator";
import {
    calculateSalaryTakeHome,
    clampAnnualMan,
    clampBonusMonths,
} from "../utils/salaryCalculator";

describe("salaryCalculator utils", () => {
    it("clamps annual income and bonus months safely", () => {
        expect(clampAnnualMan(50)).toBe(100);
        expect(clampAnnualMan(9999)).toBe(3000);
        expect(clampAnnualMan(Number.NaN)).toBe(400);

        expect(clampBonusMonths(-1)).toBe(0);
        expect(clampBonusMonths(12)).toBe(8);
        expect(clampBonusMonths(Number.NaN)).toBe(2);
    });

    it("calculates consistent take-home estimates with and without nursing insurance", () => {
        const under40 = calculateSalaryTakeHome({
            annualIncomeMan: 500,
            isOver40: false,
            bonusMonths: 2,
        });
        expect(under40.annualGross).toBe(5_000_000);
        expect(under40.nursingInsurance).toBe(0);
        expect(under40.annualTakeHome).toBe(under40.annualGross - under40.totalDeduction);
        expect(under40.takeHomeRatePct).toBeGreaterThan(70);
        expect(under40.takeHomeRatePct).toBeLessThan(85);

        const over40 = calculateSalaryTakeHome({
            annualIncomeMan: 500,
            isOver40: true,
            bonusMonths: 2,
        });
        expect(over40.nursingInsurance).toBeGreaterThan(0);
        expect(over40.annualTakeHome).toBeLessThan(under40.annualTakeHome);
    });
});

describe("SalaryCalculator page", () => {
    afterEach(() => {
        vi.restoreAllMocks();
    });

    it("初期描画で見出し・プリセット・手取り概算内訳が表示されること", () => {
        render(() => <SalaryCalculator />);
        expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
            "年収・月収 手取り計算シミュレーター",
        );
        expect(screen.getByText("年間手取り目安")).toBeInTheDocument();
        expect(screen.getByText("健康保険料")).toBeInTheDocument();
        expect(screen.getByText("住民税 (概算)")).toBeInTheDocument();
    });

    it("プリセット・年齢区分・賞与切替・結果コピーが動作すること", async () => {
        const writeText = vi.fn().mockResolvedValue(undefined);
        Object.assign(navigator, { clipboard: { writeText } });

        render(() => <SalaryCalculator />);
        await fireEvent.click(screen.getByRole("button", { name: "600万" }));
        await fireEvent.click(screen.getByRole("button", { name: "40〜64歳" }));
        await fireEvent.click(screen.getByRole("button", { name: "4ヶ月" }));
        await fireEvent.click(screen.getByRole("button", { name: "結果をコピー" }));

        expect(writeText).toHaveBeenCalledTimes(1);
        const text = writeText.mock.calls[0][0] as string;
        expect(text).toContain("6,000,000 円");
        expect(text).toContain("手取り年収（概算）:");
    });
});
