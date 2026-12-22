import { render, screen, fireEvent } from "@solidjs/testing-library";
import { describe, it, expect } from "vitest";
import DateTimezoneCalculator from "../pages/DateTimezoneCalculator";

describe("DateTimezoneCalculator Page", () => {
    it("初期描画で見出し・計算結果・計算モードタブが表示されること", () => {
        render(() => <DateTimezoneCalculator />);
        expect(screen.getByRole("heading", { level: 1 })).toBeInTheDocument();
        expect(screen.getByLabelText("計算結果")).toBeInTheDocument();
        expect(screen.getByRole("group", { name: "計算モード" })).toBeInTheDocument();
    });

    it("計算モードを日数加減算や世界時計に切り替えられること", () => {
        render(() => <DateTimezoneCalculator />);
        const addTab = screen.getByRole("button", { name: "〇日後/前" });
        fireEvent.click(addTab);
        expect(addTab).toHaveClass("is-active");
        expect(screen.getByRole("group", { name: "期間の単位" })).toBeInTheDocument();

        const tzTab = screen.getByRole("button", { name: "時差変換" });
        fireEvent.click(tzTab);
        expect(tzTab).toHaveClass("is-active");
        expect(screen.getByRole("img", { name: "世界タイムゾーン地図" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "東京 (JST)" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "カイロ (EET)" })).toBeInTheDocument();

        const searchInput = screen.getByLabelText(/任意都市を追加/);
        fireEvent.input(searchInput, { target: { value: "バンコク" } });
        const citySelect = screen.getByRole("combobox", { name: "追加する都市を選択" });
        fireEvent.change(citySelect, { target: { value: "Asia/Bangkok" } });
        expect(screen.getByRole("button", { name: "バンコク (ICT)" })).toBeInTheDocument();

        const expandBtn = screen.getByRole("button", { name: "地図を拡大" });
        fireEvent.click(expandBtn);
        expect(screen.getByRole("img", { name: "拡大世界タイムゾーン地図" })).toBeInTheDocument();
        fireEvent.click(screen.getByRole("button", { name: "2x" }));
        fireEvent.click(screen.getByRole("button", { name: "閉じる" }));
    });
});
