export function computeReactionStats(samplesMs: ReadonlyArray<number>): {
    count: number;
    averageMs: number | null;
    bestMs: number | null;
} {
    const valid = samplesMs.filter((n) => Number.isFinite(n) && n > 0 && n < 10_000);
    if (valid.length === 0) {
        return { count: 0, averageMs: null, bestMs: null };
    }
    const sum = valid.reduce((a, b) => a + b, 0);
    const best = Math.min(...valid);
    return {
        count: valid.length,
        averageMs: Math.round(sum / valid.length),
        bestMs: Math.round(best),
    };
}

export function getReactionRating(ms: number): string {
    if (!Number.isFinite(ms) || ms <= 0) return "-";
    if (ms < 180) return "プロ級";
    if (ms < 230) return "とても速い";
    if (ms < 280) return "平均的";
    if (ms < 350) return "ややゆっくり";
    return "リラックス";
}

export function computeCps(clicks: number, durationSec: number): number {
    if (!Number.isFinite(clicks) || !Number.isFinite(durationSec) || clicks <= 0 || durationSec <= 0) {
        return 0;
    }
    return Math.round((clicks / durationSec) * 100) / 100;
}

/**
 * CSPRNG を使ってランダムな待機時間 (ms) を生成する
 */
export function getRandomWaitDelayMs(minMs = 1500, maxMs = 4500): number {
    const safeMin = Math.max(500, Math.round(minMs));
    const safeMax = Math.max(safeMin + 100, Math.round(maxMs));
    const span = safeMax - safeMin;
    if (typeof window !== "undefined" && window.crypto?.getRandomValues) {
        const arr = new Uint32Array(1);
        window.crypto.getRandomValues(arr);
        return safeMin + (arr[0] % span);
    }
    return safeMin + Math.floor(span / 2);
}
