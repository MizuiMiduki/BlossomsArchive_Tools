import { describe, it, expect } from "vitest";
import { render, screen, fireEvent } from "@solidjs/testing-library";
import DataUriConverter from "../pages/DataUriConverter";

describe("DataUriConverter Page", () => {
    it("安全な画像Data URIを貼り付けるとプレビューとコピーボタンが有効になること", () => {
        render(() => <DataUriConverter />);
        expect(screen.getByRole("heading", { level: 1 })).toBeInTheDocument();
        const textarea = screen.getByLabelText("Data URI 文字列（双方向編集・貼り付け対応）");
        fireEvent.input(textarea, {
            target: { value: "data:image/png;base64,iVBORw0KGgo=" },
        });
        expect(screen.getByAltText("Data URI画像プレビュー")).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "CSS url()コピー" })).not.toBeDisabled();
    });
});
