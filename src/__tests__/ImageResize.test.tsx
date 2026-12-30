import { describe, it, expect } from "vitest";
import { render, screen, fireEvent } from "@solidjs/testing-library";
import ImageResize from "../pages/ImageResize";

describe("ImageResize Page", () => {
    it("初期描画で見出し・プリセット・保存ボタンが表示されること", () => {
        render(() => <ImageResize />);
        expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("画像リサイズ・一括サイズ変更");
        expect(screen.getByRole("button", { name: "1280×720 (YouTube)" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "リサイズして保存" })).toBeDisabled();
    });

    it("プリセット選択で横幅・高さが更新されること", () => {
        render(() => <ImageResize />);
        fireEvent.click(screen.getByRole("button", { name: "1280×720 (YouTube)" }));
        expect((screen.getByLabelText("横幅 (px)") as HTMLInputElement).value).toBe("1280");
        expect((screen.getByLabelText("高さ (px)") as HTMLInputElement).value).toBe("720");
    });
});
