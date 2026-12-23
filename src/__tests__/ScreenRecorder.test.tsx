import { describe, it, expect } from "vitest";
import { render, fireEvent } from "@solidjs/testing-library";
import ScreenRecorder from "../pages/ScreenRecorder";

describe("ScreenRecorder page", () => {
    it("初期描画でタイトル・録画開始ボタン・音声設定チェックボックスが表示されること", () => {
        const { getByRole, getByLabelText } = render(() => <ScreenRecorder />);

        expect(getByRole("heading", { level: 1 })).toHaveTextContent("ブラウザ画面録画");
        expect(getByRole("button", { name: "録画を開始する" })).toBeInTheDocument();
        expect((getByLabelText("タブ・システム音声を録音する") as HTMLInputElement).checked).toBe(true);
        expect((getByLabelText("マイク音声を同時に録音する") as HTMLInputElement).checked).toBe(false);
    });

    it("チェックボックス切替と非対応環境での録画開始エラーメッセージ表示が動作すること", async () => {
        const { getByRole, getByLabelText } = render(() => <ScreenRecorder />);

        const micCheckbox = getByLabelText("マイク音声を同時に録音する") as HTMLInputElement;
        await fireEvent.click(micCheckbox);
        expect(micCheckbox.checked).toBe(true);

        await fireEvent.click(getByRole("button", { name: "録画を開始する" }));
        expect(getByRole("status")).toHaveTextContent(/対応していません|キャンセル/);
    });
});
