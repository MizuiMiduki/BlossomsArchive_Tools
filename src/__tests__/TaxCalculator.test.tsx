import { describe, it, expect, vi, afterEach } from "vitest";
import { render, fireEvent, screen } from "@solidjs/testing-library";
import TaxCalculator from "../pages/TaxCalculator";
import { calculateTax, calculateBatchTax } from "../utils/taxCalculator";

describe("taxCalculator utils", () => {
    it("calculates tax exclusive/inclusive with rounding modes", () => {
        expect(calculateTax(1000, 10, "exclude-to-include", "floor")).toEqual({
            inputAmount: 1000,
            amountExcludingTax: 1000,
            taxAmount: 100,
            amountIncludingTax: 1100,
        });
        expect(calculateTax(100, 8, "exclude-to-include", "floor").amountIncludingTax).toBe(108);
        expect(calculateTax(1100, 10, "include-to-exclude", "floor").amountExcludingTax).toBe(1000);
    });

    it("calculates mixed 8% and 10% batch totals", () => {
        const res = calculateBatchTax(
            [
                { id: 1, label: "A", amount: 1000, rate: 10 },
                { id: 2, label: "B", amount: 500, rate: 8 },
            ],
            "exclude-to-include",
            "floor",
        );
        expect(res.tax10).toBe(100);
        expect(res.tax8).toBe(40);
        expect(res.totalTax).toBe(140);
        expect(res.totalIncludingTax).toBe(1640);
    });
});

describe("TaxCalculator page", () => {
    afterEach(() => {
        vi.restoreAllMocks();
    });

    it("初期描画・税率切替・複数行混在計算・結果コピーが動作すること", async () => {
        const writeText = vi.fn().mockResolvedValue(undefined);
        Object.assign(navigator, { clipboard: { writeText } });

        render(() => <TaxCalculator />);
        expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("消費税");
        expect(screen.getByText("1,100 円")).toBeInTheDocument();

        await fireEvent.click(screen.getByRole("button", { name: "8% (軽減)" }));
        expect(screen.getByText("1,080 円")).toBeInTheDocument();

        await fireEvent.click(screen.getByRole("button", { name: "複数行・混在計算" }));
        expect(screen.getByText("1,640 円")).toBeInTheDocument();

        await fireEvent.click(screen.getByRole("button", { name: "+ 品目を追加" }));
        await fireEvent.click(screen.getByRole("button", { name: "結果をコピー" }));
        expect(writeText).toHaveBeenCalledTimes(1);
    });
});
