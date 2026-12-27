import { useLocation } from "@solidjs/router";
import { createMemo } from "solid-js";
import type { SupportedLocale } from "./types";
import { getLocaleFromPath, getPathWithoutLocale } from "./url";
import { getUiTranslations, type UiTranslations } from "./translations";
import {
    ensureLocaleRouteMetaLoaded,
    getRuntimeRouteMeta,
    localeMetaVersion,
    type RuntimeLocalizedRouteMeta,
} from "./runtimeRouteMeta";
import { routes } from "../routes";

export interface PageI18nOptions {
    defaultTitle?: string;
    defaultDescription?: string;
}

export function usePageI18n(routePath?: string, options?: PageI18nOptions) {
    let location: { pathname: string };
    try {
        location = useLocation();
    } catch {
        location = { pathname: typeof window !== "undefined" ? window.location.pathname : (routePath || "/") };
    }

    const locale = createMemo<SupportedLocale>(() => getLocaleFromPath(location.pathname));
    const internalPath = createMemo(() => {
        const raw = getPathWithoutLocale(location.pathname);
        if (raw === "/" && routePath && routePath !== "/") {
            return routePath;
        }
        return raw;
    });

    const ui = createMemo<UiTranslations>(() => getUiTranslations(locale()));
    const meta = createMemo<RuntimeLocalizedRouteMeta>(() => {
        localeMetaVersion();
        const loc = locale();
        if (loc !== "ja") {
            void ensureLocaleRouteMetaLoaded(loc);
        }
        const path = routePath || internalPath();
        const loaded = getRuntimeRouteMeta(path, loc);
        if (loc === "ja") {
            const fallback = routes.find((r) => r.path === path);
            return {
                title: options?.defaultTitle || loaded?.title || fallback?.title || "",
                description:
                    options?.defaultDescription || loaded?.description || fallback?.description || "",
                keywords: loaded?.keywords ?? fallback?.keywords,
            };
        }
        if (loaded) return loaded;
        const fallback = routes.find((r) => r.path === path);
        return {
            title: fallback?.title || options?.defaultTitle || "",
            description: fallback?.description || options?.defaultDescription || "",
            keywords: fallback?.keywords,
        };
    });

    return {
        locale,
        internalPath,
        ui,
        meta,
        title: () => meta().title,
        description: () => meta().description,
    };
}
