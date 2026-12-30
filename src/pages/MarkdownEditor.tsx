import { createMemo, createSignal, For, Match, onSettled, Switch } from "solid-js";
import { SimpleToolLayout, SnsShareIconBar } from "../components/SimpleToolLayout";
import { usePageI18n } from "../i18n/index";
import { trackEvent } from "../utils/analytics";
import { playPageEntrance } from "../utils/animations";
import { parseMarkdownBlocks, renderMarkdownToSafeHtml } from "../utils/markdownEditor";
import { createSafeObjectUrl } from "../utils/snsCardCanvas";
import { buildSnsShareLinks } from "../utils/snsShare";

const DEFAULT_MD = `# BlossomsArchive Markdown エディター

ブラウザだけで **Markdown のリアルタイムプレビュー** と HTML・PDF 書き出しができます。

## 主な特徴
- サーバー送信なしの完全ローカル処理
- 見出し・箇条書き・引用・コードブロックに対応
- HTMLコピー / .md保存 / 印刷PDF保存に対応

> 入力内容はそのまま綺麗に整形されます。

\`\`\`ts
console.log("Hello, Markdown!");
\`\`\`
`;

export default function MarkdownEditor() {
    let containerRef: HTMLDivElement | undefined;

    const { title, description } = usePageI18n("/markdown-editor", {
        defaultTitle: "Markdown プレビュー＆HTML/PDF変換",
        defaultDescription:
            "Markdown記法をリアルタイムでプレビューしながら、安全なHTMLコード変換・.mdファイル保存・印刷PDF書き出しができるブラウザ完結の無料エディターです。",
    });

    const [markdown, setMarkdown] = createSignal(DEFAULT_MD);
    const [copiedHtml, setCopiedHtml] = createSignal(false);

    onSettled(() => {
        if (containerRef) playPageEntrance(containerRef);
    });

    const blocks = createMemo(() => parseMarkdownBlocks(markdown()));
    const safeHtml = createMemo(() => renderMarkdownToSafeHtml(markdown()));
    const charCount = createMemo(() => markdown().length);

    const shareLinks = createMemo(() =>
        buildSnsShareLinks(`${title()} | BlossomsArchive Tools`, "/markdown-editor/"),
    );

    const handleCopyHtml = async () => {
        try {
            await navigator.clipboard.writeText(safeHtml());
            setCopiedHtml(true);
            trackEvent("tool_copy", { tool: "markdown-editor" });
            window.setTimeout(() => setCopiedHtml(false), 2000);
        } catch {
            // ignore clipboard errors
        }
    };

    const handleDownloadFile = (content: string, fileName: string, mime: string) => {
        const blob = new Blob([content], { type: mime });
        const url = createSafeObjectUrl(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = fileName;
        document.body.appendChild(a);
        a.click();
        a.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
        trackEvent("tool_download", { tool: "markdown-editor", format: fileName.split(".").pop() || "txt" });
    };

    return (
        <SimpleToolLayout
            containerRef={(el) => {
                containerRef = el;
            }}
            toolPath="/markdown-editor"
            nextActions={[
                { label: "文字数カウント", href: "/word-counter/" },
                { label: "テキスト比較 (Diff)", href: "/text-diff/" },
                { label: "HTML/テーブル変換", href: "/table-converter/" },
            ]}
            title={title()}
            description={description()}
            preview={
                <section class="ba-card" aria-label="Markdownプレビュー">
                    <div class="ba-card-body ba-stack-4">
                        <div
                            class="ba-surface-muted ba-stack-3"
                            style={{
                                padding: "1rem",
                                "border-radius": "var(--ba-radius-sm)",
                                "min-height": "280px",
                                "max-height": "460px",
                                overflow: "auto",
                            }}
                            data-testid="md-preview"
                        >
                            <For each={blocks()}>
                                {(block) => (
                                    <Switch>
                                        <Match when={block.type === "heading" && block.level === 1}>
                                            <h2 class="ba-text-lg ba-font-black" style={{ margin: 0 }}>
                                                {(block as { text: string }).text}
                                            </h2>
                                        </Match>
                                        <Match when={block.type === "heading" && block.level === 2}>
                                            <h3 class="ba-text-base ba-font-bold" style={{ margin: 0 }}>
                                                {(block as { text: string }).text}
                                            </h3>
                                        </Match>
                                        <Match when={block.type === "heading" && block.level === 3}>
                                            <h4 class="ba-text-sm ba-font-bold" style={{ margin: 0 }}>
                                                {(block as { text: string }).text}
                                            </h4>
                                        </Match>
                                        <Match when={block.type === "code"}>
                                            <pre
                                                class="ba-panel ba-mono ba-text-xs"
                                                style={{ padding: "0.75rem", overflow: "auto", margin: 0 }}
                                            >
                                                <code>{(block as { code: string }).code}</code>
                                            </pre>
                                        </Match>
                                        <Match when={block.type === "quote"}>
                                            <blockquote
                                                class="ba-text-sm ba-text-muted"
                                                style={{
                                                    margin: 0,
                                                    "padding-left": "0.75rem",
                                                    "border-left": "3px solid var(--ba-primary)",
                                                }}
                                            >
                                                {(block as { text: string }).text}
                                            </blockquote>
                                        </Match>
                                        <Match when={block.type === "list"}>
                                            <ul class="ba-text-sm" style={{ margin: 0, "padding-left": "1.25rem" }}>
                                                <For each={(block as { items: string[] }).items}>
                                                    {(item) => <li>{item}</li>}
                                                </For>
                                            </ul>
                                        </Match>
                                        <Match when={block.type === "hr"}>
                                            <hr style={{ border: "none", "border-top": "1px solid var(--ba-border)" }} />
                                        </Match>
                                        <Match when={block.type === "paragraph"}>
                                            <p class="ba-text-sm" style={{ margin: 0, "line-height": 1.65 }}>
                                                {(block as { text: string }).text}
                                            </p>
                                        </Match>
                                    </Switch>
                                )}
                            </For>
                        </div>

                        <div class="ba-flex ba-flex-wrap ba-gap-2">
                            <button
                                type="button"
                                class="ba-btn ba-btn--primary ba-btn--sm ba-flex-1"
                                onClick={() => void handleCopyHtml()}
                            >
                                {copiedHtml() ? "HTMLをコピーしました" : "HTMLをコピー"}
                            </button>
                            <button
                                type="button"
                                class="ba-btn ba-btn--outline ba-btn--sm"
                                onClick={() => handleDownloadFile(markdown(), "document.md", "text/markdown;charset=utf-8")}
                            >
                                .md保存
                            </button>
                            <button
                                type="button"
                                class="ba-btn ba-btn--outline ba-btn--sm"
                                onClick={() => window.print()}
                            >
                                PDF印刷
                            </button>
                        </div>
                        <SnsShareIconBar links={shareLinks()} />
                    </div>
                </section>
            }
            controls={
                <section class="ba-card" aria-label="Markdown入力エリア">
                    <div class="ba-card-body ba-stack-3">
                        <div class="ba-flex ba-justify-between ba-items-center">
                            <label for="md-editor-input" class="ba-text-sm ba-font-semibold">
                                Markdown 入力
                            </label>
                            <span class="ba-text-xs ba-text-muted ba-mono">{charCount()} 文字</span>
                        </div>
                        <textarea
                            id="md-editor-input"
                            rows={14}
                            class="ba-input ba-mono ba-text-xs"
                            style={{ width: "100%", "line-height": 1.6 }}
                            value={markdown()}
                            onInput={(e) => setMarkdown(e.currentTarget.value)}
                        />
                        <div class="ba-flex ba-flex-wrap ba-gap-1.5">
                            <button
                                type="button"
                                class="ba-btn ba-btn--xs ba-btn--outline"
                                onClick={() => setMarkdown((prev) => `${prev}\n## 新しい見出し\n`)}
                            >
                                + 見出し
                            </button>
                            <button
                                type="button"
                                class="ba-btn ba-btn--xs ba-btn--outline"
                                onClick={() => setMarkdown((prev) => `${prev}\n- 箇条書き項目\n`)}
                            >
                                + リスト
                            </button>
                            <button
                                type="button"
                                class="ba-btn ba-btn--xs ba-btn--ghost"
                                onClick={() => setMarkdown("")}
                            >
                                クリア
                            </button>
                        </div>
                    </div>
                </section>
            }
        />
    );
}
