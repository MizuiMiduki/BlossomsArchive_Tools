import { describe, expect, it, vi } from "vitest";
import {
    decodeProxyPayloadText,
    discoverFeedLinksFromHtml,
    fetchAndParseRssFeed,
    parseRssFeedText,
    sanitizeFeedHttpUrl,
    stripMarkupToPlainText,
} from "../utils/rssChecker";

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
      <description><![CDATA[<p>画像編集・動画編集・開発者向けツールを安全にブラウザ上で利用できます。</p>]]></description>
    </item>
    <item>
      <title>RSSチェッカーを公開しました</title>
      <link>https://tools.blossomsarchive.com/rss-checker/</link>
      <guid isPermaLink="false">ba-test-2</guid>
      <pubDate>Mon, 14 Dec 2026 12:00:00 +0900</pubDate>
      <description>RSS 2.0 / Atom / JSON Feed の中身を確認できます。</description>
    </item>
  </channel>
</rss>`;

describe("rssChecker utils", () => {
    it("RSS 2.0 フィードを正しくパースし診断結果が生成されること", () => {
        const parsed = parseRssFeedText(TEST_RSS_XML);
        expect(parsed.format).toBe("RSS 2.0");
        expect(parsed.title).toBe("BlossomsArchive Test Feed");
        expect(parsed.items).toHaveLength(2);
        expect(parsed.items[0].title).toBe("ブラウザ完結で使える無料Webツール集");
        expect(parsed.items[0].summary).toContain("画像編集・動画編集・開発者向けツール");
        expect(parsed.diagnostics.some((d) => d.code === "ALL_ITEMS_VALID")).toBe(true);
    });

    it("Atom 1.0 フィードを正しくパースできること", () => {
        const atom = `<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <title>Atom Test Feed</title>
  <link href="https://example.com/" rel="alternate" />
  <updated>2026-12-15T00:00:00Z</updated>
  <entry>
    <title>Atom Entry 1</title>
    <link href="https://example.com/posts/1" rel="alternate" />
    <id>urn:uuid:1234</id>
    <updated>2026-12-15T00:00:00Z</updated>
    <author><name>Mizui</name></author>
    <summary>テスト要約</summary>
  </entry>
</feed>`;
        const parsed = parseRssFeedText(atom);
        expect(parsed.format).toBe("Atom");
        expect(parsed.title).toBe("Atom Test Feed");
        expect(parsed.link).toBe("https://example.com/");
        expect(parsed.items[0].author).toBe("Mizui");
        expect(parsed.items[0].link).toBe("https://example.com/posts/1");
    });

    it("JSON Feed を正しくパースできること", () => {
        const jsonFeed = JSON.stringify({
            version: "https://jsonfeed.org/version/1.1",
            title: "JSON Feed Test",
            home_page_url: "https://example.com",
            items: [
                {
                    id: "1",
                    url: "https://example.com/1",
                    title: "JSON Item 1",
                    date_published: "2026-12-15T01:00:00Z",
                    content_html: "<p>Hello <b>World</b></p>",
                    tags: ["news"],
                },
            ],
        });
        const parsed = parseRssFeedText(jsonFeed);
        expect(parsed.format).toBe("JSON Feed");
        expect(parsed.items[0].summary).toBe("Hello World");
        expect(parsed.items[0].categories).toEqual(["news"]);
    });

    it("危険なURLスキームを拒否し、マークアップを安全に除去すること", () => {
        expect(sanitizeFeedHttpUrl("javascript:alert(1)")).toBe("");
        expect(sanitizeFeedHttpUrl("data:text/html,<script>alert(1)</script>")).toBe("");
        expect(sanitizeFeedHttpUrl("https://example.com/feed.xml")).toBe("https://example.com/feed.xml");
        expect(stripMarkupToPlainText("<p>Hello <script>bad</script>World</p>")).toBe("Hello bad World");
        expect(stripMarkupToPlainText("&amp;lt;script&amp;gt;")).toBe("&lt;script&gt;");
    });

    it("HTMLページ内の alternate フィードリンクを自動検出し、HTMLエラー時に明確なエラーを返すこと", async () => {
        const html = `<!doctype html><html><head><meta charset="utf-8"><link rel="alternate" type="application/rss+xml" href="/feed.xml"></head><body>hello</body></html>`;
        expect(discoverFeedLinksFromHtml(html, "https://example.com/blog/")).toEqual([
            "https://example.com/feed.xml",
        ]);

        const htmlOnly = `<!doctype html><html><head><meta charset="utf-8"></head><body>no feed</body></html>`;
        vi.stubGlobal(
            "fetch",
            vi.fn(async () => new Response(htmlOnly, { status: 200, headers: { "content-type": "text/html" } })),
        );

        await expect(fetchAndParseRssFeed("https://example.com/no-feed")).rejects.toThrow(
            /HTMLページを返しました/,
        );
        vi.unstubAllGlobals();
    });

    it("AllOrigins の Base64 Data URI レスポンスを正しくUTF-8デコードしてパースできること", async () => {
        const bytes = new TextEncoder().encode(TEST_RSS_XML);
        let binary = "";
        for (const b of bytes) binary += String.fromCharCode(b);
        const dataUri = `data:application/rss+xml;charset=utf-8;base64,${btoa(binary)}`;

        expect(decodeProxyPayloadText(dataUri)).toBe(TEST_RSS_XML);

        vi.stubGlobal(
            "fetch",
            vi.fn(async (url: string | URL) => {
                const parsedUrl = new URL(String(url));
                if (parsedUrl.hostname === "api.allorigins.win" && parsedUrl.pathname === "/get") {
                    return new Response(JSON.stringify({ contents: dataUri }), { status: 200 });
                }
                return new Response("Forbidden", { status: 403 });
            }),
        );

        const res = await fetchAndParseRssFeed("https://example.com/feed.xml");
        expect(res.parsed.title).toBe("BlossomsArchive Test Feed");
        expect(res.parsed.items).toHaveLength(2);
        vi.unstubAllGlobals();
    });

    it("RSS 1.0 (RDF) をパースでき、/rss-proxy.php が <?php を返した場合はフォールバックすること", async () => {
        const rdfXml = `<?xml version="1.0" encoding="utf-8" ?>
<rdf:RDF xmlns="http://purl.org/rss/1.0/" xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#" xmlns:dc="http://purl.org/dc/elements/1.1/">
  <channel rdf:about="https://example.com/">
    <title>RDF Test Feed</title>
    <link>https://example.com/</link>
    <description>RSS 1.0 テスト</description>
  </channel>
  <item rdf:about="https://example.com/1">
    <title>RDF Item 1</title>
    <link>https://example.com/1</link>
    <dc:date>2026-12-15T09:00:00+09:00</dc:date>
    <description>RDF 本文</description>
  </item>
</rdf:RDF>`;

        const parsedRdf = parseRssFeedText(rdfXml);
        expect(parsedRdf.format).toBe("RSS 1.0 (RDF)");
        expect(parsedRdf.items[0].title).toBe("RDF Item 1");

        vi.stubGlobal(
            "fetch",
            vi.fn(async (url: string | URL) => {
                const u = String(url);
                if (u.startsWith("/rss-proxy.php")) {
                    return new Response("<?php echo 'not executed';", { status: 200 });
                }
                const parsedUrl = new URL(u);
                if (parsedUrl.hostname === "api.allorigins.win" && parsedUrl.pathname === "/raw") {
                    return new Response(rdfXml, { status: 200 });
                }
                return new Response("Forbidden", { status: 403 });
            }),
        );

        const fetched = await fetchAndParseRssFeed("https://example.com/rdf.xml");
        expect(fetched.parsed.format).toBe("RSS 1.0 (RDF)");
        expect(fetched.parsed.title).toBe("RDF Test Feed");
        vi.unstubAllGlobals();
    });

    it("不正なXMLや空入力でエラーを送出し、不正日付にerror診断を出すこと", () => {
        expect(() => parseRssFeedText("")).toThrow();
        expect(() => parseRssFeedText("<rss><channel><title>broken")).toThrow();

        const badDateRss = `<?xml version="1.0"?>
<rss version="2.0"><channel><title>Test</title><link>https://example.com</link>
<item><title>Item</title><link>https://example.com/a</link><pubDate>not-a-date</pubDate></item>
</channel></rss>`;
        const parsed = parseRssFeedText(badDateRss);
        expect(parsed.diagnostics.some((d) => d.severity === "error" && d.code === "ITEM_INVALID_DATE")).toBe(true);
    });
});
