import { render, screen, fireEvent } from "@solidjs/testing-library";
import { describe, it, expect, vi, afterEach } from "vitest";
import TableConverter from "../pages/TableConverter";

describe("TableConverter Page", () => {
    afterEach(() => {
        vi.restoreAllMocks();
    });

    it("初期描画で見出し・フォーマット選択・サンプルプレビューが表示される", () => {
        render(() => <TableConverter />);
        expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
            "CSV・JSON・Markdown表変換",
        );
        expect(screen.getByText("テーブルプレビュー（4列 × 3行）")).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "コピー" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "ファイル保存" })).toBeInTheDocument();
    });

    it("フォーマット切り替え・入替・不正JSONエラー表示が動作する", () => {
        render(() => <TableConverter />);

        const toSelect = screen.getByLabelText("変換先フォーマット") as HTMLSelectElement;
        fireEvent.change(toSelect, { target: { value: "json" } });
        const outArea = screen.getByLabelText("変換結果テキスト") as HTMLTextAreaElement;
        expect(outArea.value).toContain('"名前": "みずき"');

        fireEvent.click(screen.getByRole("button", { name: "入出力を入替" }));
        expect((screen.getByLabelText("変換元フォーマット") as HTMLSelectElement).value).toBe("json");

        fireEvent.input(screen.getByLabelText("変換元テキスト入力"), {
            target: { value: "{invalid json" },
        });
        expect(screen.getByRole("alert")).toBeInTheDocument();
    });

    it("ファイル保存ボタンが2回目以降も動作する", () => {
        let seq = 0;
        if (!URL.createObjectURL) {
            URL.createObjectURL = vi.fn(() => `blob:http://localhost/tbl-${++seq}`);
        } else {
            vi.spyOn(URL, "createObjectURL").mockImplementation(
                () => `blob:http://localhost/tbl-${++seq}`,
            );
        }
        if (!URL.revokeObjectURL) {
            URL.revokeObjectURL = vi.fn();
        } else {
            vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});
        }
        const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});

        render(() => <TableConverter />);
        const saveBtn = screen.getByRole("button", { name: "ファイル保存" });
        fireEvent.click(saveBtn);
        fireEvent.click(saveBtn);
        expect(clickSpy).toHaveBeenCalledTimes(2);
    });
});
