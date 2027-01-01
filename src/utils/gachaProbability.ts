export interface GachaProbabilityResult {
    atLeastTargetPercent: number;
    zeroHitPercent: number;
    expectedHits: number;
    drawsFor50Percent: number;
    drawsFor90Percent: number;
    drawsFor99Percent: number;
}

export function clampRatePercent(val: number): number {
    if (!Number.isFinite(val) || val < 0) return 0;
    return Math.min(100, val);
}

export function clampDraws(val: number): number {
    if (!Number.isFinite(val) || val < 0) return 0;
    return Math.min(100_000, Math.round(val));
}

export function clampCopies(val: number): number {
    if (!Number.isFinite(val) || val < 1) return 1;
    return Math.min(20, Math.round(val));
}

function logCombination(n: number, k: number): number {
    if (k < 0 || k > n) return -Infinity;
    if (k === 0 || k === n) return 0;
    let res = 0;
    const m = Math.min(k, n - k);
    for (let i = 1; i <= m; i++) {
        res += Math.log(n - m + i) - Math.log(i);
    }
    return res;
}

function calcDrawsForTarget(p: number, targetProb: number): number {
    if (p <= 0) return 0;
    if (p >= 1) return 1;
    return Math.ceil(Math.log(1 - targetProb) / Math.log(1 - p));
}

export function calculateGachaProbability(
    ratePercent: number,
    draws: number,
    targetCopies = 1,
): GachaProbabilityResult {
    const p = clampRatePercent(ratePercent) / 100;
    const n = clampDraws(draws);
    const copies = clampCopies(targetCopies);

    if (p <= 0 || n <= 0) {
        return {
            atLeastTargetPercent: 0,
            zeroHitPercent: 100,
            expectedHits: 0,
            drawsFor50Percent: 0,
            drawsFor90Percent: 0,
            drawsFor99Percent: 0,
        };
    }

    if (p >= 1) {
        return {
            atLeastTargetPercent: n >= copies ? 100 : 0,
            zeroHitPercent: 0,
            expectedHits: n,
            drawsFor50Percent: 1,
            drawsFor90Percent: 1,
            drawsFor99Percent: 1,
        };
    }

    const zeroProb = Math.pow(1 - p, n);
    let lessThanCopiesProb = 0;
    const maxLess = Math.min(n, copies - 1);
    for (let k = 0; k <= maxLess; k++) {
        const logProb =
            logCombination(n, k) + k * Math.log(p) + (n - k) * Math.log(1 - p);
        lessThanCopiesProb += Math.exp(logProb);
    }
    const atLeastTargetProb = Math.max(0, Math.min(1, 1 - lessThanCopiesProb));

    return {
        atLeastTargetPercent: atLeastTargetProb * 100,
        zeroHitPercent: zeroProb * 100,
        expectedHits: n * p,
        drawsFor50Percent: calcDrawsForTarget(p, 0.5),
        drawsFor90Percent: calcDrawsForTarget(p, 0.9),
        drawsFor99Percent: calcDrawsForTarget(p, 0.99),
    };
}
