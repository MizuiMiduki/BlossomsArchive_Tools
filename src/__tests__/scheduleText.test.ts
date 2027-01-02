import { describe, expect, it } from "vitest";
import {
    buildScheduleMessage,
    formatJapaneseDateLabel,
    getUpcomingDateOptions,
} from "../utils/scheduleText";

describe("scheduleText", () => {
    it("日付ラベルとビジネス敬語メッセージが正しく整形されること", () => {
        expect(formatJapaneseDateLabel("2027-01-05")).toBe("1月5日(火)");
        const msg = buildScheduleMessage(
            [{ dateStr: "2027-01-05", timeText: "19:00〜21:00" }],
            "business",
            "1時間程度",
        );
        expect(msg).toContain("お世話になっております。");
        expect(msg).toContain("・1月5日(火) 19:00〜21:00");
        expect(msg).toContain("所要時間目安: 1時間程度");
    });

    it("直近の日付候補を指定日数分生成できること", () => {
        const list = getUpcomingDateOptions(7, new Date(2027, 0, 2));
        expect(list).toHaveLength(7);
        expect(list[0].dateStr).toBe("2027-01-02");
    });
});
