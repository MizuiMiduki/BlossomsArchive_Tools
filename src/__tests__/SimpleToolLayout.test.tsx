import { render, screen, fireEvent } from "@solidjs/testing-library";
import { describe, it, expect } from "vitest";
import { SimpleToolLayout, SnsShareIconBar } from "../components/SimpleToolLayout";
import { buildSnsShareLinks } from "../utils/snsShare";

describe("SimpleToolLayout & SnsShareIconBar", () => {
    it("2カラムのプレビューとコントロール領域、見出しh1、お気に入りボタンが描画されること", () => {
        render(() => (
            <SimpleToolLayout
                toolPath="/calculator"
                title="テストツール"
                description="テスト用の説明文です。"
                preview={<div>プレビュー領域</div>}
                controls={<div>コントロール領域</div>}
            />
        ));

        expect(screen.getByRole("heading", { level: 1, name: "テストツール" })).toBeInTheDocument();
        expect(screen.getByText("プレビュー領域")).toBeInTheDocument();
        expect(screen.getByText("コントロール領域")).toBeInTheDocument();

        const favBtn = screen.getByRole("button", { name: /お気に入り/ });
        expect(favBtn).toHaveAttribute("aria-pressed", "false");
        fireEvent.click(favBtn);
        expect(favBtn).toHaveAttribute("aria-pressed", "true");
    });

    it("SnsShareIconBar がアイコンのみのリンク（aria-label・noopener noreferrer）を描画すること", () => {
        const links = buildSnsShareLinks("シェアテスト", "/emoji-generator");
        render(() => <SnsShareIconBar links={links} />);

        const misskey = screen.getByRole("link", { name: "Misskeyでシェア" });
        expect(misskey).toHaveAttribute("rel", "noopener noreferrer");
        expect(misskey.textContent?.trim()).toBe("");
        expect(misskey.querySelector("svg")).not.toBeNull();
        expect(screen.getByRole("link", { name: "Xでシェア" })).toBeInTheDocument();
        expect(screen.getByRole("link", { name: "Blueskyでシェア" })).toBeInTheDocument();
        expect(screen.getByRole("link", { name: "Threadsでシェア" })).toBeInTheDocument();
        expect(screen.getByRole("link", { name: "Mastodonでシェア" })).toBeInTheDocument();
    });
});
