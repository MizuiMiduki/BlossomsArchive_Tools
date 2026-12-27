import { createSignal } from "solid-js";
import type { SupportedLocale } from "./types";

export interface RuntimeLocalizedRouteMeta {
    title: string;
    description: string;
    keywords?: string[];
}

type LocaleMetaDict = Record<string, RuntimeLocalizedRouteMeta>;

const cache: Partial<Record<SupportedLocale, LocaleMetaDict>> = {};
const inflight: Partial<Record<SupportedLocale, Promise<void>>> = {};
const [localeMetaVersion, setLocaleMetaVersion] = createSignal(0);

export { localeMetaVersion };

export function registerLocaleRouteMeta(
    locale: SupportedLocale,
    dict: LocaleMetaDict,
): void {
    cache[locale] = dict;
}

export function registerAllRouteTranslations(
    all: Record<string, Record<SupportedLocale, RuntimeLocalizedRouteMeta>>,
): void {
    const locales: SupportedLocale[] = ["ja", "en", "ko", "zh-hans", "zh-hant", "ru"];
    for (const loc of locales) {
        const dict: LocaleMetaDict = {};
        for (const [p, entry] of Object.entries(all)) {
            if (entry[loc]) dict[p] = entry[loc];
        }
        cache[loc] = dict;
    }
    setLocaleMetaVersion((v) => v + 1);
}

export function getRuntimeRouteMeta(
    path: string,
    locale: SupportedLocale,
): RuntimeLocalizedRouteMeta | undefined {
    const normalized = !path || path === "/" ? "/" : path.replace(/\/+$/, "");
    return cache[locale]?.[normalized];
}

export function ensureLocaleRouteMetaLoaded(
    locale: SupportedLocale,
): Promise<void> {
    if (locale === "ja" || cache[locale]) return Promise.resolve();
    const existing = inflight[locale];
    if (existing) return existing;

    let loader: Promise<{ default: LocaleMetaDict }>;
    switch (locale) {
        case "en":
            loader = import("./locales/en.json");
            break;
        case "ko":
            loader = import("./locales/ko.json");
            break;
        case "zh-hans":
            loader = import("./locales/zh-hans.json");
            break;
        case "zh-hant":
            loader = import("./locales/zh-hant.json");
            break;
        case "ru":
            loader = import("./locales/ru.json");
            break;
        default:
            return Promise.resolve();
    }

    const promise = loader
        .then((mod) => {
            cache[locale] = mod.default;
            setLocaleMetaVersion((v) => v + 1);
        })
        .catch(() => {
            // Keep graceful fallback to ja/default metadata
        })
        .finally(() => {
            delete inflight[locale];
        });

    inflight[locale] = promise;
    return promise;
}
