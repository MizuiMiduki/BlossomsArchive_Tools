export type SnsPlatformId = "x" | "threads" | "instagram" | "tiktok" | "youtube";

export interface SnsPlatformSpec {
    id: SnsPlatformId;
    label: string;
    maxCount: number;
    unitLabel: string;
    maxHashtags?: number;
}

export const SNS_PLATFORMS: SnsPlatformSpec[] = [
    { id: "x", label: "X (140字)", maxCount: 280, unitLabel: "X換算(半角280)" },
    { id: "threads", label: "Threads", maxCount: 500, unitLabel: "文字" },
    { id: "instagram", label: "Instagram", maxCount: 2200, unitLabel: "文字", maxHashtags: 30 },
    { id: "tiktok", label: "TikTok", maxCount: 2200, unitLabel: "文字" },
    { id: "youtube", label: "YouTube概要", maxCount: 5000, unitLabel: "文字" },
];

export interface SnsPostAnalysis {
    platform: SnsPlatformSpec;
    charCount: number;
    xWeightedCount: number;
    currentCount: number;
    remainingCount: number;
    isOverLimit: boolean;
    lineCount: number;
    hashtags: string[];
    uniqueHashtags: string[];
    duplicateHashtags: string[];
    urlCount: number;
}

/**
 * X (旧Twitter) の簡易ウェイト計算（ASCII半角は1、それ以外は2、URLは一律23）
 */
export function calculateXWeightedLength(text: string): number {
    const urlRegex = /https?:\/\/[^\s\u3000]+/g;
    let urlCount = 0;
    const withoutUrls = text.replace(urlRegex, () => {
        urlCount += 1;
        return "";
    });
    let weight = urlCount * 23;
    for (const ch of withoutUrls) {
        const code = ch.codePointAt(0) ?? 0;
        weight += code <= 0x00ff ? 1 : 2;
    }
    return weight;
}

export function extractHashtags(text: string): string[] {
    const matches = text.match(/(?:^|[\s\u3000])(#[^\s\u3000#]+)/g);
    if (!matches) return [];
    return matches.map((m) => m.trim());
}

export function analyzeSnsPost(text: string, platformId: SnsPlatformId): SnsPostAnalysis {
    const platform = SNS_PLATFORMS.find((p) => p.id === platformId) ?? SNS_PLATFORMS[0];
    const chars = Array.from(text);
    const charCount = chars.length;
    const xWeightedCount = calculateXWeightedLength(text);
    const currentCount = platform.id === "x" ? xWeightedCount : charCount;
    const remainingCount = platform.maxCount - currentCount;
    const isOverLimit = remainingCount < 0;
    const lineCount = text === "" ? 0 : text.split(/\r\n|\r|\n/).length;

    const hashtags = extractHashtags(text);
    const seen = new Set<string>();
    const dupSet = new Set<string>();
    const uniqueHashtags: string[] = [];
    for (const tag of hashtags) {
        const lower = tag.toLowerCase();
        if (seen.has(lower)) {
            dupSet.add(tag);
        } else {
            seen.add(lower);
            uniqueHashtags.push(tag);
        }
    }

    const urlMatches = text.match(/https?:\/\/[^\s\u3000]+/g);
    const urlCount = urlMatches ? urlMatches.length : 0;

    return {
        platform,
        charCount,
        xWeightedCount,
        currentCount,
        remainingCount,
        isOverLimit,
        lineCount,
        hashtags,
        uniqueHashtags,
        duplicateHashtags: Array.from(dupSet),
        urlCount,
    };
}

export function dedupeHashtagsInText(text: string): string {
    const seen = new Set<string>();
    return text.replace(/(^|[\s\u3000])(#[^\s\u3000#]+)/g, (full, prefix: string, tag: string) => {
        const lower = tag.toLowerCase();
        if (seen.has(lower)) return "";
        seen.add(lower);
        return `${prefix}${tag}`;
    }).replace(/[ \t]+\n/g, "\n").trim();
}
