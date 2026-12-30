export type InvoiceDocType = "invoice" | "estimate" | "receipt";

export interface InvoiceLineItem {
    id: string;
    name: string;
    qty: number;
    unitPrice: number;
    taxRate: 10 | 8 | 0;
}

export interface InvoiceTotals {
    subtotal: number;
    tax10Base: number;
    tax10Amount: number;
    tax8Base: number;
    tax8Amount: number;
    totalTax: number;
    grandTotal: number;
}

export function clampNonNegativeInt(val: number, max = 100000000): number {
    if (!Number.isFinite(val) || val < 0) return 0;
    return Math.min(max, Math.round(val));
}

export function calculateInvoiceTotals(items: readonly InvoiceLineItem[]): InvoiceTotals {
    let subtotal = 0;
    let tax10Base = 0;
    let tax8Base = 0;

    for (const item of items) {
        const qty = clampNonNegativeInt(item.qty, 100000);
        const price = clampNonNegativeInt(item.unitPrice, 100000000);
        const line = qty * price;
        subtotal += line;
        if (item.taxRate === 10) tax10Base += line;
        else if (item.taxRate === 8) tax8Base += line;
    }

    const tax10Amount = Math.floor(tax10Base * 0.1);
    const tax8Amount = Math.floor(tax8Base * 0.08);
    const totalTax = tax10Amount + tax8Amount;

    return {
        subtotal,
        tax10Base,
        tax10Amount,
        tax8Base,
        tax8Amount,
        totalTax,
        grandTotal: subtotal + totalTax,
    };
}

export function getDocTitleLabel(docType: InvoiceDocType): string {
    if (docType === "estimate") return "御見積書";
    if (docType === "receipt") return "領収書";
    return "御請求書";
}
