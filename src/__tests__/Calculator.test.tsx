import { render, fireEvent, screen } from "@solidjs/testing-library";
import { describe, it, expect, beforeEach, vi } from "vitest";
import Calculator from "../pages/Calculator";

describe("Calculator", () => {
    beforeEach(() => {
        vi.restoreAllMocks();
    });

    it("初期状態でディスプレイに '0' が表示されていること", () => {
        render(() => <Calculator />);
        const display = screen.getByRole("textbox") as HTMLInputElement;
        expect(display.value).toBe("0");
    });

    it("数字ボタンをクリックするとディスプレイに入力されること", () => {
        render(() => <Calculator />);
        const display = screen.getByRole("textbox") as HTMLInputElement;

        const btn7 = screen.getByRole("button", { name: "7" });
        const btn8 = screen.getByRole("button", { name: "8" });
        fireEvent.click(btn7);
        fireEvent.click(btn8);

        expect(display.value).toBe("78");
    });

    it("四則演算（足し算）が正常に計算されること", () => {
        render(() => <Calculator />);
        const display = screen.getByRole("textbox") as HTMLInputElement;

        fireEvent.click(screen.getByRole("button", { name: "7" }));
        fireEvent.click(screen.getByRole("button", { name: "+" }));
        fireEvent.click(screen.getByRole("button", { name: "8" }));
        fireEvent.click(screen.getByRole("button", { name: "=" }));

        expect(display.value).toBe("15");
    });

    it("クリアボタンでディスプレイが '0' にリセットされること", () => {
        render(() => <Calculator />);
        const display = screen.getByRole("textbox") as HTMLInputElement;

        fireEvent.click(screen.getByRole("button", { name: "9" }));
        expect(display.value).toBe("9");

        fireEvent.click(screen.getByRole("button", { name: "クリア" }));
        expect(display.value).toBe("0");
    });

    it("Android純正電卓風の配置（1文字削除・括弧・パーセント）が動作すること", () => {
        render(() => <Calculator />);
        const display = screen.getByRole("textbox") as HTMLInputElement;

        // 1文字削除
        fireEvent.click(screen.getByRole("button", { name: "1" }));
        fireEvent.click(screen.getByRole("button", { name: "2" }));
        fireEvent.click(screen.getByRole("button", { name: "3" }));
        fireEvent.click(screen.getByRole("button", { name: "1文字削除" }));
        expect(display.value).toBe("12");

        // 括弧トグル: (12+8) = 20
        fireEvent.click(screen.getByRole("button", { name: "クリア" }));
        fireEvent.click(screen.getByRole("button", { name: "括弧" }));
        fireEvent.click(screen.getByRole("button", { name: "1" }));
        fireEvent.click(screen.getByRole("button", { name: "2" }));
        fireEvent.click(screen.getByRole("button", { name: "+" }));
        fireEvent.click(screen.getByRole("button", { name: "8" }));
        fireEvent.click(screen.getByRole("button", { name: "括弧" }));
        expect(display.value).toBe("(12+8)");
        fireEvent.click(screen.getByRole("button", { name: "=" }));
        expect(display.value).toBe("20");

        // パーセント: 20 -> 0.2
        fireEvent.click(screen.getByRole("button", { name: "%" }));
        expect(display.value).toBe("0.2");
    });

    it("キーボード操作（数字・演算子・Enter・Backspace・Escape）で計算できること", () => {
        render(() => <Calculator />);
        const display = screen.getByRole("textbox") as HTMLInputElement;

        fireEvent.keyDown(window, { key: "7" });
        fireEvent.keyDown(window, { key: "+" });
        fireEvent.keyDown(window, { key: "5" });
        fireEvent.keyDown(window, { key: "Enter" });
        expect(display.value).toBe("12");

        fireEvent.keyDown(window, { key: "Backspace" });
        expect(display.value).toBe("1");

        fireEvent.keyDown(window, { key: "Escape" });
        expect(display.value).toBe("0");
    });

    it("コピーボタンで計算結果をクリップボードにコピーできること", async () => {
        const writeText = vi.fn().mockResolvedValue(undefined);
        Object.assign(navigator, { clipboard: { writeText } });

        render(() => <Calculator />);
        fireEvent.click(screen.getByRole("button", { name: "6" }));
        fireEvent.click(screen.getByRole("button", { name: "×" }));
        fireEvent.click(screen.getByRole("button", { name: "7" }));
        fireEvent.click(screen.getByRole("button", { name: "=" }));
        await fireEvent.click(screen.getByRole("button", { name: "計算結果をコピー" }));

        expect(writeText).toHaveBeenCalledWith("42");
    });

    it("計算結果が履歴に追加され、履歴クリックで値を再読込できること", () => {
        render(() => <Calculator />);
        const display = screen.getByRole("textbox") as HTMLInputElement;

        fireEvent.click(screen.getByRole("button", { name: "4" }));
        fireEvent.click(screen.getByRole("button", { name: "×" }));
        fireEvent.click(screen.getByRole("button", { name: "5" }));
        fireEvent.click(screen.getByRole("button", { name: "=" }));

        expect(display.value).toBe("20");

        // 履歴リストの存在確認
        const historyItem = screen.getByText("4×5 = 20");
        expect(historyItem).toBeInTheDocument();

        // ディスプレイを一度クリア
        fireEvent.click(screen.getByRole("button", { name: "クリア" }));
        expect(display.value).toBe("0");

        // 履歴をクリックすると式が再読込される
        fireEvent.click(historyItem);
        expect(display.value).toBe("4×5");
    });

    it("引き算・割り算・小数計算の丸め誤差補正（0.1 + 0.2 = 0.3）が正しく計算されること", () => {
        render(() => <Calculator />);
        const display = screen.getByRole("textbox") as HTMLInputElement;

        // 0.1 + 0.2 = 0.3
        fireEvent.click(screen.getByRole("button", { name: "0" }));
        fireEvent.click(screen.getByRole("button", { name: "." }));
        fireEvent.click(screen.getByRole("button", { name: "1" }));
        fireEvent.click(screen.getByRole("button", { name: "+" }));
        fireEvent.click(screen.getByRole("button", { name: "0" }));
        fireEvent.click(screen.getByRole("button", { name: "." }));
        fireEvent.click(screen.getByRole("button", { name: "2" }));
        fireEvent.click(screen.getByRole("button", { name: "=" }));
        expect(display.value).toBe("0.3");

        // 引き算と割り算: (9 - 3) -> 6 ÷ 2 = 3
        fireEvent.click(screen.getByRole("button", { name: "クリア" }));
        fireEvent.click(screen.getByRole("button", { name: "9" }));
        fireEvent.click(screen.getByRole("button", { name: "-" }));
        fireEvent.click(screen.getByRole("button", { name: "3" }));
        fireEvent.click(screen.getByRole("button", { name: "=" }));
        expect(display.value).toBe("6");

        fireEvent.click(screen.getByRole("button", { name: "÷" }));
        fireEvent.click(screen.getByRole("button", { name: "2" }));
        fireEvent.click(screen.getByRole("button", { name: "=" }));
        expect(display.value).toBe("3");
    });

    it("ゼロ除算や不正な構文に対して Error を表示しクラッシュしないこと", () => {
        render(() => <Calculator />);
        const display = screen.getByRole("textbox") as HTMLInputElement;

        // 8 ÷ 0 = Error
        fireEvent.click(screen.getByRole("button", { name: "8" }));
        fireEvent.click(screen.getByRole("button", { name: "÷" }));
        fireEvent.click(screen.getByRole("button", { name: "0" }));
        fireEvent.click(screen.getByRole("button", { name: "=" }));
        expect(display.value).toBe("Error");

        // クリアして不正な連続演算子 5 × ÷ = Error
        fireEvent.click(screen.getByRole("button", { name: "クリア" }));
        fireEvent.click(screen.getByRole("button", { name: "5" }));
        fireEvent.click(screen.getByRole("button", { name: "×" }));
        fireEvent.click(screen.getByRole("button", { name: "÷" }));
        fireEvent.click(screen.getByRole("button", { name: "=" }));
        expect(display.value).toBe("Error");

        // Error 状態で直接数字を入力すると Error がクリアされて新しい数値から始まること
        fireEvent.click(screen.getByRole("button", { name: "3" }));
        expect(display.value).toBe("3");
    });

    it("関数電卓モードの切替および平方根や二乗・符号反転が正しく計算されること", () => {
        render(() => <Calculator />);
        const display = screen.getByRole("textbox") as HTMLInputElement;

        // モード切替
        const modeBtn = screen.getByRole("button", { name: "関数モードへ切替" });
        fireEvent.click(modeBtn);

        // 9の平方根 = 3
        fireEvent.click(screen.getByRole("button", { name: "9" }));
        fireEvent.click(screen.getByRole("button", { name: "√" }));
        expect(display.value).toBe("3");

        // 3の二乗 = 9
        fireEvent.click(screen.getByRole("button", { name: "x²" }));
        expect(display.value).toBe("9");

        // 符号反転 = -9
        fireEvent.click(screen.getByRole("button", { name: "±" }));
        expect(display.value).toBe("-9");
    });
});
