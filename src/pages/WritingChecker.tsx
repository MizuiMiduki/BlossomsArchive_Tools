import { For, Show, createMemo, createSignal, onSettled } from "solid-js";
import { SimpleToolLayout } from "../components/SimpleToolLayout";
import { usePageI18n } from "../i18n/index";
import { playPageEntrance } from "../utils/animations";
import { analyzeJapaneseWriting } from "../utils/writingChecker";

const SAMPLE_DRAFT =
    "このツールはブラウザ内で完結します。外部サーバーへは送信されないため安心だ。\n申込期限は2026年12月３１日まで見れます。。";

export default function WritingChecker() {
    const { title, description } = usePageI18n("/writing-checker", {
        defaultTitle: "文章チェック・表記ゆれ検証ツール",
        defaultDescription:
            "です/ます調とだ/である調の混在、全角・半角数字の表記ゆれ、ら抜き言葉、文字数・読了時間をブラウザ内で自動チェックできる無料日本語校正ツールです。",
    });

    let containerRef: HTMLDivElement | undefined;
    const [text, setText] = createSignal(SAMPLE_DRAFT);

    onSettled(() => {
        if (containerRef) playPageEntrance(containerRef, ".ba-card");
    });

    const result = createMemo(() => analyzeJapaneseWriting(text()));

    return (
        <SimpleToolLayout
            containerRef={(el) => {
                containerRef = el;
            }}
            toolPath="/writing-checker"
            title={title()}
            description={description()}
            preview={
                <section class="ba-card" aria-label="文章チェック結果">
                    <div class="ba-card-body" style={{ display: "flex", "flex-direction": "column", gap: "0.9rem" }}>
                        <h2 class="ba-text-base ba-font-semibold">チェック結果・文字数</h2>

                        <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
                            <div
                                style={{
                                    padding: "0.65rem",
                                    "border-radius": "var(--ba-radius-sm)",
                                    "background-color": "var(--ba-surface-2)",
                                    border: "1px solid var(--ba-border)",
                                }}
                            >
                                <div class="text-xs">文字数</div>
                                <div class="text-lg font-black font-mono">{result().charCount}</div>
                            </div>
                            <div
                                style={{
                                    padding: "0.65rem",
                                    "border-radius": "var(--ba-radius-sm)",
                                    "background-color": "var(--ba-surface-2)",
                                    border: "1px solid var(--ba-border)",
                                }}
                            >
                                <div class="text-xs">空白除く</div>
                                <div class="text-lg font-black font-mono">{result().charCountNoSpaces}</div>
                            </div>
                            <div
                                style={{
                                    padding: "0.65rem",
                                    "border-radius": "var(--ba-radius-sm)",
                                    "background-color": "var(--ba-surface-2)",
                                    border: "1px solid var(--ba-border)",
                                }}
                            >
                                <div class="text-xs">行数</div>
                                <div class="text-lg font-black font-mono">{result().lineCount}</div>
                            </div>
                            <div
                                style={{
                                    padding: "0.65rem",
                                    "border-radius": "var(--ba-radius-sm)",
                                    "background-color": "var(--ba-surface-2)",
                                    border: "1px solid var(--ba-border)",
                                }}
                            >
                                <div class="text-xs">読了目安</div>
                                <div class="text-lg font-black font-mono">約{result().readingMinutes}分</div>
                            </div>
                        </div>

                        <Show
                            when={result().issues.length > 0}
                            fallback={
                                <div role="status" class="ba-alert ba-alert--info">
                                    文体混在・表記ゆれなどの指摘事項は見つかりませんでした。
                                </div>
                            }
                        >
                            <div style={{ display: "flex", "flex-direction": "column", gap: "0.5rem" }}>
                                <For each={result().issues}>
                                    {(issue) => (
                                        <div
                                            style={{
                                                padding: "0.75rem",
                                                "border-radius": "var(--ba-radius-sm)",
                                                "background-color": "var(--ba-surface-2)",
                                                border: "1px solid var(--ba-border-strong)",
                                            }}
                                        >
                                            <div class="text-xs font-bold mb-1">
                                                [{issue.category}]
                                            </div>
                                            <div class="text-xs">{issue.message}</div>
                                        </div>
                                    )}
                                </For>
                            </div>
                        </Show>
                    </div>
                </section>
            }
            controls={
                <section class="ba-card" aria-label="チェック対象テキスト入力">
                    <div class="ba-card-body" style={{ display: "flex", "flex-direction": "column", gap: "1rem" }}>
                        <div class="ba-field">
                            <label class="ba-label" for="writing-checker-input">
                                <span>チェックしたい文章（外部送信なし）</span>
                            </label>
                            <textarea
                                id="writing-checker-input"
                                class="ba-textarea"
                                style={{ "min-height": "220px" }}
                                value={text()}
                                onInput={(e) => setText(e.currentTarget.value)}
                            />
                        </div>
                        <div class="ba-flex ba-flex-wrap ba-gap-2">
                            <button
                                type="button"
                                class="ba-btn ba-btn--sm ba-btn--outline"
                                onClick={() => setText("")}
                            >
                                クリア
                            </button>
                            <button
                                type="button"
                                class="ba-btn ba-btn--sm ba-btn--outline"
                                onClick={() => setText(SAMPLE_DRAFT)}
                            >
                                サンプル文章を復元
                            </button>
                        </div>
                    </div>
                </section>
            }
        />
    );
}
