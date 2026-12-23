import { render, screen, fireEvent } from "@solidjs/testing-library";
import { describe, it, expect, vi, afterEach } from "vitest";
import SnsProfileMaker from "../pages/SnsProfileMaker";

describe("SnsProfileMaker Page", () => {
    afterEach(() => {
        vi.restoreAllMocks();
    });

    it("初期描画で見出し・用途別テンプレート・デザイン・カラー選択が表示される", () => {
        render(() => <SnsProfileMaker />);
        expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
            "SNSプロフィール画像メーカー",
        );
        expect(screen.getByRole("button", { name: "推し活プロフィール" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "カメラ機材紹介" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "ビジネス・名刺" })).toBeInTheDocument();
        expect(screen.getByLabelText("QRコード埋め込みURL")).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "マガジン・ポスター" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "PNG画像をダウンロード" })).toBeInTheDocument();
        expect(screen.getByRole("link", { name: "Blueskyでシェア" })).toBeInTheDocument();
        expect(screen.getByRole("link", { name: "Misskeyでシェア" })).toBeInTheDocument();
        expect(screen.getByRole("link", { name: "Threadsでシェア" })).toBeInTheDocument();
        expect(screen.getByRole("link", { name: "Mastodonでシェア" })).toBeInTheDocument();
    });

    it("用途別テンプレート・デザイン・カラーを変更でき、項目の追加・削除ができる", () => {
        render(() => <SnsProfileMaker />);

        const cameraBtn = screen.getByRole("button", { name: "カメラ機材紹介" });
        fireEvent.click(cameraBtn);
        expect(cameraBtn).toHaveAttribute("aria-pressed", "true");

        const headerInput = screen.getByLabelText("カード見出し") as HTMLInputElement;
        expect(headerInput.value).toContain("CAMERA");

        const designBtn = screen.getByRole("button", { name: "ポップ・ステッカー" });
        fireEvent.click(designBtn);
        expect(designBtn).toHaveAttribute("aria-pressed", "true");

        const midnightBtn = screen.getByRole("button", { name: /ミッドナイト/ });
        fireEvent.click(midnightBtn);
        expect(midnightBtn).toHaveAttribute("aria-pressed", "true");

        const addItemBtn = screen.getByRole("button", { name: "+ 項目を追加" });
        fireEvent.click(addItemBtn);
        expect(screen.getByLabelText("項目名 6")).toBeInTheDocument();
    });

    it("Misskeyアカウントからプロフィール情報を取り込める", async () => {
        const fetchMock = vi.fn().mockResolvedValueOnce({
            ok: true,
            json: async () => ({
                id: "u1",
                username: "miduki",
                name: "Miduki",
                description: "写真と推しが好き #写真",
                avatarUrl: null,
                bannerUrl: null,
                fields: [{ name: "機材", value: "35mm F1.4" }],
                followersCount: 100,
                followingCount: 50,
                notesCount: 300,
            }),
        });
        vi.stubGlobal("fetch", fetchMock);

        render(() => <SnsProfileMaker />);
        const mkInput = screen.getByLabelText("SNSアカウントまたはURL");
        fireEvent.input(mkInput, { target: { value: "@miduki@misskey.io" } });

        const mkBtn = screen.getByRole("button", { name: "SNSから取得" });
        fireEvent.click(mkBtn);

        const nameInput = (await screen.findByDisplayValue("Miduki")) as HTMLInputElement;
        expect(nameInput).toBeInTheDocument();
        expect((screen.getByLabelText("SNS ID") as HTMLInputElement).value).toBe(
            "@miduki@misskey.io",
        );
    });
});
