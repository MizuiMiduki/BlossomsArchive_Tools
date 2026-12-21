import { For, Show } from "solid-js";
import type { JSX } from "@solidjs/web";
import AdSense from "./AdSense";
import BudouX from "./BudouX";
import type { SnsShareLink } from "../utils/snsShare";

export interface SimpleToolLayoutProps {
    containerRef?: (el: HTMLDivElement) => void;
    title: string;
    description: string;
    /** Left / top column: preview, primary action, status, share */
    preview: JSX.Element;
    /** Right / bottom column: simple one-tap controls & collapsible advanced details */
    controls: JSX.Element;
    /** Optional extra sections below the 2-column workspace */
    extra?: JSX.Element;
}

/**
 * 共通のシンプル2カラムツールレイアウト（PC: 左プレビュー＆保存 / 右かんたん操作、SP: 縦積み）
 */
export function SimpleToolLayout(props: SimpleToolLayoutProps) {
    return (
        <div ref={props.containerRef} class="ba-page-container">
            <header class="ba-page-header">
                <h1 class="ba-page-title">
                    <BudouX text={props.title} />
                </h1>
                <p class="ba-page-description">
                    <BudouX text={props.description} />
                </p>
            </header>

            <div
                style={{
                    display: "flex",
                    "flex-wrap": "wrap",
                    gap: "1.25rem",
                    "align-items": "flex-start",
                }}
            >
                <div style={{ flex: "1 1 320px", "min-width": "0" }}>
                    {props.preview}
                </div>
                <div style={{ flex: "1.4 1 380px", "min-width": "0" }}>
                    {props.controls}
                </div>
            </div>

            <Show when={props.extra}>
                <div style={{ "margin-top": "1.5rem" }}>{props.extra}</div>
            </Show>

            <div class="mt-8">
                <AdSense />
            </div>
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
                "padding-top": "0.65rem",
                "border-top": "1px solid var(--ba-border)",
                display: "flex",
                "align-items": "center",
                "justify-content": "space-between",
                gap: "0.5rem",
            }}
        >
            <span class="text-xs font-semibold">{props.label ?? "シェア"}</span>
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
                        >
                            <Show when={link.id === "x"}>
                                <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" class="w-4 h-4 fill-current" aria-hidden="true">
                                    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                                </svg>
                            </Show>
                            <Show when={link.id === "bluesky"}>
                                <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" class="w-4 h-4 fill-current" aria-hidden="true">
                                    <path d="M12 10.8c-1.087-2.114-4.046-6.053-6.798-7.995C2.566.944 1.561 1.266.902 1.565.139 1.908 0 3.08 0 3.768c0 .69.378 5.65.624 6.479.815 2.736 3.713 3.66 6.383 3.364.136-.02.275-.039.415-.056-.138.022-.276.04-.415.056-3.912.58-7.387 2.005-2.83 7.078 5.013 5.19 6.87-1.113 7.823-4.308.953 3.195 2.05 9.271 7.733 4.308 4.267-4.308 1.172-6.498-2.74-7.078a8.741 8.741 0 0 1-.415-.056c.14.017.279.036.415.056 2.67.297 5.568-.628 6.383-3.364.246-.828.624-5.79.624-6.478 0-.69-.139-1.861-.902-2.206-.659-.298-1.664-.62-4.3 1.24C16.046 4.748 13.087 8.687 12 10.8Z" />
                                </svg>
                            </Show>
                            <Show when={link.id === "misskey"}>
                                <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" class="w-4 h-4 fill-current" aria-hidden="true">
                                    <path d="M5.5 4.5C4.12 4.5 3 5.62 3 7v10c0 1.38 1.12 2.5 2.5 2.5S8 18.38 8 17v-5.38l2.58 3.22a1.82 1.82 0 0 0 2.84 0L16 11.62V17c0 1.38 1.12 2.5 2.5 2.5S21 18.38 21 17V7c0-1.38-1.12-2.5-2.5-2.5-.8 0-1.56.39-2.03 1.04L12 11.13 7.53 5.54A2.51 2.51 0 0 0 5.5 4.5Z" />
                                </svg>
                            </Show>
                            <Show when={link.id === "threads"}>
                                <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" class="w-4 h-4 fill-current" aria-hidden="true">
                                    <path d="M12.186 24h-.007c-3.581-.024-6.334-1.205-8.184-3.509C2.35 18.44 1.5 15.586 1.472 12.01v-.017c.03-3.579.879-6.43 2.525-8.482C5.845 1.205 8.6.024 12.18 0h.014c2.746.02 5.043.725 6.826 2.098 1.677 1.29 2.858 3.13 3.509 5.467l-2.04.563c-1.108-3.972-3.902-5.998-8.302-6.025-2.912.02-5.14.956-6.625 2.785-1.344 1.655-2.04 4.048-2.067 7.114.028 3.066.723 5.46 2.067 7.114 1.485 1.829 3.713 2.765 6.625 2.785 2.662-.018 4.656-.69 6.1-2.055 1.622-1.533 1.564-3.44 1.04-4.66-.328-.763-.918-1.404-1.703-1.855-.193 1.535-.694 2.77-1.497 3.68-1.01 1.145-2.382 1.747-3.97 1.747-1.353 0-2.55-.483-3.374-1.36-.862-.918-1.298-2.162-1.227-3.505.125-2.37 2.06-4.185 4.716-4.422 1.084-.097 2.138.017 3.106.332-.126-.736-.403-1.326-.826-1.758-.534-.545-1.307-.822-2.297-.822-.956 0-1.725.252-2.288.75l-1.39-1.565c.936-.83 2.177-1.269 3.678-1.269 1.563 0 2.838.49 3.79 1.458.885.9 1.402 2.168 1.542 3.776.647.272 1.233.628 1.742 1.06 1.196 1.015 1.98 2.408 2.266 4.027.386 2.187-.145 4.948-2.14 6.834C18.39 23.09 15.792 23.978 12.186 24Zm.14-8.87c-1.515.135-2.596 1.032-2.662 2.296-.04.762.207 1.434.677 1.933.437.465 1.055.722 1.74.722 1.008 0 1.842-.365 2.48-1.087.64-.725 1.012-1.8 1.107-3.196a5.884 5.884 0 0 0-3.342-.668Z" />
                                </svg>
                            </Show>
                            <Show when={link.id === "mastodon"}>
                                <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" class="w-4 h-4 fill-current" aria-hidden="true">
                                    <path d="M21.327 8.566c0-4.339-2.843-5.61-2.843-5.61-1.433-.658-3.894-.935-6.451-.956h-.063c-2.557.021-5.016.298-6.45.956 0 0-2.843 1.272-2.843 5.61 0 .993-.019 2.181.012 3.441.103 4.243.778 8.425 4.701 9.463 1.809.479 3.362.579 4.612.51 2.268-.126 3.541-.809 3.541-.809l-.075-1.646s-1.621.511-3.441.449c-1.804-.062-3.707-.194-3.999-2.409a4.523 4.523 0 0 1-.04-.621s1.77.433 4.014.536c1.372.063 2.658-.08 3.965-.236 2.506-.299 4.688-1.843 4.962-3.254.434-2.223.398-5.424.398-5.424Zm-3.353 5.59h-2.081V9.057c0-1.075-.452-1.62-1.357-1.62-1 0-1.501.647-1.501 1.927v2.791h-2.069V9.364c0-1.28-.501-1.927-1.502-1.927-.905 0-1.357.545-1.357 1.62v5.099H6.026V8.903c0-1.074.273-1.927.823-2.558.566-.631 1.307-.955 2.228-.955 1.065 0 1.872.409 2.405 1.228l.518.869.519-.869c.533-.819 1.34-1.228 2.405-1.228.92 0 1.662.324 2.228.955.55.631.822 1.484.822 2.558v5.253Z" />
                                </svg>
                            </Show>
                        </a>
                    )}
                </For>
            </div>
        </div>
    );
}
