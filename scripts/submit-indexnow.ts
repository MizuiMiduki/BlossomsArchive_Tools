// scripts/submit-indexnow.ts
import path from "path";
import { fileURLToPath } from "url";
import { execFileSync } from "child_process";
import { routes, SITE_URL, INDEXNOW_KEY, type Route } from "../src/routes";
import { ALL_LOCALES, getPathWithLocale } from "../src/i18n/index";
import { resolveIndexNowTargets } from "../src/utils/indexnowDiff";
import { ROUTE_CHUNK_PREFIX } from "../src/utils/routeChunkMap";

export interface IndexNowPayload {
    host: string;
    key: string;
    keyLocation: string;
    urlList: string[];
}

export function buildIndexNowPayload(
    options: {
        host?: string;
        key?: string;
        routesList?: Route[];
        includeLocales?: boolean;
    } = {},
): IndexNowPayload {
    const rawHost = options.host || SITE_URL;
    const urlObj = new URL(rawHost);
    const host = urlObj.hostname;
    const key = options.key || process.env.INDEXNOW_KEY || INDEXNOW_KEY;
    const targetRoutes = options.routesList || routes;
    const includeLocales = options.includeLocales ?? false;

    const validRoutes = targetRoutes.filter((r) => r.path !== "*" && !r.hidden);
    let urlList: string[];

    if (includeLocales) {
        urlList = [];
        for (const r of validRoutes) {
            for (const loc of ALL_LOCALES) {
                const locPath = getPathWithLocale(r.path, loc);
                urlList.push(`${rawHost}${locPath === "/" ? "/" : locPath}`);
            }
        }
    } else {
        urlList = validRoutes.map((r) => `${rawHost}${r.path === "/" ? "/" : r.path}`);
    }

    return {
        host,
        key,
        keyLocation: `${rawHost}/${key}.txt`,
        urlList,
    };
}

export async function submitToIndexNow(
    payload: IndexNowPayload,
    fetchFn: typeof fetch = fetch,
): Promise<{ status: number; message: string }> {
    const endpoint = "https://api.indexnow.org/indexnow";
    const response = await fetchFn(endpoint, {
        method: "POST",
        headers: {
            "Content-Type": "application/json; charset=utf-8",
        },
        body: JSON.stringify(payload),
    });

    if (response.status === 200 || response.status === 202) {
        return {
            status: response.status,
            message: `Successfully submitted ${payload.urlList.length} URLs to IndexNow (HTTP ${response.status})`,
        };
    }

    const text = await response.text().catch(() => "");
    throw new Error(`IndexNow submission failed: HTTP ${response.status} - ${text}`);
}

async function main() {
    const args = process.argv.slice(2);
    const isDryRun = args.includes("--dry-run");
    const forceAll = args.includes("--all");
    const changedFromArg = args.find((a) => a.startsWith("--changed-from="));
    const changedFromSha = changedFromArg ? changedFromArg.slice("--changed-from=".length).trim() : "";

    let targetRoutes: Route[] = routes;

    if (!forceAll && changedFromSha && !/^0+$/.test(changedFromSha)) {
        try {
            const diffOut = execFileSync("git", ["diff", "--name-only", changedFromSha, "HEAD"], {
                encoding: "utf8",
            });
            const changedFiles = diffOut.split(/\r?\n/).filter(Boolean);
            const resolution = resolveIndexNowTargets(changedFiles, ROUTE_CHUNK_PREFIX);

            if (resolution.mode === "skip") {
                console.log("ℹ️ Only non-site files changed; skipping IndexNow submission.");
                return;
            }
            if (resolution.mode === "routes") {
                const routeSet = new Set(resolution.routes);
                targetRoutes = routes.filter((r) => routeSet.has(r.path));
                console.log(
                    `🎯 Diff-based IndexNow targeting ${targetRoutes.length} route(s): ${resolution.routes.join(", ")}`,
                );
            } else {
                console.log("🌐 Global/shared files changed; submitting all routes.");
            }
        } catch (err) {
            console.warn("⚠️ Failed to resolve git diff; falling back to all routes:", err);
        }
    }

    const payload = buildIndexNowPayload({
        routesList: targetRoutes,
        includeLocales: true,
    });

    console.log("📡 IndexNow Payload:");
    console.log(`- Host: ${payload.host}`);
    console.log(`- Key: ${payload.key}`);
    console.log(`- KeyLocation: ${payload.keyLocation}`);
    console.log(`- URL Count: ${payload.urlList.length}`);

    if (payload.urlList.length === 0) {
        console.log("ℹ️ No URLs to submit; skipping.");
        return;
    }

    if (isDryRun) {
        console.log("ℹ️ Dry-run mode enabled. Skipping HTTP submission.");
        console.log(JSON.stringify(payload, null, 2));
        return;
    }

    try {
        const res = await submitToIndexNow(payload);
        console.log(`✅ ${res.message}`);
    } catch (err: unknown) {
        const message = err instanceof Error ? err.message : String(err);
        console.error(`⚠️ ${message}`);
    }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
    main();
}
