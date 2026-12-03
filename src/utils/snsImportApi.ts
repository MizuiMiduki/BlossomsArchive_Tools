import {
    extractHashtagsFromText,
    fetchCorsImageAsElement,
    fetchMisskeyNote,
    fetchMisskeyUserProfile,
    isValidMisskeyHost,
    parseMisskeyInput,
    validateHttpsImageUrl,
} from "./misskeyApi";

export type SnsPlatformId = "auto" | "misskey" | "mastodon" | "bluesky" | "threads";

export interface ImportedSnsField {
    name: string;
    value: string;
}

export interface ImportedSnsProfile {
    platform: Exclude<SnsPlatformId, "auto">;
    name: string;
    handle: string;
    bio: string;
    avatarUrl: string | null;
    bannerUrl: string | null;
    fields: ImportedSnsField[];
    tags: string[];
    notice?: string;
}

export interface ImportedSnsPost {
    platform: Exclude<SnsPlatformId, "auto">;
    title: string;
    subtitle: string;
    dateTime: string;
    location: string;
    footer: string;
    imageUrl: string | null;
    tags: string[];
    notice?: string;
}

const BSKY_HOSTS = new Set(["bsky.app", "www.bsky.app"]);
const THREADS_HOSTS = new Set(["threads.net", "www.threads.net", "threads.com", "www.threads.com"]);
const SAFE_USERNAME_RE = /^[a-zA-Z0-9_.-]{1,64}$/;
const SAFE_HANDLE_RE = /^[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
const SAFE_STATUS_ID_RE = /^[a-zA-Z0-9_-]{1,64}$/;

/**
 * HTMLタグを文字単位走査で安全に除去してプレーンテキストへ変換する（CodeQL js/incomplete-multi-character-sanitization 準拠）
 */
export function stripHtmlToPlainText(html: string): string {
    if (!html) return "";
    let out = "";
    let inTag = false;
    let tagBuf = "";

    for (let i = 0; i < html.length; i++) {
        const ch = html[i];
        if (ch === "<") {
            inTag = true;
            tagBuf = "";
            continue;
        }
        if (ch === ">" && inTag) {
            inTag = false;
            const lower = tagBuf.trim().toLowerCase();
            if (lower.startsWith("br") || lower === "/p" || lower === "/div") {
                out += "\n";
            }
            tagBuf = "";
            continue;
        }
        if (inTag) {
            tagBuf += ch;
        } else {
            out += ch;
        }
    }

    return out
        .replace(/&nbsp;/g, " ")
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .replace(/&amp;/g, "&")
        .replace(/[<>]/g, "")
        .replace(/\n{3,}/g, "\n\n")
        .trim();
}

export type ParsedSnsTarget =
    | { platform: "bluesky"; kind: "user"; actor: string }
    | { platform: "bluesky"; kind: "post"; actor: string; rkey: string }
    | { platform: "threads"; kind: "user" | "post"; username: string }
    | { platform: "mastodon"; kind: "user"; host: string; username: string }
    | { platform: "mastodon"; kind: "post"; host: string; statusId: string }
    | { platform: "misskey"; kind: "user"; host: string; username: string }
    | { platform: "misskey"; kind: "post"; host: string; noteId: string };

export function parseSnsInput(
    rawInput: string,
    preferredPlatform: SnsPlatformId = "auto",
): ParsedSnsTarget | null {
    const trimmed = rawInput.trim();
    if (!trimmed) return null;

    // 1. URL形式の判定
    if (trimmed.startsWith("https://") || trimmed.startsWith("http://")) {
        try {
            const parsed = new URL(trimmed);
            if (parsed.protocol !== "https:") return null;
            const host = parsed.hostname.toLowerCase();
            const segments = parsed.pathname.split("/").filter(Boolean);

            // Bluesky URL: https://bsky.app/profile/<actor> or /profile/<actor>/post/<rkey>
            if (BSKY_HOSTS.has(host) || preferredPlatform === "bluesky") {
                if (segments.length >= 4 && segments[0] === "profile" && segments[2] === "post") {
                    return {
                        platform: "bluesky",
                        kind: "post",
                        actor: segments[1],
                        rkey: segments[3],
                    };
                }
                if (segments.length >= 2 && segments[0] === "profile") {
                    return {
                        platform: "bluesky",
                        kind: "user",
                        actor: segments[1],
                    };
                }
                return null;
            }

            // Threads URL: https://www.threads.net/@username or /@username/post/<id>
            if (THREADS_HOSTS.has(host) || preferredPlatform === "threads") {
                if (segments.length >= 1 && segments[0].startsWith("@")) {
                    const username = segments[0].slice(1);
                    if (SAFE_USERNAME_RE.test(username)) {
                        return {
                            platform: "threads",
                            kind: segments[1] === "post" ? "post" : "user",
                            username,
                        };
                    }
                }
                return null;
            }

            // Mastodon / Misskey URL判定
            if (preferredPlatform === "mastodon") {
                if (!isValidMisskeyHost(host)) return null;
                if (segments.length >= 2 && segments[0].startsWith("@") && SAFE_STATUS_ID_RE.test(segments[1])) {
                    return { platform: "mastodon", kind: "post", host, statusId: segments[1] };
                }
                if (segments.length >= 1 && segments[0].startsWith("@")) {
                    const username = segments[0].slice(1);
                    if (SAFE_USERNAME_RE.test(username)) {
                        return { platform: "mastodon", kind: "user", host, username };
                    }
                }
                return null;
            }

            // 自動判定: /notes/<id> は Misskey、/@user/<numericId> は Mastodon
            if (segments.length >= 2 && segments[0] === "notes") {
                const mk = parseMisskeyInput(trimmed);
                if (mk && mk.kind === "note") {
                    return { platform: "misskey", kind: "post", host: mk.host, noteId: mk.noteId };
                }
            }
            if (
                segments.length >= 2 &&
                segments[0].startsWith("@") &&
                /^\d+$/.test(segments[1]) &&
                isValidMisskeyHost(host)
            ) {
                return { platform: "mastodon", kind: "post", host, statusId: segments[1] };
            }

            // /@user の場合は preferredPlatform に従う（auto は misskey -> mastodon フォールバック可能）
            if (segments.length >= 1 && segments[0].startsWith("@") && isValidMisskeyHost(host)) {
                const username = segments[0].slice(1);
                if (SAFE_USERNAME_RE.test(username)) {
                    const isLikelyMastodon =
                        host === "mastodon.social" ||
                        host === "mstdn.jp" ||
                        host === "pawoo.net" ||
                        host === "fedibird.com";
                    return {
                        platform: isLikelyMastodon ? "mastodon" : "misskey",
                        kind: "user",
                        host,
                        username,
                    };
                }
            }
            return null;
        } catch {
            return null;
        }
    }

    // 2. ハンドル形式の判定
    const withoutAt = trimmed.startsWith("@") ? trimmed.slice(1) : trimmed;

    // Bluesky handle (e.g. alice.bsky.social or @alice.bsky.social)
    if (
        (preferredPlatform === "bluesky" ||
            (!withoutAt.includes("@") && withoutAt.endsWith(".bsky.social"))) &&
        SAFE_HANDLE_RE.test(withoutAt)
    ) {
        return { platform: "bluesky", kind: "user", actor: withoutAt };
    }

    if (preferredPlatform === "threads" && SAFE_USERNAME_RE.test(withoutAt)) {
        return { platform: "threads", kind: "user", username: withoutAt };
    }

    const parts = withoutAt.split("@");
    if (parts.length === 2) {
        const [username, host] = parts;
        if (SAFE_USERNAME_RE.test(username) && isValidMisskeyHost(host)) {
            if (preferredPlatform === "mastodon") {
                return { platform: "mastodon", kind: "user", host: host.toLowerCase(), username };
            }
            if (preferredPlatform === "misskey") {
                return { platform: "misskey", kind: "user", host: host.toLowerCase(), username };
            }
            const lowerHost = host.toLowerCase();
            const isLikelyMastodon =
                lowerHost === "mastodon.social" ||
                lowerHost === "mstdn.jp" ||
                lowerHost === "pawoo.net" ||
                lowerHost === "fedibird.com";
            return {
                platform: isLikelyMastodon ? "mastodon" : "misskey",
                kind: "user",
                host: lowerHost,
                username,
            };
        }
    }

    if (preferredPlatform === "misskey" || preferredPlatform === "auto") {
        const mk = parseMisskeyInput(trimmed);
        if (mk && mk.kind === "user") {
            return { platform: "misskey", kind: "user", host: mk.host, username: mk.username };
        }
    }

    return null;
}

async function fetchMastodonAccount(host: string, username: string): Promise<ImportedSnsProfile> {
    const endpoint = `https://${host}/api/v1/accounts/lookup?acct=${encodeURIComponent(username)}`;
    const res = await fetch(endpoint);
    if (!res.ok) {
        throw new Error(`Mastodon APIエラー (HTTP ${res.status})`);
    }
    const data = (await res.json()) as Record<string, unknown>;
    const rawFields = Array.isArray(data.fields) ? data.fields : [];
    const fields: ImportedSnsField[] = rawFields
        .filter((f): f is { name: unknown; value: unknown } => typeof f === "object" && f !== null)
        .map((f) => ({
            name: typeof f.name === "string" ? f.name.trim() : "",
            value: typeof f.value === "string" ? stripHtmlToPlainText(f.value) : "",
        }))
        .filter((f) => f.name.length > 0 || f.value.length > 0);

    const bio = typeof data.note === "string" ? stripHtmlToPlainText(data.note) : "";
    const uname = typeof data.username === "string" ? data.username : username;
    const displayName =
        typeof data.display_name === "string" && data.display_name.trim()
            ? data.display_name.trim()
            : uname;

    return {
        platform: "mastodon",
        name: displayName,
        handle: `@${uname}@${host}`,
        bio,
        avatarUrl: validateHttpsImageUrl(data.avatar),
        bannerUrl: validateHttpsImageUrl(data.header),
        fields:
            fields.length > 0
                ? fields
                : [
                      { name: "Mastodon", value: host },
                      {
                          name: "投稿数",
                          value: `${typeof data.statuses_count === "number" ? data.statuses_count.toLocaleString() : 0} Posts`,
                      },
                      {
                          name: "フォロワー",
                          value: `${typeof data.followers_count === "number" ? data.followers_count.toLocaleString() : 0} Followers`,
                      },
                  ],
        tags: extractHashtagsFromText(bio),
    };
}

async function fetchMastodonStatus(host: string, statusId: string): Promise<ImportedSnsPost> {
    const endpoint = `https://${host}/api/v1/statuses/${encodeURIComponent(statusId)}`;
    const res = await fetch(endpoint);
    if (!res.ok) {
        throw new Error(`Mastodon APIエラー (HTTP ${res.status})`);
    }
    const data = (await res.json()) as Record<string, unknown>;
    const account =
        typeof data.account === "object" && data.account !== null
            ? (data.account as Record<string, unknown>)
            : {};
    const text = typeof data.content === "string" ? stripHtmlToPlainText(data.content) : "";
    const lines = text
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);
    const uname = typeof account.username === "string" ? account.username : "";
    const displayName =
        typeof account.display_name === "string" && account.display_name.trim()
            ? account.display_name.trim()
            : uname;

    const mediaList = Array.isArray(data.media_attachments) ? data.media_attachments : [];
    let imageUrl: string | null = null;
    for (const m of mediaList) {
        if (typeof m === "object" && m !== null) {
            const media = m as Record<string, unknown>;
            if (media.type === "image") {
                imageUrl = validateHttpsImageUrl(media.url) || validateHttpsImageUrl(media.preview_url);
                if (imageUrl) break;
            }
        }
    }
    if (!imageUrl) {
        imageUrl = validateHttpsImageUrl(account.avatar);
    }

    const createdAt = typeof data.created_at === "string" ? data.created_at : "";
    return {
        platform: "mastodon",
        title: (lines[0] || `${displayName} のお知らせ`).slice(0, 48),
        subtitle: (lines.slice(1).join(" ") || text).slice(0, 140),
        dateTime: createdAt ? createdAt.slice(0, 10).replace(/-/g, ".") : "",
        location: `${host} / @${uname}`,
        footer: `@${uname}@${host}`,
        imageUrl,
        tags: extractHashtagsFromText(text),
    };
}

async function fetchBlueskyProfile(actor: string): Promise<ImportedSnsProfile> {
    const endpoint = `https://public.api.bsky.app/xrpc/app.bsky.actor.getProfile?actor=${encodeURIComponent(actor)}`;
    const res = await fetch(endpoint);
    if (!res.ok) {
        throw new Error(`Bluesky APIエラー (HTTP ${res.status})`);
    }
    const data = (await res.json()) as Record<string, unknown>;
    const handle = typeof data.handle === "string" ? data.handle : actor;
    const displayName =
        typeof data.displayName === "string" && data.displayName.trim()
            ? data.displayName.trim()
            : handle;
    const bio = typeof data.description === "string" ? data.description.trim() : "";
    const followers = typeof data.followersCount === "number" ? data.followersCount : 0;
    const posts = typeof data.postsCount === "number" ? data.postsCount : 0;

    return {
        platform: "bluesky",
        name: displayName,
        handle: `@${handle}`,
        bio,
        avatarUrl: validateHttpsImageUrl(data.avatar),
        bannerUrl: validateHttpsImageUrl(data.banner),
        fields: [
            { name: "Bluesky", value: `@${handle}` },
            { name: "投稿数", value: `${posts.toLocaleString()} Posts` },
            { name: "フォロワー", value: `${followers.toLocaleString()} Followers` },
        ],
        tags: extractHashtagsFromText(bio),
    };
}

async function fetchBlueskyPost(actor: string, rkey: string): Promise<ImportedSnsPost> {
    let did = actor;
    if (!actor.startsWith("did:")) {
        const resolveUrl = `https://public.api.bsky.app/xrpc/com.atproto.identity.resolveHandle?handle=${encodeURIComponent(actor)}`;
        const resolveRes = await fetch(resolveUrl);
        if (!resolveRes.ok) {
            throw new Error(`Blueskyハンドル解決エラー (HTTP ${resolveRes.status})`);
        }
        const resolved = (await resolveRes.json()) as Record<string, unknown>;
        if (typeof resolved.did !== "string" || !resolved.did) {
            throw new Error("Bluesky DIDの取得に失敗しました。");
        }
        did = resolved.did;
    }

    const atUri = `at://${did}/app.bsky.feed.post/${rkey}`;
    const threadUrl = `https://public.api.bsky.app/xrpc/app.bsky.feed.getPostThread?uri=${encodeURIComponent(atUri)}&depth=0`;
    const res = await fetch(threadUrl);
    if (!res.ok) {
        throw new Error(`Bluesky投稿取得エラー (HTTP ${res.status})`);
    }
    const data = (await res.json()) as Record<string, unknown>;
    const thread = (data.thread || {}) as Record<string, unknown>;
    const post = (thread.post || {}) as Record<string, unknown>;
    const author = (post.author || {}) as Record<string, unknown>;
    const record = (post.record || {}) as Record<string, unknown>;
    const embed = (post.embed || {}) as Record<string, unknown>;

    const text = typeof record.text === "string" ? record.text.trim() : "";
    const lines = text
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);
    const handle = typeof author.handle === "string" ? author.handle : actor;
    const displayName =
        typeof author.displayName === "string" && author.displayName.trim()
            ? author.displayName.trim()
            : handle;

    let imageUrl: string | null = null;
    if (Array.isArray(embed.images) && embed.images.length > 0) {
        const firstImg = embed.images[0] as Record<string, unknown>;
        imageUrl =
            validateHttpsImageUrl(firstImg.fullsize) ||
            validateHttpsImageUrl(firstImg.thumb);
    }
    if (!imageUrl) {
        imageUrl = validateHttpsImageUrl(author.avatar);
    }

    const createdAt = typeof record.createdAt === "string" ? record.createdAt : "";
    return {
        platform: "bluesky",
        title: (lines[0] || `${displayName} のお知らせ`).slice(0, 48),
        subtitle: (lines.slice(1).join(" ") || text).slice(0, 140),
        dateTime: createdAt ? createdAt.slice(0, 10).replace(/-/g, ".") : "",
        location: `Bluesky / @${handle}`,
        footer: `@${handle}`,
        imageUrl,
        tags: extractHashtagsFromText(text),
    };
}

export async function importSnsProfile(
    rawInput: string,
    preferredPlatform: SnsPlatformId = "auto",
): Promise<ImportedSnsProfile> {
    const target = parseSnsInput(rawInput, preferredPlatform);
    if (!target) {
        throw new Error(
            "入力形式を確認してください（例: @user@misskey.io / @user@mastodon.social / user.bsky.social / https://www.threads.net/@user）。",
        );
    }

    if (target.platform === "bluesky") {
        const actor = target.kind === "user" ? target.actor : target.actor;
        return fetchBlueskyProfile(actor);
    }

    if (target.platform === "threads") {
        return {
            platform: "threads",
            name: target.username,
            handle: `@${target.username} (Threads)`,
            bio: "",
            avatarUrl: null,
            bannerUrl: null,
            fields: [{ name: "Threads", value: `@${target.username}` }],
            tags: [],
            notice:
                "ThreadsはMetaの仕様上ブラウザからの自動プロフィール取得に対応していないため、アカウント名（@username）を反映しました。画像や紹介文は手動で編集できます。",
        };
    }

    if (target.platform === "mastodon") {
        if (target.kind === "user") {
            return fetchMastodonAccount(target.host, target.username);
        }
        throw new Error("プロフィール取込にはアカウントURLまたは @user@host を指定してください。");
    }

    // Misskey (auto時にMastodonインスタンスだった場合はMastodonへフォールバック)
    if (target.kind !== "user") {
        throw new Error("プロフィール取込にはアカウントURLまたは @user@host を指定してください。");
    }
    try {
        const mk = await fetchMisskeyUserProfile(target.host, target.username);
        return {
            platform: "misskey",
            name: mk.name,
            handle: `@${mk.username}@${mk.host}`,
            bio: mk.description,
            avatarUrl: mk.avatarUrl,
            bannerUrl: mk.bannerUrl,
            fields:
                mk.fields.length > 0
                    ? mk.fields
                    : [
                          { name: "Misskey", value: mk.host },
                          { name: "ノート数", value: `${mk.notesCount.toLocaleString()} Notes` },
                          { name: "フォロワー", value: `${mk.followersCount.toLocaleString()} Followers` },
                      ],
            tags: extractHashtagsFromText(mk.description),
        };
    } catch (mkErr) {
        if (preferredPlatform === "auto") {
            return fetchMastodonAccount(target.host, target.username);
        }
        throw mkErr;
    }
}

export async function importSnsPostOrProfile(
    rawInput: string,
    preferredPlatform: SnsPlatformId = "auto",
): Promise<ImportedSnsPost> {
    const target = parseSnsInput(rawInput, preferredPlatform);
    if (!target) {
        throw new Error(
            "投稿URLまたはアカウントを入力してください（例: MisskeyノートURL / Mastodon投稿URL / Bluesky投稿URL / @user@host）。",
        );
    }

    if (target.platform === "bluesky") {
        if (target.kind === "post") {
            return fetchBlueskyPost(target.actor, target.rkey);
        }
        const prof = await fetchBlueskyProfile(target.actor);
        return {
            platform: "bluesky",
            title: `${prof.name} のお知らせ`,
            subtitle: prof.bio.slice(0, 140),
            dateTime: "",
            location: `Bluesky / ${prof.handle}`,
            footer: prof.handle,
            imageUrl: prof.bannerUrl || prof.avatarUrl,
            tags: prof.tags,
        };
    }

    if (target.platform === "threads") {
        return {
            platform: "threads",
            title: "",
            subtitle: "",
            dateTime: "",
            location: `Threads / @${target.username}`,
            footer: `@${target.username} (Threads)`,
            imageUrl: null,
            tags: [],
            notice:
                "ThreadsはMetaの仕様上ブラウザからの自動投稿取得に対応していないため、アカウント名（@username）を反映しました。告知内容や画像は手動で編集できます。",
        };
    }

    if (target.platform === "mastodon") {
        if (target.kind === "post") {
            return fetchMastodonStatus(target.host, target.statusId);
        }
        const prof = await fetchMastodonAccount(target.host, target.username);
        return {
            platform: "mastodon",
            title: `${prof.name} のお知らせ`,
            subtitle: prof.bio.slice(0, 140),
            dateTime: "",
            location: `${target.host} / @${target.username}`,
            footer: prof.handle,
            imageUrl: prof.bannerUrl || prof.avatarUrl,
            tags: prof.tags,
        };
    }

    // Misskey
    if (target.kind === "post") {
        const note = await fetchMisskeyNote(target.host, target.noteId);
        const lines = note.text
            .split(/\r?\n/)
            .map((l) => l.trim())
            .filter(Boolean);
        return {
            platform: "misskey",
            title: (lines[0] || `${note.user.name} のお知らせ`).slice(0, 48),
            subtitle: (lines.slice(1).join(" ") || note.text).slice(0, 140),
            dateTime: note.createdAt ? note.createdAt.slice(0, 10).replace(/-/g, ".") : "",
            location: `${target.host} / @${note.user.username}`,
            footer: `@${note.user.username}@${note.user.host}`,
            imageUrl: note.imageUrl || note.user.avatarUrl,
            tags: note.tags,
        };
    }

    const prof = await importSnsProfile(rawInput, preferredPlatform);
    return {
        platform: prof.platform,
        title: `${prof.name} のお知らせ`,
        subtitle: prof.bio.slice(0, 140),
        dateTime: "",
        location: prof.handle,
        footer: prof.handle,
        imageUrl: prof.bannerUrl || prof.avatarUrl,
        tags: prof.tags,
    };
}

export { fetchCorsImageAsElement };
