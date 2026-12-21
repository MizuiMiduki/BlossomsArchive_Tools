import { render, screen, fireEvent } from "@solidjs/testing-library";
import { describe, it, expect, beforeEach, vi } from "vitest";
import ScreenshotMockup from "../pages/ScreenshotMockup";

describe("ScreenshotMockup Page", () => {
    beforeEach(() => {
        vi.restoreAllMocks();
        const mockCtx = new Proxy(
            {
                createLinearGradient: () => ({ addColorStop: vi.fn() }),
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
    });

    it("初期描画で見出し・プレビュー・背景/フレーム/比率の選択ボタンが表示されること", () => {
        render(() => <ScreenshotMockup />);
        expect(screen.getByRole("heading", { level: 1 })).toBeInTheDocument();
        expect(screen.getByLabelText("モックアッププレビュー")).toBeInTheDocument();
        expect(screen.getByRole("group", { name: "背景スタイル" })).toBeInTheDocument();
        expect(screen.getByRole("group", { name: "デバイス枠" })).toBeInTheDocument();
        expect(screen.getByRole("group", { name: "アスペクト比" })).toBeInTheDocument();
    });

    it("背景スタイル・デバイス枠・アスペクト比のワンタップ切り替えができること", () => {
        render(() => <ScreenshotMockup />);
        const dotsBtn = screen.getByRole("button", { name: "丸ボタン枠" });
        const classicBtn = screen.getByRole("button", { name: "標準ウィンドウ枠" });
        const browserBtn = screen.getByRole("button", { name: "ブラウザ枠" });
        expect(dotsBtn).toHaveClass("ba-btn--primary");
        fireEvent.click(classicBtn);
        expect(classicBtn).toHaveClass("ba-btn--primary");
        expect(dotsBtn).not.toHaveClass("ba-btn--primary");

        fireEvent.click(browserBtn);
        expect(browserBtn).toHaveClass("ba-btn--primary");

        const ratioBtn = screen.getByRole("button", { name: "16:9" });
        fireEvent.click(ratioBtn);
        expect(ratioBtn).toHaveClass("ba-btn--primary");
    });
});
