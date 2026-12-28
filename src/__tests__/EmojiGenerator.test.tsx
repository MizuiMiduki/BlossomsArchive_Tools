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
        expect(screen.getByRole("button", { name: "文字色 赤" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "カスタム文字色を選択" })).toBeInTheDocument();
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

    it("作成モードを画像に切り替えると画像選択UIと形状ボタンが表示されること", () => {
        render(() => <EmojiGenerator />);
        const imageModeBtn = screen.getByRole("button", { name: "画像" });
        fireEvent.click(imageModeBtn);

        expect(
            screen.getByLabelText("絵文字にする画像ファイルを選択"),
        ).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "角丸" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "丸型" })).toBeInTheDocument();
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

    it("グラデ・影あり・ななめ・デコレーション・速さプリセットが操作できること", () => {
        render(() => <EmojiGenerator />);
        fireEvent.click(screen.getByRole("button", { name: "グラデ" }));
        expect(screen.getByLabelText("グラデーション終端色")).toBeInTheDocument();

        fireEvent.click(screen.getByRole("button", { name: "影あり" }));
        fireEvent.click(screen.getByRole("button", { name: "ななめ" }));
        expect(screen.getByRole("group", { name: "文字揃え" })).toBeInTheDocument();
        const leftBtn = screen.getByRole("button", { name: "左揃え" });
        const centerBtn = screen.getByRole("button", { name: "中央揃え" });
        const rightBtn = screen.getByRole("button", { name: "右揃え" });
        expect(centerBtn).toHaveClass("ba-btn--primary");
        fireEvent.click(leftBtn);
        expect(leftBtn).toHaveClass("ba-btn--primary");
        fireEvent.click(rightBtn);
        expect(rightBtn).toHaveClass("ba-btn--primary");
        fireEvent.click(centerBtn);
        expect(centerBtn).toHaveClass("ba-btn--primary");

        fireEvent.click(screen.getByRole("button", { name: "スタンプ風" }));
        fireEvent.click(screen.getByRole("button", { name: "お気に入りに保存" }));
        expect(screen.getByRole("group", { name: "保存済み絵文字設定" })).toBeInTheDocument();
        const delBtn = screen.getByRole("button", { name: /を削除$/ });
        fireEvent.click(delBtn);
        fireEvent.click(screen.getByRole("button", { name: "キラキラ" }));
        fireEvent.click(screen.getByRole("button", { name: "集中線" }));
        fireEvent.click(screen.getByRole("button", { name: "ハート" }));

        fireEvent.click(screen.getByRole("button", { name: "ぷるぷる" }));
        expect(screen.getByRole("button", { name: "ゆっくり" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "はやい" })).toBeInTheDocument();
        fireEvent.click(screen.getByRole("button", { name: "はやい" }));
    });

    it("画像モードで位置調整ボタンが表示・操作できること", () => {
        render(() => <EmojiGenerator />);
        fireEvent.click(screen.getByRole("button", { name: "画像" }));
        expect(screen.getByRole("button", { name: "画像を左へ移動" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "中央リセット" })).toBeInTheDocument();
        fireEvent.click(screen.getByRole("button", { name: "画像を左へ移動" }));
        fireEvent.click(screen.getByRole("button", { name: "中央リセット" }));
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

        const xSvg = screen.getByRole("link", { name: "Xでシェア" }).querySelector("svg");
        expect(xSvg).toHaveAttribute("fill", "currentColor");
    });

    it("ダークモード時はプレビュー背景の初期値がダークモードになること", () => {
        document.documentElement.setAttribute("data-theme", "dark");
        try {
            render(() => <EmojiGenerator />);
            expect(screen.getByRole("button", { name: "ライト背景" })).toBeInTheDocument();
        } finally {
            document.documentElement.removeAttribute("data-theme");
        }
    });

    it("文字入力を変更すると保存ファイル名もlgtm固定ではなく入力内容に追従すること", async () => {
        render(() => <EmojiGenerator />);
        const textInput = screen.getByLabelText("テキスト（改行で複数行）") as HTMLTextAreaElement;
        fireEvent.input(textInput, { target: { value: "了解！" } });

        const exportBtn = screen.getByRole("button", { name: /PNGを保存/ });
        fireEvent.click(exportBtn);

        await new Promise((r) => setTimeout(r, 30));
        expect(screen.getByText(/了解！\.png/)).toBeInTheDocument();
    });
});
