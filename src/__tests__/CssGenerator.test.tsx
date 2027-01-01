import { describe, it, expect } from "vitest";
import { render, screen, fireEvent } from "@solidjs/testing-library";
import CssGenerator from "../pages/CssGenerator";

describe("CssGenerator Page", () => {
    it("初期描画で見出しとgradient CSSが出力されること", () => {
        render(() => <CssGenerator />);
        expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
            "CSS グラデーション・Box-Shadow 生成",
        );
        const out = screen.getByTestId("css-output") as HTMLTextAreaElement;
        expect(out.value).toContain("linear-gradient(135deg");
    });

    it("Box-Shadowモード切替でCSS出力が切り替わること", () => {
        render(() => <CssGenerator />);
        fireEvent.click(screen.getByRole("button", { name: "Box-Shadow" }));
        const out = screen.getByTestId("css-output") as HTMLTextAreaElement;
        expect(out.value).toContain("box-shadow:");
    });
});
