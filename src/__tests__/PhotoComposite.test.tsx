import { render, screen, fireEvent } from "@solidjs/testing-library";
import { describe, it, expect, beforeEach, vi } from "vitest";
import PhotoComposite from "../pages/PhotoComposite";

describe("PhotoComposite", () => {
    beforeEach(() => {
        vi.restoreAllMocks();
    });

    it("初期画面で見出し・アップロードボタン・レイヤー管理・書き出しボタンが表示されること", () => {
        render(() => <PhotoComposite />);
        expect(screen.getByRole("heading", { level: 1, name: "写真・立ち絵合成スタジオ" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "背景写真を選択" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "立ち絵を追加（複数可）" })).toBeInTheDocument();
        expect(screen.queryByText(/ドライブ対応/)).not.toBeInTheDocument();
        expect(screen.getByLabelText("写真ライブラリやドライブから背景写真を選択")).not.toHaveAttribute("accept");
        expect(screen.getByLabelText("写真ライブラリやドライブから立ち絵を追加（複数選択可）")).not.toHaveAttribute("accept");
        expect(screen.getByRole("button", { name: "AI自動馴染ませ（奥行き・地面壁・距離）" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "合成画像を保存" })).toBeInTheDocument();
        expect(screen.getByRole("region", { name: "立ち絵レイヤー管理" })).toBeInTheDocument();
        expect(screen.getByText("立ち絵レイヤー (0体)")).toBeInTheDocument();
        const tablist = screen.getByRole("tablist", { name: "合成設定カテゴリ" });
        const nonTabChildren = Array.from(tablist.children).filter(
            (el) => el.getAttribute("role") !== "tab",
        );
        expect(nonTabChildren).toHaveLength(0);
    });

    it("光源・影・被写界深度設定をタブ切り替えで操作できること", () => {
        render(() => <PhotoComposite />);
        fireEvent.click(screen.getByRole("tab", { name: "ボケ・層" }));

        const dofBtn = screen.getByRole("button", { name: "ボケOFF" });
        fireEvent.click(dofBtn);
        expect(screen.getByRole("button", { name: "ボケON" })).toBeInTheDocument();

        const fSlider = screen.getByLabelText(/絞り \(F値\)/) as HTMLInputElement;
        fireEvent.input(fSlider, { target: { value: "1.8" } });
        expect(screen.getByText("f/1.8")).toBeInTheDocument();

        fireEvent.click(screen.getByRole("tab", { name: "写真・層" }));
        const sortCheck = screen.getByLabelText("奥行き順に自動整列") as HTMLInputElement;
        expect(sortCheck.checked).toBe(true);
        fireEvent.click(sortCheck);
        expect(sortCheck.checked).toBe(false);
    });

    it("合成画像を保存ボタン押下でプレビューモーダルが開くこと", () => {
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
            URL.createObjectURL = vi.fn(() => "blob:http://localhost/mock");
        } else {
            vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:http://localhost/mock");
        }

        render(() => <PhotoComposite />);
        fireEvent.click(screen.getByRole("button", { name: "合成画像を保存" }));
        expect(screen.getByRole("dialog", { name: "合成画像保存プレビュー" })).toBeInTheDocument();
        const dlBtn = screen.getByRole("button", { name: "画像をダウンロード" });
        expect(dlBtn).toBeInTheDocument();

        const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
        fireEvent.click(dlBtn);
        fireEvent.click(dlBtn);
        expect(clickSpy).toHaveBeenCalledTimes(2);

        fireEvent.click(screen.getByRole("button", { name: "閉じる" }));
        expect(screen.queryByRole("dialog", { name: "合成画像保存プレビュー" })).not.toBeInTheDocument();

        // 2回目の生成＆ダウンロードも正常に動作すること
        fireEvent.click(screen.getByRole("button", { name: "合成画像を保存" }));
        expect(screen.getByRole("dialog", { name: "合成画像保存プレビュー" })).toBeInTheDocument();
        fireEvent.click(screen.getByRole("button", { name: "画像をダウンロード" }));
        expect(clickSpy).toHaveBeenCalledTimes(3);
    });

    it("非対応のファイル形式が選択された場合に案内メッセージを表示すること", () => {
        render(() => <PhotoComposite />);
        const bgInput = screen.getByLabelText("写真ライブラリやドライブから背景写真を選択") as HTMLInputElement;
        const badFile = new File(["hello"], "notes.txt", { type: "text/plain" });
        fireEvent.change(bgInput, { target: { files: [badFile] } });
        expect(screen.getByText("背景写真は PNG / JPEG / WebP などの画像ファイルを選択してください。")).toBeInTheDocument();
    });

    it("身長数値入力が入力途中で最低値に強制クランプされず自由に編集でき、距離欄が非表示であること", () => {
        const OriginalImage = window.Image;
        class MockImage {
            width = 400;
            height = 800;
            naturalWidth = 400;
            naturalHeight = 800;
            onload: (() => void) | null = null;
            set src(_val: string) {
                if (this.onload) this.onload();
            }
        }
        vi.stubGlobal("Image", MockImage);
        const baseCtx: Record<string, unknown> = {
            getImageData: vi.fn(() => ({ data: new Uint8ClampedArray(16) })),
            createImageData: vi.fn(() => ({ data: new Uint8ClampedArray(16) })),
            createLinearGradient: vi.fn(() => ({ addColorStop: vi.fn() })),
            createRadialGradient: vi.fn(() => ({ addColorStop: vi.fn() })),
            imageSmoothingEnabled: true,
            imageSmoothingQuality: "medium",
            fillStyle: "",
            strokeStyle: "",
            globalAlpha: 1,
            filter: "none",
        };
        const proxyCtx = new Proxy(baseCtx, {
            get(target, prop: string) {
                if (prop in target) return target[prop];
                const fn = vi.fn();
                target[prop] = fn;
                return fn;
            },
        });
        vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(
            () => proxyCtx as unknown as CanvasRenderingContext2D,
        );
        if (!URL.createObjectURL) {
            URL.createObjectURL = vi.fn(() => "blob:http://localhost/char");
        } else {
            vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:http://localhost/char");
        }

        render(() => <PhotoComposite />);
        const charInput = screen.getByLabelText("写真ライブラリやドライブから立ち絵を追加（複数選択可）") as HTMLInputElement;
        const pngFile = new File([new Uint8Array([137, 80, 78, 71])], "chara.png", { type: "image/png" });
        fireEvent.change(charInput, { target: { files: [pngFile] } });

        fireEvent.click(screen.getByRole("tab", { name: "キャラ" }));
        expect(screen.queryByLabelText("距離 (m)")).not.toBeInTheDocument();

        const heightInput = screen.getByLabelText("身長基準 (cm)") as HTMLInputElement;

        // 途中の小さな値 (15cm) でも最低値20に強制リセットされないこと
        fireEvent.input(heightInput, { target: { value: "15" } });
        expect(heightInput.value).toBe("15");
        fireEvent.blur(heightInput);
        expect(heightInput.value).toBe("15");

        // 範囲外 (0) は blur 時のみ最小値へ正規化される
        fireEvent.input(heightInput, { target: { value: "0" } });
        fireEvent.blur(heightInput);
        expect(heightInput.value).toBe("1");

        // サイズスライダーを変更してもエラーなく状態が更新されること
        const scaleSlider = screen.getByLabelText(/サイズ/) as HTMLInputElement;
        fireEvent.input(scaleSlider, { target: { value: "1.5" } });
        expect(screen.getByText("150%")).toBeInTheDocument();

        vi.stubGlobal("Image", OriginalImage);
    });
});
