import { describe, it, expect } from "vitest";
import { render, screen, fireEvent } from "@solidjs/testing-library";
import PiiMasker from "../pages/PiiMasker";

describe("PiiMasker Page", () => {
    it("サンプル入力で個人情報が一括マスクされ件数が表示されること", () => {
        render(() => <PiiMasker />);
        expect(screen.getByRole("heading", { level: 1 })).toBeInTheDocument();
        fireEvent.click(screen.getByRole("button", { name: "サンプル入力" }));
        expect(screen.getByTestId("pii-count").textContent).toContain("5件");
        const output = screen.getByLabelText("匿名化済みテキスト") as HTMLTextAreaElement;
        expect(output.value).toContain("[EMAIL]");
        expect(output.value).toContain("[PHONE]");
    });
});
