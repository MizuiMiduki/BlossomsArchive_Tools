import { describe, it, expect } from "vitest";
import { render, screen, fireEvent } from "@solidjs/testing-library";
import InvoiceMaker from "../pages/InvoiceMaker";

describe("InvoiceMaker Page", () => {
    it("初期描画で見出し・書類種別・合計金額が表示されること", () => {
        render(() => <InvoiceMaker />);
        expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("請求書・見積書・領収書 PDF作成");
        expect(screen.getByTestId("doc-heading")).toHaveTextContent("御請求書");
        expect(screen.getByTestId("invoice-grand-total")).toHaveTextContent("¥104,500");
    });

    it("見積書切替や行追加で表示が更新されること", () => {
        render(() => <InvoiceMaker />);
        fireEvent.click(screen.getByRole("button", { name: "見積書" }));
        expect(screen.getByTestId("doc-heading")).toHaveTextContent("御見積書");

        fireEvent.click(screen.getByRole("button", { name: "+ 行を追加" }));
        expect(screen.getByTestId("invoice-grand-total")).toHaveTextContent("¥115,500");
    });
});
