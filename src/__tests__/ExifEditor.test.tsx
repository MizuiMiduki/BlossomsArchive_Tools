import { describe, it, expect } from "vitest";
import { render, screen, fireEvent } from "@solidjs/testing-library";
import ExifEditor from "../pages/ExifEditor";

function renderPage() {
    return render(() => <ExifEditor />);
}

describe("ExifEditor Page", () => {
    it("初期描画で見出し・倍率ボタン・入力欄が表示されること", () => {
        renderPage();
        expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Exifエディター");
        expect(screen.getByRole("button", { name: "×1.4 テレコン" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "×2.0 テレコン" })).toBeInTheDocument();
        expect(screen.getByLabelText("焦点距離 (mm)")).toBeInTheDocument();
        expect(screen.getByLabelText("F値 (絞り)")).toBeInTheDocument();
    });

    it("焦点距離・F値を入力して ×1.4 / ×2.0 / 任意倍率・リセットが動作すること", () => {
        renderPage();
        const focalInput = screen.getByLabelText("焦点距離 (mm)") as HTMLInputElement;
        const fInput = screen.getByLabelText("F値 (絞り)") as HTMLInputElement;

        fireEvent.input(focalInput, { target: { value: "200" } });
        fireEvent.input(fInput, { target: { value: "2.8" } });

        fireEvent.click(screen.getByRole("button", { name: "×1.4 テレコン" }));
        expect(focalInput.value).toBe("280");
        expect(fInput.value).toBe("3.9");
        expect(screen.getByTestId("exif-summary")).toHaveTextContent("280mm / F3.9");

        fireEvent.click(screen.getByRole("button", { name: "×2.0 テレコン" }));
        expect(focalInput.value).toBe("560");
        expect(fInput.value).toBe("7.8");

        fireEvent.click(screen.getByRole("button", { name: "元に戻す" }));
        expect(focalInput.value).toBe("");
    });

    it("任意倍率入力で倍率を適用できること", () => {
        renderPage();
        const focalInput = screen.getByLabelText("焦点距離 (mm)") as HTMLInputElement;
        const customInput = screen.getByLabelText("任意倍率:") as HTMLInputElement;

        fireEvent.input(focalInput, { target: { value: "100" } });
        fireEvent.input(customInput, { target: { value: "1.7" } });
        fireEvent.click(screen.getByRole("button", { name: "倍率を適用" }));

        expect(focalInput.value).toBe("170");
    });
});
