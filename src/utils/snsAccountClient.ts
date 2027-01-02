import { isValidMisskeyHost, validateHttpsImageUrl } from "./misskeyApi";
import { parseSnsInput, stripHtmlToPlainText } from "./snsImportApi";

export type AuthSnsPlatform = "misskey" | "mastodon" | "bluesky";

export interface SnsAuthSession {
    platform: AuthSnsPlatform;
    host: string;
    handle: string;
    displayName: string;
    avatarUrl: string | null;
    accountCreatedAt: string | null; // ISO string
    token?: string;
    userId?: string;
    persistLocal?: boolean;
    connectedAt: string;
}

export interface SnsYearPostItem {
    id: string;
    text: string;
    createdAt: Date;
    reactionsCount: number;
    repostsCount: number;
    repliesCount: number;
    imageUrls: string[];
    url?: string;
}

export interface SnsAccountFetchResult {
    session: SnsAuthSession;
    posts: SnsYearPostItem[];
    fetchedTotalBeforeYearFilter: number;
}

const SESSION_STORAGE_PREFIX = "ba_sns_auth_session_v1:";
const PENDING_MIAUTH_KEY = "ba_sns_miauth_pending_v1";

function getStorage(persistLocal: boolean): Storage | null {
    if (typeof window === "undefined") return null;
    try {
        return persistLocal ? window.localStorage : window.sessionStorage;
    } catch {
        return null;
    }
}

export function saveSnsAuthSession(session: SnsAuthSession): void {
    clearSnsAuthSession(session.platform);
    const storage = getStorage(Boolean(session.persistLocal));
    if (!storage) return;
    try {
        storage.setItem(`${SESSION_STORAGE_PREFIX}${session.platform}`, JSON.stringify(session));
    } catch {
        // ignore storage quota errors
    }
}

export function loadSnsAuthSession(platform: AuthSnsPlatform): SnsAuthSession | null {
    if (typeof window === "undefined") return null;
    for (const storage of [window.sessionStorage, window.localStorage]) {
        try {
            const raw = storage?.getItem(`${SESSION_STORAGE_PREFIX}${platform}`);
            if (!raw) continue;
            const parsed = JSON.parse(raw) as SnsAuthSession;
            if (parsed && parsed.platform === platform && typeof parsed.handle === "string") {
                return parsed;
            }
        } catch {
            // ignore corrupted entries
        }
    }
    return null;
}

export function clearSnsAuthSession(platform: AuthSnsPlatform): void {
    if (typeof window === "undefined") return;
    for (const storage of [window.sessionStorage, window.localStorage]) {
        try {
            storage?.removeItem(`${SESSION_STORAGE_PREFIX}${platform}`);
        } catch {
            // ignore
        }
    }
}

/**
 * 現在の年（デフォルト）および「アカウント作成年 〜 現在の年」の選択肢リストを動的に生成する
 */
export function getAvailableTargetYears(
    accountCreatedAt?: string | Date | null,
    now: Date = new Date(),
): number[] {
    const currentYear = now.getFullYear();
    let startYear = currentYear - 5;

    if (accountCreatedAt) {
        const d = accountCreatedAt instanceof Date ? accountCreatedAt : new Date(accountCreatedAt);
        if (!Number.isNaN(d.getTime())) {
            const createdYear = d.getFullYear();
            if (createdYear >= 2000 && createdYear <= currentYear) {
                startYear = createdYear;
            }
        }
    }

    const years: number[] = [];
    for (let y = currentYear; y >= startYear; y--) {
        years.push(y);
    }
    return years;
}

export function filterPostsByYear<T extends { createdAt: Date }>(
    posts: T[],
    targetYear: number,
): T[] {
    const start = new Date(targetYear, 0, 1, 0, 0, 0, 0).getTime();
    const end = new Date(targetYear, 11, 31, 23, 59, 59, 999).getTime();
    return posts.filter((p) => {
        const t = p.createdAt.getTime();
        return Number.isFinite(t) && t >= start && t <= end;
    });
}

function generateCryptoUuid(): string {
    if (typeof window !== "undefined" && window.crypto?.randomUUID) {
        return window.crypto.randomUUID();
    }
    if (typeof window !== "undefined" && window.crypto?.getRandomValues) {
        const buf = new Uint8Array(16);
        window.crypto.getRandomValues(buf);
        return Array.from(buf, (b) => b.toString(16).padStart(2, "0")).join("");
    }
    return `miauth-${Date.now()}`;
}

/**
 * Misskey MiAuth 認証URLを生成し、sessionStorage に保留情報を保存して遷移用URLを返す
 */
export function prepareMisskeyMiAuthUrl(
    rawHost: string,
    callbackUrl: string,
    persistLocal = false,
): string {
    const cleanHost = rawHost.trim().replace(/^https?:\/\//, "").split("/")[0].toLowerCase();
    if (!isValidMisskeyHost(cleanHost)) {
        throw new Error("有効なMisskeyサーバーホスト（例: misskey.io）を入力してください。");
    }
    const sessionId = generateCryptoUuid();
    if (typeof window !== "undefined" && window.sessionStorage) {
        window.sessionStorage.setItem(
            PENDING_MIAUTH_KEY,
            JSON.stringify({ host: cleanHost, sessionId, persistLocal }),
        );
    }
    const url = new URL(`https://${cleanHost}/miauth/${encodeURIComponent(sessionId)}`);
    url.searchParams.set("name", "BlossomsArchive Tools");
    url.searchParams.set("callback", callbackUrl);
    url.searchParams.set("permission", "read:account");
    return url.toString();
}

/**
 * MiAuth コールバック（?session=... または保存済み sessionId）を検証してトークン付きセッションを確立する
 */
export async function completeMisskeyMiAuthCallback(
    searchString: string,
): Promise<SnsAuthSession | null> {
    if (typeof window === "undefined" || !window.sessionStorage) return null;
    const rawPending = window.sessionStorage.getItem(PENDING_MIAUTH_KEY);
    if (!rawPending) return null;

    const params = new URLSearchParams(searchString);
    const returnedSession = params.get("session");
    let pending: { host: string; sessionId: string; persistLocal?: boolean } | null = null;
    try {
        pending = JSON.parse(rawPending);
    } catch {
        return null;
    }
    if (!pending || !isValidMisskeyHost(pending.host)) return null;
    const sessionId = returnedSession || pending.sessionId;
    if (!sessionId) return null;

    window.sessionStorage.removeItem(PENDING_MIAUTH_KEY);

    const res = await fetch(
        `https://${pending.host}/api/miauth/${encodeURIComponent(sessionId)}/check`,
        { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" },
    );
    if (!res.ok) {
        throw new Error(`MiAuth認証の確認に失敗しました (HTTP ${res.status})`);
    }
    const data = (await res.json()) as {
        ok?: boolean;
        token?: string;
        user?: {
            id?: string;
            username?: string;
            name?: string;
            avatarUrl?: string;
            createdAt?: string;
        };
    };
    if (!data.ok || !data.token || !data.user?.username) {
        throw new Error("MiAuth認証がキャンセルされたか、トークンを取得できませんでした。");
    }

    const session: SnsAuthSession = {
        platform: "misskey",
        host: pending.host,
        handle: `@${data.user.username}@${pending.host}`,
        displayName: data.user.name || data.user.username,
        avatarUrl: validateHttpsImageUrl(data.user.avatarUrl),
        accountCreatedAt: data.user.createdAt ?? null,
        token: data.token,
        userId: data.user.id,
        persistLocal: Boolean(pending.persistLocal),
        connectedAt: new Date().toISOString(),
    };
    saveSnsAuthSession(session);
    return session;
}

/**
 * Bluesky アプリパスワードで認証セッションを作成する
 */
export async function connectBlueskyWithAppPassword(
    identifier: string,
    appPassword: string,
    persistLocal = false,
): Promise<SnsAuthSession> {
    const cleanId = identifier.trim().replace(/^@/, "");
    if (!cleanId || !appPassword.trim()) {
        throw new Error("Blueskyハンドルとアプリパスワードを入力してください。");
    }

    const sessionRes = await fetch("https://bsky.social/xrpc/com.atproto.server.createSession", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier: cleanId, password: appPassword.trim() }),
    });
    if (!sessionRes.ok) {
        throw new Error(`Blueskyログインに失敗しました (HTTP ${sessionRes.status})`);
    }
    const auth = (await sessionRes.json()) as {
        did?: string;
        handle?: string;
        accessJwt?: string;
    };
    if (!auth.accessJwt || !auth.handle) {
        throw new Error("Blueskyアクセストークンを取得できませんでした。");
    }

    const profRes = await fetch(
        `https://bsky.social/xrpc/app.bsky.actor.getProfile?actor=${encodeURIComponent(auth.handle)}`,
        { headers: { Authorization: `Bearer ${auth.accessJwt}` } },
    );
    const prof = profRes.ok
        ? ((await profRes.json()) as {
              displayName?: string;
              avatar?: string;
              createdAt?: string;
          })
        : {};

    const session: SnsAuthSession = {
        platform: "bluesky",
        host: "bsky.social",
        handle: `@${auth.handle}`,
        displayName: prof.displayName || auth.handle,
        avatarUrl: validateHttpsImageUrl(prof.avatar),
        accountCreatedAt: prof.createdAt ?? null,
        token: auth.accessJwt,
        userId: auth.did,
        persistLocal,
        connectedAt: new Date().toISOString(),
    };
    saveSnsAuthSession(session);
    return session;
}

/**
 * Mastodon アクセストークンでアカウントを連携する
 */
export async function connectMastodonWithToken(
    rawHost: string,
    accessToken: string,
    persistLocal = false,
): Promise<SnsAuthSession> {
    const cleanHost = rawHost.trim().replace(/^https?:\/\//, "").split("/")[0].toLowerCase();
    if (!isValidMisskeyHost(cleanHost)) {
        throw new Error("有効なMastodonサーバーホスト（例: mastodon.social）を入力してください。");
    }
    if (!accessToken.trim()) {
        throw new Error("アクセストークンを入力してください。");
    }

    const res = await fetch(`https://${cleanHost}/api/v1/accounts/verify_credentials`, {
        headers: { Authorization: `Bearer ${accessToken.trim()}` },
    });
    if (!res.ok) {
        throw new Error(`Mastodon認証に失敗しました (HTTP ${res.status})`);
    }
    const acc = (await res.json()) as {
        id?: string;
        username?: string;
        acct?: string;
        display_name?: string;
        avatar?: string;
        created_at?: string;
    };
    if (!acc.id || !acc.username) {
        throw new Error("Mastodonアカウント情報を取得できませんでした。");
    }

    const session: SnsAuthSession = {
        platform: "mastodon",
        host: cleanHost,
        handle: `@${acc.username}@${cleanHost}`,
        displayName: acc.display_name || acc.username,
        avatarUrl: validateHttpsImageUrl(acc.avatar),
        accountCreatedAt: acc.created_at ?? null,
        token: accessToken.trim(),
        userId: acc.id,
        persistLocal,
        connectedAt: new Date().toISOString(),
    };
    saveSnsAuthSession(session);
    return session;
}

export const DEFAULT_SNS_REQUEST_DELAY_MS = 1200;

export interface SnsFetchProgress {
    page: number;
    maxPages: number;
    fetchedCount: number;
}

function waitMs(ms: number): Promise<void> {
    if (!Number.isFinite(ms) || ms <= 0) return Promise.resolve();
    return new Promise((resolve) => setTimeout(resolve, ms));
}

function parseRetryAfterMs(res: Response, fallbackMs = 4000): number {
    const raw = res.headers?.get?.("Retry-After");
    if (!raw) return fallbackMs;
    const sec = Number(raw);
    if (Number.isFinite(sec) && sec > 0) {
        return Math.min(Math.max(sec * 1000, 1500), 15000);
    }
    return fallbackMs;
}

async function fetchRespectingRateLimit(
    url: string,
    init?: RequestInit,
    rateLimitWaitMs = 4000,
): Promise<Response> {
    const res = await fetch(url, init);
    if (res.status !== 429) return res;
    const waitDuration = parseRetryAfterMs(res, rateLimitWaitMs);
    await waitMs(waitDuration);
    return fetch(url, init);
}

/**
 * 連携済みセッション、または公開ハンドル入力から、アカウント開設年と対象年の投稿データを取得する
 * 相手先サーバーへの負荷を抑えるため、ページ間・リクエスト間に待機時間（既定 1200ms）を入れる。
 */
export async function fetchSnsPostsForYear(options: {
    platform: AuthSnsPlatform;
    targetYear: number;
    session?: SnsAuthSession | null;
    publicHandleOrUrl?: string;
    maxPages?: number;
    requestDelayMs?: number;
    onProgress?: (progress: SnsFetchProgress) => void;
}): Promise<SnsAccountFetchResult> {
    const {
        platform,
        targetYear,
        session,
        publicHandleOrUrl,
        maxPages = 3,
        requestDelayMs = DEFAULT_SNS_REQUEST_DELAY_MS,
        onProgress,
    } = options;
    const safeDelayMs = Number.isFinite(requestDelayMs) && requestDelayMs >= 0
        ? requestDelayMs
        : DEFAULT_SNS_REQUEST_DELAY_MS;
    const yearStartMs = new Date(targetYear, 0, 1, 0, 0, 0, 0).getTime();
    const yearEndMs = new Date(targetYear, 11, 31, 23, 59, 59, 999).getTime();

    if (platform === "misskey") {
        let host = session?.host ?? "";
        let userId = session?.userId ?? "";
        let resolvedSession = session ?? null;

        if (!resolvedSession || !userId) {
            const parsed = parseSnsInput(publicHandleOrUrl ?? "", "misskey");
            if (!parsed || parsed.platform !== "misskey" || parsed.kind !== "user") {
                throw new Error("Misskeyのハンドル（@user@misskey.io）またはプロフィールURLを入力するか、MiAuthで連携してください。");
            }
            host = parsed.host;
            const userRes = await fetchRespectingRateLimit(`https://${host}/api/users/show`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ username: parsed.username }),
            });
            if (userRes.status === 429) {
                throw new Error("相手先サーバーが混雑しているため取得を中断しました（HTTP 429）。少し時間を置いて再度お試しください。");
            }
            if (!userRes.ok) throw new Error(`Misskeyユーザーを取得できませんでした (HTTP ${userRes.status})`);
            const user = (await userRes.json()) as {
                id?: string;
                username?: string;
                name?: string;
                avatarUrl?: string;
                createdAt?: string;
            };
            if (!user.id) throw new Error("MisskeyユーザーIDの取得に失敗しました。");
            userId = user.id;
            resolvedSession = {
                platform: "misskey",
                host,
                handle: `@${user.username ?? parsed.username}@${host}`,
                displayName: user.name || parsed.username,
                avatarUrl: validateHttpsImageUrl(user.avatarUrl),
                accountCreatedAt: user.createdAt ?? null,
                userId: user.id,
                connectedAt: new Date().toISOString(),
            };
            await waitMs(safeDelayMs);
        }

        const collected: SnsYearPostItem[] = [];
        let untilId: string | undefined;
        let fetchedTotal = 0;

        for (let page = 0; page < maxPages; page++) {
            if (page > 0) {
                await waitMs(safeDelayMs);
            }
            const body: Record<string, unknown> = {
                userId,
                limit: 100,
                includeReplies: false,
                includeMyRenotes: false,
                sinceDate: yearStartMs,
                untilDate: yearEndMs,
            };
            if (resolvedSession.token) body.i = resolvedSession.token;
            if (untilId) body.untilId = untilId;

            const notesRes = await fetchRespectingRateLimit(`https://${host}/api/users/notes`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(body),
            });
            if (notesRes.status === 429) {
                throw new Error("相手先サーバーが混雑しているため取得を中断しました（HTTP 429）。少し時間を置いて再度お試しください。");
            }
            if (!notesRes.ok) {
                throw new Error(`Misskeyノート取得に失敗しました (HTTP ${notesRes.status})`);
            }
            const notes = (await notesRes.json()) as Array<{
                id: string;
                text?: string | null;
                createdAt: string;
                reactions?: Record<string, number>;
                renoteCount?: number;
                repliesCount?: number;
                files?: Array<{ url?: string; thumbnailUrl?: string; type?: string }>;
            }>;
            if (!Array.isArray(notes) || notes.length === 0) break;
            fetchedTotal += notes.length;
            onProgress?.({ page: page + 1, maxPages, fetchedCount: fetchedTotal });

            for (const n of notes) {
                const dt = new Date(n.createdAt);
                if (Number.isNaN(dt.getTime())) continue;
                const reactSum = n.reactions
                    ? Object.values(n.reactions).reduce((acc, v) => acc + (Number.isFinite(v) ? v : 0), 0)
                    : 0;
                const imageUrls = (n.files ?? [])
                    .filter((f) => !f.type || f.type.startsWith("image/"))
                    .map((f) => validateHttpsImageUrl(f.url ?? f.thumbnailUrl))
                    .filter((u): u is string => Boolean(u));

                collected.push({
                    id: n.id,
                    text: (n.text ?? "").trim(),
                    createdAt: dt,
                    reactionsCount: reactSum,
                    repostsCount: n.renoteCount ?? 0,
                    repliesCount: n.repliesCount ?? 0,
                    imageUrls,
                    url: `https://${host}/notes/${n.id}`,
                });
            }
            untilId = notes[notes.length - 1]?.id;
            if (notes.length < 100) break;
        }

        return {
            session: resolvedSession,
            posts: filterPostsByYear(collected, targetYear),
            fetchedTotalBeforeYearFilter: fetchedTotal,
        };
    }

    if (platform === "mastodon") {
        let host = session?.host ?? "";
        let userId = session?.userId ?? "";
        let resolvedSession = session ?? null;

        if (!resolvedSession || !userId) {
            const parsed = parseSnsInput(publicHandleOrUrl ?? "", "mastodon");
            if (!parsed || parsed.platform !== "mastodon" || parsed.kind !== "user") {
                throw new Error("Mastodonのハンドル（@user@mastodon.social）またはURLを入力するか、トークン連携してください。");
            }
            host = parsed.host;
            const lookupRes = await fetchRespectingRateLimit(
                `https://${host}/api/v1/accounts/lookup?acct=${encodeURIComponent(parsed.username)}`,
            );
            if (lookupRes.status === 429) {
                throw new Error("相手先サーバーが混雑しているため取得を中断しました（HTTP 429）。少し時間を置いて再度お試しください。");
            }
            if (!lookupRes.ok) throw new Error(`Mastodonアカウントを取得できませんでした (HTTP ${lookupRes.status})`);
            const acc = (await lookupRes.json()) as {
                id?: string;
                username?: string;
                display_name?: string;
                avatar?: string;
                created_at?: string;
            };
            if (!acc.id) throw new Error("MastodonアカウントIDの取得に失敗しました。");
            userId = acc.id;
            resolvedSession = {
                platform: "mastodon",
                host,
                handle: `@${acc.username ?? parsed.username}@${host}`,
                displayName: acc.display_name || parsed.username,
                avatarUrl: validateHttpsImageUrl(acc.avatar),
                accountCreatedAt: acc.created_at ?? null,
                userId: acc.id,
                connectedAt: new Date().toISOString(),
            };
            await waitMs(safeDelayMs);
        }

        const collected: SnsYearPostItem[] = [];
        let maxId: string | undefined;
        let fetchedTotal = 0;

        for (let page = 0; page < maxPages; page++) {
            if (page > 0) {
                await waitMs(safeDelayMs);
            }
            const url = new URL(`https://${host}/api/v1/accounts/${encodeURIComponent(userId)}/statuses`);
            url.searchParams.set("limit", "40");
            url.searchParams.set("exclude_reblogs", "true");
            if (maxId) url.searchParams.set("max_id", maxId);

            const headers: Record<string, string> = {};
            if (resolvedSession.token) {
                headers.Authorization = `Bearer ${resolvedSession.token}`;
            }

            const res = await fetchRespectingRateLimit(url.toString(), { headers });
            if (res.status === 429) {
                throw new Error("相手先サーバーが混雑しているため取得を中断しました（HTTP 429）。少し時間を置いて再度お試しください。");
            }
            if (!res.ok) throw new Error(`Mastodon投稿の取得に失敗しました (HTTP ${res.status})`);
            const list = (await res.json()) as Array<{
                id: string;
                content?: string;
                created_at: string;
                favourites_count?: number;
                reblogs_count?: number;
                replies_count?: number;
                url?: string;
                media_attachments?: Array<{ type?: string; url?: string; preview_url?: string }>;
            }>;
            if (!Array.isArray(list) || list.length === 0) break;
            fetchedTotal += list.length;
            onProgress?.({ page: page + 1, maxPages, fetchedCount: fetchedTotal });

            let reachedBeforeTargetYear = false;
            for (const st of list) {
                const dt = new Date(st.created_at);
                if (Number.isNaN(dt.getTime())) continue;
                if (dt.getTime() < yearStartMs) {
                    reachedBeforeTargetYear = true;
                }
                const imageUrls = (st.media_attachments ?? [])
                    .filter((m) => m.type === "image")
                    .map((m) => validateHttpsImageUrl(m.url ?? m.preview_url))
                    .filter((u): u is string => Boolean(u));

                collected.push({
                    id: st.id,
                    text: stripHtmlToPlainText(st.content ?? ""),
                    createdAt: dt,
                    reactionsCount: st.favourites_count ?? 0,
                    repostsCount: st.reblogs_count ?? 0,
                    repliesCount: st.replies_count ?? 0,
                    imageUrls,
                    url: st.url,
                });
            }
            maxId = list[list.length - 1]?.id;
            if (list.length < 40 || reachedBeforeTargetYear) break;
        }

        return {
            session: resolvedSession,
            posts: filterPostsByYear(collected, targetYear),
            fetchedTotalBeforeYearFilter: fetchedTotal,
        };
    }

    // Bluesky
    let actor = session?.handle?.replace(/^@/, "") ?? "";
    let resolvedSession = session ?? null;
    const baseApi = resolvedSession?.token ? "https://bsky.social" : "https://public.api.bsky.app";
    const headers: Record<string, string> = {};
    if (resolvedSession?.token) {
        headers.Authorization = `Bearer ${resolvedSession.token}`;
    }

    if (!resolvedSession) {
        const parsed = parseSnsInput(publicHandleOrUrl ?? "", "bluesky");
        if (!parsed || parsed.platform !== "bluesky") {
            throw new Error("Blueskyハンドル（user.bsky.social）またはプロフィールURLを入力するか、アプリパスワードで連携してください。");
        }
        actor = parsed.actor;
        const profRes = await fetchRespectingRateLimit(
            `${baseApi}/xrpc/app.bsky.actor.getProfile?actor=${encodeURIComponent(actor)}`,
        );
        if (profRes.status === 429) {
            throw new Error("相手先サーバーが混雑しているため取得を中断しました（HTTP 429）。少し時間を置いて再度お試しください。");
        }
        if (!profRes.ok) throw new Error(`Blueskyプロフィールを取得できませんでした (HTTP ${profRes.status})`);
        const prof = (await profRes.json()) as {
            did?: string;
            handle?: string;
            displayName?: string;
            avatar?: string;
            createdAt?: string;
        };
        resolvedSession = {
            platform: "bluesky",
            host: "bsky.social",
            handle: `@${prof.handle ?? actor}`,
            displayName: prof.displayName || actor,
            avatarUrl: validateHttpsImageUrl(prof.avatar),
            accountCreatedAt: prof.createdAt ?? null,
            userId: prof.did,
            connectedAt: new Date().toISOString(),
        };
        await waitMs(safeDelayMs);
    }

    const collected: SnsYearPostItem[] = [];
    let cursor: string | undefined;
    let fetchedTotal = 0;

    for (let page = 0; page < maxPages; page++) {
        if (page > 0) {
            await waitMs(safeDelayMs);
        }
        const url = new URL(`${baseApi}/xrpc/app.bsky.feed.getAuthorFeed`);
        url.searchParams.set("actor", actor);
        url.searchParams.set("limit", "50");
        url.searchParams.set("filter", "posts_no_replies");
        if (cursor) url.searchParams.set("cursor", cursor);

        const res = await fetchRespectingRateLimit(url.toString(), { headers });
        if (res.status === 429) {
            throw new Error("相手先サーバーが混雑しているため取得を中断しました（HTTP 429）。少し時間を置いて再度お試しください。");
        }
        if (!res.ok) throw new Error(`Bluesky投稿の取得に失敗しました (HTTP ${res.status})`);
        const data = (await res.json()) as {
            cursor?: string;
            feed?: Array<{
                post?: {
                    uri?: string;
                    likeCount?: number;
                    repostCount?: number;
                    replyCount?: number;
                    record?: { text?: string; createdAt?: string };
                    embed?: {
                        images?: Array<{ fullsize?: string; thumb?: string }>;
                        media?: { images?: Array<{ fullsize?: string; thumb?: string }> };
                    };
                };
            }>;
        };
        const feed = data.feed ?? [];
        if (feed.length === 0) break;
        fetchedTotal += feed.length;
        onProgress?.({ page: page + 1, maxPages, fetchedCount: fetchedTotal });

        let reachedBeforeTargetYear = false;
        for (const item of feed) {
            const p = item.post;
            if (!p?.record?.createdAt) continue;
            const dt = new Date(p.record.createdAt);
            if (Number.isNaN(dt.getTime())) continue;
            if (dt.getTime() < yearStartMs) {
                reachedBeforeTargetYear = true;
            }
            const rawImgs = p.embed?.images ?? p.embed?.media?.images ?? [];
            const imageUrls = rawImgs
                .map((im) => validateHttpsImageUrl(im.fullsize ?? im.thumb))
                .filter((u): u is string => Boolean(u));

            collected.push({
                id: p.uri ?? `${dt.getTime()}`,
                text: (p.record.text ?? "").trim(),
                createdAt: dt,
                reactionsCount: p.likeCount ?? 0,
                repostsCount: p.repostCount ?? 0,
                repliesCount: p.replyCount ?? 0,
                imageUrls,
            });
        }
        cursor = data.cursor;
        if (!cursor || reachedBeforeTargetYear) break;
    }

    return {
        session: resolvedSession,
        posts: filterPostsByYear(collected, targetYear),
        fetchedTotalBeforeYearFilter: fetchedTotal,
    };
}
