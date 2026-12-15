import { fireEvent, render, screen } from "@solidjs/testing-library";
import { beforeEach, describe, expect, it, vi } from "vitest";
import ColorPalette from "../pages/ColorPalette";

describe("ColorPalette page", () => {
    beforeEach(() => {
        vi.restoreAllMocks();
    });

    it("カラーコード入力・パレット選択・全画面切替・マイ色見本帳への追加削除が動作すること", () => {
        render(() => <ColorPalette />);
        expect(
            screen.getByRole("heading", { level: 1, name: "色見本・カラーパレット作成" }),
        ).toBeInTheDocument();

        const stage = screen.getByRole("region", { name: "メイン色見本ビューポート" });
        expect(stage).toBeInTheDocument();
        expect(stage.style.minHeight).toContain("100dvh");
        const controls = screen.getByRole("region", { name: "カラー指定とパレット操作" });
        expect(stage.contains(controls)).toBe(false);

        // 任意のカラーコード入力 (RGB形式)
        const codeInput = screen.getByLabelText("カラーコード入力 (HEX / RGB / HSL)") as HTMLInputElement;
        fireEvent.input(codeInput, { target: { value: "rgb(255, 85, 0)" } });
        expect(screen.getByText("#FF5500")).toBeInTheDocument();

        // マイ色見本帳に追加・削除
        fireEvent.click(screen.getByRole("button", { name: "+ 色見本に追加" }));
        expect(screen.getByRole("button", { name: "保存色 #ff5500 を呼び出す" })).toBeInTheDocument();
        fireEvent.click(screen.getByRole("button", { name: "#ff5500 を色見本帳から削除" }));
        expect(screen.queryByRole("button", { name: "保存色 #ff5500 を呼び出す" })).not.toBeInTheDocument();

        // 全画面色見本表示のトグル（全画面時はツールバーが消えること）
        fireEvent.click(screen.getByRole("button", { name: "全画面で色見本を見る" }));
        expect(screen.getByRole("button", { name: "通常表示に戻す" })).toBeInTheDocument();
        expect(screen.queryByLabelText("カラーコード入力 (HEX / RGB / HSL)")).not.toBeInTheDocument();
        expect(screen.queryByRole("button", { name: "HEX コピー" })).not.toBeInTheDocument();

        // 通常表示に戻すとツールバーが再表示されること
        fireEvent.click(screen.getByRole("button", { name: "通常表示に戻す" }));
        expect(screen.getByLabelText("カラーコード入力 (HEX / RGB / HSL)")).toBeInTheDocument();

        // OS標準ピッカーボタンと色相環ホイールが存在し操作できること
        expect(screen.getByRole("button", { name: "OS標準ピッカー" })).toBeInTheDocument();
        const wheel = screen.getByLabelText("色相環カラーホイール") as HTMLCanvasElement;
        vi.spyOn(wheel, "getBoundingClientRect").mockReturnValue({
            left: 0,
            top: 0,
            width: 112,
            height: 112,
            right: 112,
            bottom: 112,
            x: 0,
            y: 0,
            toJSON: () => ({}),
        });
        fireEvent.pointerDown(wheel, { clientX: 112, clientY: 56 });
        fireEvent.pointerUp(wheel);
        expect(screen.getByText("#FF0000")).toBeInTheDocument();

        // トーンスウォッチクリックで色が変わること
        fireEvent.click(screen.getByRole("button", { name: /桜ピンク/ }));
        expect(screen.getByText("#F472B6")).toBeInTheDocument();
    });
});
