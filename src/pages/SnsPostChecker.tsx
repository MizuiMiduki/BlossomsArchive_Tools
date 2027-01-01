import { createMemo, createSignal, For, onSettled, Show } from "solid-js";
import { SimpleToolLayout, SnsShareIconBar } from "../components/SimpleToolLayout";
import { usePageI18n } from "../i18n/index";
import { trackEvent } from "../utils/analytics";
import { playPageEntrance } from "../utils/animations";
import {
    analyzeSnsPost,
    dedupeHashtagsInText,
    SNS_PLATFORMS,
    type SnsPlatformId,
} from "../utils/snsPostChecker";
import { buildSnsShareLinks } from "../utils/snsShare";

export default function SnsPostChecker() {
    let containerRef: HTMLDivElement | undefined;

    const { title, description } = usePageI18n("/sns-post-checker", {
        defaultTitle: "SNS投稿文字数・ハッシュタグ整理ツール",
        defaultDescription:
            "X (Twitter)・Threads・Instagram・TikTok・YouTube概要欄の文字数上限や全角半角ウェイト、ハッシュタグの重複・個数をリアルタイムで確認・整理できる無料ツールです。",
    });

    const [platformId, setPlatformId] = createSignal<SnsPlatformId>("x");
    const [text, setText] = createSignal(
        "ブラウザ完結で使える無料Webツールを公開しました！\n登録不要ですぐに使えます。\n\n#Webツール #便利ツール",
    );
    const [copied, setCopied] = createSignal(false);

    onSettled(() => {
        if (containerRef) playPageEntrance(containerRef);
    });

    const analysis = createMemo(() => analyzeSnsPost(text(), platformId()));

    const shareLinks = createMemo(() =>
        buildSnsShareLinks(`${title()} | BlossomsArchive Tools`, "/sns-post-checker/"),
    );

    const handleDedupeTags = () => {
        setText((prev) => dedupeHashtagsInText(prev));
    };

    const handleTrimEmptyLines = () => {
        setText((prev) =>
            prev
                .replace(/\r\n/g, "\n")
                .replace(/\n{3,}/g, "\n\n")
                .trim(),
        );
    };

    const handleCopy = async () => {
        try {
            await navigator.clipboard.writeText(text());
            setCopied(true);
            trackEvent("tool_copy", { tool: "sns-post-checker" });
            window.setTimeout(() => setCopied(false), 1800);
        } catch {
            // ignore clipboard error
        }
    };

    return (
        <SimpleToolLayout
            containerRef={(el) => {
                containerRef = el;
            }}
            toolPath="/sns-post-checker"
            nextActions={[
                { label: "UTMパラメータ生成", href: "/utm-builder/" },
                { label: "文字数・原稿用紙カウンター", href: "/word-counter/" },
                { label: "SNS告知画像メーカー", href: "/sns-announcement-maker/" },
            ]}
            title={title()}
            description={description()}
            preview={
                <section class="ba-card" aria-label="解析結果">
                    <div class="ba-card-body ba-stack-4">
                        <div class="ba-hero-box">
                            <div class="ba-text-xs ba-font-semibold" style={{ color: "var(--ba-text-muted)" }}>
                                {analysis().platform.label} 残り ({analysis().platform.unitLabel})
                            </div>
                            <output
                                class={`ba-text-3xl ba-font-bold ${analysis().isOverLimit ? "ba-text-danger" : "ba-text-primary"}`}
                                style={{ "font-variant-numeric": "tabular-nums" }}
                            >
                                {analysis().remainingCount}
                            </output>
                            <div class="ba-text-xs" style={{ color: "var(--ba-text-muted)" }}>
                                現在: {analysis().currentCount} / 上限: {analysis().platform.maxCount}（実文字数: {analysis().charCount}文字・{analysis().lineCount}行）
                            </div>
                        </div>

                        <Show when={analysis().duplicateHashtags.length > 0}>
                            <p class="ba-text-xs ba-font-bold ba-text-danger" style={{ margin: 0 }}>
                                重複ハッシュタグを検出: {analysis().duplicateHashtags.join(", ")}
                            </p>
                        </Show>

                        <div class="ba-stack-2">
                            <div class="ba-flex ba-items-center ba-justify-between">
                                <span class="ba-text-xs ba-font-bold">
                                    抽出ハッシュタグ ({analysis().uniqueHashtags.length}個)
                                </span>
                                <Show when={analysis().urlCount > 0}>
                                    <span class="ba-badge ba-badge--neutral">URL {analysis().urlCount}件</span>
                                </Show>
                            </div>
                            <div class="ba-flex ba-flex-wrap ba-gap-1.5">
                                <For
                                    each={analysis().uniqueHashtags}
                                    fallback={
                                        <span class="ba-text-xs" style={{ color: "var(--ba-text-muted)" }}>
                                            ハッシュタグはまだ含まれていません
                                        </span>
                                    }
                                >
                                    {(tag) => <span class="ba-badge ba-badge--neutral">{tag}</span>}
                                </For>
                            </div>
                        </div>

                        <div class="ba-flex ba-flex-wrap ba-items-center ba-justify-between ba-gap-2">
                            <button type="button" class="ba-btn ba-btn--sm ba-btn--primary" onClick={handleCopy}>
                                {copied() ? "コピーしました" : "投稿文をコピー"}
                            </button>
                            <SnsShareIconBar links={shareLinks()} />
                        </div>
                    </div>
                </section>
            }
            controls={
                <section class="ba-card" aria-label="投稿文入力と整形">
                    <div class="ba-card-body ba-stack-4">
                        <div class="ba-stack-2">
                            <div class="ba-text-xs ba-font-bold">対象プラットフォーム</div>
                            <div class="ba-flex ba-flex-wrap ba-gap-1.5" role="group" aria-label="プラットフォーム選択">
                                <For each={SNS_PLATFORMS}>
                                    {(p) => (
                                        <button
                                            type="button"
                                            class={`ba-btn ba-btn--xs ${platformId() === p.id ? "ba-btn--primary" : "ba-btn--outline"}`}
                                            onClick={() => setPlatformId(p.id)}
                                        >
                                            {p.label}
                                        </button>
                                    )}
                                </For>
                            </div>
                        </div>

                        <label class="ba-field">
                            <span class="ba-label">投稿文</span>
                            <textarea
                                class="ba-textarea"
                                rows={7}
                                aria-label="投稿文"
                                value={text()}
                                onInput={(e) => setText(e.currentTarget.value)}
                            />
                        </label>

                        <div class="ba-flex ba-flex-wrap ba-gap-2">
                            <button type="button" class="ba-btn ba-btn--xs ba-btn--outline" onClick={handleDedupeTags}>
                                重複ハッシュタグを削除
                            </button>
                            <button type="button" class="ba-btn ba-btn--xs ba-btn--outline" onClick={handleTrimEmptyLines}>
                                連続空行を整理
                            </button>
                            <button type="button" class="ba-btn ba-btn--xs ba-btn--outline" onClick={() => setText("")}>
                                クリア
                            </button>
                        </div>
                    </div>
                </section>
            }
        />
    );
}
