import { describe, it, expect } from "vitest";
import { render, fireEvent } from "@solidjs/testing-library";
import EncoderDecoder from "../pages/EncoderDecoder";

describe("EncoderDecoder page", () => {
    it("初期描画でタイトル・変換結果一覧・入力欄が表示されること", () => {
        const { getByRole, getByLabelText, getByText } = render(() => <EncoderDecoder />);

        expect(getByRole("heading", { level: 1 })).toHaveTextContent("URLエンコード");
        expect(getByLabelText("変換元テキスト（入力と同時に全項目へ反映）")).toBeInTheDocument();
        expect(getByText("URL エンコード")).toBeInTheDocument();
        expect(getByText("Base64 エンコード")).toBeInTheDocument();
        expect(getByText("SHA-256")).toBeInTheDocument();
    });

    it("入力テキスト変更でリアルタイムに変換結果が更新されること", async () => {
        const { getByLabelText, getByText } = render(() => <EncoderDecoder />);

        const textarea = getByLabelText("変換元テキスト（入力と同時に全項目へ反映）") as HTMLTextAreaElement;
        await fireEvent.input(textarea, { target: { value: "Hello World" } });

        expect(getByText("Hello%20World")).toBeInTheDocument();
        expect(getByText("SGVsbG8gV29ybGQ=")).toBeInTheDocument();
    });
});
