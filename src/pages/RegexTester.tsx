import { For, Show, createMemo, createSignal, onSettled } from "solid-js";
import { SimpleToolLayout } from "../components/SimpleToolLayout";
import { usePageI18n } from "../i18n/index";
import { playPageEntrance } from "../utils/animations";
import {
    REGEX_CHEATSHEET,
    REGEX_PRESETS,
    evaluateRegexSafe,
} from "../utils/regexTester";

export default function RegexTester() {
    const { title, description } = usePageI18n("/regex-tester", {
        defaultTitle: "正規表現テスター＆チートシート",
        defaultDescription:
            "郵便番号・電話番号・メールアドレス・URLなど日本語向けプリセット付きで、正規表現の一致箇所をリアルタイムにハイライト確認できる無料開発者ツールです。",
    });

    let containerRef: HTMLDivElement | undefined;
    const [pattern, setPattern] = createSignal(REGEX_PRESETS[0].pattern);
    const [flags, setFlags] = createSignal("g");
    const [testText, setTestText] = createSignal(REGEX_PRESETS[0].sampleText);

    onSettled(() => {
        if (containerRef) playPageEntrance(containerRef, ".ba-card");
    });

    const evalResult = createMemo(() => evaluateRegexSafe(pattern(), flags(), testText()));

    const toggleFlag = (flag: string) => {
        setFlags((prev) => (prev.includes(flag) ? prev.replace(flag, "") : `${prev}${flag}`));
    };

    return (
        <SimpleToolLayout
            mobileOrder="controls-first"
            containerRef={(el) => {
                containerRef = el;
            }}
            toolPath="/regex-tester"
            nextActions={[
                { label: "テキスト比較 (Diff)", href: "/text-diff/" },
                { label: "文字数カウント", href: "/word-counter/" },
                { label: "JSON整形・検証", href: "/json-formatter/" },
            ]}
            title={title()}
            description={description()}
            preview={
                <section class="ba-card" aria-label="マッチ結果プレビュー">
                    <div class="ba-card-body" style={{ display: "flex", "flex-direction": "column", gap: "0.9rem" }}>
                        <div class="ba-flex ba-items-center ba-justify-between ba-gap-2">
                            <h2 class="ba-text-base ba-font-semibold">一致ハイライト</h2>
                            <span class="ba-badge ba-badge--neutral ba-mono">
                                {evalResult().matches.length} 件一致
                            </span>
                        </div>

                        <Show when={!evalResult().ok}>
                            <div role="alert" class="ba-alert ba-alert--error">{evalResult().error}</div>
                        </Show>

                        <div
                            style={{
                                padding: "1rem",
                                "border-radius": "var(--ba-radius)",
                                "background-color": "var(--ba-surface-2)",
                                border: "1px solid var(--ba-border)",
                                "white-space": "pre-wrap",
                                "word-break": "break-word",
                                "font-family": "monospace",
                                "font-size": "0.9rem",
                                "line-height": "1.6",
                            }}
                        >
                            <For each={evalResult().segments}>
                                {(seg) =>
                                    seg.isMatch ? (
                                        <mark
                                            style={{
                                                "background-color": "var(--ba-primary)",
                                                color: "var(--ba-primary-fg)",
                                                padding: "0.05rem 0.2rem",
                                                "border-radius": "3px",
                                            }}
                                        >
                                            {seg.text}
                                        </mark>
                                    ) : (
                                        <span>{seg.text}</span>
                                    )
                                }
                            </For>
                        </div>

                        <Show when={evalResult().matches.length > 0}>
                            <div style={{ display: "flex", "flex-direction": "column", gap: "0.35rem" }}>
                                <div class="ba-text-xs ba-font-bold">抽出リスト</div>
                                <For each={evalResult().matches.slice(0, 20)}>
                                    {(m, idx) => (
                                        <div
                                            class="ba-mono ba-text-xs"
                                            style={{
                                                padding: "0.35rem 0.6rem",
                                                "border-radius": "var(--ba-radius-sm)",
                                                "background-color": "var(--ba-surface-2)",
                                                border: "1px solid var(--ba-border)",
                                            }}
                                        >
                                            #{idx() + 1} (pos {m.index}): {m.text}
                                        </div>
                                    )}
                                </For>
                            </div>
                        </Show>
                    </div>
                </section>
            }
            controls={
                <section class="ba-card" aria-label="正規表現設定">
                    <div class="ba-card-body" style={{ display: "flex", "flex-direction": "column", gap: "1rem" }}>
                        <div class="ba-stack-2">
                            <div class="ba-text-xs ba-font-bold">よく使うプリセット</div>
                            <div class="ba-flex ba-flex-wrap ba-gap-1.5" role="group" aria-label="正規表現プリセット">
                                <For each={REGEX_PRESETS}>
                                    {(preset) => (
                                        <button
                                            type="button"
                                            class={`ba-btn ba-btn--xs ${
                                                pattern() === preset.pattern ? "ba-btn--primary" : "ba-btn--outline"
                                            }`}
                                            onClick={() => {
                                                setPattern(preset.pattern);
                                                setFlags(preset.flags);
                                                setTestText(preset.sampleText);
                                            }}
                                        >
                                            {preset.label}
                                        </button>
                                    )}
                                </For>
                            </div>
                        </div>

                        <div class="ba-field">
                            <label class="ba-label" for="regex-pattern-input">
                                <span>正規表現パターン</span>
                            </label>
                            <input
                                id="regex-pattern-input"
                                type="text"
                                class="ba-input ba-mono"
                                value={pattern()}
                                onInput={(e) => setPattern(e.currentTarget.value)}
                            />
                        </div>

                        <div class="ba-flex ba-flex-wrap ba-gap-1.5" role="group" aria-label="フラグ">
                            {[
                                { id: "g", label: "g (全一致)" },
                                { id: "i", label: "i (大文字小文字無視)" },
                                { id: "m", label: "m (複数行)" },
                            ].map((f) => (
                                <button
                                    type="button"
                                    class={`ba-btn ba-btn--xs ${flags().includes(f.id) ? "ba-btn--primary" : "ba-btn--outline"}`}
                                    onClick={() => toggleFlag(f.id)}
                                >
                                    {f.label}
                                </button>
                            ))}
                        </div>

                        <div class="ba-field">
                            <label class="ba-label" for="regex-text-input">
                                <span>テスト対象テキスト</span>
                            </label>
                            <textarea
                                id="regex-text-input"
                                class="ba-textarea ba-mono"
                                value={testText()}
                                onInput={(e) => setTestText(e.currentTarget.value)}
                            />
                        </div>

                        <details class="ba-details">
                            <summary class="ba-details-summary ba-text-xs ba-font-bold ba-cursor-pointer">
                                正規表現チートシート
                            </summary>
                            <div class="ba-pt-2 ba-stack-1">
                                <For each={REGEX_CHEATSHEET}>
                                    {(item) => (
                                        <div class="ba-flex ba-justify-between ba-gap-2 ba-text-xs">
                                            <code class="ba-mono ba-font-bold">{item.token}</code>
                                            <span style={{ color: "var(--ba-text-muted)" }}>{item.desc}</span>
                                        </div>
                                    )}
                                </For>
                            </div>
                        </details>
                    </div>
                </section>
            }
        />
    );
}
