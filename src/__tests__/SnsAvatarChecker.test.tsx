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

    it("複数SNSを選択して一括書き出しできるUIが表示され、全選択・選択解除が動作する", () => {
        render(() => <SnsAvatarChecker />);

        expect(
            screen.getByRole("heading", { level: 2, name: /指定したSNSでまとめて一括書き出し/ }),
        ).toBeInTheDocument();

        const batchIconBtn = screen.getByRole("button", { name: /選択SNSのアイコンを一括書き出し/ });
        expect(batchIconBtn).toHaveTextContent("(3件)");

        fireEvent.click(screen.getByRole("button", { name: "すべて選択" }));
        expect(batchIconBtn).toHaveTextContent("(6件)");

        fireEvent.click(screen.getByRole("button", { name: "選択解除" }));
        expect(batchIconBtn).toHaveTextContent("(0件)");
        expect(batchIconBtn).toBeDisabled();
    });
});
