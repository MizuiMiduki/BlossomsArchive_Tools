import { render, screen, fireEvent } from "@solidjs/testing-library";
import { describe, it, expect } from "vitest";
import AgeEraTable from "../pages/AgeEraTable";

describe("AgeEraTable Page", () => {
    it("初期描画で見出し・年齢計算・学歴タイムライン・早見表が表示される", () => {
        render(() => <AgeEraTable />);
        expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
            "年齢・和暦・干支・学歴早見表",
        );
        expect(screen.getByText("小学校 入学")).toBeInTheDocument();
        expect(screen.getByText("大学（4年制）卒業")).toBeInTheDocument();
        expect(screen.getByText("令和8年")).toBeInTheDocument();
    });

    it("和暦逆引きと早見表の検索・フィルターが動作する", () => {
        render(() => <AgeEraTable />);

        const eraSelect = screen.getByLabelText("元号を選択") as HTMLSelectElement;
        fireEvent.change(eraSelect, { target: { value: "showa" } });
        fireEvent.input(screen.getByLabelText("和暦の年"), { target: { value: "60" } });
        expect((screen.getByLabelText("生年月日") as HTMLInputElement).value).toBe("1985-04-15");

        const searchBox = screen.getByLabelText("早見表を検索");
        fireEvent.input(searchBox, { target: { value: "昭和60年" } });
        expect(screen.getByText("1985年")).toBeInTheDocument();
    });
});
