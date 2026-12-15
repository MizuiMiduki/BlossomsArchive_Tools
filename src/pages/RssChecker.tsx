import { For, Show, createMemo, createSignal, onSettled } from "solid-js";
import AdSense from "../components/AdSense";
import BudouX from "../components/BudouX";
import { usePageI18n } from "../i18n/index";
import { playPageEntrance } from "../utils/animations";
import {
    fetchAndParseRssFeed,
    parseRssFeedText,
    type ParsedFeedResult,
} from "../utils/rssChecker";

type InputMode = "url" | "raw";

const RSS_URL_STORAGE_KEY = "ba_tools_rss_checker_url_v1";

function loadSavedFeedUrl(): string {
    try {
        if (typeof window !== "undefined") {
            const paramUrl = new URLSearchParams(window.location.search).get("url");
            if (paramUrl && paramUrl.trim()) {
                return paramUrl.trim();
            }
        }
        if (typeof localStorage !== "undefined") {
            return localStorage.getItem(RSS_URL_STORAGE_KEY) || "";
        }
    } catch {
        // ignore storage/location errors
    }
    return "";
}

function saveFeedUrl(value: string): void {
    try {
        if (typeof localStorage === "undefined") return;
        if (value.trim()) {
            localStorage.setItem(RSS_URL_STORAGE_KEY, value);
        } else {
            localStorage.removeItem(RSS_URL_STORAGE_KEY);
        }
    } catch {
        // ignore storage errors
    }
}

export default function RssChecker() {
    const { title, description } = usePageI18n("/rss-checker", {
        defaultTitle: "RSSチェッカー・フィード検証",
        defaultDescription:
            "RSS 2.0・RSS 1.0(RDF)・Atom・JSON FeedのURLやXMLを解析し、チャンネル情報・記事一覧・日付・リンク・バリデーション警告を一括チェックできる無料ツールです。",
    });

    let containerRef: HTMLDivElement | undefined;
    let fileInputRef: HTMLInputElement | undefined;

    const [inputMode, setInputMode] = createSignal<InputMode>("url");
    const [feedUrl, setFeedUrl] = createSignal(loadSavedFeedUrl());
    const [rawInput, setRawInput] = createSignal("");
    const [itemFilter, setItemFilter] = createSignal("");
    const [showRawSource, setShowRawSource] = createSignal(false);

    const [isLoading, setIsLoading] = createSignal(false);
    const [result, setResult] = createSignal<ParsedFeedResult | null>(null);
    const [fetchedUrl, setFetchedUrl] = createSignal("");
    const [errorMessage, setErrorMessage] = createSignal("");
    const [statusMessage, setStatusMessage] = createSignal("");

    onSettled(() => {
        if (containerRef) {
            playPageEntrance(containerRef, ".ba-card");
        }
    });

    const filteredItems = createMemo(() => {
        const res = result();
        if (!res) return [];
        const q = itemFilter().trim().toLowerCase();
        if (!q) return res.items;
        return res.items.filter(
            (item) =>
                item.title.toLowerCase().includes(q) ||
                item.summary.toLowerCase().includes(q) ||
                item.author.toLowerCase().includes(q) ||
                item.link.toLowerCase().includes(q) ||
                item.categories.some((c) => c.toLowerCase().includes(q)),
        );
    });

    const diagnosticCounts = createMemo(() => {
        const diags = result()?.diagnostics ?? [];
        return {
            ok: diags.filter((d) => d.severity === "ok").length,
            warning: diags.filter((d) => d.severity === "warning").length,
            error: diags.filter((d) => d.severity === "error").length,
        };
    });

    const handleFetchUrl = async (e: Event) => {
        e.preventDefault();
        setErrorMessage("");
        setStatusMessage("");
        const target = feedUrl().trim();
        if (!target) {
            setErrorMessage("RSSフィードのURLを入力してください。");
            return;
        }
        setIsLoading(true);
        try {
            const { parsed, finalUrl } = await fetchAndParseRssFeed(target);
            setResult(parsed);
            setFetchedUrl(finalUrl);
            setRawInput(parsed.rawText);
            setItemFilter("");
            setStatusMessage(`${parsed.format} フィード（${parsed.items.length}件）を取得・解析しました。`);
        } catch (err) {
            setResult(null);
            setErrorMessage(err instanceof Error ? err.message : "フィードの取得に失敗しました。");
        } finally {
            setIsLoading(false);
        }
    };

    const handleParseRaw = (e?: Event) => {
        e?.preventDefault();
        setErrorMessage("");
        setStatusMessage("");
        try {
            const parsed = parseRssFeedText(rawInput());
            setResult(parsed);
            setFetchedUrl("");
            setItemFilter("");
            setStatusMessage(`${parsed.format} テキスト（${parsed.items.length}件）を解析しました。`);
        } catch (err) {
            setResult(null);
            setErrorMessage(err instanceof Error ? err.message : "XML/JSONの解析に失敗しました。");
        }
    };

    const handleFileUpload = async (file: File) => {
        setErrorMessage("");
        try {
            const text = await file.text();
            setInputMode("raw");
            setRawInput(text);
            const parsed = parseRssFeedText(text);
            setResult(parsed);
            setFetchedUrl("");
            setItemFilter("");
            setStatusMessage(`${file.name}（${parsed.format}・${parsed.items.length}件）を解析しました。`);
        } catch (err) {
            setResult(null);
            setErrorMessage(err instanceof Error ? err.message : "ファイルの読み込みに失敗しました。");
        }
    };

    const handleCopyRaw = async () => {
        const text = result()?.rawText;
        if (!text) return;
        try {
            await navigator.clipboard.writeText(text);
            setStatusMessage("生のフィードソースをクリップボードにコピーしました。");
        } catch {
            setErrorMessage("クリップボードへのコピーに失敗しました。");
        }
    };

    const formatDisplayDate = (raw: string, ts: number | null) => {
        if (!raw) return "未設定";
        if (ts === null) return `${raw} (形式不正)`;
        try {
            return new Date(ts).toLocaleString("ja-JP", {
                year: "numeric",
                month: "2-digit",
                day: "2-digit",
                hour: "2-digit",
                minute: "2-digit",
            });
        } catch {
            return raw;
        }
    };

    return (
        <div class="ba-page-container" ref={containerRef}>
            <div class="ba-page-header">
                <h1 class="ba-page-title">
                    <BudouX text={title()} />
                </h1>
                <p class="ba-page-description">
                    <BudouX text={description()} />
                </p>
            </div>

            <div class="ba-card ba-mb-4">
                <div class="ba-card-body ba-flex ba-flex-col ba-gap-3">
                    <div class="ba-flex ba-flex-wrap ba-items-center ba-justify-between ba-gap-2">
                        <div class="ba-flex ba-gap-2" role="tablist" aria-label="入力方式の切り替え">
                            <button
                                type="button"
                                role="tab"
                                aria-selected={inputMode() === "url" ? "true" : "false"}
                                class={`ba-btn ba-btn-sm ${inputMode() === "url" ? "ba-btn-primary" : "ba-btn-ghost"}`}
                                onClick={() => setInputMode("url")}
                            >
                                URLから取得
                            </button>
                            <button
                                type="button"
                                role="tab"
                                aria-selected={inputMode() === "raw" ? "true" : "false"}
                                class={`ba-btn ba-btn-sm ${inputMode() === "raw" ? "ba-btn-primary" : "ba-btn-ghost"}`}
                                onClick={() => setInputMode("raw")}
                            >
                                XML / JSON 直接貼り付け
                            </button>
                        </div>

                        <div class="ba-flex ba-flex-wrap ba-gap-2">
                            <button
                                type="button"
                                class="ba-btn ba-btn-ghost ba-btn-sm"
                                onClick={() => fileInputRef?.click()}
                            >
                                ファイルから読込
                            </button>
                            <input
                                ref={fileInputRef}
                                type="file"
                                accept=".xml,.rss,.atom,.rdf,.json,application/xml,text/xml,application/rss+xml,application/atom+xml,application/json"
                                aria-label="RSSやAtomファイルを選択"
                                style={{ display: "none" }}
                                onChange={(e) => {
                                    const f = e.currentTarget.files?.[0];
                                    if (f) void handleFileUpload(f);
                                }}
                            />
                        </div>
                    </div>

                    <Show when={inputMode() === "url"}>
                        <form
                            {...({
                                toolname: "check_rss_feed",
                                tooldescription:
                                    "指定したURLのRSS/Atom/JSON Feedを取得して内容とバリデーション結果を確認します",
                            } as Record<string, string>)}
                            onSubmit={(e) => void handleFetchUrl(e)}
                            class="ba-flex ba-flex-wrap ba-gap-2"
                        >
                            <input
                                type="url"
                                class="ba-input ba-flex-1"
                                style={{ "min-width": "240px" }}
                                placeholder="https://example.com/feed.xml"
                                aria-label="RSSフィードのURL"
                                value={feedUrl()}
                                onInput={(e) => {
                                    const val = e.currentTarget.value;
                                    setFeedUrl(val);
                                    saveFeedUrl(val);
                                }}
                            />
                            <button
                                type="submit"
                                class="ba-btn ba-btn-primary"
                                disabled={isLoading()}
                            >
                                {isLoading() ? "取得中..." : "RSSをチェック"}
                            </button>
                        </form>
                    </Show>

                    <Show when={inputMode() === "raw"}>
                        <form
                            {...({
                                toolname: "parse_rss_xml",
                                tooldescription:
                                    "貼り付けたRSS/Atom/JSON Feedのソースを直接解析して記事一覧と診断結果を表示します",
                            } as Record<string, string>)}
                            onSubmit={handleParseRaw}
                            class="ba-flex ba-flex-col ba-gap-2"
                        >
                            <textarea
                                class="ba-textarea"
                                rows={7}
                                aria-label="RSSまたはAtomのXML/JSONソース"
                                placeholder="<?xml version=&quot;1.0&quot; encoding=&quot;UTF-8&quot;?><rss version=&quot;2.0&quot;>..."
                                value={rawInput()}
                                onInput={(e) => setRawInput(e.currentTarget.value)}
                            />
                            <div class="ba-flex ba-justify-end">
                                <button type="submit" class="ba-btn ba-btn-primary">
                                    ソースを解析する
                                </button>
                            </div>
                        </form>
                    </Show>

                    <Show when={errorMessage()}>
                        <p role="alert" class="ba-text-sm" style={{ color: "#dc2626", margin: 0 }}>
                            {errorMessage()}
                        </p>
                    </Show>
                    <Show when={statusMessage() && !errorMessage()}>
                        <p class="ba-text-sm" style={{ color: "var(--ba-text-muted)", margin: 0 }}>
                            {statusMessage()}
                        </p>
                    </Show>
                </div>
            </div>

            <Show when={result()}>
                {(res) => (
                    <div class="ba-flex ba-flex-col ba-gap-4">
                        {/* チャンネル概要・診断サマリー */}
                        <div class="ba-grid ba-gap-4" style={{ "grid-template-columns": "repeat(auto-fit, minmax(300px, 1fr))" }}>
                            <section class="ba-card" aria-label="フィード基本情報">
                                <div class="ba-card-body ba-flex ba-flex-col ba-gap-2">
                                    <div class="ba-flex ba-flex-wrap ba-items-center ba-justify-between ba-gap-2">
                                        <h2 class="ba-text-base ba-font-semibold">チャンネル情報</h2>
                                        <span class="ba-badge ba-badge--developer">{res().format}</span>
                                    </div>
                                    <div class="ba-text-sm">
                                        <strong>タイトル:</strong> {res().title || "（未設定）"}
                                    </div>
                                    <Show when={res().link}>
                                        <div class="ba-text-sm ba-truncate">
                                            <strong>サイトURL:</strong>{" "}
                                            <a
                                                href={res().link}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                class="ba-link"
                                            >
                                                {res().link}
                                            </a>
                                        </div>
                                    </Show>
                                    <Show when={fetchedUrl()}>
                                        <div class="ba-text-xs ba-text-muted ba-truncate">
                                            取得元: {fetchedUrl()}
                                        </div>
                                    </Show>
                                    <Show when={res().description}>
                                        <p class="ba-text-xs ba-text-muted" style={{ margin: 0 }}>
                                            {res().description}
                                        </p>
                                    </Show>
                                    <div class="ba-flex ba-flex-wrap ba-gap-3 ba-text-xs ba-text-muted ba-mt-1">
                                        <span>記事数: {res().items.length}件</span>
                                        <Show when={res().language}>
                                            <span>言語: {res().language}</span>
                                        </Show>
                                        <Show when={res().lastUpdated}>
                                            <span>最終更新: {res().lastUpdated}</span>
                                        </Show>
                                        <Show when={res().generator}>
                                            <span>生成元: {res().generator}</span>
                                        </Show>
                                    </div>
                                </div>
                            </section>

                            <section class="ba-card" aria-label="フィード診断結果">
                                <div class="ba-card-body ba-flex ba-flex-col ba-gap-2">
                                    <div class="ba-flex ba-flex-wrap ba-items-center ba-justify-between ba-gap-2">
                                        <h2 class="ba-text-base ba-font-semibold">診断・バリデーション</h2>
                                        <div class="ba-flex ba-gap-2 ba-text-xs">
                                            <span class="ba-badge ba-badge--neutral">OK {diagnosticCounts().ok}</span>
                                            <Show when={diagnosticCounts().warning > 0}>
                                                <span class="ba-badge ba-badge--warning">警告 {diagnosticCounts().warning}</span>
                                            </Show>
                                            <Show when={diagnosticCounts().error > 0}>
                                                <span class="ba-badge ba-badge--danger">エラー {diagnosticCounts().error}</span>
                                            </Show>
                                        </div>
                                    </div>
                                    <ul class="ba-flex ba-flex-col ba-gap-1" style={{ margin: 0, padding: 0, "list-style": "none" }}>
                                        <For each={res().diagnostics}>
                                            {(diag) => (
                                                <li
                                                    class="ba-text-xs"
                                                    style={{
                                                        padding: "0.35rem 0.5rem",
                                                        "border-radius": "6px",
                                                        background:
                                                            diag.severity === "error"
                                                                ? "var(--ba-danger-soft)"
                                                                : diag.severity === "warning"
                                                                  ? "var(--ba-warning-soft)"
                                                                  : "var(--ba-success-soft)",
                                                        color:
                                                            diag.severity === "error"
                                                                ? "var(--ba-danger-soft-fg)"
                                                                : diag.severity === "warning"
                                                                  ? "var(--ba-warning-soft-fg)"
                                                                  : "var(--ba-success-soft-fg)",
                                                    }}
                                                >
                                                    {diag.message}
                                                </li>
                                            )}
                                        </For>
                                    </ul>
                                </div>
                            </section>
                        </div>

                        {/* 記事一覧 */}
                        <section class="ba-card" aria-label="フィード記事一覧">
                            <div class="ba-card-body ba-flex ba-flex-col ba-gap-3">
                                <div class="ba-flex ba-flex-wrap ba-items-center ba-justify-between ba-gap-2">
                                    <h2 class="ba-text-base ba-font-semibold">
                                        記事一覧（{filteredItems().length} / {res().items.length} 件）
                                    </h2>
                                    <div class="ba-flex ba-flex-wrap ba-items-center ba-gap-2">
                                        <input
                                            type="search"
                                            class="ba-input ba-input--sm"
                                            style={{ width: "220px" }}
                                            placeholder="タイトル・本文・著者で絞り込み"
                                            aria-label="記事一覧を絞り込み"
                                            value={itemFilter()}
                                            onInput={(e) => setItemFilter(e.currentTarget.value)}
                                        />
                                        <button
                                            type="button"
                                            class="ba-btn ba-btn-ghost ba-btn-sm"
                                            onClick={() => setShowRawSource((v) => !v)}
                                        >
                                            {showRawSource() ? "生ソースを隠す" : "生ソースを表示"}
                                        </button>
                                        <button
                                            type="button"
                                            class="ba-btn ba-btn-ghost ba-btn-sm"
                                            onClick={() => void handleCopyRaw()}
                                        >
                                            ソースをコピー
                                        </button>
                                    </div>
                                </div>

                                <Show when={showRawSource()}>
                                    <pre
                                        class="ba-text-xs"
                                        style={{
                                            padding: "0.75rem",
                                            "border-radius": "8px",
                                            background: "var(--ba-surface-2)",
                                            overflow: "auto",
                                            "max-height": "280px",
                                            margin: 0,
                                        }}
                                    >
                                        <code>{res().rawText}</code>
                                    </pre>
                                </Show>

                                <Show
                                    when={filteredItems().length > 0}
                                    fallback={
                                        <p class="ba-text-sm ba-text-muted">
                                            条件に一致する記事がありません。
                                        </p>
                                    }
                                >
                                    <div class="ba-flex ba-flex-col ba-gap-2">
                                        <For each={filteredItems()}>
                                            {(item, idx) => (
                                                <article
                                                    style={{
                                                        border: "1px solid var(--ba-border)",
                                                        "border-radius": "8px",
                                                        padding: "0.75rem",
                                                    }}
                                                >
                                                    <div class="ba-flex ba-flex-wrap ba-items-start ba-justify-between ba-gap-2">
                                                        <h3 class="ba-text-sm ba-font-semibold" style={{ margin: 0 }}>
                                                            <Show
                                                                when={item.link}
                                                                fallback={
                                                                    <span>
                                                                        #{idx() + 1} {item.title || "（タイトルなし）"}
                                                                    </span>
                                                                }
                                                            >
                                                                <a
                                                                    href={item.link}
                                                                    target="_blank"
                                                                    rel="noopener noreferrer"
                                                                    class="ba-link"
                                                                >
                                                                    #{idx() + 1} {item.title || item.link}
                                                                </a>
                                                            </Show>
                                                        </h3>
                                                        <span class="ba-text-xs ba-text-muted">
                                                            {formatDisplayDate(item.pubDate, item.pubTimestamp)}
                                                        </span>
                                                    </div>

                                                    <Show when={item.summary}>
                                                        <p class="ba-text-xs ba-text-muted ba-mt-1" style={{ margin: "0.35rem 0 0" }}>
                                                            {item.summary}
                                                        </p>
                                                    </Show>

                                                    <div class="ba-flex ba-flex-wrap ba-items-center ba-gap-2 ba-mt-2 ba-text-xs ba-text-muted">
                                                        <Show when={item.author}>
                                                            <span>著者: {item.author}</span>
                                                        </Show>
                                                        <Show when={item.guid}>
                                                            <span class="ba-truncate" style={{ "max-width": "280px" }}>
                                                                ID: {item.guid}
                                                            </span>
                                                        </Show>
                                                        <Show when={item.enclosureUrl}>
                                                            <a
                                                                href={item.enclosureUrl}
                                                                target="_blank"
                                                                rel="noopener noreferrer"
                                                                class="ba-link"
                                                            >
                                                                添付メディア{item.enclosureType ? ` (${item.enclosureType})` : ""}
                                                            </a>
                                                        </Show>
                                                        <For each={item.categories}>
                                                            {(cat) => <span class="ba-badge ba-badge--neutral">{cat}</span>}
                                                        </For>
                                                    </div>
                                                </article>
                                            )}
                                        </For>
                                    </div>
                                </Show>
                            </div>
                        </section>
                    </div>
                )}
            </Show>

            <AdSense />
        </div>
    );
}
