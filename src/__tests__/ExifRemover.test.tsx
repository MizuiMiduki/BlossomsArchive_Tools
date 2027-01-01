import { describe, it, expect } from "vitest";
import { render, screen } from "@solidjs/testing-library";
import ExifRemover from "../pages/ExifRemover";

describe("ExifRemover Page", () => {
    it("初期描画で見出しと写真選択ボタンが表示されること", () => {
        render(() => <ExifRemover />);
        expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
            "写真 EXIF・位置情報一括削除ツール",
        );
        expect(screen.getByRole("button", { name: /写真を選択（複数枚まとめてOK）/ })).toBeInTheDocument();
    });
});
