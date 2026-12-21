import { render, screen, fireEvent } from "@solidjs/testing-library";
import { describe, it, expect, beforeEach, vi } from "vitest";
import FaviconGenerator from "../pages/FaviconGenerator";

describe("FaviconGenerator Page", () => {
    beforeEach(() => {
        vi.restoreAllMocks();
        const mockCtx = new Proxy(
            {} as Record<string, unknown>,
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
    });

    it("初期描画で見出し・プレビュー・角丸プリセット・HTMLスニペットが表示されること", () => {
        render(() => <FaviconGenerator />);
        expect(screen.getByRole("heading", { level: 1 })).toBeInTheDocument();
        expect(screen.getByLabelText("アイコンプレビューと保存")).toBeInTheDocument();
        expect(screen.getByRole("group", { name: "角丸プリセット" })).toBeInTheDocument();
        expect(screen.getByLabelText("HTML headスニペット")).toBeInTheDocument();
    });

    it("角丸プリセットや背景モードを切り替えられること", () => {
        render(() => <FaviconGenerator />);
        const circleBtn = screen.getByRole("button", { name: "丸型" });
        fireEvent.click(circleBtn);
        expect(circleBtn).toHaveClass("ba-btn--primary");

        const solidBtn = screen.getByRole("button", { name: "背景色あり" });
        fireEvent.click(solidBtn);
        expect(solidBtn).toHaveClass("ba-btn--primary");
        expect(screen.getByLabelText("ファビコン背景色")).toBeInTheDocument();
    });
});
