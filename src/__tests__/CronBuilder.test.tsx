import { describe, it, expect } from "vitest";
import { render, screen, fireEvent } from "@solidjs/testing-library";
import CronBuilder from "../pages/CronBuilder";

describe("CronBuilder Page", () => {
    it("初期描画で見出し・生成されたCron式・プリセットが表示されること", () => {
        render(() => <CronBuilder />);
        expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Cron式 GUIジェネレーター");
        expect(screen.getByTestId("cron-expression")).toHaveTextContent("0 9 * * 1-5");
        expect(screen.getByTestId("cron-meaning")).toHaveTextContent("平日(月〜金)");
    });

    it("プリセットクリックでCron式と意味が更新されること", () => {
        render(() => <CronBuilder />);
        fireEvent.click(screen.getByRole("button", { name: "5分ごと" }));
        expect(screen.getByTestId("cron-expression")).toHaveTextContent("*/5 * * * *");
        expect(screen.getByTestId("cron-meaning")).toHaveTextContent("5分ごと");
    });
});
