import { render, screen, fireEvent } from "@solidjs/testing-library";
import { describe, it, expect, vi, beforeEach } from "vitest";
import SnsStyleAnalyzer from "../pages/SnsStyleAnalyzer";

describe("SnsStyleAnalyzer Page", () => {
    beforeEach(() => {
        vi.restoreAllMocks();
    });

    it("初期状態では入力欄が空でデータ待ちとなり、ログ入力で診断できること", () => {
        render(() => <SnsStyleAnalyzer />);

        expect(
            screen.getByRole("heading", { level: 1, name: "投稿スタイル＆口癖・活動時間帯診断メーカー" }),
        ).toBeInTheDocument();
        const textarea = screen.getByLabelText("投稿ログ（1行1投稿・先頭に時刻があると活動時間帯も集計）") as HTMLTextAreaElement;
        expect(textarea.value).toBe("");
        expect(screen.getByText("データ待ち")).toBeInTheDocument();

        fireEvent.input(textarea, {
            target: {
                value: [
                    "2026-12-01 23:18 深夜作業です",
                    "2026-12-02 00:42 進捗です",
                    "2026-12-02 01:15 完成かも",
                ].join("\n"),
            },
        });
        expect(screen.getByText("解析対象: 3 件（時刻付き 3 件）")).toBeInTheDocument();
        expect(screen.getByText("深夜・フクロウ型 (23:00〜4:59)")).toBeInTheDocument();
        expect(screen.getByRole("img", { name: "0時から23時までの投稿頻度グラフ" })).toBeInTheDocument();
    });

    it("テキスト編集とクリアボタンが正しく動作すること", () => {
        render(() => <SnsStyleAnalyzer />);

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

    it("プラットフォーム選択にMisskey/Mastodon/Bluesky/Threadsが揃い、Threads指定で案内が表示されること", async () => {
        render(() => <SnsStyleAnalyzer />);

        const select = screen.getByLabelText("SNSプラットフォーム選択") as HTMLSelectElement;
        const options = Array.from(select.options).map((o) => o.value);
        expect(options).toEqual(["auto", "misskey", "mastodon", "bluesky", "threads"]);

        const input = screen.getByLabelText("プロフィールURL / ハンドル");
        fireEvent.input(input, { target: { value: "https://www.threads.net/@sample_creator" } });
        fireEvent.change(select, { target: { value: "threads" } });

        const submitBtn = screen.getByRole("button", { name: "投稿を取得して診断" });
        fireEvent.click(submitBtn);

        expect(await screen.findByText(/@sample_creator \(Threads\) を設定しました/)).toBeInTheDocument();
    });
});
