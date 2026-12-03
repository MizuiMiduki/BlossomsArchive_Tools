import { render, screen, fireEvent } from "@solidjs/testing-library";
import { describe, it, expect, vi, afterEach } from "vitest";
import SnsAnnouncementMaker from "../pages/SnsAnnouncementMaker";

describe("SnsAnnouncementMaker Page", () => {
    afterEach(() => {
        vi.restoreAllMocks();
    });

    it("初期描画で見出し・用途別テンプレート・デザイン・カラー選択が表示される", () => {
        render(() => <SnsAnnouncementMaker />);
        expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
            "SNS告知画像メーカー",
        );
        expect(screen.getByRole("button", { name: "イベントお品書き" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "配信・イベント告知" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "バナー・ショーケース" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "PNG画像をダウンロード" })).toBeInTheDocument();
        expect(screen.getByRole("link", { name: "Blueskyでシェア" })).toBeInTheDocument();
        expect(screen.getByRole("link", { name: "Misskeyでシェア" })).toBeInTheDocument();
        expect(screen.getByRole("link", { name: "Threadsでシェア" })).toBeInTheDocument();
        expect(screen.getByRole("link", { name: "Mastodonでシェア" })).toBeInTheDocument();
    });

    it("用途別テンプレート・デザイン・カラーを変更でき、項目を追加できる", () => {
        render(() => <SnsAnnouncementMaker />);

        const streamBtn = screen.getByRole("button", { name: "配信・イベント告知" });
        fireEvent.click(streamBtn);
        expect(streamBtn).toHaveAttribute("aria-pressed", "true");

        const badgeInput = screen.getByLabelText("バッジ") as HTMLInputElement;
        expect(badgeInput.value).toBe("LIVE ANNOUNCEMENT");

        const designBtn = screen.getByRole("button", { name: "ポップ・フレーム" });
        fireEvent.click(designBtn);
        expect(designBtn).toHaveAttribute("aria-pressed", "true");

        const sakuraBtn = screen.getByRole("button", { name: /さくらピンク/ });
        fireEvent.click(sakuraBtn);
        expect(sakuraBtn).toHaveAttribute("aria-pressed", "true");

        const addItemBtn = screen.getByRole("button", { name: "+ 項目を追加" });
        fireEvent.click(addItemBtn);
        expect(screen.getByLabelText("項目名 4")).toBeInTheDocument();
    });

    it("MisskeyノートURLから告知データを取り込める", async () => {
        const fetchMock = vi.fn().mockResolvedValueOnce({
            ok: true,
            json: async () => ({
                id: "9xyz1234",
                text: "冬コミお品書き公開！\n東1ホールでお待ちしています",
                createdAt: "2026-12-03T10:00:00.000Z",
                tags: ["冬コミ"],
                files: [],
                user: {
                    username: "creator",
                    name: "Creator",
                    host: "misskey.io",
                    avatarUrl: null,
                },
            }),
        });
        vi.stubGlobal("fetch", fetchMock);

        render(() => <SnsAnnouncementMaker />);
        const mkInput = screen.getByLabelText("SNS投稿URLまたはアカウント");
        fireEvent.input(mkInput, {
            target: { value: "https://misskey.io/notes/9xyz1234" },
        });

        const mkBtn = screen.getByRole("button", { name: "SNSから取得" });
        fireEvent.click(mkBtn);

        const titleInput = await screen.findByDisplayValue("冬コミお品書き公開！");
        expect(titleInput).toBeInTheDocument();
        expect(screen.getByDisplayValue("@creator@misskey.io")).toBeInTheDocument();
    });
});
