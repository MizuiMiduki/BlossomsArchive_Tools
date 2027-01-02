import { createMemo, createSignal, For, onSettled, Show } from "solid-js";
import { SimpleToolLayout, SnsShareIconBar } from "../components/SimpleToolLayout";
import { usePageI18n } from "../i18n/index";
import { trackEvent } from "../utils/analytics";
import { playPageEntrance } from "../utils/animations";
import {
    DEFAULT_PII_OPTIONS,
    maskPiiText,
    type PiiCategory,
    type PiiMaskStyle,
} from "../utils/piiMasker";
import { buildSnsShareLinks } from "../utils/snsShare";

const CATEGORY_LABELS: Array<{ id: PiiCategory; label: string }> = [
    { id: "email", label: "メール" },
    { id: "phone", label: "電話番号" },
    { id: "postal", label: "郵便番号" },
    { id: "ipv4", label: "IPアドレス" },
    { id: "url", label: "URL" },
    { id: "cardOrId", label: "番号列(ID/カード風)" },
];

export default function PiiMasker() {
    let containerRef: HTMLDivElement | undefined;

    const { title, description } = usePageI18n("/pii-masker", {
        defaultTitle: "個人情報マスク・匿名化ツール",
        defaultDescription:
            "AIやチャットに文章・ログを貼り付ける前に、メールアドレス・電話番号・IPアドレス・郵便番号・URLをブラウザ内で自動検出し、安全に伏せ字・匿名化できる無料ツールです。",
    });

    const [inputText, setInputText] = createSignal("");
    const [maskStyle, setMaskStyle] = createSignal<PiiMaskStyle>("placeholder");
    const [enabledMap, setEnabledMap] = createSignal<Record<PiiCategory, boolean>>({
        ...DEFAULT_PII_OPTIONS.enabled,
    });
    const [copied, setCopied] = createSignal(false);

    onSettled(() => {
        if (containerRef) playPageEntrance(containerRef);
    });

    const result = createMemo(() =>
        maskPiiText(inputText(), {
            maskStyle: maskStyle(),
            enabled: enabledMap(),
        }),
    );

    const toggleCategory = (cat: PiiCategory) => {
        setEnabledMap((prev) => ({ ...prev, [cat]: !prev[cat] }));
    };

    const handleCopy = async () => {
        const out = result().maskedText;
        if (!out) return;
        try {
            await navigator.clipboard.writeText(out);
            setCopied(true);
            trackEvent("tool_copy", { tool: "pii-masker" });
            window.setTimeout(() => setCopied(false), 1800);
        } catch {
            // ignore clipboard errors
        }
    };

    const shareLinks = createMemo(() =>
        buildSnsShareLinks(`${title()} | BlossomsArchive Tools`, "/pii-masker/"),
    );

    return (
        <SimpleToolLayout
            containerRef={(el) => {
                containerRef = el;
            }}
            toolPath="/pii-masker"
            title={title()}
            description={description()}
            mobileOrder="controls-first"
            nextActions={[
                { label: "文字数カウント・校正", href: "/word-counter/" },
                { label: "テキスト比較 (Diff)", href: "/text-diff/" },
                { label: "JSON整形・検証", href: "/json-formatter/" },
            ]}
            controls={
                <section class="ba-card" aria-label="元テキスト入力とマスク設定">
                    <div class="ba-card-body ba-stack-4">
                        <div class="ba-flex ba-items-center ba-justify-between">
                            <label class="ba-label" for="pii-input">元テキスト（外部送信なし）</label>
                            <div class="ba-flex ba-gap-1">
                                <button
                                    type="button"
                                    class="ba-btn ba-btn--ghost ba-btn--xs"
                                    onClick={() =>
                                        setInputText(
                                            "担当: yamada@example.com / 電話: 090-1234-5678\n住所: 〒150-0001 / 接続IP: 203.0.113.10\n参考: https://example.com/private/123",
                                        )
                                    }
                                >
                                    サンプル入力
                                </button>
                                <button
                                    type="button"
                                    class="ba-btn ba-btn--ghost ba-btn--xs ba-text-danger"
                                    disabled={!inputText()}
                                    onClick={() => setInputText("")}
                                >
                                    クリア
                                </button>
                            </div>
                        </div>

                        <textarea
                            id="pii-input"
                            class="ba-textarea ba-mono ba-text-xs"
                            style={{ height: "12rem", "line-height": 1.6 }}
                            value={inputText()}
                            onInput={(e) => setInputText(e.currentTarget.value)}
                            placeholder="AIに貼る前のメール文面やログを貼り付けてください..."
                            aria-label="マスク対象の元テキスト"
                        />

                        <div class="ba-stack-2">
                            <span class="ba-label">置換形式</span>
                            <div class="ba-grid-2 ba-gap-2">
                                <button
                                    type="button"
                                    class={`ba-btn ba-btn--sm ${maskStyle() === "placeholder" ? "ba-btn--primary" : "ba-btn--outline"}`}
                                    onClick={() => setMaskStyle("placeholder")}
                                >
                                    [EMAIL] タグ形式
                                </button>
                                <button
                                    type="button"
                                    class={`ba-btn ba-btn--sm ${maskStyle() === "asterisk" ? "ba-btn--primary" : "ba-btn--outline"}`}
                                    onClick={() => setMaskStyle("asterisk")}
                                >
                                    **** 伏せ字形式
                                </button>
                            </div>
                        </div>

                        <details class="ba-details">
                            <summary>マスク対象の項目を切り替え</summary>
                            <div class="ba-flex ba-flex-wrap ba-gap-2" style={{ "margin-top": "0.65rem" }}>
                                <For each={CATEGORY_LABELS}>
                                    {(cat) => (
                                        <button
                                            type="button"
                                            class={`ba-btn ba-btn--xs ${enabledMap()[cat.id] ? "ba-btn--primary" : "ba-btn--outline"}`}
                                            aria-pressed={enabledMap()[cat.id] ? "true" : "false"}
                                            onClick={() => toggleCategory(cat.id)}
                                        >
                                            {cat.label}
                                        </button>
                                    )}
                                </For>
                            </div>
                        </details>
                    </div>
                </section>
            }
            preview={
                <section class="ba-card" aria-label="匿名化結果">
                    <div class="ba-card-body ba-stack-4">
                        <div class="ba-flex ba-items-center ba-justify-between ba-gap-2 ba-flex-wrap">
                            <span class="ba-badge ba-badge--primary" data-testid="pii-count">
                                検出・マスク: {result().totalCount}件
                            </span>
                            <div class="ba-flex ba-items-center ba-gap-2">
                                <button
                                    type="button"
                                    class="ba-btn ba-btn--primary ba-btn--sm"
                                    disabled={!result().maskedText}
                                    onClick={() => void handleCopy()}
                                >
                                    {copied() ? "コピーしました" : "マスク結果をコピー"}
                                </button>
                                <SnsShareIconBar links={shareLinks()} />
                            </div>
                        </div>

                        <textarea
                            readonly
                            class="ba-textarea ba-mono ba-text-xs"
                            style={{ height: "12rem", "line-height": 1.6, "background-color": "var(--ba-surface-2)" }}
                            value={result().maskedText}
                            placeholder="マスク処理されたテキストがここに表示されます"
                            aria-label="匿名化済みテキスト"
                        />

                        <Show when={result().totalCount > 0}>
                            <div class="ba-flex ba-flex-wrap ba-gap-1">
                                <For each={CATEGORY_LABELS}>
                                    {(cat) => (
                                        <Show when={result().counts[cat.id] > 0}>
                                            <span class="ba-badge ba-badge--neutral">
                                                {cat.label}: {result().counts[cat.id]}
                                            </span>
                                        </Show>
                                    )}
                                </For>
                            </div>
                        </Show>
                    </div>
                </section>
            }
        />
    );
}
