import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, fireEvent } from "@solidjs/testing-library";
import ResumeBuilder from "../pages/ResumeBuilder";
import { RESUME_STORAGE_KEY } from "../utils/resumeBuilder";

describe("ResumeBuilder page", () => {
    beforeEach(() => {
        localStorage.removeItem(RESUME_STORAGE_KEY);
    });

    it("renders JIS resume heading, preview sheet, and updates fields dynamically", () => {
        const { getByRole, getByLabelText, getByText } = render(() => <ResumeBuilder />);

        expect(getByRole("heading", { level: 1 })).toHaveTextContent("履歴書作成ツール");
        const nameInput = getByLabelText("氏名") as HTMLInputElement;
        fireEvent.input(nameInput, { target: { value: "佐藤 花子" } });
        expect(getByText("佐藤 花子")).toBeInTheDocument();

        const b5Btn = getByRole("button", { name: "B5サイズ" });
        fireEvent.click(b5Btn);
        expect(getByRole("button", { name: /PDF保存 \/ 印刷（B5）/ })).toBeInTheDocument();

        const printMock = vi.spyOn(window, "print").mockImplementation(() => {});
        fireEvent.click(getByRole("button", { name: /PDF保存 \/ 印刷/ }));
        expect(printMock).toHaveBeenCalledTimes(1);
        printMock.mockRestore();
    });

    it("adds education rows and clears draft data", () => {
        const { getAllByRole, getByLabelText, getByRole, queryByLabelText } = render(() => (
            <ResumeBuilder />
        ));

        const addBtns = getAllByRole("button", { name: "＋ 行を追加" });
        fireEvent.click(addBtns[0]);
        expect(getByLabelText("学歴2の内容")).toBeInTheDocument();

        fireEvent.click(getByRole("button", { name: "全消去" }));
        expect(queryByLabelText("学歴2の内容")).toBeNull();
    });
});
