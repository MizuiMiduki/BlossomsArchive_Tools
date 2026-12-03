import { render, screen, fireEvent, waitFor } from "@solidjs/testing-library";
import { describe, it, expect, beforeEach } from "vitest";
import SplitBill from "../pages/SplitBill";
import { encodeSplitStateToFragment } from "../utils/splitBill";

describe("SplitBill Page", () => {
    beforeEach(() => {
        window.location.hash = "";
    });

    it("初期描画ではイベント名・メンバー・明細が空（0円）で、LINE共有リンクが表示される", () => {
        render(() => <SplitBill />);
        expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
            "割り勘・イベント精算ツール",
        );
        const titleInput = screen.getByLabelText("イベント・旅行名") as HTMLInputElement;
        expect(titleInput.value).toBe("");
        expect(titleInput.placeholder).toBe("例: 温泉旅行 精算");
        expect(screen.getByText("参加メンバー（0名）")).toBeInTheDocument();
        expect(screen.getByText("合計 0円")).toBeInTheDocument();

        const lineLink = screen.getByRole("link", { name: "LINEで共有する" });
        expect(lineLink).toHaveAttribute("rel", "noopener noreferrer");
        expect(lineLink.getAttribute("href")).toContain("https://line.me/R/share");
    });

    it("メンバー追加と立て替え明細追加で精算結果が更新される", () => {
        render(() => <SplitBill />);

        const newMemberInput = screen.getByLabelText("新しいメンバー名");
        fireEvent.input(newMemberInput, { target: { value: "Aさん" } });
        fireEvent.click(screen.getByRole("button", { name: "メンバー追加" }));
        fireEvent.input(newMemberInput, { target: { value: "Bさん" } });
        fireEvent.click(screen.getByRole("button", { name: "メンバー追加" }));
        expect(screen.getByText("参加メンバー（2名）")).toBeInTheDocument();

        fireEvent.input(screen.getByLabelText("立て替え項目名"), {
            target: { value: "高速代" },
        });
        fireEvent.input(screen.getByLabelText("立て替え金額"), {
            target: { value: "4000" },
        });
        fireEvent.click(screen.getByRole("button", { name: "+ 立て替えを追加" }));

        expect(screen.getByText("合計 4,000円")).toBeInTheDocument();
        expect(screen.getByText("Bさん → Aさん")).toBeInTheDocument();
        expect(screen.getByText("2,000円")).toBeInTheDocument();

        const member1Input = screen.getByLabelText("メンバー名 1") as HTMLInputElement;
        member1Input.focus();
        fireEvent.input(member1Input, { target: { value: "ア" } });
        fireEvent.input(member1Input, { target: { value: "アリス" } });
        expect(screen.getByLabelText("メンバー名 1")).toBe(member1Input);
        expect(document.activeElement).toBe(member1Input);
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
