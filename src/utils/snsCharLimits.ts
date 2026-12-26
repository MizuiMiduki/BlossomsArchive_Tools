export interface SnsCharLimitStatus {
    id: string;
    label: string;
    limit: number;
    remaining: number;
    percent: number;
    exceeded: boolean;
}

const SNS_LIMITS: ReadonlyArray<{ id: string; label: string; limit: number }> = [
    { id: "x", label: "X (通常目安)", limit: 140 },
    { id: "bluesky", label: "Bluesky", limit: 300 },
    { id: "threads", label: "Threads", limit: 500 },
    { id: "misskey", label: "Misskey (標準)", limit: 3000 },
];

export function computeSnsCharLimits(charCount: number): SnsCharLimitStatus[] {
    const safeCount = Number.isFinite(charCount) ? Math.max(0, Math.floor(charCount)) : 0;
    return SNS_LIMITS.map((item) => {
        const remaining = item.limit - safeCount;
        const percent = Math.min(100, Math.round((safeCount / item.limit) * 100));
        return {
            id: item.id,
            label: item.label,
            limit: item.limit,
            remaining,
            percent,
            exceeded: remaining < 0,
        };
    });
}
