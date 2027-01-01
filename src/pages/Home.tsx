import { For, Show, createSignal, createMemo, onSettled } from "solid-js";
import { useLocation } from "@solidjs/router";
import { routes, type Route } from "../routes";
import AdSense from "../components/AdSense";
import ToolIcon from "../components/ToolIcon";
import { playPageEntrance } from "../utils/animations";
import { getFavorites, toggleFavorite } from "../utils/favorites";
import { getRecentToolPaths } from "../utils/recentTools";
import { trackEvent } from "../utils/analytics";
import {
    CATEGORIES,
    TOOL_CATEGORIES_CONFIG,
    type ToolCategoryId,
    getToolIcon,
    getToolCategory,
    getRoutesByCategory,
    sortRoutesByPopularity,
} from "../utils/categories";
import {
    getLocaleFromPath,
    getPathWithLocale,
    getUiTranslations,
    getRuntimeRouteMeta,
    localeMetaVersion,
    type SupportedLocale,
} from "../i18n/index";

type HomeGridItem =
    | { type: "tool"; route: Route }
    | { type: "ad"; id: string };

export default function Home() {
    let containerRef: HTMLDivElement | undefined;
    let location: { pathname: string };
    try {
        location = useLocation();
    } catch {
        location = { pathname: typeof window !== "undefined" ? window.location.pathname : "/" };
    }

    const currentLocale = createMemo<SupportedLocale>(() => getLocaleFromPath(location.pathname));
    const ui = createMemo(() => getUiTranslations(currentLocale()));

    const initialQuery =
        typeof window !== "undefined"
            ? (new URLSearchParams(window.location.search).get("q") ?? "").slice(0, 100)
            : "";
    const [searchQuery, setSearchQuery] = createSignal(initialQuery);
    const [selectedCategory, setSelectedCategory] = createSignal<ToolCategoryId>("all");
    const [onlyFavorites, setOnlyFavorites] = createSignal(false);
    const [recentPaths, setRecentPaths] = createSignal<string[]>([]);
    const [installPromptEvent, setInstallPromptEvent] = createSignal<
        (Event & { prompt: () => Promise<void>; userChoice?: Promise<{ outcome: string }> }) | null
    >(null);
    const [pwaDismissed, setPwaDismissed] = createSignal(false);

    const recentRoutes = createMemo(() => {
        const paths = recentPaths();
        if (paths.length === 0) return [];
        const byPath = new Map(routes.map((r) => [r.path, r]));
        return paths
            .map((p) => byPath.get(p))
            .filter((r): r is Route => r !== undefined && !r.hidden && r.path !== "/");
    });

    onSettled(() => {
        setRecentPaths(getRecentToolPaths());
        if (typeof window === "undefined") return;
        const onBeforeInstall = (e: Event) => {
            e.preventDefault();
            setInstallPromptEvent(
                e as Event & { prompt: () => Promise<void>; userChoice?: Promise<{ outcome: string }> },
            );
        };
        const onInstalled = () => {
            setInstallPromptEvent(null);
            setPwaDismissed(true);
        };
        window.addEventListener("beforeinstallprompt", onBeforeInstall);
        window.addEventListener("appinstalled", onInstalled);
        return () => {
            window.removeEventListener("beforeinstallprompt", onBeforeInstall);
            window.removeEventListener("appinstalled", onInstalled);
        };
    });

    const handlePwaInstall = async () => {
        const evt = installPromptEvent();
        if (!evt) return;
        try {
            await evt.prompt();
            trackEvent("pwa_install_prompt_accepted");
        } finally {
            setInstallPromptEvent(null);
            setPwaDismissed(true);
        }
    };

    const availableRoutes = createMemo(() =>
        sortRoutesByPopularity(routes.filter((r) => r.path !== "/" && !r.hidden))
    );

    const categoryCounts = createMemo(() => {
        const counts: Record<ToolCategoryId, number> = {
            all: availableRoutes().length,
            camera: 0,
            sns: 0,
            document: 0,
            utility: 0,
            developer: 0,
            audio: 0,
        };
        for (const route of availableRoutes()) {
            const cat = TOOL_CATEGORIES_CONFIG[route.path]?.category;
            if (cat && cat in counts) {
                counts[cat]++;
            }
        }
        return counts;
    });

    const categoryRoutes = createMemo(() =>
        getRoutesByCategory(availableRoutes(), selectedCategory())
    );

    const filteredRoutes = createMemo(() => {
        const q = searchQuery().trim().toLowerCase();
        const favOnly = onlyFavorites();
        const favSet = favOnly ? new Set(getFavorites()) : null;
        let base = categoryRoutes();
        if (favSet) {
            base = base.filter((r) => favSet.has(r.path));
        }
        if (!q) return base;
        const loc = currentLocale();

        localeMetaVersion();
        const tokens = q.split(/[\s\u3000]+/).filter(Boolean);
        return base.filter((r) => {
            const localized = getRuntimeRouteMeta(r.path, loc);
            const haystack = [
                localized?.title || r.title || "",
                localized?.description || r.description || "",
                r.path,
                ...(localized?.keywords ?? r.keywords ?? []),
            ]
                .join(" ")
                .toLowerCase();
            return tokens.every((token) => haystack.includes(token));
        });
    });

    const isInitialMobileViewport =
        typeof window !== "undefined" &&
        window.innerWidth > 0 &&
        window.innerWidth < 1024;
    const MOBILE_INITIAL_ITEMS = 7;
    const MOBILE_BATCH_SIZE = 8;
    const [mobileVisibleCount, setMobileVisibleCount] = createSignal(
        isInitialMobileViewport ? MOBILE_INITIAL_ITEMS : Number.POSITIVE_INFINITY,
    );

    const gridItems = createMemo<HomeGridItem[]>(() => {
        const list = filteredRoutes();
        const items: HomeGridItem[] = [];

        list.forEach((route, idx) => {
            items.push({ type: "tool", route });
            if ((idx + 1) % 10 === 0 && idx + 1 < list.length) {
                items.push({ type: "ad", id: `infeed-ad-${idx}` });
            }
        });

        return items;
    });

    const visibleGridItems = createMemo<HomeGridItem[]>(() => {
        const all = gridItems();
        if (searchQuery().trim() || selectedCategory() !== "all" || onlyFavorites()) {
            return all;
        }
        const limit = mobileVisibleCount();
        return limit >= all.length ? all : all.slice(0, limit);
    });

    onSettled(() => {
        if (containerRef) {
            playPageEntrance(containerRef, ".ba-card");
        }
        if (!isInitialMobileViewport) return;
        let timerId: number | undefined;
        const total = gridItems().length;
        const scheduleNextBatch = () => {
            if (mobileVisibleCount() >= total) return;
            timerId = window.setTimeout(() => {
                const next = mobileVisibleCount() + MOBILE_BATCH_SIZE;
                setMobileVisibleCount(next);
                if (next < total) {
                    scheduleNextBatch();
                }
            }, 24);
        };
        scheduleNextBatch();
        return () => {
            if (timerId !== undefined) window.clearTimeout(timerId);
        };
    });

    const getLocalizedCategoryName = (id: ToolCategoryId) => {
        const t = ui();
        switch (id) {
            case "all":
                return t.categoryAll;
            case "camera":
                return t.categoryCamera;
            case "sns":
                return t.categorySns;
            case "document":
                return t.categoryDocument;
            case "utility":
                return t.categoryUtility;
            case "developer":
                return t.categoryDeveloper;
            case "audio":
                return t.categoryAudio;
            default:
                return id;
        }
    };

    return (
        <div ref={containerRef} class="ba-page">
            <header class="ba-home-header">
                <div>
                    <h1 class="ba-title">{ui().homeTitle}</h1>
                    <p class="ba-text-sm ba-text-muted" style={{ "margin-top": "0.35rem", "margin-bottom": 0 }}>
                        {ui().homeSubtitle}
                    </p>
                </div>

                {/* トップページ用ツール検索バー */}
                <div class="ba-search-box">
                    <label for="home-tool-search" class="ba-sr-only">
                        {ui().homeSearchLabel}
                    </label>
                    <div class="ba-input-icon-wrap">
                        <span class="ba-input-icon">
                            <ToolIcon name="search" class="ba-icon-sm" />
                        </span>
                        <input
                            id="home-tool-search"
                            type="search"
                            class="ba-input"
                            style={{ "padding-left": "2.5rem", "padding-right": "2.25rem", "border-radius": "0.75rem" }}
                            placeholder={ui().homeSearchPlaceholder}
                            value={searchQuery()}
                            onInput={(e) => setSearchQuery(e.currentTarget.value)}
                            aria-label={ui().homeSearchLabel}
                        />
                        <Show when={searchQuery().trim()}>
                            <button
                                type="button"
                                class="ba-input-clear"
                                onClick={() => setSearchQuery("")}
                                aria-label={ui().clearSearchInput}
                            >
                                ×
                            </button>
                        </Show>
                    </div>
                    <div
                        class="ba-flex ba-flex-wrap ba-items-center ba-gap-1.5"
                        style={{ "margin-top": "0.55rem" }}
                        role="group"
                        aria-label="よく探されるキーワード"
                    >
                        <For
                            each={
                                currentLocale() === "ja"
                                    ? ["画像", "PDF", "計算", "時間", "動画", "Exif", "CSS", "SNS"]
                                    : ["Image", "PDF", "Calculator", "Time", "Video", "Exif", "CSS", "SNS"]
                            }
                        >
                            {(chip) => (
                                <button
                                    type="button"
                                    class={`ba-btn ba-btn--xs ${
                                        searchQuery().trim().toLowerCase() === chip.toLowerCase()
                                            ? "ba-btn--primary"
                                            : "ba-btn--outline"
                                    }`}
                                    onClick={() =>
                                        setSearchQuery((prev) =>
                                            prev.trim().toLowerCase() === chip.toLowerCase() ? "" : chip,
                                        )
                                    }
                                >
                                    {chip}
                                </button>
                            )}
                        </For>
                        <Show when={searchQuery().trim() || selectedCategory() !== "all" || onlyFavorites()}>
                            <span class="ba-text-xs ba-text-muted ba-mono" style={{ "margin-left": "auto" }}>
                                {filteredRoutes().length} / {availableRoutes().length}
                            </span>
                        </Show>
                    </div>
                </div>
            </header>

            <Show when={installPromptEvent() && !pwaDismissed()}>
                <div
                    class="ba-flex ba-items-center ba-justify-between ba-gap-2 ba-card"
                    style={{ padding: "0.65rem 0.9rem" }}
                    role="region"
                    aria-label="アプリをインストール"
                >
                    <span class="ba-text-xs ba-font-semibold">
                        ホーム画面に追加してアプリのようにすばやく開けます
                    </span>
                    <div class="ba-flex ba-items-center ba-gap-2 ba-shrink-0">
                        <button
                            type="button"
                            class="ba-btn ba-btn--primary ba-btn--xs"
                            onClick={() => void handlePwaInstall()}
                        >
                            追加する
                        </button>
                        <button
                            type="button"
                            class="ba-btn ba-btn--ghost ba-btn--xs"
                            onClick={() => setPwaDismissed(true)}
                            aria-label="インストール案内を閉じる"
                        >
                            ×
                        </button>
                    </div>
                </div>
            </Show>

            <Show when={recentRoutes().length > 0 && !searchQuery().trim()}>
                <section aria-label="最近使ったツール" class="ba-home-cats" style={{ "margin-bottom": "0.5rem" }}>
                    <span class="ba-text-xs ba-font-bold ba-text-muted ba-shrink-0">最近使ったツール:</span>
                    <For each={recentRoutes()}>
                        {(r) => {
                            const localized = () => {
                                localeMetaVersion();
                                const m = getRuntimeRouteMeta(r.path, currentLocale());
                                return {
                                    title: m?.title || r.title,
                                    description: m?.description || r.description,
                                    keywords: m?.keywords ?? r.keywords,
                                };
                            };
                            const href = () => {
                                const p = getPathWithLocale(r.path, currentLocale());
                                return p === "/" ? "/" : `${p}/`;
                            };
                            return (
                                <a
                                    href={href()}
                                    aria-label={`最近使ったツール: ${localized().title || r.title}`}
                                    class="ba-btn ba-btn--xs ba-btn--outline ba-btn--pill ba-shrink-0"
                                >
                                    <ToolIcon name={getToolIcon(r.path)} class="ba-icon-xs" />
                                    <span>{localized().title || r.title}</span>
                                </a>
                            );
                        }}
                    </For>
                </section>
            </Show>

            {/* カテゴリ切り替えフィルター */}
            <div class="ba-home-cats">
                <button
                    type="button"
                    role="switch"
                    aria-checked={onlyFavorites() ? "true" : "false"}
                    class={`ba-btn ba-btn--sm ba-btn--pill ba-shrink-0 ${
                        onlyFavorites() ? "ba-btn--primary" : "ba-btn--outline"
                    }`}
                    onClick={() => setOnlyFavorites((prev) => !prev)}
                >
                    <span>★ {ui().favorites}</span>
                    <span class="ba-text-xs ba-opacity-75">({getFavorites().length})</span>
                </button>
                <div class="ba-home-cats-tabs" role="tablist" aria-label="ツールカテゴリ">
                    <For each={CATEGORIES}>
                    {(cat) => {
                        const isSelected = () => selectedCategory() === cat.id;
                        return (
                            <button
                                type="button"
                                role="tab"
                                aria-selected={isSelected() ? "true" : "false"}
                                class={`ba-btn ba-btn--sm ba-btn--pill ba-shrink-0 ${
                                    isSelected() ? "ba-btn--primary" : "ba-btn--secondary"
                                }`}
                                onClick={() => setSelectedCategory(cat.id)}
                            >
                                <ToolIcon name={cat.icon} class="ba-icon-xs" />
                                <span>{getLocalizedCategoryName(cat.id)}</span>
                                <span
                                    class="ba-badge ba-mono"
                                    style={{
                                        "background-color": isSelected() ? "#ffffff" : "var(--ba-surface-3)",
                                        color: isSelected() ? "#0f172a" : "var(--ba-text)",
                                    }}
                                >
                                    {categoryCounts()[cat.id]}
                                </span>
                            </button>
                        );
                    }}
                </For>
                </div>
            </div>

            {/* 検索結果・絞り込み件数表示 */}
            <Show when={searchQuery().trim() || selectedCategory() !== "all"}>
                <div class="ba-flex ba-items-center ba-justify-between ba-text-xs ba-text-muted">
                    <span>
                        <Show when={selectedCategory() !== "all"}>
                            <span class="ba-badge ba-badge--outline" style={{ "margin-right": "0.4rem" }}>
                                {getLocalizedCategoryName(selectedCategory())}
                            </span>
                        </Show>
                        <Show when={searchQuery().trim()}>
                            「<strong style={{ color: "var(--ba-text)" }}>{searchQuery().trim()}</strong>」{ui().searchResultsFor}{" "}
                        </Show>
                        <strong class="ba-text-primary">{filteredRoutes().length}</strong> {ui().itemsCount}
                    </span>
                    <button
                        type="button"
                        class="ba-btn ba-btn--ghost ba-btn--xs ba-text-primary"
                        onClick={() => {
                            setSearchQuery("");
                            setSelectedCategory("all");
                        }}
                    >
                        {ui().showAll}
                    </button>
                </div>
            </Show>

            {/* 検索結果が0件の時のEmpty state */}
            <Show when={filteredRoutes().length === 0}>
                <div class="ba-card ba-text-center" style={{ "max-width": "28rem", margin: "1.5rem auto", padding: "2rem" }}>
                    <div class="ba-flex ba-justify-center ba-text-muted" style={{ "margin-bottom": "0.75rem" }} aria-hidden="true">
                        <ToolIcon name="search" class="ba-icon-xl" />
                    </div>
                    <h2 class="ba-section-title" style={{ "margin-bottom": "0.5rem" }}>
                        {ui().noToolsFound}
                    </h2>
                    <p class="ba-text-xs ba-text-muted" style={{ "margin-bottom": "1rem" }}>
                        {searchQuery().trim()
                            ? `「${searchQuery()}」 - ${ui().noToolsFoundHint}`
                            : ui().noToolsFoundHint}
                    </p>
                    <div class="ba-flex ba-items-center ba-justify-center ba-gap-2">
                        <Show when={searchQuery().trim()}>
                            <button type="button" class="ba-btn ba-btn--sm ba-btn--outline" onClick={() => setSearchQuery("")}>
                                {ui().clearSearch}
                            </button>
                        </Show>
                        <Show when={selectedCategory() !== "all"}>
                            <button type="button" class="ba-btn ba-btn--sm ba-btn--primary" onClick={() => setSelectedCategory("all")}>
                                {ui().showAllCategories}
                            </button>
                        </Show>
                    </div>
                    <div class="ba-flex ba-flex-wrap ba-justify-center ba-gap-2" style={{ "margin-top": "1rem" }}>
                        <For
                            each={[
                                { path: "/image-compressor", label: "画像圧縮" },
                                { path: "/pdf-compressor", label: "PDF圧縮" },
                                { path: "/id-photo-maker", label: "証明写真" },
                                { path: "/word-counter", label: "文字数カウント" },
                            ]}
                        >
                            {(chip) => (
                                <a
                                    href={`${getPathWithLocale(chip.path, currentLocale())}/`}
                                    class="ba-btn ba-btn--xs ba-btn--secondary ba-btn--pill"
                                >
                                    {chip.label}
                                </a>
                            )}
                        </For>
                    </div>
                </div>
            </Show>

            {/* ツール一覧グリッド */}
            <Show when={filteredRoutes().length > 0}>
                <div
                    class="ba-grid-3"
                    style={{
                        "grid-template-columns": "repeat(auto-fill, minmax(min(100%, 290px), 1fr))",
                        gap: "0.875rem",
                    }}
                >
                    <For each={visibleGridItems()}>
                        {(item) => (
                            <Show
                                when={item.type === "tool"}
                                fallback={
                                    <div
                                        class="ba-card ba-tool-card ba-sponsor-card"
                                        style={{
                                            "grid-column": "1 / -1",
                                            height: "auto",
                                            padding: "0.75rem 1rem",
                                        }}
                                    >
                                        <div class="ba-flex ba-items-center ba-justify-between" style={{ "margin-bottom": "0.35rem" }}>
                                            <span class="ba-badge ba-badge--neutral">{ui().sponsorBadge}</span>
                                            <span class="ba-text-xs ba-text-muted">ADVERTISEMENT</span>
                                        </div>
                                        <div class="ba-flex ba-items-center ba-justify-center ba-w-full" style={{ overflow: "hidden" }}>
                                            <AdSense />
                                        </div>
                                        <div class="ba-flex ba-justify-end" style={{ "padding-top": "0.35rem" }}>
                                            <span class="ba-text-xs ba-text-muted">{ui().supportFreeTools}</span>
                                        </div>
                                    </div>
                                }
                            >
                                {(() => {
                                    const route = (item as { type: "tool"; route: Route }).route;
                                    const meta = () => {
                                        localeMetaVersion();
                                        const m = getRuntimeRouteMeta(route.path, currentLocale());
                                        return {
                                            title: m?.title || route.title,
                                            description: m?.description || route.description,
                                            keywords: m?.keywords ?? route.keywords,
                                        };
                                    };
                                    const isFav = () => getFavorites().includes(route.path);
                                    const catInfo = () => getToolCategory(route.path);
                                    const localizedHref = () => {
                                        const p = getPathWithLocale(route.path, currentLocale());
                                        return p.endsWith("/") ? p : `${p}/`;
                                    };

                                    return (
                                        <div
                                            class="ba-card ba-tool-card"
                                            style={{
                                                position: "relative",
                                                padding: "0.875rem 1rem",
                                                display: "flex",
                                                "flex-direction": "row",
                                                "align-items": "center",
                                                "justify-content": "space-between",
                                                gap: "0.75rem",
                                                cursor: "pointer",
                                            }}
                                        >
                                            <div class="ba-flex ba-items-center ba-gap-3 ba-min-w-0 ba-flex-1">
                                                <span
                                                    class="ba-icon-box"
                                                    aria-hidden="true"
                                                    style={{
                                                        width: "2.75rem",
                                                        height: "2.75rem",
                                                        "border-radius": "0.75rem",
                                                    }}
                                                >
                                                    <ToolIcon name={getToolIcon(route.path)} class="ba-icon-md" />
                                                </span>
                                                <div class="ba-min-w-0 ba-flex-1">
                                                    <h2
                                                        class="ba-section-title"
                                                        style={{
                                                            "font-size": "0.9375rem",
                                                            "line-height": "1.35",
                                                            display: "-webkit-box",
                                                            "-webkit-line-clamp": "2",
                                                            "-webkit-box-orient": "vertical",
                                                            overflow: "hidden",
                                                        }}
                                                    >
                                                        {meta().title}
                                                    </h2>
                                                    <span
                                                        class={catInfo().badgeClass}
                                                        style={{ "margin-top": "0.25rem", "font-size": "0.6875rem" }}
                                                    >
                                                        {getLocalizedCategoryName(catInfo().id)}
                                                    </span>
                                                </div>
                                            </div>

                                            <div class="ba-flex ba-items-center ba-gap-1 ba-shrink-0">
                                                <button
                                                    type="button"
                                                    class="ba-btn ba-btn--ghost ba-btn--sm ba-btn--square ba-shrink-0"
                                                    style={{ color: isFav() ? "#f59e0b" : "var(--ba-text-subtle)", position: "relative", "z-index": 2 }}
                                                    onClick={() => toggleFavorite(route.path)}
                                                    aria-label={
                                                        isFav()
                                                            ? `${meta().title} - ${ui().unpinTool}`
                                                            : `${meta().title} - ${ui().pinTool}`
                                                    }
                                                >
                                                    <svg
                                                        xmlns="http://www.w3.org/2000/svg"
                                                        viewBox="0 0 24 24"
                                                        class="ba-icon-sm"
                                                        fill={isFav() ? "currentColor" : "none"}
                                                        stroke="currentColor"
                                                        stroke-width="2"
                                                        aria-hidden="true"
                                                    >
                                                        <path
                                                            stroke-linecap="round"
                                                            stroke-linejoin="round"
                                                            d="M11.48 3.499a.562.562 0 0 1 1.04 0l2.125 5.111a.563.563 0 0 0 .475.345l5.518.442c.499.04.701.663.321.988l-4.204 3.602a.563.563 0 0 0-.182.557l1.285 5.385a.562.562 0 0 1-.84.61l-4.725-2.885a.562.562 0 0 0-.586 0L6.982 20.54a.562.562 0 0 1-.84-.61l1.285-5.386a.562.562 0 0 0-.182-.557l-4.204-3.602a.562.562 0 0 1 .321-.988l5.518-.442a.563.563 0 0 0 .475-.345L11.48 3.5Z"
                                                        />
                                                    </svg>
                                                </button>
                                                <a
                                                    href={localizedHref()}
                                                    class="ba-btn ba-btn--ghost ba-btn--xs ba-btn--square ba-card-stretched"
                                                    aria-label={`${meta().title} - ${ui().tryTool}`}
                                                    style={{ color: "var(--ba-text-muted)" }}
                                                >
                                                    <svg
                                                        xmlns="http://www.w3.org/2000/svg"
                                                        viewBox="0 0 24 24"
                                                        class="ba-icon-sm"
                                                        fill="none"
                                                        stroke="currentColor"
                                                        stroke-width="2"
                                                        aria-hidden="true"
                                                    >
                                                        <path stroke-linecap="round" stroke-linejoin="round" d="M9 5l7 7-7 7" />
                                                    </svg>
                                                </a>
                                            </div>
                                        </div>
                                    );
                                })()}
                            </Show>
                        )}
                    </For>
                </div>
            </Show>

            <AdSense />
        </div>
    );
}
