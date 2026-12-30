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

    it("焦点距離・F値を入力して ×1.4 / ×2.0 が重複掛けされず切替選択でき、なし・リセットが動作すること", () => {
        renderPage();
        const focalInput = screen.getByLabelText("焦点距離 (mm)") as HTMLInputElement;
        const fInput = screen.getByLabelText("F値 (絞り)") as HTMLInputElement;

        fireEvent.input(focalInput, { target: { value: "200" } });
        fireEvent.input(fInput, { target: { value: "2.8" } });

        fireEvent.click(screen.getByRole("button", { name: "×1.4 テレコン" }));
        expect(focalInput.value).toBe("280");
        expect(fInput.value).toBe("3.9");
        expect(screen.getByTestId("exif-summary")).toHaveTextContent("280mm / F3.9");

        // ×1.4 から ×2.0 に切り替えても元の 200mm / F2.8 を基準に 400mm / F5.6 になる（重複掛けしない）
        fireEvent.click(screen.getByRole("button", { name: "×2.0 テレコン" }));
        expect(focalInput.value).toBe("400");
        expect(fInput.value).toBe("5.6");

        // 「なし (×1.0)」に戻すと元の 200mm / F2.8 に戻る
        fireEvent.click(screen.getByRole("button", { name: "なし (×1.0)" }));
        expect(focalInput.value).toBe("200");
        expect(fInput.value).toBe("2.8");

        fireEvent.click(screen.getByRole("button", { name: "元に戻す" }));
        expect(focalInput.value).toBe("");
    });

    it("任意倍率入力で倍率を選択できること", () => {
        renderPage();
        const focalInput = screen.getByLabelText("焦点距離 (mm)") as HTMLInputElement;
        const customInput = screen.getByLabelText("任意倍率:") as HTMLInputElement;

        fireEvent.input(focalInput, { target: { value: "100" } });
        fireEvent.input(customInput, { target: { value: "1.7" } });
        fireEvent.click(screen.getByRole("button", { name: "任意倍率を選択" }));

        expect(focalInput.value).toBe("170");
    });

    it("複数画像を読み込んで一括で倍率変更とZIP保存ボタン表示ができること", async () => {
        const origFileReader = globalThis.FileReader;
        class MockFileReader {
            result: string | ArrayBuffer | null = null;
            onload: null | (() => void) = null;
            onerror: null | (() => void) = null;
            readAsDataURL(file: File) {
                this.result = `data:image/jpeg;base64,${btoa(file.name)}`;
                this.onload?.();
            }
        }
        globalThis.FileReader = MockFileReader as unknown as typeof FileReader;

        try {
            renderPage();
            const input = screen.getByLabelText("Exifを編集する画像を選択（複数枚可）") as HTMLInputElement;
            const file1 = new File(["img1"], "photo1.jpg", { type: "image/jpeg" });
            const file2 = new File(["img2"], "photo2.jpg", { type: "image/jpeg" });

            await fireEvent.change(input, { target: { files: [file1, file2] } });

            expect(await screen.findByText("一括対象ファイル (2枚) — クリックでプレビュー切替")).toBeInTheDocument();
            expect(screen.getByRole("button", { name: "一括でZIP保存 (2枚)" })).toBeInTheDocument();
            expect(screen.getByRole("button", { name: "選択中のみ保存" })).toBeInTheDocument();
        } finally {
            globalThis.FileReader = origFileReader;
        }
    });
});
