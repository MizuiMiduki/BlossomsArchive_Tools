import { describe, it, expect } from "vitest";
import {
    calculateSplitSettlement,
    encodeSplitStateToFragment,
    decodeSplitStateFromFragment,
    formatSettlementSummaryText,
    sanitizeAmount,
} from "../utils/splitBill";

describe("splitBill utilities", () => {
    it("sanitizes amounts safely", () => {
        expect(sanitizeAmount(Number.NaN)).toBe(0);
        expect(sanitizeAmount(-500)).toBe(0);
        expect(sanitizeAmount(1234.6)).toBe(1235);
    });

    it("calculates minimum-transfer settlements accurately including subset participants and remainders", () => {
        const members = [
            { id: "a", name: "Alice" },
            { id: "b", name: "Bob" },
            { id: "c", name: "Carol" },
        ];
        const expenses = [
            { id: "e1", title: "Hotel", amount: 10000, payerId: "a", participantIds: ["a", "b", "c"] },
            { id: "e2", title: "Taxi", amount: 2000, payerId: "b", participantIds: ["b", "c"] },
        ];

        const result = calculateSplitSettlement(members, expenses);
        expect(result.totalAmount).toBe(12000);

        const sumNet = result.balances.reduce((acc, b) => acc + b.net, 0);
        expect(sumNet).toBe(0);

        // Alice paid 10000, owes 3334 -> net +6666
        // Bob paid 2000, owes 3333 + 1000 = 4333 -> net -2333
        // Carol paid 0, owes 3333 + 1000 = 4333 -> net -4333
        expect(result.transfers).toHaveLength(2);
        const totalTransferred = result.transfers.reduce((acc, t) => acc + t.amount, 0);
        expect(totalTransferred).toBe(6666);
    });

    it("encodes and decodes state to/from URL fragment roundtrip and rejects malformed inputs", async () => {
        const state = {
            eventTitle: "北海道旅行",
            members: [
                { id: "m-1", name: "太郎" },
                { id: "m-2", name: "花子" },
            ],
            expenses: [
                { id: "e-1", title: "レンタカー", amount: 15000, payerId: "m-1", participantIds: ["m-1", "m-2"] },
            ],
        };

        const encoded = await encodeSplitStateToFragment(state);
        expect(encoded.length).toBeGreaterThan(5);

        const decoded = await decodeSplitStateFromFragment(`#d=${encoded}`);
        expect(decoded).not.toBeNull();
        expect(decoded?.eventTitle).toBe("北海道旅行");
        expect(decoded?.members.map((m) => m.name)).toEqual(["太郎", "花子"]);
        expect(decoded?.expenses[0].amount).toBe(15000);

        expect(await decodeSplitStateFromFragment("#d=invalid_token")).toBeNull();
        expect(await decodeSplitStateFromFragment("")).toBeNull();
    });

    it("formats readable settlement summary text", () => {
        const res = calculateSplitSettlement(
            [
                { id: "a", name: "A" },
                { id: "b", name: "B" },
            ],
            [{ id: "e1", title: "Dinner", amount: 4000, payerId: "a", participantIds: ["a", "b"] }],
        );
        const text = formatSettlementSummaryText("飲み会", res, "https://example.com/#d=abc");
        expect(text).toContain("【飲み会】");
        expect(text).toContain("B → A: 2,000円");
        expect(text).toContain("https://example.com/#d=abc");
    });
});
