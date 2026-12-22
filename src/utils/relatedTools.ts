import { routes, type Route } from "../routes";
import { TOOL_CATEGORIES_CONFIG } from "./categories";

export interface RelatedToolItem {
    path: string;
    title: string;
    description: string;
}

/**
 * 現在のパスに最も関連する公開ツールを同じカテゴリ優先で取得する
 */
export function getRelatedTools(currentPath: string, limit = 4): RelatedToolItem[] {
    const normalized = currentPath.replace(/^\/(?:en|ko|zh-hans|zh-hant|ru)(?=\/|$)/, "").replace(/\/+$/, "") || "/";
    const currentCat = TOOL_CATEGORIES_CONFIG[normalized]?.category;

    const candidates = routes.filter(
        (r: Route) => !r.hidden && r.path !== "/" && r.path !== "/404" && r.path !== normalized,
    );

    const sameCategory = currentCat
        ? candidates.filter((r) => TOOL_CATEGORIES_CONFIG[r.path]?.category === currentCat)
        : [];
    const others = candidates.filter(
        (r) => !currentCat || TOOL_CATEGORIES_CONFIG[r.path]?.category !== currentCat,
    );

    return [...sameCategory, ...others].slice(0, limit).map((r) => ({
        path: r.path,
        title: r.title,
        description: r.description,
    }));
}
