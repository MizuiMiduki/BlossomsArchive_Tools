import { describe, it, expect } from "vitest";
import { calculateInvoiceTotals, getDocTitleLabel } from "../utils/invoiceMaker";

describe("invoiceMaker utilities", () => {
    it("calculates mixed 10% and 8% tax totals accurately", () => {
        const totals = calculateInvoiceTotals([
            { id: "1", name: "Design", qty: 1, unitPrice: 10000, taxRate: 10 },
            { id: "2", name: "Food", qty: 2, unitPrice: 1000, taxRate: 8 },
            { id: "3", name: "Exempt", qty: 1, unitPrice: 500, taxRate: 0 },
        ]);
        expect(totals.subtotal).toBe(12500);
        expect(totals.tax10Amount).toBe(1000);
        expect(totals.tax8Amount).toBe(160);
        expect(totals.totalTax).toBe(1160);
        expect(totals.grandTotal).toBe(13660);
    });

    it("returns localized document titles", () => {
        expect(getDocTitleLabel("invoice")).toBe("御請求書");
        expect(getDocTitleLabel("estimate")).toBe("御見積書");
        expect(getDocTitleLabel("receipt")).toBe("領収書");
    });
});
