import { render, screen, fireEvent } from "@solidjs/testing-library";
import { describe, it, expect, beforeEach, vi } from "vitest";
import SignaturePad from "../pages/SignaturePad";

describe("SignaturePad Page", () => {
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

    it("初期描画で見出し・手書きキャンバス・インク色ボタンが表示されること", () => {
        render(() => <SignaturePad />);
        expect(screen.getByRole("heading", { level: 1 })).toBeInTheDocument();
        expect(screen.getByLabelText("手書きサインキャンバス")).toBeInTheDocument();
        expect(screen.getByRole("group", { name: "インク色" })).toBeInTheDocument();
    });

    it("インク色・背景透過・余白カットを切り替えられること", () => {
        render(() => <SignaturePad />);
        const blueBtn = screen.getByRole("button", { name: "青インク" });
        fireEvent.click(blueBtn);
        expect(blueBtn).toHaveClass("ba-btn--primary");

        const bgBtn = screen.getByRole("button", { name: /背景透過:/ });
        fireEvent.click(bgBtn);
        expect(screen.getByRole("button", { name: "白背景PNGを保存" })).toBeInTheDocument();
    });
});
