export type PackMode = "distinct-in-pack" | "independent";

export interface CompCompleteResult {
    expectedPacks: number;
    expectedItems: number;
    expectedCostYen: number;
    packsFor50Percent: number;
    packsFor80Percent: number;
    packsFor90Percent: number;
    costFor90PercentYen: number;
}

export function clampTotalTypes(val: number): number {
    if (!Number.isFinite(val) || val < 1) return 1;
    return Math.min(200, Math.round(val));
}

export function clampPerPack(val: number, maxTypes: number, mode: PackMode): number {
    if (!Number.isFinite(val) || val < 1) return 1;
    const rounded = Math.round(val);
    return mode === "distinct-in-pack"
        ? Math.min(maxTypes, rounded)
        : Math.min(50, rounded);
}

export function clampUnitPrice(val: number): number {
    if (!Number.isFinite(val) || val < 0) return 0;
    return Math.min(1_000_000, Math.round(val));
}

function buildStepMatrix(n: number, k: number, mode: PackMode): number[][] {
    // M[i][j] = probability of going from i collected types to j collected types in 1 pack
    const mat: number[][] = Array.from({ length: n + 1 }, () => Array(n + 1).fill(0));
    if (mode === "independent") {
        // Apply k single-item independent draws
        let cur: number[][] = Array.from({ length: n + 1 }, (_, i) => {
            const row = Array(n + 1).fill(0);
            row[i] = 1;
            return row;
        });
        const single: number[][] = Array.from({ length: n + 1 }, () => Array(n + 1).fill(0));
        for (let i = 0; i <= n; i++) {
            single[i][i] = i / n;
            if (i < n) single[i][i + 1] = (n - i) / n;
        }
        for (let step = 0; step < k; step++) {
            const next: number[][] = Array.from({ length: n + 1 }, () => Array(n + 1).fill(0));
            for (let i = 0; i <= n; i++) {
                for (let mid = i; mid <= n; mid++) {
                    if (cur[i][mid] === 0) continue;
                    next[i][mid] += cur[i][mid] * single[mid][mid];
                    if (mid < n) next[i][mid + 1] += cur[i][mid] * single[mid][mid + 1];
                }
            }
            cur = next;
        }
        return cur;
    }

    // distinct-in-pack: hypergeometric transition in 1 pack of k distinct items
    for (let i = 0; i <= n; i++) {
        // dp over draws 0..k within one pack, tracking new items added
        let dist = Array(n + 1).fill(0);
        dist[i] = 1;
        for (let draw = 0; draw < k; draw++) {
            const remainingInPack = n - draw;
            const next = Array(n + 1).fill(0);
            for (let c = i; c <= Math.min(n, i + draw); c++) {
                if (dist[c] === 0) continue;
                const unseen = n - c;
                const seenNotYetInPack = i - (draw - (c - i));
                const pNew = Math.max(0, unseen) / remainingInPack;
                const pOld = Math.max(0, seenNotYetInPack) / remainingInPack;
                next[c] += dist[c] * pOld;
                if (c < n) next[c + 1] += dist[c] * pNew;
            }
            dist = next;
        }
        mat[i] = dist;
    }
    return mat;
}

export function calculateCompComplete(
    totalTypes: number,
    itemsPerPack: number,
    packPriceYen = 0,
    mode: PackMode = "distinct-in-pack",
): CompCompleteResult {
    const n = clampTotalTypes(totalTypes);
    const k = clampPerPack(itemsPerPack, n, mode);
    const price = clampUnitPrice(packPriceYen);

    if (n === 1 || (mode === "distinct-in-pack" && k >= n)) {
        return {
            expectedPacks: 1,
            expectedItems: k,
            expectedCostYen: price,
            packsFor50Percent: 1,
            packsFor80Percent: 1,
            packsFor90Percent: 1,
            costFor90PercentYen: price,
        };
    }

    const mat = buildStepMatrix(n, k, mode);

    // Exact expected packs from state i -> n via backward DP:
    // E[i] = 1 + sum_{j=i}^{n} M[i][j] * E[j] => E[i] = (1 + sum_{j>i} M[i][j]*E[j]) / (1 - M[i][i])
    const exp = Array(n + 1).fill(0);
    for (let i = n - 1; i >= 0; i--) {
        let rhs = 1;
        for (let j = i + 1; j <= n; j++) {
            rhs += mat[i][j] * exp[j];
        }
        const denom = 1 - mat[i][i];
        exp[i] = denom > 0 ? rhs / denom : 0;
    }

    const expectedPacks = exp[0];

    // Forward DP for percentile pack counts (50%, 80%, 90%)
    let state = Array(n + 1).fill(0);
    state[0] = 1;
    let packsFor50 = 0;
    let packsFor80 = 0;
    let packsFor90 = 0;
    const maxPacks = Math.min(5000, Math.ceil(expectedPacks * 6) + 20);

    for (let p = 1; p <= maxPacks; p++) {
        const next = Array(n + 1).fill(0);
        for (let i = 0; i <= n; i++) {
            if (state[i] === 0) continue;
            for (let j = i; j <= n; j++) {
                if (mat[i][j] > 0) next[j] += state[i] * mat[i][j];
            }
        }
        state = next;
        const compProb = state[n];
        if (packsFor50 === 0 && compProb >= 0.5) packsFor50 = p;
        if (packsFor80 === 0 && compProb >= 0.8) packsFor80 = p;
        if (packsFor90 === 0 && compProb >= 0.9) {
            packsFor90 = p;
            break;
        }
    }

    return {
        expectedPacks,
        expectedItems: expectedPacks * k,
        expectedCostYen: Math.round(expectedPacks * price),
        packsFor50Percent: packsFor50 || maxPacks,
        packsFor80Percent: packsFor80 || maxPacks,
        packsFor90Percent: packsFor90 || maxPacks,
        costFor90PercentYen: (packsFor90 || maxPacks) * price,
    };
}
