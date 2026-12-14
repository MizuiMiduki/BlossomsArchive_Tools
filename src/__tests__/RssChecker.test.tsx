import { fireEvent, render, screen } from "@solidjs/testing-library";
import { beforeEach, describe, expect, it, vi } from "vitest";
import RssChecker from "../pages/RssChecker";
import * as rssUtils from "../utils/rssChecker";

describe("RssChecker page", () => {
    beforeEach(() => {
        vi.restoreAllMocks();
    });

    it("サンプル読込・記事絞り込み・生ソース表示切替が動作すること", async () => {
        render(() => <RssChecker />);
        expect(
            screen.getByRole("heading", { level: 1, name: "RSSチェッカー・フィード検証" }),
        ).toBeInTheDocument();

        fireEvent.click(screen.getByRole("button", { name: "サンプルを読み込む" }));

        expect(await screen.findByText("BlossomsArchive Sample Feed")).toBeInTheDocument();
        expect(screen.getByText("記事一覧（2 / 2 件）")).toBeInTheDocument();

        const filterInput = screen.getByLabelText("記事一覧を絞り込み");
        fireEvent.input(filterInput, { target: { value: "RSSチェッカー" } });
        expect(screen.getByText("記事一覧（1 / 2 件）")).toBeInTheDocument();

        fireEvent.click(screen.getByRole("button", { name: "生ソースを表示" }));
        expect(screen.getByRole("button", { name: "生ソースを隠す" })).toBeInTheDocument();
    });

    it("URL指定フォームからRSSを取得して解析結果を表示できること", async () => {
        const mockParsed = rssUtils.parseRssFeedText(rssUtils.SAMPLE_RSS_XML);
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
});
