import { render, screen, fireEvent } from "@solidjs/testing-library";
import { describe, it, expect, beforeEach } from "vitest";
import ObsOverlay from "../pages/ObsOverlay";

describe("ObsOverlay Page", () => {
    beforeEach(() => {
        window.history.replaceState(null, "", "/obs-overlay");
    });

    it("通常設定モードで見出し・ウィジェット切替・OBS用URLが表示される", () => {
        render(() => <ObsOverlay />);
        expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
            "OBS配信用時計・タイマー・枠",
        );

        const urlInput = screen.getByLabelText("OBSブラウザソース用URL") as HTMLInputElement;
        expect(urlInput.value).toContain("obs=1");

        fireEvent.click(screen.getByRole("button", { name: "時計のみ" }));
        expect(urlInput.value).toContain("mode=clock");

        const fontSelect = screen.getByLabelText("フォント選択") as HTMLSelectElement;
        expect(fontSelect.options.length).toBe(9);
        fireEvent.change(fontSelect, { target: { value: "hud_tech" } });
        expect(urlInput.value).toContain("font=hud_tech");

        // すべて表示に戻してから並び順を変更
        fireEvent.click(screen.getByRole("button", { name: "すべて表示" }));
        fireEvent.click(screen.getByRole("button", { name: "デジタル時計を下へ" }));
        expect(urlInput.value).toContain("order=timer%2Cclock%2Ccomment");
    });

    it("obs=1 パラメータ指定時はOBSブラウザソース専用の純粋表示モードになる", () => {
        window.history.replaceState(
            null,
            "",
            "/obs-overlay?obs=1&mode=comment&title=TEST_CHAT",
        );
        render(() => <ObsOverlay />);
        expect(screen.getByText("TEST_CHAT")).toBeInTheDocument();
        expect(screen.queryByLabelText("OBSブラウザソース用URL")).not.toBeInTheDocument();
    });
});
