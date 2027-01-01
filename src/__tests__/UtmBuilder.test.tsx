import { describe, it, expect } from "vitest";
import { render, screen, fireEvent } from "@solidjs/testing-library";
import UtmBuilder from "../pages/UtmBuilder";

describe("UtmBuilder Page", () => {
    it("初期描画で見出しとUTM付きURLが出力されること", () => {
        render(() => <UtmBuilder />);
        expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
            "UTMパラメータ生成・URL解析ビルダー",
        );
        const out = screen.getByTestId("utm-output") as HTMLTextAreaElement;
        expect(out.value).toContain("utm_source=x");
        expect(out.value).toContain("utm_medium=social");
    });

    it("プリセットボタンでパラメータが即座に更新されること", () => {
        render(() => <UtmBuilder />);
        fireEvent.click(screen.getByRole("button", { name: "google" }));
        fireEvent.click(screen.getByRole("button", { name: "cpc" }));
        const out = screen.getByTestId("utm-output") as HTMLTextAreaElement;
        expect(out.value).toContain("utm_source=google");
        expect(out.value).toContain("utm_medium=cpc");
    });
});
