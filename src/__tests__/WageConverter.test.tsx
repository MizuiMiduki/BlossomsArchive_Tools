import { describe, it, expect, vi, afterEach } from "vitest";
import { render, fireEvent, screen } from "@solidjs/testing-library";
import WageConverter from "../pages/WageConverter";
import { convertWages } from "../utils/wageConverter";

describe("wageConverter utils", () => {
    it("converts hourly to daily, monthly, and annual consistently", () => {
        const res = convertWages({
            baseUnit: "hourly",
            amount: 1500,
            hoursPerDay: 8,
            daysPerWeek: 5,
            bonusMonths: 0,
        });
        expect(res.daily).toBe(12000);
        expect(res.weekly).toBe(60000);
        expect(res.annual).toBe(3_120_000);
        expect(res.monthly).toBe(260_000);
    });
});

describe("WageConverter page", () => {
    afterEach(() => {
        vi.restoreAllMocks();
    });

    it("単位切替・賞与設定・結果コピーが動作すること", async () => {
        const writeText = vi.fn().mockResolvedValue(undefined);
        Object.assign(navigator, { clipboard: { writeText } });

        render(() => <WageConverter />);
        expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("時給・日給・月給・年収");
        expect(screen.getByText("260,000 円")).toBeInTheDocument();

        await fireEvent.click(screen.getByRole("button", { name: "年収" }));
        await fireEvent.click(screen.getByRole("button", { name: "2ヶ月" }));
        await fireEvent.click(screen.getByRole("button", { name: "結果をコピー" }));

        expect(writeText).toHaveBeenCalledTimes(1);
        expect(writeText.mock.calls[0][0]).toContain("年収換算: 4,500,000 円");
    });
});
