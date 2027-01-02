import { render, screen, fireEvent } from "@solidjs/testing-library";
import { describe, expect, it } from "vitest";
import ScheduleText from "../pages/ScheduleText";

describe("ScheduleText Page", () => {
    it("初期描画で見出し・候補日メッセージ・関連ツール導線が表示されること", () => {
        render(() => <ScheduleText />);
        expect(screen.getByRole("heading", { level: 1 })).toBeInTheDocument();
        const textarea = screen.getByLabelText("生成されたメッセージ") as HTMLTextAreaElement;
        expect(textarea.value).toContain("お世話になっております。");
        expect(screen.getByRole("link", { name: /日付・時差計算機/ })).toHaveAttribute(
            "href",
            "/date-timezone/",
        );
    });

    it("文体と時間帯ボタンを切り替えるとメッセージが更新されること", () => {
        render(() => <ScheduleText />);
        fireEvent.click(screen.getByRole("button", { name: "配信・コラボ" }));
        fireEvent.click(screen.getByRole("button", { name: "21:00〜23:00" }));

        const textarea = screen.getByLabelText("生成されたメッセージ") as HTMLTextAreaElement;
        expect(textarea.value).toContain("コラボ・配信の日程候補です");
        expect(textarea.value).toContain("21:00〜23:00");
    });
});
