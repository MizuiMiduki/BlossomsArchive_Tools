import { For, Show, createMemo, createSignal } from "solid-js";
import type { JSX } from "@solidjs/web";
import AdSense from "./AdSense";
import BudouX from "./BudouX";
import { getRelatedTools } from "../utils/relatedTools";
import { getToolFaqs } from "../utils/toolFaqs";
import type { ToolGuideSection } from "../utils/toolGuides";
import { trackEvent } from "../utils/analytics";
import type { SnsShareLink } from "../utils/snsShare";
import { isFavorite, toggleFavorite } from "../utils/favorites";
import { getRecentToolPaths } from "../utils/recentTools";
import { routes } from "../routes";
import { getLocaleFromPath } from "../i18n/index";
import { getToolPrRecommendations } from "../utils/amazonAffiliate";

export interface SimpleToolLayoutProps {
    containerRef?: (el: HTMLDivElement) => void;
    title: string;
    description: string;
    /** Optional explicit route path for related-tool matching */
    toolPath?: string;
    /** Left / top column: preview, primary action, status, share */
    preview: JSX.Element;
    /** Right / bottom column: simple one-tap controls & collapsible advanced details */
    controls: JSX.Element;
    /** Optional extra sections below the 2-column workspace */
    extra?: JSX.Element;
    /** Optional contextual next-step tool links */
    nextActions?: ReadonlyArray<{ label: string; href: string }>;
    /** Optional prefix label for nextActions (default: "続けて加工・変換:") */
    nextActionsLabel?: string;
    /** Give preview column wider space on desktop (ideal for visual testers) */
    widePreview?: boolean;
    /** Column order on narrow mobile screens (default: preview-first) */
    mobileOrder?: "preview-first" | "controls-first";
}

/**
 * 共通のシンプル2カラムツールレイアウト（PC: 左プレビュー＆保存 / 右かんたん操作、SP: 縦積み）
 */
export function SimpleToolLayout(props: SimpleToolLayoutProps) {
    const relatedTools = createMemo(() => {
        const path =
            props.toolPath ||
            (typeof window !== "undefined" ? window.location.pathname : "/");
        return getRelatedTools(path, 4);
    });
    const faqs = createMemo(() => {
        const path =
            props.toolPath ||
            (typeof window !== "undefined" ? window.location.pathname : "/");
        return getToolFaqs(path);
    });
    const [favState, setFavState] = createSignal(
        props.toolPath ? isFavorite(props.toolPath) : false,
    );
    const handleToggleFav = () => {
        if (!props.toolPath) return;
        const next = toggleFavorite(props.toolPath);
        setFavState(next);
    };
    const recentLinks = createMemo(() => {
        const current = props.toolPath?.replace(/\/+$/, "") || "";
        return getRecentToolPaths()
            .filter((p) => p !== current)
            .slice(0, 4)
            .map((p) => {
                const r = routes.find((rt) => rt.path === p && !rt.hidden);
                return r ? { title: r.title, href: `${r.path}/` } : null;
            })
            .filter((item): item is { title: string; href: string } => item !== null);
    });
    const prLinks = createMemo(() => {
        const path =
            props.toolPath ||
            (typeof window !== "undefined" ? window.location.pathname : "/");
        const loc =
            typeof window !== "undefined"
                ? getLocaleFromPath(window.location.pathname)
                : "ja";
        return getToolPrRecommendations(path, loc);
    });
    const [guide, setGuide] = createSignal<ToolGuideSection | null>(null);
    let guideLoaded = false;
    const ensureGuideLoaded = () => {
        if (guideLoaded) return;
        guideLoaded = true;
        const path =
            props.toolPath ||
            (typeof window !== "undefined" ? window.location.pathname : "/");
        void import("../utils/toolGuides")
            .then((mod) => {
                setGuide(mod.getToolGuide(path));
            })
            .catch(() => {
                // ignore load errors
            });
    };
    return (
        <div ref={props.containerRef} class="ba-page-container">
            <header class="ba-page-header" style={{ "margin-bottom": "0.75rem" }}>
                <div class="ba-flex ba-flex-wrap ba-items-center ba-justify-between ba-gap-2">
                    <h1 class="ba-page-title" style={{ "font-size": "1.35rem", "line-height": "1.3", margin: 0 }}>
                        <BudouX text={props.title} />
                    </h1>
                    <Show when={props.toolPath}>
                        <button
                            type="button"
                            class={`ba-btn ba-btn--xs ${favState() ? "ba-btn--primary" : "ba-btn--outline"}`}
                            aria-pressed={favState() ? "true" : "false"}
                            onClick={handleToggleFav}
                        >
                            {favState() ? "★ お気に入り済み" : "☆ お気に入り"}
                        </button>
                    </Show>
                </div>
                <p
                    class="ba-page-description"
                    style={{ "font-size": "0.8125rem", "line-height": "1.45", "margin-top": "0.2rem" }}
                >
                    <BudouX text={props.description} />
                </p>
            </header>

            <div
                class={
                    props.mobileOrder === "controls-first"
                        ? "ba-simple-grid ba-simple-grid--controls-first"
                        : "ba-simple-grid"
                }
            >
                <div
                    class="ba-sticky-desktop ba-simple-preview"
                    style={{ flex: props.widePreview ? "2.2 1 500px" : "1 1 320px", "min-width": "0" }}
                >
                    {props.preview}
                    <aside aria-label="広告" style={{ "margin-top": "1rem" }}>
                        <AdSense />
                    </aside>
                </div>
                <div
                    class="ba-simple-controls"
                    style={{ flex: props.widePreview ? "1 1 250px" : "1.4 1 380px", "min-width": "0" }}
                >
                    {props.controls}
                </div>
            </div>

            <Show when={props.nextActions && props.nextActions.length > 0}>
                <div
                    class="ba-flex ba-flex-wrap ba-items-center ba-gap-2"
                    style={{ "margin-top": "1rem" }}
                    aria-label="次のアクション"
                >
                    <span class="ba-text-xs ba-font-semibold" style={{ color: "var(--ba-text-muted)" }}>
                        {props.nextActionsLabel ?? "続けて加工・変換:"}
                    </span>
                    <For each={props.nextActions}>
                        {(act) => (
                            <a href={act.href} class="ba-btn ba-btn--xs ba-btn--outline">
                                {act.label} →
                            </a>
                        )}
                    </For>
                </div>
            </Show>

            <Show when={props.extra}>
                <div style={{ "margin-top": "1.5rem" }}>{props.extra}</div>
            </Show>

            <Show when={prLinks().length > 0}>
                <aside
                    aria-label="関連アイテム（PR）"
                    style={{
                        "margin-top": "1rem",
                        padding: "0.75rem 1rem",
                        "border-radius": "var(--ba-radius-sm)",
                        "background-color": "var(--ba-surface-2)",
                        border: "1px solid var(--ba-border)",
                        display: "flex",
                        "flex-direction": "column",
                        gap: "0.45rem",
                    }}
                >
                    <div class="ba-flex ba-flex-wrap ba-items-center ba-gap-2">
                        <span class="ba-badge ba-badge--neutral" style={{ "font-size": "0.6875rem" }}>
                            PR
                        </span>
                        <For each={prLinks()}>
                            {(item) => (
                                <a
                                    href={item.href}
                                    target="_blank"
                                    rel="noopener noreferrer sponsored"
                                    class="ba-btn ba-btn--xs ba-btn--outline"
                                >
                                    {item.label} ↗
                                </a>
                            )}
                        </For>
                    </div>
                    <p class="ba-text-xs" style={{ margin: 0, color: "var(--ba-text-muted)" }}>
                        Amazonのアソシエイトとして、BlossomsArchiveは適格販売により収入を得ています。
                    </p>
                </aside>
            </Show>

            <Show when={recentLinks().length > 0}>
                <nav
                    aria-label="最近使ったツール"
                    class="ba-flex ba-flex-wrap ba-items-center ba-gap-2"
                    style={{ "margin-top": "1.25rem" }}
                >
                    <span class="ba-text-xs ba-font-semibold" style={{ color: "var(--ba-text-muted)" }}>
                        最近使ったツール:
                    </span>
                    <For each={recentLinks()}>
                        {(item) => (
                            <a href={item.href} class="ba-btn ba-btn--xs ba-btn--outline">
                                {item.title}
                            </a>
                        )}
                    </For>
                    <a href="/" class="ba-btn ba-btn--xs ba-btn--ghost">
                        すべてのツール一覧 →
                    </a>
                </nav>
            </Show>

            <Show when={relatedTools().length > 0}>
                <section
                    aria-label="関連ツール"
                    style={{ "margin-top": "1.5rem", display: "flex", "flex-direction": "column", gap: "0.75rem" }}
                >
                    <h2 class="ba-text-base ba-font-semibold" style={{ margin: 0 }}>あわせて使える関連ツール</h2>
                    <div class="ba-grid-4">
                        <For each={relatedTools()}>
                            {(tool) => (
                                <a
                                    href={tool.path === "/" ? "/" : `${tool.path}/`}
                                    class="ba-card"
                                    style={{
                                        padding: "0.85rem 1rem",
                                        display: "flex",
                                        "flex-direction": "column",
                                        gap: "0.35rem",
                                        "text-decoration": "none",
                                    }}
                                >
                                    <span class="ba-text-sm ba-font-bold">{tool.title}</span>
                                    <span
                                        class="ba-text-xs"
                                        style={{
                                            color: "var(--ba-text-muted)",
                                            display: "-webkit-box",
                                            "-webkit-line-clamp": "2",
                                            "-webkit-box-orient": "vertical",
                                            overflow: "hidden",
                                        }}
                                    >
                                        {tool.description}
                                    </span>
                                </a>
                            )}
                        </For>
                    </div>
                </section>
            </Show>

            <section
                aria-label="よくある質問"
                style={{ "margin-top": "1.25rem" }}
            >
                <details
                    class="ba-details"
                    onToggle={(e) => {
                        if (e.currentTarget.open) ensureGuideLoaded();
                    }}
                >
                    <summary>使い方・よくある質問（FAQ）</summary>
                    <Show when={guide()}>
                        <div class="ba-grid-2" style={{ "margin-top": "0.75rem", "margin-bottom": "0.75rem" }}>
                            <div
                                style={{
                                    padding: "0.75rem",
                                    "border-radius": "var(--ba-radius-sm)",
                                    "background-color": "var(--ba-surface-2)",
                                    border: "1px solid var(--ba-border)",
                                }}
                            >
                                <div class="ba-text-xs ba-font-bold" style={{ "margin-bottom": "0.35rem" }}>基本的な使い方</div>
                                <ol class="ba-text-xs" style={{ color: "var(--ba-text-muted)", margin: 0, "padding-left": "1.25rem", display: "flex", "flex-direction": "column", gap: "0.25rem" }}>
                                    <For each={guide()?.steps ?? []}>{(step) => <li>{step}</li>}</For>
                                </ol>
                            </div>
                            <div
                                style={{
                                    padding: "0.75rem",
                                    "border-radius": "var(--ba-radius-sm)",
                                    "background-color": "var(--ba-surface-2)",
                                    border: "1px solid var(--ba-border)",
                                }}
                            >
                                <div class="ba-text-xs ba-font-bold" style={{ "margin-bottom": "0.35rem" }}>きれいに仕上げるコツ</div>
                                <ul class="ba-text-xs" style={{ color: "var(--ba-text-muted)", margin: 0, "padding-left": "1.25rem", display: "flex", "flex-direction": "column", gap: "0.25rem" }}>
                                    <For each={guide()?.tips ?? []}>{(tip) => <li>{tip}</li>}</For>
                                </ul>
                            </div>
                        </div>
                    </Show>
                    <div class="ba-grid-3" style={{ "margin-top": "0.75rem" }}>
                        <For each={faqs()}>
                            {(faq) => (
                                <div
                                    style={{
                                        padding: "0.75rem",
                                        "border-radius": "var(--ba-radius-sm)",
                                        "background-color": "var(--ba-surface-2)",
                                        border: "1px solid var(--ba-border)",
                                    }}
                                >
                                    <div class="ba-text-xs ba-font-bold" style={{ "margin-bottom": "0.25rem" }}>{faq.question}</div>
                                    <p class="ba-text-xs" style={{ color: "var(--ba-text-muted)", margin: 0 }}>
                                        {faq.answer}
                                    </p>
                                </div>
                            )}
                        </For>
                    </div>
                </details>
            </section>
        </div>
    );
}

export interface SnsShareIconBarProps {
    links: SnsShareLink[];
    label?: string;
}

/**
 * アイコンのみの共通 SNS シェアバー（X / Bluesky / Misskey / Threads / Mastodon）
 */
export function SnsShareIconBar(props: SnsShareIconBarProps) {
    return (
        <div
            style={{
                width: "100%",
                "padding-top": "0.65rem",
                "border-top": "1px solid var(--ba-border)",
                display: "flex",
                "align-items": "center",
                "justify-content": "space-between",
                gap: "0.5rem",
            }}
        >
            <span class="ba-text-xs ba-font-semibold">{props.label ?? "シェア"}</span>
            <div style={{ display: "flex", "flex-wrap": "wrap", "align-items": "center", gap: "0.375rem" }}>
                <For each={props.links}>
                    {(link) => (
                        <a
                            href={link.href}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={link.label}
                            title={link.label}
                            class="ba-btn ba-btn--outline ba-btn--square ba-btn--sm"
                            onClick={() => trackEvent("share_click", { network: link.id })}
                        >
                            <Show when={link.id === "x"}>
                                <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" class="ba-icon-sm" aria-hidden="true">
                                    <path d="M14.234 10.162 22.977 0h-2.072l-7.591 8.824L7.251 0H.258l9.168 13.343L.258 24H2.33l8.016-9.318L16.749 24h6.993zm-2.837 3.299-.929-1.329L3.076 1.56h3.182l5.965 8.532.929 1.329 7.754 11.09h-3.182z" />
                                </svg>
                            </Show>
                            <Show when={link.id === "bluesky"}>
                                <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" class="ba-icon-sm" aria-hidden="true">
                                    <path d="M5.202 2.857C7.954 4.922 10.913 9.11 12 11.358c1.087-2.247 4.046-6.436 6.798-8.501C20.783 1.366 24 .213 24 3.883c0 .732-.42 6.156-.667 7.037-.856 3.061-3.978 3.842-6.755 3.37 4.854.826 6.089 3.562 3.422 6.299-5.065 5.196-7.28-1.304-7.847-2.97-.104-.305-.152-.448-.153-.327 0-.121-.05.022-.153.327-.568 1.666-2.782 8.166-7.847 2.97-2.667-2.737-1.432-5.473 3.422-6.3-2.777.473-5.899-.308-6.755-3.369C.42 10.04 0 4.615 0 3.883c0-3.67 3.217-2.517 5.202-1.026" />
                                </svg>
                            </Show>
                            <Show when={link.id === "misskey"}>
                                <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" class="ba-icon-sm" aria-hidden="true">
                                    <path d="M8.91076 16.8915c-1.03957.0038-1.93213-.6294-2.35267-1.366-.22516-.3217-.66989-.4364-.6761 0v2.0148c0 .8094-.29152 1.5097-.87581 2.1002-.56755.573-1.25977.8595-2.0779.8595-.80014 0-1.49298-.2865-2.07727-.8601C.28408 19.05 0 18.3497 0 17.5403V6.45968c0-.62378.17553-1.18863.52599-1.69455.36657-.52284.83426-.88582 1.4018-1.08769a2.84574 2.84574 0 0 1 1.00049-.17742c.90125 0 1.65239.35421 2.25281 1.06262l2.99713 3.51572c.06699.05016.263.43696.73192.43696.47016 0 .6916-.3868.75796-.43758l2.9717-3.5151c.6178-.70841 1.377-1.06262 2.2782-1.06262.3337 0 .6675.05893 1.0012.17742.5669.20187 1.0259.56422 1.377 1.08769.3665.50592.5501 1.07077.5501 1.69455V17.5403c0 .8094-.2915 1.5097-.8758 2.1002-.5675.573-1.2604.8595-2.0779.8595-.8008 0-1.493-.2865-2.0779-.8601-.5669-.5899-.8504-1.2902-.8504-2.0996v-2.0148c-.0496-.5499-.5303-.2032-.7009 0-.4503.8431-1.31369 1.3616-2.35264 1.366ZM21.447 8.60998c-.7009 0-1.3015-.24449-1.8019-.73348-.4838-.50571-.7257-1.11277-.7257-1.82118s.2419-1.30711.7257-1.79611c.5004-.50571 1.101-.75856 1.8019-.75856.7009 0 1.3017.25285 1.8025.75856.5003.489.7505 1.0877.7505 1.79611 0 .70841-.2502 1.31547-.7505 1.82118-.5008.48899-1.1016.73348-1.8025.73348Zm.0248.50655c.7009 0 1.2935.25285 1.7777.75856.5003.50571.7505 1.11301.7505 1.82181v6.2484c0 .7084-.2502 1.3155-.7505 1.8212-.4838.489-1.0764.7335-1.7777.7335-.7005 0-1.3011-.2445-1.8019-.7335-.5003-.5057-.7505-1.1128-.7505-1.8212v-6.2484c0-.7084.2502-1.3157.7505-1.82181.5004-.50571 1.101-.75856 1.8019-.75856Z" />
                                </svg>
                            </Show>
                            <Show when={link.id === "threads"}>
                                <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" class="ba-icon-sm" aria-hidden="true">
                                    <path d="M12.186 24h-.007c-3.581-.024-6.334-1.205-8.184-3.509C2.35 18.44 1.5 15.586 1.472 12.01v-.017c.03-3.579.879-6.43 2.525-8.482C5.845 1.205 8.6.024 12.18 0h.014c2.746.02 5.043.725 6.826 2.098c1.677 1.29 2.858 3.13 3.509 5.467l-2.04.569c-1.104-3.96-3.898-5.984-8.304-6.015c-2.91.022-5.11.936-6.54 2.717C4.307 6.504 3.616 8.914 3.589 12c.027 3.086.718 5.496 2.057 7.164c1.43 1.783 3.631 2.698 6.54 2.717c2.623-.02 4.358-.631 5.8-2.045c1.647-1.613 1.618-3.593 1.09-4.798c-.31-.71-.873-1.3-1.634-1.75c-.192 1.352-.622 2.446-1.284 3.272c-.886 1.102-2.14 1.704-3.73 1.79-1.202.065-2.361-.218-3.259-.801c-1.063-.689-1.685-1.74-1.752-2.964c-.065-1.19.408-2.285 1.33-3.082c.88-.76 2.119-1.207 3.583-1.291a14 14 0 0 1 3.02.142c-.126-.742-.375-1.332-.75-1.757c-.513-.586-1.308-.883-2.359-.89h-.029c-.844 0-1.992.232-2.721 1.32l-1.757-1.18c.98-1.454 2.568-2.256 4.478-2.256h.044c3.194.02 5.097 1.975 5.287 5.388q.163.07.321.142c1.49.7 2.58 1.761 3.154 3.07c.797 1.82.871 4.79-1.548 7.158c-1.85 1.81-4.094 2.628-7.277 2.65Zm1.003-11.69q-.362 0-.739.021c-1.836.103-2.98.946-2.916 2.143c.067 1.256 1.452 1.839 2.784 1.767c1.224-.065 2.818-.543 3.086-3.71a10.5 10.5 0 0 0-2.215-.221" />
                                </svg>
                            </Show>
                            <Show when={link.id === "mastodon"}>
                                <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" class="ba-icon-sm" aria-hidden="true">
                                    <path d="M23.193 7.88c0-5.207-3.411-6.733-3.411-6.733C18.062.357 15.108.025 12.041 0h-.076c-3.069.025-6.02.357-7.74 1.147 0 0-3.412 1.526-3.412 6.732 0 1.193-.023 2.619.015 4.13.124 5.092.934 10.11 5.641 11.355 2.17.574 4.034.695 5.536.612 2.722-.15 4.25-.972 4.25-.972l-.09-1.975s-1.945.613-4.13.54c-2.165-.075-4.449-.234-4.799-2.892a5.5 5.5 0 0 1-.048-.745s2.125.52 4.818.643c1.646.075 3.19-.097 4.758-.283 3.007-.359 5.625-2.212 5.954-3.905.517-2.665.475-6.508.475-6.508zm-4.024 6.709h-2.497v-6.12c0-1.29-.543-1.944-1.628-1.944-1.2 0-1.802.776-1.802 2.313v3.349h-2.484v-3.35c0-1.537-.602-2.313-1.802-2.313-1.085 0-1.628.655-1.628 1.945v6.119H4.831V8.285c0-1.29.328-2.314.987-3.07.68-.759 1.57-1.147 2.674-1.147 1.278 0 2.246.491 2.886 1.474L12 6.585l.622-1.043c.64-.983 1.608-1.474 2.886-1.474 1.104 0 1.994.388 2.674 1.147.659.756.987 1.78.987 3.07v6.304z" />
                                </svg>
                            </Show>
                        </a>
                    )}
                </For>
            </div>
        </div>
    );
}
