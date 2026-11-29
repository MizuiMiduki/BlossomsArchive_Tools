import { render, screen, fireEvent } from "@solidjs/testing-library";
import { describe, it, expect, beforeEach, vi } from "vitest";
import AcrylicEdgeRemover from "../pages/AcrylicEdgeRemover";

describe("AcrylicEdgeRemover", () => {
    beforeEach(() => {
        vi.restoreAllMocks();
    });

    it("初期画面で見出し・アップロードボタン・自動検出・ブラシタブ・保存ボタンが表示されること", () => {
        render(() => <AcrylicEdgeRemover />);
        expect(screen.getByRole("heading", { level: 1, name: "アクリル縁消しスタジオ" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "写真を選択" })).toBeInTheDocument();
        expect(screen.getByLabelText("アクスタ・アクリルフィギュアの写真を選択")).not.toHaveAttribute("accept");
        expect(screen.getByRole("button", { name: "アクリル縁を自動検出" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "加工画像を保存" })).toBeInTheDocument();

        const tablist = screen.getByRole("tablist", { name: "アクリル縁消し操作カテゴリ" });
        const nonTabChildren = Array.from(tablist.children).filter(
            (el) => el.getAttribute("role") !== "tab",
        );
        expect(nonTabChildren).toHaveLength(0);
    });

    it("写真・自動タブとブラシ・調整タブを切り替えて設定を操作できること", () => {
        render(() => <AcrylicEdgeRemover />);
        const maskCheck = screen.getByLabelText("消去マスクを表示") as HTMLInputElement;
        expect(maskCheck.checked).toBe(true);
        fireEvent.click(maskCheck);
        expect(maskCheck.checked).toBe(false);

        fireEvent.click(screen.getByRole("tab", { name: "ブラシ・調整" }));
        const protectBrushBtn = screen.getByRole("button", { name: "保護（戻す）ブラシ" });
        fireEvent.click(protectBrushBtn);
        expect(protectBrushBtn).toHaveAttribute("aria-pressed", "true");

        const brushSlider = screen.getByLabelText(/ブラシ太さ/) as HTMLInputElement;
        fireEvent.input(brushSlider, { target: { value: "32" } });
        expect(screen.getByText("32px")).toBeInTheDocument();

        // 拡大・縮小と全画面切り替えが操作できること
        expect(screen.getByText("1.0x")).toBeInTheDocument();
        fireEvent.click(screen.getByRole("button", { name: "表示を拡大" }));
        expect(screen.getByText("1.5x")).toBeInTheDocument();
        fireEvent.click(screen.getByRole("button", { name: "全画面" }));
        expect(screen.getByRole("button", { name: "閉じる" })).toBeInTheDocument();
    });

    it("加工画像を保存ボタン押下でプレビューモーダルが開くこと", () => {
        const mockCtx = {
            clearRect: vi.fn(),
            createLinearGradient: vi.fn(() => ({ addColorStop: vi.fn() })),
            fillRect: vi.fn(),
            fillStyle: "",
        } as unknown as CanvasRenderingContext2D;
        vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(mockCtx);
        vi.spyOn(HTMLCanvasElement.prototype, "toBlob").mockImplementation((cb) => {
            cb(new Blob(["mock"], { type: "image/png" }));
        });
        if (!URL.createObjectURL) {
            URL.createObjectURL = vi.fn(() => "blob:http://localhost/mock-ae");
        } else {
            vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:http://localhost/mock-ae");
        }

        render(() => <AcrylicEdgeRemover />);
        fireEvent.click(screen.getByRole("button", { name: "加工画像を保存" }));
        expect(screen.getByRole("dialog", { name: "加工画像保存プレビュー" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "画像をダウンロード" })).toBeInTheDocument();
        fireEvent.click(screen.getByRole("button", { name: "閉じる" }));
        expect(screen.queryByRole("dialog", { name: "加工画像保存プレビュー" })).not.toBeInTheDocument();
    });

    it("非対応のファイル形式が選択された場合に案内メッセージを表示すること", () => {
        render(() => <AcrylicEdgeRemover />);
        const input = screen.getByLabelText("アクスタ・アクリルフィギュアの写真を選択") as HTMLInputElement;
        const badFile = new File(["hello"], "notes.txt", { type: "text/plain" });
        fireEvent.change(input, { target: { files: [badFile] } });
        expect(screen.getByText("PNG / JPEG / WebP などの画像ファイルを選択してください。")).toBeInTheDocument();
    });
});
