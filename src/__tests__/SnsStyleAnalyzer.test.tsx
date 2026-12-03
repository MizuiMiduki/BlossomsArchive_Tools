import { render, screen, fireEvent } from "@solidjs/testing-library";
import { describe, it, expect, vi, beforeEach } from "vitest";
import SnsStyleAnalyzer from "../pages/SnsStyleAnalyzer";

describe("SnsStyleAnalyzer Page", () => {
    beforeEach(() => {
        vi.restoreAllMocks();
    });

    it("初期状態でh1見出しとサンプル診断結果が表示されること", () => {
        render(() => <SnsStyleAnalyzer />);

        expect(
            screen.getByRole("heading", { level: 1, name: "投稿スタイル＆口癖・活動時間帯診断メーカー" }),
        ).toBeInTheDocument();
        expect(screen.getByText("解析対象: 8 件（時刻付き 8 件）")).toBeInTheDocument();
        expect(screen.getByText("深夜・フクロウ型 (23:00〜4:59)")).toBeInTheDocument();
        expect(screen.getByRole("img", { name: "0時から23時までの投稿頻度グラフ" })).toBeInTheDocument();
    });

    it("テキスト編集とプリセット切替、クリアボタンが正しく動作すること", () => {
        render(() => <SnsStyleAnalyzer />);

        const morningBtn = screen.getByRole("button", { name: "朝活エンジニア例" });
        fireEvent.click(morningBtn);
        expect(screen.getByText("朝活・モーニング型 (5:00〜10:59)")).toBeInTheDocument();

        const textarea = screen.getByLabelText("投稿ログ（1行1投稿・先頭に時刻があると活動時間帯も集計）");
        fireEvent.input(textarea, {
            target: {
                value: "テスト投稿かも！\nこれもテストかも！",
            },
        });
        expect(screen.getByText("解析対象: 2 件（時刻付き 0 件）")).toBeInTheDocument();

        const clearBtn = screen.getByRole("button", { name: "クリア" });
        fireEvent.click(clearBtn);
        expect(screen.getByText("データ待ち")).toBeInTheDocument();
    });
});
