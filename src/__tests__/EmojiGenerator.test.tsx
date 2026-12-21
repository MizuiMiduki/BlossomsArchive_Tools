import { render, screen, fireEvent } from "@solidjs/testing-library";
import { describe, it, expect, beforeEach, vi } from "vitest";
import EmojiGenerator from "../pages/EmojiGenerator";

describe("EmojiGenerator Page", () => {
    beforeEach(() => {
        vi.restoreAllMocks();
        // Provide lightweight 2D canvas mock for jsdom
        const mockCtx = new Proxy(
            {
                measureText: (text: string) => ({ width: Math.max(10, text.length * 12) }),
                createLinearGradient: () => ({ addColorStop: vi.fn() }),
                getImageData: (_x: number, _y: number, w: number, h: number) => ({
                    data: new Uint8ClampedArray(w * h * 4),
                    width: w,
                    height: h,
                }),
            } as Record<string, unknown>,
            {
                get(target, prop) {
                    if (typeof prop === "string" && prop in target) return target[prop];
                    return vi.fn();
                },
                set(target, prop, value) {
                    target[prop as string] = value;
                    return true;
                },
            },
        );
        vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(
            mockCtx as unknown as CanvasRenderingContext2D,
        );
        vi.spyOn(HTMLCanvasElement.prototype, "toBlob").mockImplementation((cb) => {
            cb(new Blob(["png-mock"], { type: "image/png" }));
        });
        if (!URL.createObjectURL) {
            URL.createObjectURL = vi.fn(() => "blob:mock-emoji");
        } else {
            vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:mock-emoji");
        }
        if (!URL.revokeObjectURL) {
            URL.revokeObjectURL = vi.fn();
        }
    });

    it("初期描画で見出し・プレビュー・テキスト入力・ダウンロードボタンが表示されること", () => {
        render(() => <EmojiGenerator />);
        expect(
            screen.getByRole("heading", { level: 1, name: "カスタム絵文字ジェネレーター" }),
        ).toBeInTheDocument();
        expect(screen.getByLabelText("カスタム絵文字プレビュー")).toBeInTheDocument();
        expect(screen.getByLabelText("ライト背景リアクション表示例")).toBeInTheDocument();
        expect(screen.getByLabelText("ダーク背景リアクション表示例")).toBeInTheDocument();
        expect(screen.getByRole("button", { name: /PNGをダウンロード/ })).toBeInTheDocument();
    });

    it("プラットフォームを Misskey に切り替えると解像度256px・WebP出力に切り替わること", () => {
        render(() => <EmojiGenerator />);
        const misskeyBtn = screen.getByRole("button", { name: "Misskey" });
        fireEvent.click(misskeyBtn);

        const sizeSelect = screen.getByLabelText("出力解像度") as HTMLSelectElement;
        expect(sizeSelect.value).toBe("256");
        expect(screen.getByRole("button", { name: /WebPをダウンロード/ })).toBeInTheDocument();
    });

    it("アニメーション効果を選択するとアニメGIF出力に切り替わること", () => {
        render(() => <EmojiGenerator />);
        const shakeBtn = screen.getByRole("button", { name: "ぷるぷる" });
        fireEvent.click(shakeBtn);

        expect(
            screen.getByRole("button", { name: /アニメGIFをダウンロード/ }),
        ).toBeInTheDocument();
        expect(screen.getByLabelText(/再生速度/)).toBeInTheDocument();
        expect(screen.getByLabelText(/フレーム数/)).toBeInTheDocument();
    });

    it("作成モードを画像から作成に切り替えると画像アップロードUIが表示されること", () => {
        render(() => <EmojiGenerator />);
        const imageModeBtn = screen.getByRole("button", { name: "画像から作成" });
        fireEvent.click(imageModeBtn);

        expect(
            screen.getByLabelText("絵文字にする画像ファイルを選択"),
        ).toBeInTheDocument();
        expect(screen.getByLabelText("切り抜き形状")).toBeInTheDocument();
        expect(screen.getByLabelText("フィット方法")).toBeInTheDocument();
    });

    it("容量チェックボタンでプラットフォーム基準のステータスが表示されること", async () => {
        render(() => <EmojiGenerator />);
        const checkBtn = screen.getByRole("button", { name: "容量チェック" });
        fireEvent.click(checkBtn);

        const alert = await screen.findByText(/Slack 基準クリア/);
        expect(alert).toBeInTheDocument();
    });

    it("MisskeyやX等のSNS共有リンクと画像共有ボタンが表示されること", () => {
        render(() => <EmojiGenerator />);
        expect(screen.getByRole("button", { name: "画像を共有/コピー" })).toBeInTheDocument();

        const misskeyLink = screen.getByRole("link", { name: "Misskeyでシェア" });
        expect(misskeyLink).toHaveAttribute("rel", "noopener noreferrer");
        expect(misskeyLink.getAttribute("href")).toContain("https://misskey-hub.net/share/");
        expect(misskeyLink.getAttribute("href")).toContain("emoji-generator");

        expect(screen.getByRole("link", { name: "Xでシェア" })).toBeInTheDocument();
        expect(screen.getByRole("link", { name: "Blueskyでシェア" })).toBeInTheDocument();
        expect(screen.getByRole("link", { name: "Threadsでシェア" })).toBeInTheDocument();
        expect(screen.getByRole("link", { name: "Mastodonでシェア" })).toBeInTheDocument();
    });

    it("ダウンロードを2回連続で実行しても2回目以降も正常に保存できること", async () => {
        const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
        render(() => <EmojiGenerator />);

        const downloadBtn = screen.getByRole("button", { name: /PNGをダウンロード/ });
        fireEvent.click(downloadBtn);
        await screen.findByText(/1回目|lgtm\.png/);

        fireEvent.click(downloadBtn);
        await screen.findByText(/lgtm\.png/);
        expect(clickSpy).toHaveBeenCalledTimes(2);
    });
});
