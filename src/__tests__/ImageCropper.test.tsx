import { describe, it, expect } from "vitest";
import { render, screen, fireEvent } from "@solidjs/testing-library";
import ImageCropper from "../pages/ImageCropper";

describe("ImageCropper Page", () => {
    it("初期描画で見出しと比率プリセットが表示されること", () => {
        render(() => <ImageCropper />);
        expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
            "画像切り抜き・アスペクト比クロップ",
        );
        expect(screen.getByRole("group", { name: "アスペクト比プリセット" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "16:9 (YouTube)" })).toBeInTheDocument();
    });

    it("比率プリセットの切替が正しく反映されること", () => {
        render(() => <ImageCropper />);
        const ytBtn = screen.getByRole("button", { name: "16:9 (YouTube)" });
        fireEvent.click(ytBtn);
        expect(ytBtn).toHaveClass("ba-btn--primary");
    });
});
