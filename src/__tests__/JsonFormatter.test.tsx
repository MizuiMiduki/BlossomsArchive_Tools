import { render, screen, fireEvent } from "@solidjs/testing-library";
import { describe, it, expect } from "vitest";
import JsonFormatter from "../pages/JsonFormatter";

describe("JsonFormatter Component", () => {
    it("初期描画で見出し、入力欄、ツールバーが表示されること", () => {
        render(() => <JsonFormatter />);

        expect(screen.getByText("JSON整形・検証・ミニファイ")).toBeInTheDocument();
        expect(screen.getByLabelText("JSON入力欄")).toBeInTheDocument();
        expect(screen.queryByRole("button", { name: /サンプル/ })).not.toBeInTheDocument();
    });

    it("JSONを入力すると構文OKバッジと統計情報が表示されること", () => {
        render(() => <JsonFormatter />);

        const input = screen.getByLabelText("JSON入力欄");
        fireEvent.input(input, { target: { value: '{"project":"BlossomsArchive","version":"2.0"}' } });

        expect(screen.getByText("構文OK")).toBeInTheDocument();
        expect(screen.getByText("データ統計情報")).toBeInTheDocument();
        expect(screen.getByText("プロパティ数")).toBeInTheDocument();
    });

    it("不正なJSONを入力すると構文エラーが表示されること", () => {
        render(() => <JsonFormatter />);

        const input = screen.getByLabelText("JSON入力欄");
        fireEvent.input(input, { target: { value: '{"broken": json without quotes}' } });

        expect(screen.getByText("構文エラー")).toBeInTheDocument();
        expect(screen.getByText("JSON構文エラー")).toBeInTheDocument();
    });

    it("圧縮（Minify）ボタンで1行に圧縮されること", () => {
        render(() => <JsonFormatter />);

        const input = screen.getByLabelText("JSON入力欄") as HTMLTextAreaElement;
        fireEvent.input(input, { target: { value: '{\n  "a": 1,\n  "b": 2\n}' } });

        const minifyBtn = screen.getByRole("button", { name: "圧縮 (Minify)" });
        fireEvent.click(minifyBtn);

        expect(input.value).toBe('{"a":1,"b":2}');
    });

    it("ダブルクォートで囲まれたJSON文字列やスマートクォート付きJSONも展開して整形できること", () => {
        render(() => <JsonFormatter />);
        const input = screen.getByLabelText("JSON入力欄") as HTMLTextAreaElement;
        const preview = screen.getByLabelText("整形済みJSONプレビュー") as HTMLTextAreaElement;

        fireEvent.input(input, { target: { value: '"{\\"hello\\":\\"world\\",\\"count\\":2}"' } });
        fireEvent.click(screen.getByRole("button", { name: "整形 (Beautify)" }));
        expect(preview.value).toContain('"hello": "world"');

        fireEvent.input(input, { target: { value: '{“smart”:“quotes”}' } });
        fireEvent.click(screen.getByRole("button", { name: "整形 (Beautify)" }));
        expect(preview.value).toContain('"smart": "quotes"');
    });

    it("有効なJSON入力時に保存ボタンが有効になり、エラー時は無効化されること", () => {
        render(() => <JsonFormatter />);
        const input = screen.getByLabelText("JSON入力欄");
        const saveBtn = screen.getByRole("button", { name: "JSONファイルとして保存" }) as HTMLButtonElement;

        expect(saveBtn.disabled).toBe(true);

        fireEvent.input(input, { target: { value: '{"ok":true}' } });
        expect(saveBtn.disabled).toBe(false);

        fireEvent.input(input, { target: { value: '{broken' } });
        expect(saveBtn.disabled).toBe(true);
    });
});
