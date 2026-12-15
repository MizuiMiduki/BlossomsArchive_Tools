import { fetchWithTimeout, normalizeFetchUrl } from "./htmlFetcher";

export type FeedFormat = "RSS 2.0" | "RSS 1.0 (RDF)" | "Atom" | "JSON Feed";

export type FeedDiagnosticSeverity = "ok" | "warning" | "error";

export interface FeedDiagnosticItem {
    severity: FeedDiagnosticSeverity;
    code: string;
    message: string;
}

export interface ParsedFeedItem {
    title: string;
    link: string;
    pubDate: string;
    pubTimestamp: number | null;
    author: string;
    guid: string;
    summary: string;
    categories: string[];
    enclosureUrl: string;
    enclosureType: string;
}

export interface ParsedFeedResult {
    format: FeedFormat;
    title: string;
    link: string;
    description: string;
    language: string;
    lastUpdated: string;
    generator: string;
    items: ParsedFeedItem[];
    diagnostics: FeedDiagnosticItem[];
    rawText: string;
}

export function sanitizeFeedHttpUrl(rawUrl: string): string {
    const trimmed = rawUrl.trim();
    if (!trimmed) return "";
    try {
        const parsed = new URL(trimmed);
        if (parsed.protocol === "http:" || parsed.protocol === "https:") {
            return parsed.href;
        }
        return "";
    } catch {
        return "";
    }
}

const HTML_ENTITY_MAP: Record<string, string> = {
    "&amp;": "&",
    "&lt;": "<",
    "&gt;": ">",
    "&quot;": '"',
    "&#39;": "'",
    "&apos;": "'",
    "&nbsp;": " ",
};

/**
 * HTML/XMLマークアップを文字単位スキャンで安全なプレーンテキストへ変換する
 * （単一パス正規表現による多文字サニタイズ回避のため文字単位走査を使用）
 */
export function stripMarkupToPlainText(input: string, maxLength = 240): string {
    if (!input) return "";
    let out = "";
    let inTag = false;
    let prevSpace = false;

    for (let i = 0; i < input.length; i++) {
        const ch = input[i];
        if (ch === "<") {
            inTag = true;
            if (!prevSpace && out.length > 0) {
                out += " ";
                prevSpace = true;
            }
            continue;
        }
        if (ch === ">") {
            inTag = false;
            continue;
        }
        if (inTag) continue;

        if (ch === "\r" || ch === "\n" || ch === "\t" || ch === " ") {
            if (!prevSpace && out.length > 0) {
                out += " ";
                prevSpace = true;
            }
        } else {
            out += ch;
            prevSpace = false;
        }
    }

    const decoded = out
        .replace(/&(?:amp|lt|gt|quot|#39|apos|nbsp);/g, (entity) => HTML_ENTITY_MAP[entity] ?? entity)
        .trim();

    if (decoded.length <= maxLength) return decoded;
    return `${decoded.slice(0, maxLength).trimEnd()}…`;
}

function getFirstDirectChildText(parent: Element, localNames: string[]): string {
    const targets = new Set(localNames.map((n) => n.toLowerCase()));
    const children = Array.from(parent.children);
    for (const child of children) {
        const local = (child.localName || child.nodeName || "").toLowerCase();
        if (targets.has(local)) {
            const text = child.textContent?.trim() ?? "";
            if (text) return text;
        }
    }
    return "";
}

function getElementsByLocalName(root: Document | Element, localName: string): Element[] {
    const target = localName.toLowerCase();
    const all = Array.from(root.getElementsByTagName("*"));
    return all.filter((el) => (el.localName || el.nodeName || "").toLowerCase() === target);
}

function parseTimestamp(dateStr: string): number | null {
    if (!dateStr.trim()) return null;
    const ms = Date.parse(dateStr.trim());
    return Number.isFinite(ms) ? ms : null;
}

function getAtomLinkHref(el: Element): string {
    const children = Array.from(el.children);
    const links = children.filter(
        (c) => (c.localName || c.nodeName || "").toLowerCase() === "link",
    );
    const alternate = links.find((l) => {
        const rel = (l.getAttribute("rel") || "alternate").toLowerCase();
        return rel === "alternate";
    });
    const chosen = alternate || links[0];
    if (!chosen) return "";
    return sanitizeFeedHttpUrl(chosen.getAttribute("href") || chosen.textContent || "");
}

function buildDiagnostics(feed: Omit<ParsedFeedResult, "diagnostics" | "rawText">): FeedDiagnosticItem[] {
    const list: FeedDiagnosticItem[] = [];

    list.push({
        severity: "ok",
        code: "FORMAT_DETECTED",
        message: `${feed.format} 形式で正常にパースされました。`,
    });

    if (!feed.title) {
        list.push({
            severity: "warning",
            code: "MISSING_FEED_TITLE",
            message: "フィード（チャンネル）のタイトルが設定されていません。",
        });
    }
    if (!feed.link) {
        list.push({
            severity: "warning",
            code: "MISSING_FEED_LINK",
            message: "フィードの公式サイトURL（link）が未設定、または無効なURLです。",
        });
    }
    if (!feed.description) {
        list.push({
            severity: "warning",
            code: "MISSING_FEED_DESCRIPTION",
            message: "フィードの概要（description / subtitle）が空です。",
        });
    }

    if (feed.items.length === 0) {
        list.push({
            severity: "warning",
            code: "NO_ITEMS",
            message: "記事（item / entry）が1件も含まれていません。",
        });
        return list;
    }

    let missingTitleCount = 0;
    let missingLinkCount = 0;
    let missingDateCount = 0;
    let invalidDateCount = 0;
    let missingGuidCount = 0;

    for (const item of feed.items) {
        if (!item.title) missingTitleCount++;
        if (!item.link) missingLinkCount++;
        if (!item.pubDate) {
            missingDateCount++;
        } else if (item.pubTimestamp === null) {
            invalidDateCount++;
        }
        if (!item.guid) missingGuidCount++;
    }

    if (missingTitleCount > 0) {
        list.push({
            severity: "warning",
            code: "ITEM_MISSING_TITLE",
            message: `${missingTitleCount} 件の記事でタイトルが欠損しています。`,
        });
    }
    if (missingLinkCount > 0) {
        list.push({
            severity: "warning",
            code: "ITEM_MISSING_LINK",
            message: `${missingLinkCount} 件の記事で有効なリンクURLが欠損しています。`,
        });
    }
    if (missingDateCount > 0) {
        list.push({
            severity: "warning",
            code: "ITEM_MISSING_DATE",
            message: `${missingDateCount} 件の記事で公開日時（pubDate / published / updated）が未設定です。`,
        });
    }
    if (invalidDateCount > 0) {
        list.push({
            severity: "error",
            code: "ITEM_INVALID_DATE",
            message: `${invalidDateCount} 件の記事で日付フォーマットを解釈できませんでした（RFC 822 または ISO 8601 を推奨）。`,
        });
    }
    if (missingGuidCount > 0) {
        list.push({
            severity: "warning",
            code: "ITEM_MISSING_GUID",
            message: `${missingGuidCount} 件の記事で一意識別子（guid / id）が未設定です。`,
        });
    }

    if (
        feed.title &&
        feed.link &&
        missingTitleCount === 0 &&
        missingLinkCount === 0 &&
        invalidDateCount === 0
    ) {
        list.push({
            severity: "ok",
            code: "ALL_ITEMS_VALID",
            message: `全 ${feed.items.length} 件の記事で必須項目（タイトル・URL・日付）が揃っています。`,
        });
    }

    return list;
}

function parseJsonFeed(rawText: string): ParsedFeedResult {
    let data: Record<string, unknown>;
    try {
        data = JSON.parse(rawText) as Record<string, unknown>;
    } catch {
        throw new Error("JSON Feed の構文が不正です。");
    }

    const version = typeof data.version === "string" ? data.version : "";
    const isJsonFeedVersion = (() => {
        try {
            return new URL(version).hostname === "jsonfeed.org";
        } catch {
            return false;
        }
    })();
    if (!isJsonFeedVersion && !Array.isArray(data.items)) {
        throw new Error("有効な JSON Feed 形式ではありません。");
    }

    const rawItems = Array.isArray(data.items) ? data.items : [];
    const items: ParsedFeedItem[] = rawItems.map((entry) => {
        const obj = (entry && typeof entry === "object" ? entry : {}) as Record<string, unknown>;
        const title = typeof obj.title === "string" ? obj.title.trim() : "";
        const link = sanitizeFeedHttpUrl(typeof obj.url === "string" ? obj.url : "");
        const pubDate =
            typeof obj.date_published === "string"
                ? obj.date_published
                : typeof obj.date_modified === "string"
                  ? obj.date_modified
                  : "";
        const rawSummary =
            typeof obj.summary === "string"
                ? obj.summary
                : typeof obj.content_text === "string"
                  ? obj.content_text
                  : typeof obj.content_html === "string"
                    ? obj.content_html
                    : "";
        const authorObj =
            obj.author && typeof obj.author === "object"
                ? (obj.author as Record<string, unknown>)
                : Array.isArray(obj.authors) && obj.authors[0] && typeof obj.authors[0] === "object"
                  ? (obj.authors[0] as Record<string, unknown>)
                  : null;
        const author = authorObj && typeof authorObj.name === "string" ? authorObj.name.trim() : "";
        const guid = typeof obj.id === "string" ? obj.id.trim() : "";
        const categories = Array.isArray(obj.tags)
            ? obj.tags.filter((t): t is string => typeof t === "string" && t.trim().length > 0)
            : [];
        const attachments = Array.isArray(obj.attachments) ? obj.attachments : [];
        const firstAttachment =
            attachments[0] && typeof attachments[0] === "object"
                ? (attachments[0] as Record<string, unknown>)
                : null;
        const enclosureUrl =
            firstAttachment && typeof firstAttachment.url === "string"
                ? sanitizeFeedHttpUrl(firstAttachment.url)
                : typeof obj.image === "string"
                  ? sanitizeFeedHttpUrl(obj.image)
                  : "";
        const enclosureType =
            firstAttachment && typeof firstAttachment.mime_type === "string"
                ? firstAttachment.mime_type
                : "";

        return {
            title,
            link,
            pubDate,
            pubTimestamp: parseTimestamp(pubDate),
            author,
            guid,
            summary: stripMarkupToPlainText(rawSummary),
            categories,
            enclosureUrl,
            enclosureType,
        };
    });

    const base = {
        format: "JSON Feed" as const,
        title: typeof data.title === "string" ? data.title.trim() : "",
        link: sanitizeFeedHttpUrl(typeof data.home_page_url === "string" ? data.home_page_url : ""),
        description: typeof data.description === "string" ? data.description.trim() : "",
        language: typeof data.language === "string" ? data.language.trim() : "",
        lastUpdated: items[0]?.pubDate || "",
        generator: "",
        items,
    };

    return {
        ...base,
        diagnostics: buildDiagnostics(base),
        rawText,
    };
}

export function parseRssFeedText(rawInput: string): ParsedFeedResult {
    const trimmed = rawInput.trim();
    if (!trimmed) {
        throw new Error("フィード内容が空です。URLを入力するかXML/JSONを貼り付けてください。");
    }

    if (trimmed.startsWith("{")) {
        return parseJsonFeed(trimmed);
    }

    const parser = new DOMParser();
    const doc = parser.parseFromString(trimmed, "application/xml");
    const parserErrors = doc.getElementsByTagName("parsererror");
    if (parserErrors.length > 0) {
        const errText = parserErrors[0]?.textContent?.trim() || "XML構文エラー";
        throw new Error(`XMLの解析に失敗しました: ${errText.slice(0, 140)}`);
    }

    const root = doc.documentElement;
    if (!root) {
        throw new Error("ルート要素が見つかりません。");
    }
    const rootName = (root.localName || root.nodeName || "").toLowerCase();

    // Atom 1.0
    if (rootName === "feed") {
        const entries = getElementsByLocalName(root, "entry");
        const items: ParsedFeedItem[] = entries.map((entry) => {
            const title = getFirstDirectChildText(entry, ["title"]);
            const link = getAtomLinkHref(entry);
            const pubDate = getFirstDirectChildText(entry, ["published", "updated"]);
            const rawSummary = getFirstDirectChildText(entry, ["summary", "content"]);
            const authorEl = Array.from(entry.children).find(
                (c) => (c.localName || c.nodeName || "").toLowerCase() === "author",
            );
            const author = authorEl ? getFirstDirectChildText(authorEl, ["name"]) : "";
            const guid = getFirstDirectChildText(entry, ["id"]);
            const categories = Array.from(entry.children)
                .filter((c) => (c.localName || c.nodeName || "").toLowerCase() === "category")
                .map((c) => (c.getAttribute("label") || c.getAttribute("term") || c.textContent || "").trim())
                .filter(Boolean);
            const enclosureEl = Array.from(entry.children).find(
                (c) =>
                    (c.localName || c.nodeName || "").toLowerCase() === "link" &&
                    (c.getAttribute("rel") || "").toLowerCase() === "enclosure",
            );
            const enclosureUrl = enclosureEl
                ? sanitizeFeedHttpUrl(enclosureEl.getAttribute("href") || "")
                : "";
            const enclosureType = enclosureEl?.getAttribute("type") || "";

            return {
                title,
                link,
                pubDate,
                pubTimestamp: parseTimestamp(pubDate),
                author,
                guid,
                summary: stripMarkupToPlainText(rawSummary),
                categories,
                enclosureUrl,
                enclosureType,
            };
        });

        const base = {
            format: "Atom" as const,
            title: getFirstDirectChildText(root, ["title"]),
            link: getAtomLinkHref(root),
            description: getFirstDirectChildText(root, ["subtitle", "tagline"]),
            language: root.getAttribute("xml:lang") || "",
            lastUpdated: getFirstDirectChildText(root, ["updated"]) || items[0]?.pubDate || "",
            generator: getFirstDirectChildText(root, ["generator"]),
            items,
        };

        return {
            ...base,
            diagnostics: buildDiagnostics(base),
            rawText: trimmed,
        };
    }

    // RSS 2.0 / RSS 1.0 (RDF)
    const isRdf = rootName === "rdf";
    const channel = getElementsByLocalName(root, "channel")[0] || root;
    const itemEls = getElementsByLocalName(root, "item");

    if (!isRdf && rootName !== "rss" && itemEls.length === 0) {
        throw new Error("RSS / Atom / JSON Feed の形式として認識できませんでした。");
    }

    const items: ParsedFeedItem[] = itemEls.map((itemEl) => {
        const title = getFirstDirectChildText(itemEl, ["title"]);
        const link = sanitizeFeedHttpUrl(getFirstDirectChildText(itemEl, ["link"]));
        const pubDate = getFirstDirectChildText(itemEl, ["pubDate", "date", "published", "updated"]);
        const rawSummary = getFirstDirectChildText(itemEl, ["description", "encoded", "summary"]);
        const author = getFirstDirectChildText(itemEl, ["author", "creator"]);
        const guid = getFirstDirectChildText(itemEl, ["guid", "id"]) || link;
        const categories = Array.from(itemEl.children)
            .filter((c) => (c.localName || c.nodeName || "").toLowerCase() === "category")
            .map((c) => (c.textContent || "").trim())
            .filter(Boolean);

        const enclosureEl = Array.from(itemEl.children).find((c) => {
            const name = (c.localName || c.nodeName || "").toLowerCase();
            return name === "enclosure" || name === "thumbnail" || name === "content";
        });
        const enclosureUrl = enclosureEl
            ? sanitizeFeedHttpUrl(enclosureEl.getAttribute("url") || "")
            : "";
        const enclosureType = enclosureEl?.getAttribute("type") || "";

        return {
            title,
            link,
            pubDate,
            pubTimestamp: parseTimestamp(pubDate),
            author,
            guid,
            summary: stripMarkupToPlainText(rawSummary),
            categories,
            enclosureUrl,
            enclosureType,
        };
    });

    const base = {
        format: (isRdf ? "RSS 1.0 (RDF)" : "RSS 2.0") as FeedFormat,
        title: getFirstDirectChildText(channel, ["title"]),
        link: sanitizeFeedHttpUrl(getFirstDirectChildText(channel, ["link"])),
        description: getFirstDirectChildText(channel, ["description", "subtitle"]),
        language: getFirstDirectChildText(channel, ["language"]),
        lastUpdated:
            getFirstDirectChildText(channel, ["lastBuildDate", "pubDate", "date"]) ||
            items[0]?.pubDate ||
            "",
        generator: getFirstDirectChildText(channel, ["generator"]),
        items,
    };

    return {
        ...base,
        diagnostics: buildDiagnostics(base),
        rawText: trimmed,
    };
}

export function decodeProxyPayloadText(raw: string): string {
    const trimmed = raw.trim();
    if (!trimmed.startsWith("data:")) return raw;
    const base64Marker = ";base64,";
    const idx = trimmed.indexOf(base64Marker);
    if (idx === -1) return raw;
    const header = trimmed.slice(5, idx).toLowerCase();
    const b64 = trimmed.slice(idx + base64Marker.length).trim();
    try {
        const binary = atob(b64);
        const bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i++) {
            bytes[i] = binary.charCodeAt(i);
        }
        const charsetMatch = header.match(/charset=([a-z0-9._-]+)/i);
        const encoding = charsetMatch?.[1] || "utf-8";
        try {
            return new TextDecoder(encoding).decode(bytes);
        } catch {
            return new TextDecoder("utf-8").decode(bytes);
        }
    } catch {
        return raw;
    }
}

function looksLikeHtmlDocument(text: string): boolean {
    const head = text.replace(/^\uFEFF/, "").trimStart().slice(0, 1024).toLowerCase();
    return (
        head.startsWith("<!doctype html") ||
        head.startsWith("<html") ||
        (head.includes("<head") && head.includes("<meta"))
    );
}

function looksLikeFeedContent(text: string): boolean {
    const trimmed = text.replace(/^\uFEFF/, "").trim();
    if (!trimmed || looksLikeHtmlDocument(trimmed)) return false;
    if (trimmed.startsWith("{")) return true;
    const head = trimmed.slice(0, 2048).toLowerCase();
    return (
        head.includes("<rss") ||
        head.includes("<feed") ||
        head.includes("<rdf:rdf") ||
        head.includes("<channel>") ||
        head.startsWith("<?xml")
    );
}

function parseTagAttributes(tagContent: string): Record<string, string> {
    const attrs: Record<string, string> = {};
    let i = 0;
    const len = tagContent.length;
    while (i < len) {
        while (i < len && /\s/.test(tagContent[i])) i++;
        let name = "";
        while (i < len && /[a-zA-Z0-9_:-]/.test(tagContent[i])) {
            name += tagContent[i].toLowerCase();
            i++;
        }
        if (!name) {
            i++;
            continue;
        }
        while (i < len && /\s/.test(tagContent[i])) i++;
        if (tagContent[i] !== "=") {
            attrs[name] = "";
            continue;
        }
        i++;
        while (i < len && /\s/.test(tagContent[i])) i++;
        let value = "";
        const quote = tagContent[i];
        if (quote === '"' || quote === "'") {
            i++;
            while (i < len && tagContent[i] !== quote) {
                value += tagContent[i];
                i++;
            }
            if (tagContent[i] === quote) i++;
        } else {
            while (i < len && !/\s/.test(tagContent[i])) {
                value += tagContent[i];
                i++;
            }
        }
        attrs[name] = value;
    }
    return attrs;
}

export function discoverFeedLinksFromHtml(html: string, baseUrl: string): string[] {
    const found: string[] = [];
    const seen = new Set<string>();
    const lower = html.toLowerCase();
    let pos = 0;

    while (pos < html.length) {
        const start = lower.indexOf("<link", pos);
        if (start === -1) break;
        const nextChar = lower[start + 5] || "";
        if (nextChar && !/[\s/>]/.test(nextChar)) {
            pos = start + 5;
            continue;
        }
        const end = html.indexOf(">", start + 5);
        if (end === -1) break;
        const attrs = parseTagAttributes(html.slice(start + 5, end));
        pos = end + 1;

        const relTokens = (attrs.rel || "").toLowerCase().split(/\s+/);
        const typeVal = (attrs.type || "").toLowerCase().split(";")[0].trim();
        const isFeedType =
            typeVal === "application/rss+xml" ||
            typeVal === "application/atom+xml" ||
            typeVal === "application/feed+json" ||
            typeVal === "application/xml" ||
            typeVal === "text/xml";

        if (relTokens.includes("alternate") && isFeedType && attrs.href) {
            try {
                const resolved = sanitizeFeedHttpUrl(new URL(attrs.href, baseUrl).href);
                if (resolved && !seen.has(resolved)) {
                    seen.add(resolved);
                    found.push(resolved);
                }
            } catch {
                // ignore invalid relative URL
            }
        }
    }

    return found;
}

async function fetchRawFeedCandidates(
    safeUrl: string,
    timeoutMs: number,
): Promise<{ feedText: string | null; fallbackHtml: string | null }> {
    const encoded = encodeURIComponent(safeUrl);
    let fallbackHtml: string | null = null;

    const inspectText = (rawText: string): string => {
        const text = decodeProxyPayloadText(rawText);
        if (!text.trim()) throw new Error("Empty response");
        if (looksLikeFeedContent(text)) return text;
        if (looksLikeHtmlDocument(text) && !fallbackHtml) {
            fallbackHtml = text;
        }
        throw new Error("Non-feed HTML response");
    };

    const candidates: Array<() => Promise<string>> = [
        async () => {
            const res = await fetchWithTimeout(safeUrl, timeoutMs);
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            return inspectText(await res.text());
        },
        async () => {
            const res = await fetchWithTimeout(`https://api.allorigins.win/raw?url=${encoded}`, timeoutMs);
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            return inspectText(await res.text());
        },
        async () => {
            const res = await fetchWithTimeout(`https://api.allorigins.win/get?url=${encoded}`, timeoutMs);
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const data = (await res.json()) as { contents?: string };
            return inspectText(typeof data?.contents === "string" ? data.contents : "");
        },
        async () => {
            const res = await fetchWithTimeout(`https://corsproxy.io/?url=${encoded}`, timeoutMs);
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            return inspectText(await res.text());
        },
        async () => {
            const res = await fetchWithTimeout(`https://api.codetabs.com/v1/proxy/?quest=${encoded}`, timeoutMs);
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            return inspectText(await res.text());
        },
        async () => {
            const res = await fetchWithTimeout(`https://api.cors.lol/?url=${encoded}`, timeoutMs);
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            return inspectText(await res.text());
        },
    ];

    try {
        const feedText = await Promise.any(candidates.map((fn) => fn()));
        return { feedText, fallbackHtml };
    } catch {
        return { feedText: null, fallbackHtml };
    }
}

export async function fetchAndParseRssFeed(
    rawUrl: string,
    timeoutMs = 10000,
): Promise<{ parsed: ParsedFeedResult; finalUrl: string }> {
    const normalized = normalizeFetchUrl(rawUrl);
    const safeUrl = sanitizeFeedHttpUrl(normalized);
    if (!safeUrl) {
        throw new Error("有効な http(s):// のRSSフィードURLを入力してください。");
    }

    const firstAttempt = await fetchRawFeedCandidates(safeUrl, timeoutMs);
    if (firstAttempt.feedText) {
        const parsed = parseRssFeedText(firstAttempt.feedText);
        return { parsed, finalUrl: safeUrl };
    }

    if (firstAttempt.fallbackHtml) {
        const discovered = discoverFeedLinksFromHtml(firstAttempt.fallbackHtml, safeUrl);
        for (const candidateUrl of discovered.slice(0, 3)) {
            const retry = await fetchRawFeedCandidates(candidateUrl, timeoutMs);
            if (retry.feedText) {
                const parsed = parseRssFeedText(retry.feedText);
                return { parsed, finalUrl: candidateUrl };
            }
        }
        throw new Error(
            "指定されたURLはRSS/AtomフィードではなくHTMLページを返しました。フィード専用のURL（/feed や /rss.xml など）を指定するか、「XML / JSON 直接貼り付け」をお試しください。",
        );
    }

    throw new Error(
        "フィードの取得に失敗しました。アクセス制限またはタイムアウトの可能性があります。「XML / JSON 直接貼り付け」タブをお試しください。",
    );
}
