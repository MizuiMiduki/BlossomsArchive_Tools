import { For, Show, createMemo } from "solid-js";
import { routes, type Route } from "../routes";
import { getPathWithLocale, type SupportedLocale } from "../i18n/index";
import { getRuntimeRouteMeta, localeMetaVersion } from "../i18n/runtimeRouteMeta";
import { getRoutesByCategory, getToolCategory, getToolIcon } from "../utils/categories";
import ToolIcon from "./ToolIcon";
import { detectMizunaQueryParam, useMizunaMode } from "../utils/mizunaBridge";
import { trackEvent } from "../utils/analytics";

interface ToolFooterNavProps {
    internalPath: string;
    locale: SupportedLocale;
    search?: string;
}

const TRUST_COPY: Record<string, { badge: string; detail: string; relatedTitle: string; allTools: string }> = {
    ja: {
        badge: "完全ブラウザ完結・外部送信なし",
        detail: "入力データ・画像・ファイルはすべて端末内で処理され、外部サーバーへ送信・保存されません。",
        relatedTitle: "関連ツール（次に使いやすいツール）",
        allTools: "すべてのツール一覧へ",
    },
    en: {
        badge: "100% Client-Side · Zero Server Upload",
        detail: "All inputs, images, and files are processed locally in your browser and never sent to any external server.",
        relatedTitle: "Related Tools",
        allTools: "View All Tools",
    },
};

export default function ToolFooterNav(props: ToolFooterNavProps) {
    const isObsMode = createMemo(() => {
        if (!props.search) return false;
        return new URLSearchParams(props.search).get("obs") === "1";
    });

    const currentRoute = createMemo(() =>
        routes.find((r) => r.path === props.internalPath),
    );

    const shouldRender = createMemo(() => {
        const r = currentRoute();
        if (!r || r.path === "/" || r.hidden) return false;
        if (isObsMode()) return false;
        if (useMizunaMode() || detectMizunaQueryParam(props.search)) return false;
        return true;
    });

    const copy = createMemo(() => TRUST_COPY[props.locale] ?? TRUST_COPY.en);

    const relatedRoutes = createMemo<Route[]>(() => {
        if (!shouldRender()) return [];
        const category = getToolCategory(props.internalPath);
        const sameCategory = getRoutesByCategory(routes, category.id).filter(
            (r) => r.path !== props.internalPath && !r.hidden,
        );
        if (sameCategory.length >= 3) return sameCategory.slice(0, 3);

        const picked = new Set(sameCategory.map((r) => r.path));
        picked.add(props.internalPath);
        const others = routes.filter(
            (r) => r.path !== "/" && !r.hidden && !picked.has(r.path),
        );
        return [...sameCategory, ...others].slice(0, 3);
    });

    const getTitle = (r: Route) => {
        localeMetaVersion();
        return getRuntimeRouteMeta(r.path, props.locale)?.title ?? r.title;
    };

    const getDescription = (r: Route) => {
        localeMetaVersion();
        return getRuntimeRouteMeta(r.path, props.locale)?.description ?? r.description;
    };

    return (
        <Show when={shouldRender()}>
            <aside
                aria-label={copy().relatedTitle}
                class="ba-container ba-stack-4"
                style={{
                    "margin-top": "2rem",
                    "padding-top": "1.5rem",
                    "border-top": "1px solid var(--ba-border)",
                }}
            >
                <div class="ba-tool-trust-banner">
                    <div class="ba-tool-trust-badge">
                        <svg
                            xmlns="http://www.w3.org/2000/svg"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            stroke-width="2"
                            stroke-linecap="round"
                            stroke-linejoin="round"
                            class="ba-icon-sm ba-shrink-0"
                            aria-hidden="true"
                        >
                            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                            <path d="m9 12 2 2 4-4" />
                        </svg>
                        <span>{copy().badge}</span>
                    </div>
                    <span>{copy().detail}</span>
                </div>

                <Show when={relatedRoutes().length > 0}>
                    <div class="ba-stack-3">
                        <div class="ba-flex ba-flex-wrap ba-items-center ba-justify-between ba-gap-2">
                            <h2 class="ba-title-md">{copy().relatedTitle}</h2>
                            <a
                                href={(() => {
                                    const p = getPathWithLocale("/", props.locale);
                                    return p.endsWith("/") ? p : `${p}/`;
                                })()}
                                class="ba-btn ba-btn--ghost ba-btn--sm"
                            >
                                {copy().allTools}
                            </a>
                        </div>
                        <div class="ba-related-grid">
                            <For each={relatedRoutes()}>
                                {(route) => (
                                    <a
                                        href={(() => {
                                            const p = getPathWithLocale(route.path, props.locale);
                                            return p.endsWith("/") ? p : `${p}/`;
                                        })()}
                                        class="ba-related-card"
                                    >
                                        <span class="ba-icon-box ba-icon-box--primary ba-shrink-0">
                                            <ToolIcon
                                                name={getToolIcon(route.path)}
                                                class="ba-icon-sm"
                                            />
                                        </span>
                                        <span class="ba-stack-1 ba-min-w-0">
                                            <span class="ba-font-bold ba-text-sm ba-truncate" style={{ display: "block" }}>
                                                {getTitle(route)}
                                            </span>
                                            <span
                                                class="ba-text-xs ba-text-muted"
                                                style={{
                                                    display: "-webkit-box",
                                                    "-webkit-line-clamp": "2",
                                                    "-webkit-box-orient": "vertical",
                                                    overflow: "hidden",
                                                }}
                                            >
                                                {getDescription(route)}
                                            </span>
                                        </span>
                                    </a>
                                )}
                            </For>
                        </div>
                    </div>
                </Show>

                <div
                    class="ba-flex ba-flex-wrap ba-items-center ba-justify-center ba-gap-2"
                    style={{
                        "padding-top": "0.75rem",
                        "border-top": "1px solid var(--ba-border)",
                    }}
                >
                    <a
                        href="https://blossomsarchive.com/"
                        target="_blank"
                        rel="noopener noreferrer"
                        class="ba-btn ba-btn--ghost ba-btn--xs"
                        onClick={() =>
                            trackEvent("cross_site_click", {
                                target: "blog",
                                source_path: props.internalPath,
                            })
                        }
                    >
                        BlossomsArchive（ブログ）
                    </a>
                    <a
                        href="https://games.blossomsarchive.com/"
                        target="_blank"
                        rel="noopener noreferrer"
                        class="ba-btn ba-btn--ghost ba-btn--xs"
                        onClick={() =>
                            trackEvent("cross_site_click", {
                                target: "games",
                                source_path: props.internalPath,
                            })
                        }
                    >
                        BlossomsArchive Games
                    </a>
                </div>
            </aside>
        </Show>
    );
}
