import { describe, it, expect } from "vitest";
import { render, screen, fireEvent } from "@solidjs/testing-library";
import DownloadTimeCalculator from "../pages/DownloadTimeCalculator";

describe("DownloadTimeCalculator Page", () => {
    it("初期描画で見出しと所要時間が表示されること", () => {
        render(() => <DownloadTimeCalculator />);
        expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
            "ダウンロード時間・転送時間計算機",
        );
        expect(screen.getByTestId("dl-duration")).toHaveTextContent("14分 19秒");
        expect(screen.getByTestId("dl-rate")).toHaveTextContent("100.0 Mbps");
    });

    it("空欄入力とプリセット押下で安全に再計算されること", () => {
        render(() => <DownloadTimeCalculator />);
        const sizeInput = screen.getByLabelText("ファイルサイズ") as HTMLInputElement;
        fireEvent.input(sizeInput, { target: { value: "" } });
        expect(sizeInput.value).toBe("");
        expect(screen.getByTestId("dl-duration")).toHaveTextContent("0秒");

        fireEvent.click(screen.getByRole("button", { name: "1GB" }));
        fireEvent.click(screen.getByRole("button", { name: "1Gbps" }));
        expect(screen.getByTestId("dl-duration")).toHaveTextContent("9秒");
    });
});
