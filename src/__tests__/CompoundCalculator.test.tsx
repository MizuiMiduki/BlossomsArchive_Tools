import { describe, it, expect } from "vitest";
import { render, fireEvent } from "@solidjs/testing-library";
import CompoundCalculator from "../pages/CompoundCalculator";

describe("CompoundCalculator page", () => {
    it("初期描画で複利計算結果・年次テーブル・計算モードタブが表示されること", () => {
        const { getByRole, getByText } = render(() => <CompoundCalculator />);

        expect(getByRole("heading", { level: 1 })).toHaveTextContent("複利");
        expect(getByRole("button", { name: "複利・積立計算" })).toBeInTheDocument();
        expect(getByRole("button", { name: "ローン返済計算" })).toBeInTheDocument();
        expect(getByText("最終評価額")).toBeInTheDocument();
        expect(getByText("20年目")).toBeInTheDocument();
    });

    it("ローン返済計算タブへ切り替えて毎月返済額が表示されること", async () => {
        const { getByRole, getByText } = render(() => <CompoundCalculator />);

        const loanTab = getByRole("button", { name: "ローン返済計算" });
        await fireEvent.click(loanTab);
        expect(loanTab.className).toContain("is-active");
        expect(getByText("毎月返済額")).toBeInTheDocument();
        expect(getByText("うち総利息")).toBeInTheDocument();
    });
});
