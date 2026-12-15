import { fireEvent, render, screen } from "@solidjs/testing-library";
import { beforeEach, describe, expect, it, vi } from "vitest";
import RssChecker from "../pages/RssChecker";
import * as rssUtils from "../utils/rssChecker";

const TEST_RSS_XML = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>BlossomsArchive Test Feed</title>
    <link>https://tools.blossomsarchive.com/</link>
    <description>RSS 2.0 テストフィード</description>
    <item>
      <title>ブラウザ完結で使える無料Webツール集</title>
      <link>https://tools.blossomsarchive.com/</link>
      <guid isPermaLink="false">ba-test-1</guid>
      <pubDate>Tue, 15 Dec 2026 08:00:00 +0900</pubDate>
    </item>
    <item>
      <title>RSSチェッカーを公開しました</title>
      <link>https://tools.blossomsarchive.com/rss-checker/</link>
      <guid isPermaLink="false">ba-test-2</guid>
      <pubDate>Mon, 14 Dec 2026 12:00:00 +0900</pubDate>
    </item>
  </channel>
</rss>`;

describe("RssChecker page", () => {
    beforeEach(() => {
        vi.restoreAllMocks();
        try {
            localStorage.clear();
        } catch {
            // ignore
        }
    });

    it("XML直接貼り付けでパース・記事絞り込み・生ソース表示切替が動作しサンプルボタンが存在しないこと", async () => {
        render(() => <RssChecker />);
        expect(
            screen.getByRole("heading", { level: 1, name: "RSSチェッカー・フィード検証" }),
        ).toBeInTheDocument();
        expect(screen.queryByRole("button", { name: /サンプル/ })).not.toBeInTheDocument();

        fireEvent.click(screen.getByRole("tab", { name: "XML / JSON 直接貼り付け" }));
        fireEvent.input(screen.getByLabelText("RSSまたはAtomのXML/JSONソース"), {
            target: { value: TEST_RSS_XML },
        });
        fireEvent.click(screen.getByRole("button", { name: "ソースを解析する" }));

        expect(await screen.findByText("BlossomsArchive Test Feed")).toBeInTheDocument();
        expect(screen.getByText("記事一覧（2 / 2 件）")).toBeInTheDocument();

        const filterInput = screen.getByLabelText("記事一覧を絞り込み");
        fireEvent.input(filterInput, { target: { value: "RSSチェッカー" } });
        expect(screen.getByText("記事一覧（1 / 2 件）")).toBeInTheDocument();

        fireEvent.click(screen.getByRole("button", { name: "生ソースを表示" }));
        expect(screen.getByRole("button", { name: "生ソースを隠す" })).toBeInTheDocument();
    });

    it("URL指定フォームからRSSを取得して解析結果を表示できること", async () => {
        const mockParsed = rssUtils.parseRssFeedText(TEST_RSS_XML);
        const fetchSpy = vi
            .spyOn(rssUtils, "fetchAndParseRssFeed")
            .mockResolvedValue({ parsed: mockParsed, finalUrl: "https://example.com/feed.xml" });

        render(() => <RssChecker />);

        const urlInput = screen.getByLabelText("RSSフィードのURL");
        fireEvent.input(urlInput, { target: { value: "https://example.com/feed.xml" } });
        fireEvent.click(screen.getByRole("button", { name: "RSSをチェック" }));

        expect(await screen.findByText("取得元: https://example.com/feed.xml")).toBeInTheDocument();
        expect(fetchSpy).toHaveBeenCalledWith("https://example.com/feed.xml");
    });

    it("入力したRSS URLがlocalStorageに保存され、再描画（リロード相当）後も復元されること", () => {
        const firstRender = render(() => <RssChecker />);
        const urlInput = screen.getByLabelText("RSSフィードのURL") as HTMLInputElement;
        fireEvent.input(urlInput, { target: { value: "https://dic.nicovideo.jp/feed/rss/n/a" } });
        firstRender.unmount();

        render(() => <RssChecker />);
        const restoredInput = screen.getByLabelText("RSSフィードのURL") as HTMLInputElement;
        expect(restoredInput.value).toBe("https://dic.nicovideo.jp/feed/rss/n/a");
    });
});
