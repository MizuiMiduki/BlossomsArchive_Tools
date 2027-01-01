import { createMemo, createSignal, For, onSettled, Show } from "solid-js";
import { SimpleToolLayout, SnsShareIconBar } from "../components/SimpleToolLayout";
import { usePageI18n } from "../i18n/index";
import { trackEvent } from "../utils/analytics";
import { playPageEntrance } from "../utils/animations";
import { buildSnsShareLinks } from "../utils/snsShare";
import { buildUtmUrl, parseUtmFromUrl } from "../utils/utmBuilder";

export default function UtmBuilder() {
    let containerRef: HTMLDivElement | undefined;

    const { title, description } = usePageI18n("/utm-builder", {
        defaultTitle: "UTMパラメータ生成・URL解析ビルダー",
        defaultDescription:
            "Google Analytics (GA4) の計測用UTMパラメータ（utm_source / utm_medium / utm_campaign 等）付きURLをワンタッププリセットで生成・分解できる無料ツールです。",
    });

    const [baseUrl, setBaseUrl] = createSignal("https://tools.blossomsarchive.com/");
    const [source, setSource] = createSignal("x");
    const [medium, setMedium] = createSignal("social");
    const [campaign, setCampaign] = createSignal("spring_release");
    const [term, setTerm] = createSignal("");
    const [content, setContent] = createSignal("");
    const [copied, setCopied] = createSignal(false);

    onSettled(() => {
        if (containerRef) playPageEntrance(containerRef);
    });

    const built = createMemo(() =>
        buildUtmUrl(baseUrl(), {
            source: source(),
            medium: medium(),
            campaign: campaign(),
            term: term(),
            content: content(),
        }),
    );

    const shareLinks = createMemo(() =>
        buildSnsShareLinks(`${title()} | BlossomsArchive Tools`, "/utm-builder/"),
    );

    const handleImportFromBase = () => {
        const parsed = parseUtmFromUrl(baseUrl());
        if (!parsed) return;
        if (parsed.source) setSource(parsed.source);
        if (parsed.medium) setMedium(parsed.medium);
        if (parsed.campaign) setCampaign(parsed.campaign);
        if (parsed.term) setTerm(parsed.term);
        if (parsed.content) setContent(parsed.content);
    };

    const handleCopy = async () => {
        if (!built().isValid) return;
        try {
            await navigator.clipboard.writeText(built().url);
            setCopied(true);
            trackEvent("tool_copy", { tool: "utm-builder" });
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
            toolPath="/utm-builder"
            nextActions={[
                { label: "QRコード生成", href: "/qr_code/" },
                { label: "URLエンコード・Base64・SHA256", href: "/encoder-decoder/" },
                { label: "SEO・JSON-LDチェッカー", href: "/seo-checker/" },
            ]}
            title={title()}
            description={description()}
            preview={
                <section class="ba-card" aria-label="生成されたUTM付きURL">
                    <div class="ba-card-body ba-stack-4">
                        <Show when={!built().isValid && built().error}>
                            <div role="alert" class="ba-alert ba-alert--error">{built().error}</div>
                        </Show>

                        <div class="ba-stack-1">
                            <label class="ba-label" for="utm-output-url">生成結果 URL</label>
                            <textarea
                                id="utm-output-url"
                                rows={4}
                                readonly
                                class="ba-textarea ba-mono ba-text-xs"
                                data-testid="utm-output"
                                value={built().url}
                            />
                        </div>

                        <div class="ba-flex ba-flex-wrap ba-gap-2 ba-items-center">
                            <button
                                type="button"
                                class="ba-btn ba-btn--primary ba-btn--sm"
                                disabled={!built().isValid}
                                onClick={handleCopy}
                            >
                                {copied() ? "コピーしました" : "URLをコピー"}
                            </button>
                            <button
                                type="button"
                                class="ba-btn ba-btn--outline ba-btn--sm"
                                onClick={handleImportFromBase}
                            >
                                入力URLから既存UTM読込
                            </button>
                            <SnsShareIconBar links={shareLinks()} />
                        </div>
                    </div>
                </section>
            }
            controls={
                <section class="ba-card" aria-label="UTMパラメータ設定">
                    <div class="ba-card-body ba-stack-4">
                        <div class="ba-stack-1">
                            <label class="ba-label" for="utm-base-url">遷移先 URL</label>
                            <input
                                id="utm-base-url"
                                type="url"
                                class="ba-input ba-mono"
                                value={baseUrl()}
                                onInput={(e) => setBaseUrl(e.currentTarget.value)}
                            />
                        </div>

                        <div class="ba-stack-1">
                            <label class="ba-label" for="utm-source">参照元 (utm_source)</label>
                            <input
                                id="utm-source"
                                type="text"
                                class="ba-input ba-mono"
                                value={source()}
                                onInput={(e) => setSource(e.currentTarget.value)}
                            />
                            <div class="ba-flex ba-flex-wrap ba-gap-1">
                                <For each={["google", "x", "youtube", "instagram", "newsletter"]}>
                                    {(s) => (
                                        <button
                                            type="button"
                                            class={`ba-btn ba-btn--xs ${source() === s ? "ba-btn--primary" : "ba-btn--outline"}`}
                                            onClick={() => setSource(s)}
                                        >
                                            {s}
                                        </button>
                                    )}
                                </For>
                            </div>
                        </div>

                        <div class="ba-stack-1">
                            <label class="ba-label" for="utm-medium">メディア (utm_medium)</label>
                            <input
                                id="utm-medium"
                                type="text"
                                class="ba-input ba-mono"
                                value={medium()}
                                onInput={(e) => setMedium(e.currentTarget.value)}
                            />
                            <div class="ba-flex ba-flex-wrap ba-gap-1">
                                <For each={["social", "cpc", "email", "referral", "banner"]}>
                                    {(m) => (
                                        <button
                                            type="button"
                                            class={`ba-btn ba-btn--xs ${medium() === m ? "ba-btn--primary" : "ba-btn--outline"}`}
                                            onClick={() => setMedium(m)}
                                        >
                                            {m}
                                        </button>
                                    )}
                                </For>
                            </div>
                        </div>

                        <div class="ba-stack-1">
                            <label class="ba-label" for="utm-campaign">キャンペーン名 (utm_campaign)</label>
                            <input
                                id="utm-campaign"
                                type="text"
                                class="ba-input ba-mono"
                                value={campaign()}
                                onInput={(e) => setCampaign(e.currentTarget.value)}
                            />
                        </div>

                        <details class="ba-details">
                            <summary>詳細パラメータ（utm_term / utm_content）</summary>
                            <div class="ba-grid-2 ba-gap-2" style={{ "padding-top": "0.75rem" }}>
                                <div class="ba-stack-1">
                                    <label class="ba-label" for="utm-term">utm_term</label>
                                    <input
                                        id="utm-term"
                                        type="text"
                                        class="ba-input ba-mono"
                                        value={term()}
                                        onInput={(e) => setTerm(e.currentTarget.value)}
                                    />
                                </div>
                                <div class="ba-stack-1">
                                    <label class="ba-label" for="utm-content">utm_content</label>
                                    <input
                                        id="utm-content"
                                        type="text"
                                        class="ba-input ba-mono"
                                        value={content()}
                                        onInput={(e) => setContent(e.currentTarget.value)}
                                    />
                                </div>
                            </div>
                        </details>
                    </div>
                </section>
            }
        />
    );
}
