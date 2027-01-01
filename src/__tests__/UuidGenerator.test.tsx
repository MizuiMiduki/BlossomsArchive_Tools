import { describe, it, expect } from "vitest";
import { render, screen, fireEvent } from "@solidjs/testing-library";
import UuidGenerator from "../pages/UuidGenerator";

describe("UuidGenerator Page", () => {
    it("初期描画で見出しと5件のUUID v4が出力されること", () => {
        render(() => <UuidGenerator />);
        expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
            "UUID・ULID・ランダムトークン一括生成",
        );
        const out = screen.getByTestId("uuid-output") as HTMLTextAreaElement;
        expect(out.value.split("\n")).toHaveLength(5);
    });

    it("形式切替と件数プリセット・空欄入力で正しく更新されること", () => {
        render(() => <UuidGenerator />);
        fireEvent.click(screen.getByRole("button", { name: "ULID" }));
        fireEvent.click(screen.getByRole("button", { name: "10件" }));
        const out = screen.getByTestId("uuid-output") as HTMLTextAreaElement;
        const lines = out.value.split("\n");
        expect(lines).toHaveLength(10);
        expect(lines[0]).toMatch(/^[0-9A-HJKMNP-TV-Z]{26}$/);

        const countInput = screen.getByLabelText("生成数 (1〜100)") as HTMLInputElement;
        fireEvent.input(countInput, { target: { value: "" } });
        expect(countInput.value).toBe("");
        expect(out.value.split("\n")).toHaveLength(1);
    });
});
