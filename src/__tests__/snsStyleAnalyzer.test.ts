import { describe, it, expect, vi, beforeEach } from "vitest";
import {
    analyzePostsStyle,
    fetchPublicSnsPostsForAnalysis,
    parseRawPostsInput,
} from "../utils/snsStyleAnalyzer";

describe("snsStyleAnalyzer utility", () => {
    beforeEach(() => {
        vi.restoreAllMocks();
    });

    it("タイムスタンプ付き行と通常行、JSON配列を正しくパースできること", () => {
        const raw = [
            "2026-12-03 23:15 深夜の作業が捗るかも！！ #創作",
            "[07:30] おはようございます！",
            "時刻なしのテキスト行",
        ].join("\n");

        const entries = parseRawPostsInput(raw);
        expect(entries.length).toBe(3);
        expect(entries[0].text).toBe("深夜の作業が捗るかも！！ #創作");
        expect(entries[0].createdAt?.getHours()).toBe(23);
        expect(entries[1].createdAt?.getHours()).toBe(7);
        expect(entries[2].createdAt).toBeUndefined();

        const jsonEntries = parseRawPostsInput(
            JSON.stringify([{ text: "JSONからの投稿", createdAt: "2026-12-03T12:00:00Z" }]),
        );
        expect(jsonEntries.length).toBe(1);
        expect(jsonEntries[0].text).toBe("JSONからの投稿");
        expect(jsonEntries[0].createdAt).toBeInstanceOf(Date);
    });

    it("空入力時は0件の安全なデフォルト診断結果を返すこと", () => {
        const result = analyzePostsStyle([]);
        expect(result.postCount).toBe(0);
        expect(result.avgLength).toBe(0);
        expect(result.peakHour).toBeNull();
        expect(result.typeTitle).toBe("データ待ち");
    });

    it("深夜長文投稿を「深夜のこだわり語り手」として診断し、口癖と時間帯を集計すること", () => {
        const longText =
            "今日もイラストのライティング調整と背景の描き込みをずっと続けていました。こだわりの配色バランスがやっと理想の形になってきて最高です！ #イラスト制作";
        const entries = [
            { text: longText, createdAt: new Date(2026, 11, 1, 23, 30) },
            { text: `${longText} イラストの仕上げも頑張ります！`, createdAt: new Date(2026, 11, 2, 0, 15) },
            { text: `${longText} イラスト制作は深夜が集中できます。`, createdAt: new Date(2026, 11, 2, 23, 50) },
        ];

        const result = analyzePostsStyle(entries);
        expect(result.postCount).toBe(3);
        expect(result.timedPostCount).toBe(3);
        expect(result.typeTitle).toBe("深夜のこだわり語り手");
        expect(result.peakHour).toBe(23);
        expect(result.hourlyCounts[23]).toBe(2);
        expect(result.hourlyCounts[0]).toBe(1);
        expect(result.topPhrases.some((p) => p.word === "イラスト")).toBe(true);
        expect(result.topHashtags[0]?.word).toBe("#イラスト制作");
    });

    it("Bluesky公開フィードAPIから投稿を取得できること", async () => {
        const fetchMock = vi.fn().mockResolvedValue({
            ok: true,
            json: async () => ({
                feed: [
                    { post: { record: { text: "Blueskyからのテスト投稿です！", createdAt: "2026-12-03T10:00:00Z" } } },
                    { post: { record: { text: "2件目の投稿です。", createdAt: "2026-12-03T11:00:00Z" } } },
                ],
            }),
        });
        vi.stubGlobal("fetch", fetchMock);

        const fetched = await fetchPublicSnsPostsForAnalysis("https://bsky.app/profile/alice.bsky.social", "bluesky");
        expect(fetched.platform).toBe("bluesky");
        expect(fetched.posts.length).toBe(2);
        expect(fetched.posts[0].text).toBe("Blueskyからのテスト投稿です！");
    });

    it("Threads URL指定時はアカウント名と案内メッセージを返し、MetaエクスポートJSONもパースできること", async () => {
        const res = await fetchPublicSnsPostsForAnalysis("https://www.threads.net/@alice_dev", "threads");
        expect(res.platform).toBe("threads");
        expect(res.accountLabel).toBe("@alice_dev (Threads)");
        expect(res.notice).toContain("Threads");

        const threadsJson = JSON.stringify({
            text_post_app_text_posts: [
                {
                    media: [
                        {
                            title: "ThreadsエクスポートJSONの投稿テストかも！",
                            creation_timestamp: 1764770400,
                        },
                    ],
                },
            ],
        });
        const parsed = parseRawPostsInput(threadsJson);
        expect(parsed.length).toBe(1);
        expect(parsed[0].text).toBe("ThreadsエクスポートJSONの投稿テストかも！");
        expect(parsed[0].createdAt).toBeInstanceOf(Date);
    });
});
