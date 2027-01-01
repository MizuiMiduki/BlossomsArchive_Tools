import { createMemo, createSignal, For, onSettled } from "solid-js";
import { SimpleToolLayout, SnsShareIconBar } from "../components/SimpleToolLayout";
import { usePageI18n } from "../i18n/index";
import { trackEvent } from "../utils/analytics";
import { playPageEntrance } from "../utils/animations";
import { buildSnsShareLinks } from "../utils/snsShare";
import {
    clampBatchCount,
    generateIdBatch,
    type IdKind,
} from "../utils/uuidGenerator";

export default function UuidGenerator() {
    let containerRef: HTMLDivElement | undefined;

    const { title, description } = usePageI18n("/uuid-generator", {
        defaultTitle: "UUID・ULID・ランダムトークン一括生成",
        defaultDescription:
            "暗号学的乱数(CSPRNG)を使用してUUID v4・時系列ソート可能なUUID v7・ULID・ランダムAPIトークンを1〜100件まとめてブラウザ完結で生成できる無料開発ツールです。",
    });

    const [kind, setKind] = createSignal<IdKind>("uuid-v4");
    const [countInput, setCountInput] = createSignal("5");
    const [uppercase, setUppercase] = createSignal(false);
    const [noHyphens, setNoHyphens] = createSignal(false);
    const [seedTick, setSeedTick] = createSignal(0);
    const [copied, setCopied] = createSignal(false);

    onSettled(() => {
        if (containerRef) playPageEntrance(containerRef);
    });

    const count = createMemo(() => {
        const raw = countInput().trim();
        return raw === "" ? 1 : clampBatchCount(Number(raw));
    });

    const generatedList = createMemo(() => {
        void seedTick();
        return generateIdBatch(kind(), count(), {
            uppercase: uppercase(),
            noHyphens: noHyphens(),
        });
    });

    const shareLinks = createMemo(() =>
        buildSnsShareLinks(`${title()} | BlossomsArchive Tools`, "/uuid-generator/"),
    );

    const handleCopy = async () => {
        try {
            await navigator.clipboard.writeText(generatedList().join("\n"));
            setCopied(true);
            trackEvent("tool_copy", { tool: "uuid-generator", kind: kind() });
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
            toolPath="/uuid-generator"
            nextActions={[
                { label: "パスワード生成", href: "/password-generator/" },
                { label: "URLエンコード・Base64・SHA256", href: "/encoder-decoder/" },
                { label: "JSON整形ツール", href: "/json-formatter/" },
            ]}
            title={title()}
            description={description()}
            preview={
                <section class="ba-card" aria-label="生成されたID一覧">
                    <div class="ba-card-body ba-stack-4">
                        <div class="ba-flex ba-justify-between ba-items-center">
                            <span class="ba-text-sm ba-font-bold">生成結果 ({generatedList().length}件)</span>
                            <button
                                type="button"
                                class="ba-btn ba-btn--outline ba-btn--xs"
                                onClick={() => setSeedTick((t) => t + 1)}
                            >
                                再生成
                            </button>
                        </div>

                        <textarea
                            aria-label="生成されたIDテキスト"
                            rows={Math.min(12, Math.max(4, generatedList().length))}
                            readonly
                            class="ba-textarea ba-mono ba-text-xs"
                            data-testid="uuid-output"
                            value={generatedList().join("\n")}
                        />

                        <div class="ba-flex ba-flex-wrap ba-gap-2 ba-items-center">
                            <button
                                type="button"
                                class="ba-btn ba-btn--primary ba-btn--sm"
                                onClick={handleCopy}
                            >
                                {copied() ? "コピーしました" : "すべてコピー"}
                            </button>
                            <SnsShareIconBar links={shareLinks()} />
                        </div>
                    </div>
                </section>
            }
            controls={
                <section class="ba-card" aria-label="ID生成設定">
                    <div class="ba-card-body ba-stack-4">
                        <div class="ba-stack-1">
                            <span class="ba-label">生成形式</span>
                            <div class="ba-grid-2 ba-gap-2">
                                <For each={[
                                    { id: "uuid-v4" as IdKind, label: "UUID v4" },
                                    { id: "uuid-v7" as IdKind, label: "UUID v7" },
                                    { id: "ulid" as IdKind, label: "ULID" },
                                    { id: "token" as IdKind, label: "APIトークン" },
                                ]}>
                                    {(item) => (
                                        <button
                                            type="button"
                                            class={`ba-btn ba-btn--sm ${kind() === item.id ? "ba-btn--primary" : "ba-btn--outline"}`}
                                            onClick={() => setKind(item.id)}
                                        >
                                            {item.label}
                                        </button>
                                    )}
                                </For>
                            </div>
                        </div>

                        <div class="ba-stack-1">
                            <label class="ba-label" for="uuid-count">生成数 (1〜100)</label>
                            <input
                                id="uuid-count"
                                type="number"
                                min="1"
                                max="100"
                                class="ba-input ba-mono"
                                value={countInput()}
                                onInput={(e) => setCountInput(e.currentTarget.value)}
                            />
                            <div class="ba-flex ba-flex-wrap ba-gap-1">
                                <For each={[1, 5, 10, 20, 50]}>
                                    {(n) => (
                                        <button
                                            type="button"
                                            class={`ba-btn ba-btn--xs ${count() === n ? "ba-btn--primary" : "ba-btn--outline"}`}
                                            onClick={() => setCountInput(String(n))}
                                        >
                                            {n}件
                                        </button>
                                    )}
                                </For>
                            </div>
                        </div>

                        <details class="ba-details">
                            <summary>詳細オプション（大文字・ハイフン省略）</summary>
                            <div class="ba-flex ba-flex-wrap ba-gap-2" style={{ "padding-top": "0.75rem" }}>
                                <button
                                    type="button"
                                    class={`ba-btn ba-btn--xs ${uppercase() ? "ba-btn--primary" : "ba-btn--outline"}`}
                                    onClick={() => setUppercase((v) => !v)}
                                >
                                    大文字表記
                                </button>
                                <button
                                    type="button"
                                    class={`ba-btn ba-btn--xs ${noHyphens() ? "ba-btn--primary" : "ba-btn--outline"}`}
                                    onClick={() => setNoHyphens((v) => !v)}
                                >
                                    ハイフンなし
                                </button>
                            </div>
                        </details>
                    </div>
                </section>
            }
        />
    );
}
