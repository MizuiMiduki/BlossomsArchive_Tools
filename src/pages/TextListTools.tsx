import { createMemo, createSignal, For, onSettled } from "solid-js";
import { SimpleToolLayout, SnsShareIconBar } from "../components/SimpleToolLayout";
import { usePageI18n } from "../i18n/index";
import { trackEvent } from "../utils/analytics";
import { playPageEntrance } from "../utils/animations";
import { buildSnsShareLinks } from "../utils/snsShare";
import { processTextLines, type SortMode } from "../utils/textListTools";

const SAMPLE_LINES = `りんご\nみかん\nりんご\nバナナ\n\nぶどう\nみかん`;

export default function TextListTools() {
    let containerRef: HTMLDivElement | undefined;

    const { title, description } = usePageI18n("/text-list-tools", {
        defaultTitle: "テキスト行操作・重複削除・ソート",
        defaultDescription:
            "複数行テキストの重複行削除、空行削除、五十音/ABC順ソート、連番付与、一括置換をブラウザ完結で瞬時に処理してコピーできる無料リスト整形ツールです。",
    });

    const [inputText, setInputText] = createSignal(SAMPLE_LINES);
    const [trimLines, setTrimLines] = createSignal(true);
    const [removeEmpty, setRemoveEmpty] = createSignal(true);
    const [deduplicate, setDeduplicate] = createSignal(true);
    const [sortMode, setSortMode] = createSignal<SortMode>("none");
    const [addLineNumbers, setAddLineNumbers] = createSignal(false);
    const [findText, setFindText] = createSignal("");
    const [replaceText, setReplaceText] = createSignal("");
    const [copied, setCopied] = createSignal(false);

    onSettled(() => {
        if (containerRef) playPageEntrance(containerRef);
    });

    const processed = createMemo(() =>
        processTextLines(inputText(), {
            trimLines: trimLines(),
            removeEmpty: removeEmpty(),
            deduplicate: deduplicate(),
            sortMode: sortMode(),
            addLineNumbers: addLineNumbers(),
            findText: findText(),
            replaceText: replaceText(),
        }),
    );

    const shareLinks = createMemo(() =>
        buildSnsShareLinks(`${title()} | BlossomsArchive Tools`, "/text-list-tools/"),
    );

    const handleCopy = async () => {
        try {
            await navigator.clipboard.writeText(processed().output);
            setCopied(true);
            trackEvent("tool_copy", { tool: "text-list-tools" });
            window.setTimeout(() => setCopied(false), 1800);
        } catch {
            // ignore clipboard errors
        }
    };

    return (
        <SimpleToolLayout
            containerRef={(el) => {
                containerRef = el;
            }}
            toolPath="/text-list-tools"
            nextActions={[
                { label: "文字数カウント", href: "/word-counter/" },
                { label: "テキスト比較 (Diff)", href: "/text-diff/" },
                { label: "テキスト変換・整形", href: "/text-converter/" },
            ]}
            title={title()}
            description={description()}
            preview={
                <section class="ba-card" aria-label="処理結果プレビュー">
                    <div class="ba-card-body ba-stack-4">
                        <div class="ba-flex ba-justify-between ba-items-center">
                            <span class="ba-text-xs ba-font-bold ba-text-muted">変換結果</span>
                            <span class="ba-text-xs ba-mono ba-text-muted" data-testid="list-line-count">
                                {processed().inputLines}行 → {processed().outputLines}行
                            </span>
                        </div>
                        <textarea
                            aria-label="変換後のテキスト結果"
                            readonly
                            rows={11}
                            class="ba-input ba-mono ba-text-xs"
                            style={{ width: "100%" }}
                            value={processed().output}
                            data-testid="list-output"
                        />
                        <button
                            type="button"
                            class="ba-btn ba-btn--primary ba-w-full"
                            onClick={() => void handleCopy()}
                        >
                            {copied() ? "コピーしました" : "結果をコピー"}
                        </button>
                        <SnsShareIconBar links={shareLinks()} />
                    </div>
                </section>
            }
            controls={
                <section class="ba-card" aria-label="リスト入力と加工オプション">
                    <div class="ba-card-body ba-stack-4">
                        <div class="ba-stack-2">
                            <label for="tlt-input" class="ba-text-sm ba-font-semibold">
                                元テキスト（1行1項目）
                            </label>
                            <textarea
                                id="tlt-input"
                                rows={8}
                                class="ba-input ba-mono ba-text-xs"
                                style={{ width: "100%" }}
                                value={inputText()}
                                onInput={(e) => setInputText(e.currentTarget.value)}
                            />
                        </div>

                        <div class="ba-stack-2">
                            <div class="ba-text-xs ba-font-bold">並び替え</div>
                            <div class="ba-flex ba-flex-wrap ba-gap-1.5" role="group" aria-label="並び替え">
                                <For
                                    each={[
                                        { id: "none", label: "元の順序" },
                                        { id: "asc", label: "昇順 (A→Z)" },
                                        { id: "desc", label: "降順 (Z→A)" },
                                        { id: "length_asc", label: "文字数順" },
                                        { id: "reverse", label: "逆順" },
                                    ] as const}
                                >
                                    {(m) => (
                                        <button
                                            type="button"
                                            class={`ba-btn ba-btn--xs ${sortMode() === m.id ? "ba-btn--primary" : "ba-btn--outline"}`}
                                            onClick={() => setSortMode(m.id)}
                                        >
                                            {m.label}
                                        </button>
                                    )}
                                </For>
                            </div>
                        </div>

                        <div class="ba-stack-2">
                            <label class="ba-flex ba-items-center ba-gap-2 ba-text-xs" style={{ "min-height": "28px", cursor: "pointer" }}>
                                <input type="checkbox" style={{ width: "24px", height: "24px" }} checked={deduplicate()} onChange={(e) => setDeduplicate(e.currentTarget.checked)} />
                                <span>重複行を削除する</span>
                            </label>
                            <label class="ba-flex ba-items-center ba-gap-2 ba-text-xs" style={{ "min-height": "28px", cursor: "pointer" }}>
                                <input type="checkbox" style={{ width: "24px", height: "24px" }} checked={removeEmpty()} onChange={(e) => setRemoveEmpty(e.currentTarget.checked)} />
                                <span>空行を削除する</span>
                            </label>
                            <label class="ba-flex ba-items-center ba-gap-2 ba-text-xs" style={{ "min-height": "28px", cursor: "pointer" }}>
                                <input type="checkbox" style={{ width: "24px", height: "24px" }} checked={trimLines()} onChange={(e) => setTrimLines(e.currentTarget.checked)} />
                                <span>各行の前後空白をトリムする</span>
                            </label>
                            <label class="ba-flex ba-items-center ba-gap-2 ba-text-xs" style={{ "min-height": "28px", cursor: "pointer" }}>
                                <input type="checkbox" style={{ width: "24px", height: "24px" }} checked={addLineNumbers()} onChange={(e) => setAddLineNumbers(e.currentTarget.checked)} />
                                <span>先頭に連番（1. 2. 3.）を付ける</span>
                            </label>
                        </div>

                        <details class="ba-details">
                            <summary class="ba-text-xs ba-font-bold">一括置換（検索 → 置換）</summary>
                            <div class="ba-grid-2 ba-gap-2" style={{ "margin-top": "0.5rem" }}>
                                <input
                                    type="text"
                                    aria-label="検索文字列"
                                    placeholder="置換前"
                                    class="ba-input ba-input--xs"
                                    value={findText()}
                                    onInput={(e) => setFindText(e.currentTarget.value)}
                                />
                                <input
                                    type="text"
                                    aria-label="置換後文字列"
                                    placeholder="置換後"
                                    class="ba-input ba-input--xs"
                                    value={replaceText()}
                                    onInput={(e) => setReplaceText(e.currentTarget.value)}
                                />
                            </div>
                        </details>
                    </div>
                </section>
            }
        />
    );
}
