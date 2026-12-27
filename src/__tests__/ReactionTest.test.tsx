import { describe, it, expect } from "vitest";
import { render, fireEvent, screen } from "@solidjs/testing-library";
import ReactionTest from "../pages/ReactionTest";
import {
    computeReactionStats,
    getReactionRating,
    computeCps,
} from "../utils/reactionTest";

describe("reactionTest utils", () => {
    it("computes reaction stats and rating labels", () => {
        expect(computeReactionStats([]).averageMs).toBeNull();
        expect(computeReactionStats([200, 250, 300])).toEqual({
            count: 3,
            averageMs: 250,
            bestMs: 200,
        });
        expect(getReactionRating(170)).toBe("プロ級");
        expect(getReactionRating(220)).toBe("とても速い");
    });

    it("computes CPS safely", () => {
        expect(computeCps(25, 5)).toBe(5);
        expect(computeCps(0, 5)).toBe(0);
        expect(computeCps(10, 0)).toBe(0);
    });
});

describe("ReactionTest page", () => {
    it("反応速度タブとCPSタブの切替・フライング警告・期間変更が動作すること", async () => {
        render(() => <ReactionTest />);
        expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("反応速度");
        expect(screen.getByText("クリックしてスタート")).toBeInTheDocument();

        await fireEvent.click(screen.getByRole("button", { name: /クリックしてスタート/ }));
        expect(screen.getByText("待ってください...")).toBeInTheDocument();

        await fireEvent.click(screen.getByRole("button", { name: /待ってください/ }));
        expect(screen.getByText("フライング！")).toBeInTheDocument();

        await fireEvent.click(screen.getByRole("button", { name: "クリック連打 (CPS)" }));
        await fireEvent.click(screen.getByRole("button", { name: "10秒" }));
        expect(screen.getByText("クリックして 10秒計測スタート")).toBeInTheDocument();
    });
});
