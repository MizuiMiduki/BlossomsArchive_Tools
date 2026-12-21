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

    it("初期描画で見出し・プレビュー・かんたん操作ボタン・保存ボタンが表示されること", () => {
        render(() => <EmojiGenerator />);
        expect(
            screen.getByRole("heading", { level: 1, name: "カスタム絵文字ジェネレーター" }),
        ).toBeInTheDocument();
        expect(screen.getByLabelText("カスタム絵文字プレビュー")).toBeInTheDocument();
        expect(screen.getByLabelText("チャット表示サイズプレビュー")).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "文字色 あか" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "好きな文字色をえらぶ" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "白フチ" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: /PNGを保存/ })).toBeInTheDocument();
    });

    it("プラットフォームを Misskey に切り替えると解像度256px・WebP保存に切り替わること", () => {
        render(() => <EmojiGenerator />);
        const misskeyBtn = screen.getByRole("button", { name: "Misskey" });
        fireEvent.click(misskeyBtn);

        const sizeSelect = screen.getByLabelText("出力解像度") as HTMLSelectElement;
        expect(sizeSelect.value).toBe("256");
        expect(screen.getByRole("button", { name: /WebPを保存/ })).toBeInTheDocument();
    });

    it("アニメーション効果を選択するとアニメGIF保存に切り替わること", () => {
        render(() => <EmojiGenerator />);
        const shakeBtn = screen.getByRole("button", { name: "ぷるぷる" });
        fireEvent.click(shakeBtn);

        expect(
            screen.getByRole("button", { name: /アニメGIFを保存/ }),
        ).toBeInTheDocument();
        expect(screen.getByLabelText(/動きの速さ/)).toBeInTheDocument();
        expect(screen.getByLabelText(/フレーム数/)).toBeInTheDocument();
    });

    it("作成モードを画像から作るに切り替えると画像選択UIとかたちボタンが表示されること", () => {
        render(() => <EmojiGenerator />);
        const imageModeBtn = screen.getByRole("button", { name: "画像から作る" });
        fireEvent.click(imageModeBtn);

        expect(
            screen.getByLabelText("絵文字にする画像ファイルを選択"),
        ).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "かどまる" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "まる" })).toBeInTheDocument();
    });

    it("保存ボタン押下でSlack基準ステータスとファイル名が表示され、2回目以降も保存できること", async () => {
        const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
        render(() => <EmojiGenerator />);

        const saveBtn = screen.getByRole("button", { name: /PNGを保存/ });
        fireEvent.click(saveBtn);
        expect(await screen.findByText(/Slack 基準クリア/)).toBeInTheDocument();
        expect(await screen.findByText(/lgtm\.png/)).toBeInTheDocument();

        fireEvent.click(saveBtn);
        expect(await screen.findByText(/lgtm\.png/)).toBeInTheDocument();
        expect(clickSpy).toHaveBeenCalledTimes(2);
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
});
