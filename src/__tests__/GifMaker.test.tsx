import { render, screen, fireEvent } from "@solidjs/testing-library";
import { describe, it, expect } from "vitest";
import GifMaker from "../pages/GifMaker";

describe("GifMaker Page", () => {
    it("初期描画で見出し・GIF作成タブ・サイズプリセットが表示されること", () => {
        render(() => <GifMaker />);
        expect(screen.getByRole("heading", { level: 1 })).toBeInTheDocument();
        expect(screen.getByRole("group", { name: "GIF機能モード" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "480px" })).toHaveClass("ba-btn--primary");
    });

    it("GIFコマ抜き分解タブに切り替えられること", () => {
        render(() => <GifMaker />);
        const splitTab = screen.getByRole("button", { name: "GIFコマ抜き分解" });
        fireEvent.click(splitTab);
        expect(splitTab).toHaveClass("is-active");
        expect(screen.getByRole("button", { name: "GIFファイルを選択してコマ抜き" })).toBeInTheDocument();
    });

    it("静止画エフェクトタブに切り替えてエフェクト・強さ・速度を選択できること", () => {
        render(() => <GifMaker />);
        const effectTab = screen.getByRole("button", { name: "静止画エフェクト" });
        fireEvent.click(effectTab);
        expect(effectTab).toHaveClass("is-active");

        const sakuraBtn = screen.getByRole("button", { name: "桜吹雪" });
        fireEvent.click(sakuraBtn);
        expect(sakuraBtn).toHaveClass("ba-btn--primary");

        const richBtn = screen.getByRole("button", { name: "華やか" });
        fireEvent.click(richBtn);
        expect(richBtn).toHaveClass("ba-btn--primary");

        expect(screen.getByRole("button", { name: "エフェクトGIFを作成" })).toBeInTheDocument();
    });

    it("動画からGIF作成・GIFから動画変換タブに切り替えられること", () => {
        render(() => <GifMaker />);

        const v2gTab = screen.getByRole("button", { name: "動画からGIF作成" });
        fireEvent.click(v2gTab);
        expect(v2gTab).toHaveClass("is-active");
        expect(screen.getByRole("button", { name: "動画をGIFに変換" })).toBeDisabled();
        expect(screen.getByLabelText("開始位置 (秒)")).toBeInTheDocument();

        const g2vTab = screen.getByRole("button", { name: "GIFから動画変換" });
        fireEvent.click(g2vTab);
        expect(g2vTab).toHaveClass("is-active");
        expect(screen.getByRole("button", { name: "GIFを動画に変換" })).toBeDisabled();
        expect(screen.getByRole("button", { name: "2回" })).toHaveClass("ba-btn--primary");
        expect(screen.getByRole("link", { name: /透過画像・背景追加/ })).toHaveAttribute(
            "href",
            "/transparent-bg/",
        );
    });
});
