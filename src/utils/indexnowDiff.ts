export type IndexNowDiffResult =
    | { mode: "skip" }
    | { mode: "all" }
    | { mode: "routes"; routes: string[] };

const IGNORED_PREFIXES = [
    ".github/",
    "src/__tests__/",
    "docs/",
];

const IGNORED_FILES = new Set([
    "README.md",
    "AGENTS.md",
    ".gitignore",
    ".prettierrc",
    ".prettierignore",
]);

function isIgnoredFile(filePath: string): boolean {
    const normalized = filePath.replace(/\\/g, "/").replace(/^\.\//, "");
    if (!normalized) return true;
    if (IGNORED_FILES.has(normalized) || normalized.endsWith(".md")) return true;
    return IGNORED_PREFIXES.some((prefix) => normalized.startsWith(prefix));
}

/**
 * Git 変更ファイル一覧から IndexNow へ送信すべき対象ルートを判定する。
 * - テスト/ドキュメント/CI のみの変更なら skip
 * - 特定ページ/ツール専用ユーティリティのみなら該当ルートのみ
 * - 共通レイアウト/i18n/設定等の変更なら all
 */
export function resolveIndexNowTargets(
    changedFiles: readonly string[],
    routeChunkMap: Record<string, string>,
): IndexNowDiffResult {
    const relevant = changedFiles.filter((f) => !isIgnoredFile(f));
    if (relevant.length === 0) {
        return { mode: "skip" };
    }

    const prefixToRoute = new Map<string, string>();
    for (const [routePath, chunkPrefix] of Object.entries(routeChunkMap)) {
        prefixToRoute.set(chunkPrefix.toLowerCase(), routePath);
    }

    const matchedRoutes = new Set<string>();

    for (const rawFile of relevant) {
        const file = rawFile.replace(/\\/g, "/").replace(/^\.\//, "");

        if (file.startsWith("src/pages/")) {
            const base = file.slice("src/pages/".length).replace(/\.(tsx|ts)$/, "").toLowerCase();
            if (base === "notfound") continue;
            const routePath = prefixToRoute.get(base);
            if (routePath) {
                matchedRoutes.add(routePath);
                continue;
            }
            return { mode: "all" };
        }

        if (file.startsWith("src/utils/")) {
            const base = file.slice("src/utils/".length).replace(/\.ts$/, "").toLowerCase();
            const routePath = prefixToRoute.get(base);
            if (routePath) {
                matchedRoutes.add(routePath);
                continue;
            }
            return { mode: "all" };
        }

        return { mode: "all" };
    }

    if (matchedRoutes.size === 0) {
        return { mode: "skip" };
    }

    return { mode: "routes", routes: Array.from(matchedRoutes) };
}
