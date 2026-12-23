import { describe, it, expect } from "vitest";
import { render, fireEvent } from "@solidjs/testing-library";
import PsdConverter from "../pages/PsdConverter";

describe("PsdConverter page", () => {
    it("renders heading, format buttons, and PSD file input", () => {
        const { getByRole, getByLabelText } = render(() => <PsdConverter />);
        expect(getByRole("heading", { level: 1 })).toHaveTextContent("PSD画像変換");
        expect(getByLabelText("PSDファイルを選択またはドラッグ＆ドロップ（.psd）")).toBeInTheDocument();

        const webpBtn = getByRole("button", { name: "WebP（軽量）" });
        fireEvent.click(webpBtn);
        expect(webpBtn.className).toContain("ba-btn--primary");

        const downloadBtn = getByRole("button", { name: /現在の画像を保存/ }) as HTMLButtonElement;
        expect(downloadBtn.disabled).toBe(true);
    });
});
