import { render, screen, fireEvent } from "@solidjs/testing-library";
import { describe, it, expect } from "vitest";
import SnsAvatarChecker from "../pages/SnsAvatarChecker";

describe("SnsAvatarChecker Page", () => {
    it("初期描画で見出し・全対応SNSボタン・丸型プレビューが表示される", () => {
        render(() => <SnsAvatarChecker />);
        expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
            "SNSアイコン・ヘッダー比率確認",
        );
        expect(screen.getByRole("button", { name: "X (Twitter)" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Bluesky" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Misskey" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Threads" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Mastodon" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "LINE" })).toBeInTheDocument();
    });

    it("SNS切り替えで仕様表記とヘッダー表示が連動する", () => {
        render(() => <SnsAvatarChecker />);

        fireEvent.click(screen.getByRole("button", { name: "Threads" }));
        expect(screen.getByText(/Threads にはプロフィールヘッダー画像がありません/)).toBeInTheDocument();

        fireEvent.click(screen.getByRole("button", { name: "LINE" }));
        expect(screen.getByText(/9:16 \(1080×1920\)/)).toBeInTheDocument();
    });
});
