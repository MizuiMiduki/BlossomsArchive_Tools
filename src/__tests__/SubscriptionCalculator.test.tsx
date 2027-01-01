import { describe, it, expect } from "vitest";
import { render, screen, fireEvent } from "@solidjs/testing-library";
import SubscriptionCalculator from "../pages/SubscriptionCalculator";

describe("SubscriptionCalculator Page", () => {
    it("初期描画で見出しと年間合計が表示されること", () => {
        render(() => <SubscriptionCalculator />);
        expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
            "サブスク・固定費 年間コスト計算機",
        );
        // 1490 + 1080 + 400 = 2970 * 12 = 35640
        expect(screen.getByTestId("sub-yearly")).toHaveTextContent("¥35,640");
    });

    it("サービス追加と削除で合計が即座に更新されること", () => {
        render(() => <SubscriptionCalculator />);
        fireEvent.input(screen.getByLabelText("新規サービス名"), { target: { value: "ジム" } });
        fireEvent.input(screen.getByLabelText("月額料金 (円)"), { target: { value: "3000" } });
        fireEvent.click(screen.getByRole("button", { name: "追加" }));
        expect(screen.getByTestId("sub-yearly")).toHaveTextContent("¥71,640");

        fireEvent.click(screen.getByRole("button", { name: "ジムを削除" }));
        expect(screen.getByTestId("sub-yearly")).toHaveTextContent("¥35,640");
    });
});
