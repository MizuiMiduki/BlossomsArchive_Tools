import { render, fireEvent, screen } from "@solidjs/testing-library";
import { describe, it, expect, vi, beforeEach } from "vitest";
import PasswordGenerator from "../pages/PasswordGenerator";

describe("PasswordGenerator", () => {
    beforeEach(() => {
        vi.restoreAllMocks();
        localStorage.clear();
        // clipboard mock
        Object.assign(navigator, {
            clipboard: {
                writeText: vi.fn().mockResolvedValue(undefined),
            },
        });
    });

    it("初期状態で設定項目が表示されていること", () => {
        render(() => <PasswordGenerator />);
        expect(screen.getByText("パスワード生成ツール")).toBeInTheDocument();
        expect(screen.getByText("パスワードを自動生成")).toBeInTheDocument();
        expect(screen.getByText("小文字 (a-z)")).toBeInTheDocument();
        expect(screen.getByText("大文字 (A-Z)")).toBeInTheDocument();
        expect(screen.getByText("数字 (0-9)")).toBeInTheDocument();
        expect(screen.getByText("記号 (!@#$)")).toBeInTheDocument();
    });

    it("「パスワードを自動生成」をクリックすると指定個数のパスワードが生成されること", async () => {
        render(() => <PasswordGenerator />);

        const generateBtn = screen.getByRole("button", { name: "パスワードを自動生成" });
        fireEvent.click(generateBtn);

        // デフォルトは5件
        const copyBtns = await screen.findAllByRole("button", { name: "コピー" });
        expect(copyBtns.length).toBe(5);
        expect(screen.getByText(/生成結果 \(5件\)/)).toBeInTheDocument();
    });

    it("すべての文字種チェックを外した場合はエラーメッセージが表示されること", async () => {
        render(() => <PasswordGenerator />);

        // 全チェックボックスをオフにする
        const checkboxes = screen.getAllByRole("checkbox") as HTMLInputElement[];
        checkboxes.forEach((cb) => {
            if (cb.checked) fireEvent.click(cb);
        });

        const generateBtn = screen.getByRole("button", { name: "パスワードを自動生成" });
        fireEvent.click(generateBtn);

        const warningInput = screen.getByDisplayValue("文字種を選択してください");
        expect(warningInput).toBeInTheDocument();
    });

    it("個別コピーボタンをクリックするとクリップボードにコピーされること", async () => {
        render(() => <PasswordGenerator />);

        fireEvent.click(screen.getByRole("button", { name: "パスワードを自動生成" }));

        const copyBtns = await screen.findAllByRole("button", { name: "コピー" });
        fireEvent.click(copyBtns[0]);

        expect(navigator.clipboard.writeText).toHaveBeenCalled();
    });

    it("文字数の上下限クランプ（4〜100）・生成個数変更・一括コピーが正常に機能すること", async () => {
        const { container } = render(() => <PasswordGenerator />);

        const lenInput = screen.getByLabelText("パスワードの文字数（桁数）") as HTMLInputElement;
        fireEvent.input(lenInput, { target: { value: "1" } });
        expect(lenInput.value).toBe("4");

        fireEvent.input(lenInput, { target: { value: "999" } });
        expect(lenInput.value).toBe("100");

        fireEvent.input(lenInput, { target: { value: "NaN" } });
        expect(container.textContent).not.toContain("NaN");

        fireEvent.input(lenInput, { target: { value: "24" } });

        const countSelect = screen.getByLabelText("生成する個数") as HTMLSelectElement;
        fireEvent.change(countSelect, { target: { value: "10" } });

        fireEvent.click(screen.getByRole("button", { name: "パスワードを自動生成" }));

        const copyBtns = await screen.findAllByRole("button", { name: "コピー" });
        expect(copyBtns.length).toBe(10);

        const bulkCopyBtn = screen.getByRole("button", { name: /すべてコピー/ });
        fireEvent.click(bulkCopyBtn);
        expect(navigator.clipboard.writeText).toHaveBeenCalled();
    });

    it("紛らわしい文字を除外オプションが有効なとき 0/O/1/l/I/| を含まないこと", async () => {
        render(() => <PasswordGenerator />);
        const excludeCheckbox = screen.getByLabelText(/紛らわしい文字を除外/);
        fireEvent.click(excludeCheckbox);

        const lenInput = screen.getByLabelText("パスワードの文字数（桁数）") as HTMLInputElement;
        fireEvent.input(lenInput, { target: { value: "60" } });

        fireEvent.click(screen.getByRole("button", { name: "パスワードを自動生成" }));
        const outputs = await screen.findAllByLabelText(/生成されたパスワード/);
        for (const el of outputs) {
            expect((el as HTMLInputElement).value).not.toMatch(/[O0Il1|]/);
        }
    });

    it("文字数ワンタッププリセット（24文字等）で桁数が切り替わること", () => {
        render(() => <PasswordGenerator />);
        fireEvent.click(screen.getByRole("button", { name: "24文字" }));
        expect((screen.getByLabelText("パスワードの文字数（桁数）") as HTMLInputElement).value).toBe("24");
    });
});
