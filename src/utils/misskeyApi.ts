import { createSafeObjectUrl } from "./snsCardCanvas";

export interface MisskeyProfileField {
    name: string;
    value: string;
}

export interface MisskeyUserProfile {
    id: string;
    username: string;
    name: string;
    host: string;
    description: string;
    avatarUrl: string | null;
    bannerUrl: string | null;
    fields: MisskeyProfileField[];
    followersCount: number;
    followingCount: number;
    notesCount: number;
}

export interface MisskeyNoteData {
    id: string;
    text: string;
    createdAt: string;
    tags: string[];
    imageUrl: string | null;
    user: {
        username: string;
        name: string;
        host: string;
        avatarUrl: string | null;
    };
}

export type ParsedMisskeyTarget =
    | { kind: "user"; host: string; username: string }
    | { kind: "note"; host: string; noteId: string };

const SAFE_HOST_RE = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/i;
const SAFE_USERNAME_RE = /^[a-zA-Z0-9_.-]{1,64}$/;
const SAFE_NOTE_ID_RE = /^[a-zA-Z0-9]{4,32}$/;

export function isValidMisskeyHost(host: string): boolean {
    const trimmed = host.trim().toLowerCase();
    if (!trimmed || trimmed.length > 253) return false;
    if (trimmed === "localhost" || trimmed.endsWith(".local")) return false;
    return SAFE_HOST_RE.test(trimmed);
}

export function parseMisskeyInput(
    rawInput: string,
    defaultHost = "misskey.io",
): ParsedMisskeyTarget | null {
    const trimmed = rawInput.trim();
    if (!trimmed) return null;

    // 1. URL形式: https://misskey.io/@username or https://misskey.io/notes/xxxx
    if (trimmed.startsWith("https://") || trimmed.startsWith("http://")) {
        try {
            const parsed = new URL(trimmed);
            if (parsed.protocol !== "https:") return null;
            if (!isValidMisskeyHost(parsed.hostname)) return null;

            const segments = parsed.pathname.split("/").filter(Boolean);
            if (segments.length >= 2 && segments[0] === "notes") {
                const noteId = segments[1];
                if (SAFE_NOTE_ID_RE.test(noteId)) {
                    return { kind: "note", host: parsed.hostname.toLowerCase(), noteId };
                }
            }
            if (segments.length >= 1 && segments[0].startsWith("@")) {
                const username = segments[0].slice(1);
                if (SAFE_USERNAME_RE.test(username)) {
                    return { kind: "user", host: parsed.hostname.toLowerCase(), username };
                }
            }
            return null;
        } catch {
            return null;
        }
    }

    // 2. ハンドル形式: @user@misskey.io または user@misskey.io または @user
    const withoutLeadingAt = trimmed.startsWith("@") ? trimmed.slice(1) : trimmed;
    const parts = withoutLeadingAt.split("@");
    if (parts.length === 2) {
        const [username, host] = parts;
        if (SAFE_USERNAME_RE.test(username) && isValidMisskeyHost(host)) {
            return { kind: "user", host: host.toLowerCase(), username };
        }
        return null;
    }
    if (parts.length === 1 && SAFE_USERNAME_RE.test(parts[0]) && isValidMisskeyHost(defaultHost)) {
        return { kind: "user", host: defaultHost.toLowerCase(), username: parts[0] };
    }

    return null;
}

export function validateHttpsImageUrl(rawUrl: unknown): string | null {
    if (typeof rawUrl !== "string" || !rawUrl.trim()) return null;
    try {
        const parsed = new URL(rawUrl.trim());
        if (parsed.protocol !== "https:") return null;
        return parsed.toString();
    } catch {
        return null;
    }
}

export function extractHashtagsFromText(text: string): string[] {
    if (!text) return [];
    const matches = text.match(/#([^\s#@.,!?;:()[\]{}<>"']+)/g) || [];
    const unique: string[] = [];
    for (const m of matches) {
        const tag = m.slice(1).trim();
        if (tag && !unique.includes(tag)) {
            unique.push(tag);
        }
        if (unique.length >= 6) break;
    }
    return unique;
}

export async function fetchMisskeyUserProfile(
    host: string,
    username: string,
): Promise<MisskeyUserProfile> {
    if (!isValidMisskeyHost(host) || !SAFE_USERNAME_RE.test(username)) {
        throw new Error("無効なMisskeyアカウント指定です。");
    }

    const endpoint = `https://${host}/api/users/show`;
    const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username }),
    });

    if (!response.ok) {
        throw new Error(`Misskey APIエラー (HTTP ${response.status})`);
    }

    const data = (await response.json()) as Record<string, unknown>;
    const rawFields = Array.isArray(data.fields) ? data.fields : [];
    const fields: MisskeyProfileField[] = rawFields
        .filter(
            (f): f is { name: unknown; value: unknown } =>
                typeof f === "object" && f !== null,
        )
        .map((f) => ({
            name: typeof f.name === "string" ? f.name.trim() : "",
            value: typeof f.value === "string" ? f.value.trim() : "",
        }))
        .filter((f) => f.name.length > 0 || f.value.length > 0);

    return {
        id: typeof data.id === "string" ? data.id : "",
        username: typeof data.username === "string" ? data.username : username,
        name:
            typeof data.name === "string" && data.name.trim()
                ? data.name.trim()
                : username,
        host,
        description:
            typeof data.description === "string" ? data.description.trim() : "",
        avatarUrl: validateHttpsImageUrl(data.avatarUrl),
        bannerUrl: validateHttpsImageUrl(data.bannerUrl),
        fields,
        followersCount:
            typeof data.followersCount === "number" ? data.followersCount : 0,
        followingCount:
            typeof data.followingCount === "number" ? data.followingCount : 0,
        notesCount: typeof data.notesCount === "number" ? data.notesCount : 0,
    };
}

export async function fetchMisskeyNote(
    host: string,
    noteId: string,
): Promise<MisskeyNoteData> {
    if (!isValidMisskeyHost(host) || !SAFE_NOTE_ID_RE.test(noteId)) {
        throw new Error("無効なMisskeyノートURLです。");
    }

    const endpoint = `https://${host}/api/notes/show`;
    const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ noteId }),
    });

    if (!response.ok) {
        throw new Error(`Misskey APIエラー (HTTP ${response.status})`);
    }

    const data = (await response.json()) as Record<string, unknown>;
    const userObj =
        typeof data.user === "object" && data.user !== null
            ? (data.user as Record<string, unknown>)
            : {};

    const files = Array.isArray(data.files) ? data.files : [];
    let imageUrl: string | null = null;
    for (const file of files) {
        if (typeof file === "object" && file !== null) {
            const f = file as Record<string, unknown>;
            const mime = typeof f.type === "string" ? f.type : "";
            if (mime.startsWith("image/")) {
                imageUrl = validateHttpsImageUrl(f.url) || validateHttpsImageUrl(f.thumbnailUrl);
                if (imageUrl) break;
            }
        }
    }

    const text = typeof data.text === "string" ? data.text.trim() : "";
    const rawTags = Array.isArray(data.tags)
        ? data.tags.filter((t): t is string => typeof t === "string")
        : extractHashtagsFromText(text);

    const uname = typeof userObj.username === "string" ? userObj.username : "";
    return {
        id: typeof data.id === "string" ? data.id : noteId,
        text,
        createdAt: typeof data.createdAt === "string" ? data.createdAt : "",
        tags: rawTags,
        imageUrl,
        user: {
            username: uname,
            name:
                typeof userObj.name === "string" && userObj.name.trim()
                    ? userObj.name.trim()
                    : uname,
            host:
                typeof userObj.host === "string" && userObj.host.trim()
                    ? userObj.host.trim()
                    : host,
            avatarUrl: validateHttpsImageUrl(userObj.avatarUrl),
        },
    };
}

export async function fetchCorsImageAsElement(
    imageUrl: string,
): Promise<{ img: HTMLImageElement; objectUrl: string }> {
    const safeUrl = validateHttpsImageUrl(imageUrl);
    if (!safeUrl) {
        throw new Error("無効な画像URLです。");
    }

    const response = await fetch(safeUrl, { mode: "cors" });
    if (!response.ok) {
        throw new Error(`画像の取得に失敗しました (HTTP ${response.status})`);
    }

    const blob = await response.blob();
    const objectUrl = createSafeObjectUrl(blob);

    return new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve({ img, objectUrl });
        img.onerror = () => {
            URL.revokeObjectURL(objectUrl);
            reject(new Error("画像のデコードに失敗しました。"));
        };
        img.src = objectUrl;
    });
}
