import { render, screen, fireEvent, waitFor } from "@solidjs/testing-library";
import { describe, it, expect, beforeEach } from "vitest";
import SplitBill from "../pages/SplitBill";
import { encodeSplitStateToFragment } from "../utils/splitBill";

describe("SplitBill Page", () => {
    beforeEach(() => {
        window.location.hash = "";
    });

    it("初期描画で見出し・メンバー・立て替え明細・精算結果・LINE共有リンクが表示される", () => {
        render(() => <SplitBill />);
        expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
            "割り勘・イベント精算ツール",
        );
        expect(screen.getByText("合計 33,000円")).toBeInTheDocument();
        expect(screen.getByText("Bさん → Aさん")).toBeInTheDocument();
        expect(screen.getByText("Cさん → Aさん")).toBeInTheDocument();

        const lineLink = screen.getByRole("link", { name: "LINEで共有する" });
        expect(lineLink).toHaveAttribute("rel", "noopener noreferrer");
        expect(lineLink.getAttribute("href")).toContain("https://line.me/R/share");
    });

    it("メンバー追加と立て替え明細追加で精算結果が更新される", () => {
        render(() => <SplitBill />);

        const newMemberInput = screen.getByLabelText("新しいメンバー名");
        fireEvent.input(newMemberInput, { target: { value: "Dさん" } });
        fireEvent.click(screen.getByRole("button", { name: "メンバー追加" }));
        expect(screen.getByText("参加メンバー（4名）")).toBeInTheDocument();

        fireEvent.input(screen.getByLabelText("立て替え項目名"), {
            target: { value: "高速代" },
        });
        fireEvent.input(screen.getByLabelText("立て替え金額"), {
            target: { value: "4000" },
        });
        fireEvent.click(screen.getByRole("button", { name: "+ 立て替えを追加" }));

        expect(screen.getByText("合計 37,000円")).toBeInTheDocument();
    });

    it("URLフラグメント(#d=...)から精算データを自動復元できる", async () => {
        const token = await encodeSplitStateToFragment({
            eventTitle: "BBQ精算",
            members: [
                { id: "m-1", name: "田中" },
                { id: "m-2", name: "佐藤" },
            ],
            expenses: [
                {
                    id: "e-1",
                    title: "食材費",
                    amount: 6000,
                    payerId: "m-1",
                    participantIds: ["m-1", "m-2"],
                },
            ],
        });
        window.location.hash = `#d=${token}`;

        render(() => <SplitBill />);
        await waitFor(() => {
            expect(screen.getByText("合計 6,000円")).toBeInTheDocument();
        });
        expect(screen.getByText("佐藤 → 田中")).toBeInTheDocument();
        expect(screen.getByText("3,000円")).toBeInTheDocument();
    });
});
