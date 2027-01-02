import { createMemo, createSignal, onSettled } from "solid-js";
import { SimpleToolLayout, SnsShareIconBar } from "../components/SimpleToolLayout";
import { usePageI18n } from "../i18n/index";
import { trackEvent } from "../utils/analytics";
import { playPageEntrance } from "../utils/animations";
import { evaluateSerpPreview } from "../utils/serpPreview";
import { buildSnsShareLinks } from "../utils/snsShare";

export default function SerpPreview() {
    let containerRef: HTMLDivElement | undefined;

    const { title, description } = usePageI18n("/serp-preview", {
        defaultTitle: "Google検索結果 (SERP) プレビュー",
        defaultDescription:
            "記事タイトルとメタディスクリプションがPC・スマホのGoogle検索結果でどう表示・省略されるかをリアルタイムで確認できる無料SEOスニペットチェッカーです。",
    });

    const [seoTitle, setSeoTitle] = createSignal("");
    const [seoDesc, setSeoDesc] = createSignal("");
    const [pageUrl, setPageUrl] = createSignal("https://tools.blossomsarchive.com/word-counter/");
    const [deviceMode, setDeviceMode] = createSignal<"pc" | "mobile">("pc");
    const [copied, setCopied] = createSignal(false);

    onSettled(() => {
        if (containerRef) playPageEntrance(containerRef);
    });

    const metrics = createMemo(() =>
        evaluateSerpPreview(seoTitle(), seoDesc(), pageUrl()),
    );

    const handleCopyMetaTags = async () => {
        const cleanT = seoTitle().trim();
        const cleanD = seoDesc().trim();
        const snippet = [
            `<title>${cleanT}</title>`,
            `<meta name="description" content="${cleanD.replace(/"/g, "&quot;")}" />`,
        ].join("\n");
        try {
            await navigator.clipboard.writeText(snippet);
            setCopied(true);
            trackEvent("tool_copy", { tool: "serp-preview" });
            window.setTimeout(() => setCopied(false), 1800);
        } catch {
            // ignore
        }
    };

    const shareLinks = createMemo(() =>
        buildSnsShareLinks(`${title()} | BlossomsArchive Tools`, "/serp-preview/"),
    );

    return (
        <SimpleToolLayout
            containerRef={(el) => {
                containerRef = el;
            }}
            toolPath="/serp-preview"
            title={title()}
            description={description()}
            mobileOrder="controls-first"
            nextActions={[
                { label: "SEO・JSON-LDチェッカー", href: "/seo-checker/" },
                { label: "OGP・SNSカード確認", href: "/ogp-checker/" },
                { label: "文字数カウント・校正", href: "/word-counter/" },
            ]}
            preview={
                <section class="ba-card" aria-label="検索結果スニペットプレビュー">
                    <div class="ba-card-body ba-stack-4">
                        <div class="ba-flex ba-items-center ba-justify-between ba-gap-2">
                            <span class="ba-text-xs ba-font-bold ba-text-muted">検索結果プレビュー</span>
                            <div class="ba-flex ba-gap-1">
                                <button
                                    type="button"
                                    class={`ba-btn ba-btn--xs ${deviceMode() === "pc" ? "ba-btn--primary" : "ba-btn--outline"}`}
                                    onClick={() => setDeviceMode("pc")}
                                >
                                    PC表示
                                </button>
                                <button
                                    type="button"
                                    class={`ba-btn ba-btn--xs ${deviceMode() === "mobile" ? "ba-btn--primary" : "ba-btn--outline"}`}
                                    onClick={() => setDeviceMode("mobile")}
                                >
                                    スマホ表示
                                </button>
                            </div>
                        </div>

                        <div
                            class="ba-panel ba-stack-1"
                            style={{
                                padding: "1rem",
                                "max-width": deviceMode() === "mobile" ? "360px" : "100%",
                            }}
                        >
                            <div class="ba-text-xs ba-text-muted ba-truncate">
                                {metrics().breadcrumbHost}
                                {metrics().breadcrumbPath}
                            </div>
                            <div
                                style={{
                                    color: "var(--ba-primary)",
                                    "font-size": deviceMode() === "mobile" ? "1.05rem" : "1.15rem",
                                    "font-weight": 600,
                                    "line-height": 1.35,
                                }}
                                data-testid="serp-title-preview"
                            >
                                {deviceMode() === "pc" ? metrics().displayTitlePc : metrics().displayTitleMobile}
                            </div>
                            <p
                                class="ba-text-xs ba-text-muted"
                                style={{ margin: 0, "line-height": 1.55 }}
                                data-testid="serp-desc-preview"
                            >
                                {deviceMode() === "pc" ? metrics().displayDescPc : metrics().displayDescMobile}
                            </p>
                        </div>

                        <div class="ba-flex ba-flex-wrap ba-gap-2 ba-items-center">
                            <span class={`ba-badge ${metrics().titleTruncatedMobile ? "ba-badge--warning" : "ba-badge--success"}`}>
                                タイトル {metrics().titleLength}文字 ({metrics().titleTruncatedMobile ? "省略の可能性" : "適正"})
                            </span>
                            <span class={`ba-badge ${metrics().descTruncatedMobile ? "ba-badge--warning" : "ba-badge--success"}`}>
                                説明文 {metrics().descLength}文字 ({metrics().descTruncatedMobile ? "省略の可能性" : "適正"})
                            </span>
                        </div>

                        <div class="ba-flex ba-flex-wrap ba-gap-2 ba-items-center">
                            <button
                                type="button"
                                class="ba-btn ba-btn--primary ba-btn--sm"
                                onClick={() => void handleCopyMetaTags()}
                            >
                                {copied() ? "コピーしました" : "metaタグをコピー"}
                            </button>
                            <SnsShareIconBar links={shareLinks()} />
                        </div>
                    </div>
                </section>
            }
            controls={
                <section class="ba-card" aria-label="タイトルとメタディスクリプション入力">
                    <div class="ba-card-body ba-stack-4">
                        <div class="ba-field">
                            <div class="ba-flex ba-items-center ba-justify-between">
                                <label class="ba-label" for="serp-title-input">ページタイトル（目安: 28〜32文字）</label>
                                <span class="ba-mono ba-text-xs ba-text-muted">{metrics().titleLength}字</span>
                            </div>
                            <input
                                id="serp-title-input"
                                type="text"
                                class="ba-input"
                                value={seoTitle()}
                                onInput={(e) => setSeoTitle(e.currentTarget.value)}
                                placeholder="例: 【無料】文字数カウント・原稿用紙換算ツール"
                            />
                        </div>

                        <div class="ba-field">
                            <div class="ba-flex ba-items-center ba-justify-between">
                                <label class="ba-label" for="serp-desc-input">メタディスクリプション（目安: 80〜120文字）</label>
                                <span class="ba-mono ba-text-xs ba-text-muted">{metrics().descLength}字</span>
                            </div>
                            <textarea
                                id="serp-desc-input"
                                class="ba-textarea"
                                style={{ height: "6.5rem" }}
                                value={seoDesc()}
                                onInput={(e) => setSeoDesc(e.currentTarget.value)}
                                placeholder="記事の要約やクリックしたくなるポイントを記載..."
                            />
                        </div>

                        <div class="ba-field">
                            <label class="ba-label" for="serp-url-input">表示URL</label>
                            <input
                                id="serp-url-input"
                                type="url"
                                class="ba-input ba-mono ba-text-xs"
                                value={pageUrl()}
                                onInput={(e) => setPageUrl(e.currentTarget.value)}
                            />
                        </div>
                    </div>
                </section>
            }
        />
    );
}
