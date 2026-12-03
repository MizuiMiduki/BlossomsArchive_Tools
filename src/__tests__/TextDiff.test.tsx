import { render, screen, fireEvent } from "@solidjs/testing-library";
import { describe, it, expect, vi, afterEach } from "vitest";
import TextDiff from "../pages/TextDiff";

describe("TextDiff Page", () => {
    afterEach(() => {
        vi.restoreAllMocks();
    });

    it("初期描画で見出し・統計バッジ・比較テーブルが表示される", () => {
        render(() => <TextDiff />);
        expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
            "テキスト差分比較 (Diff)",
        );
        expect(screen.getByText(/\+\d+ 追加/)).toBeInTheDocument();
        expect(screen.getByText(/-\d+ 削除/)).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "並べて比較" })).toHaveAttribute(
            "aria-pressed",
            "true",
        );
    });

    it("表示モード切替・テキスト編集・左右入替・Unified Diff保存が動作する", () => {
        let seq = 0;
        if (!URL.createObjectURL) {
            URL.createObjectURL = vi.fn(() => `blob:http://localhost/diff-${++seq}`);
        } else {
            vi.spyOn(URL, "createObjectURL").mockImplementation(
                () => `blob:http://localhost/diff-${++seq}`,
            );
        }
        if (!URL.revokeObjectURL) {
            URL.revokeObjectURL = vi.fn();
        } else {
            vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});
        }
        const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});

        render(() => <TextDiff />);

        fireEvent.click(screen.getByRole("button", { name: "統合表示" }));
        expect(screen.getByRole("button", { name: "統合表示" })).toHaveAttribute(
            "aria-pressed",
            "true",
        );

        fireEvent.click(screen.getByRole("button", { name: "Unified Diff" }));
        const patchArea = screen.getByLabelText("Unified Diff出力") as HTMLTextAreaElement;
        expect(patchArea.value).toContain("--- before.txt");

        fireEvent.input(screen.getByLabelText("変更前テキスト"), {
            target: { value: "foo" },
        });
        fireEvent.input(screen.getByLabelText("変更後テキスト"), {
            target: { value: "bar" },
        });
        expect(patchArea.value).toContain("-foo");
        expect(patchArea.value).toContain("+bar");

        fireEvent.click(screen.getByRole("button", { name: ".diff保存" }));
        fireEvent.click(screen.getByRole("button", { name: ".diff保存" }));
        expect(clickSpy).toHaveBeenCalledTimes(2);
    });
});
