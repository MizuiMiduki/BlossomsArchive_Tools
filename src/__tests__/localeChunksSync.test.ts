import { describe, it, expect } from "vitest";
import { ROUTE_TRANSLATIONS } from "../i18n/routeTranslations";
import en from "../i18n/locales/en.json";
import ko from "../i18n/locales/ko.json";
import zhHans from "../i18n/locales/zh-hans.json";
import zhHant from "../i18n/locales/zh-hant.json";
import ru from "../i18n/locales/ru.json";

const CHUNKS = {
    en,
    ko,
    "zh-hans": zhHans,
    "zh-hant": zhHant,
    ru,
} as const;

describe("i18n locale JSON chunks sync guard", () => {
    it("all non-ja locale JSON chunks exactly match ROUTE_TRANSLATIONS", () => {
        const expectedPaths = Object.keys(ROUTE_TRANSLATIONS).sort();
        for (const [locale, chunk] of Object.entries(CHUNKS)) {
            const actualPaths = Object.keys(chunk).sort();
            expect(actualPaths, `Route keys mismatch for locale "${locale}"`).toEqual(expectedPaths);

            for (const path of expectedPaths) {
                const expected = ROUTE_TRANSLATIONS[path][locale as keyof typeof CHUNKS];
                const actual = (chunk as Record<string, unknown>)[path];
                expect(actual, `Entry mismatch for [${locale}] ${path}`).toEqual(expected);
            }
        }
    });
});
