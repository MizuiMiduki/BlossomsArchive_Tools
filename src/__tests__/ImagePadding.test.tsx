import { fireEvent, render, screen } from "@solidjs/testing-library";
import { beforeEach, describe, expect, it, vi } from "vitest";
import ImagePadding from "../pages/ImagePadding";

describe("ImagePadding page", () => {
    beforeEach(() => {
        vi.restoreAllMocks();
        URL.createObjectURL = vi.fn(() => "blob:mock-image-url");
        URL.revokeObjectURL = vi.fn();

        class MockImage {
            naturalWidth = 1200;
            naturalHeight = 800;
            width = 1200;
            height = 800;
            onload: (() => void) | null = null;
            onerror: (() => void) | null = null;
            set src(_val: string) {
                if (this.onload) this.onload();
            }
        }
        vi.stubGlobal("Image", MockImage);

        vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(
            () =>
                ({
                    clearRect: vi.fn(),
                    fillRect: vi.fn(),
                    drawImage: vi.fn(),
                    getImageData: vi.fn(() => ({
                        data: new Uint8ClampedArray(32 * 32 * 4).fill(255),
                    })),
                    fillStyle: "",
                    imageSmoothingEnabled: true,
                    imageSmoothingQuality: "high",
                }) as unknown as CanvasRenderingContext2D,
        );
        vi.spyOn(HTMLCanvasElement.prototype, "toBlob").mockImplementation((cb) => {
            cb(new Blob(["padded-image"], { type: "image/png" }));
        });
    });

    it("画像読み込み後にアスペクト比・色・配置調整とダウンロードができること", async () => {
        const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});

        render(() => <ImagePadding />);
        expect(
            screen.getByRole("heading", { level: 1, name: "画像余白追加・比率調整" }),
        ).toBeInTheDocument();

        const fileInput = screen.getByLabelText("余白を追加する画像ファイルを選択") as HTMLInputElement;
        const file = new File(["img"], "sample.png", { type: "image/png" });
        fireEvent.change(fileInput, { target: { files: [file] } });

        // 初期プリセット 1:1 で 1200x1200、上下余白が表示されること
        expect(await screen.findByText("出力解像度: 1200 × 1200 px")).toBeInTheDocument();
        expect(screen.getByText("上下に余白を追加（上 200px / 下 200px）")).toBeInTheDocument();

        // 9:16 へ切り替えると縦長になり上下余白が増えること
        fireEvent.click(screen.getByRole("button", { name: "9:16" }));
        expect(screen.getByText("出力解像度: 1200 × 2133 px")).toBeInTheDocument();

        // カスタム比率入力
        fireEvent.click(screen.getByRole("button", { name: "カスタム" }));
        fireEvent.input(screen.getByLabelText("カスタム幅比"), { target: { value: "2" } });
        fireEvent.input(screen.getByLabelText("カスタム高さ比"), { target: { value: "1" } });
        expect(screen.getByText("出力解像度: 1600 × 800 px")).toBeInTheDocument();
        expect(screen.getByText("左右に余白を追加（左 200px / 右 200px）")).toBeInTheDocument();

        // 余白カラーHEX入力・透過切替・端色抽出
        fireEvent.input(screen.getByLabelText("余白カラーのHEXコード"), {
            target: { value: "#123456" },
        });
        fireEvent.click(screen.getByRole("button", { name: "画像の端の色を使う" }));
        expect(await screen.findByText(/画像の端から色/)).toBeInTheDocument();

        // ダウンロードボタン押下
        fireEvent.click(screen.getByRole("button", { name: "余白付き画像をダウンロード" }));
        await new Promise((r) => setTimeout(r, 10));
        expect(clickSpy).toHaveBeenCalledTimes(1);
    });
});
