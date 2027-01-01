export function safeNum(val: number, fallback = 0): number {
    return Number.isFinite(val) ? val : fallback;
}

export function round2(val: number): number {
    if (!Number.isFinite(val)) return 0;
    return Math.round(val * 100) / 100;
}

/** AはBの何%？ */
export function calcRatioPercent(part: number, whole: number): number {
    const p = safeNum(part);
    const w = safeNum(whole);
    if (w === 0) return 0;
    return round2((p / w) * 100);
}

/** AのP%はいくら？ */
export function calcPercentOf(base: number, percent: number): number {
    return round2(safeNum(base) * (safeNum(percent) / 100));
}

/** AからP%増／減 */
export function calcPercentChangeApply(base: number, percent: number, isDecrease: boolean): number {
    const b = safeNum(base);
    const p = safeNum(percent) / 100;
    return round2(b * (isDecrease ? 1 - p : 1 + p));
}

/** AからBへの増減率（%） */
export function calcPercentDiff(fromVal: number, toVal: number): number {
    const f = safeNum(fromVal);
    const t = safeNum(toVal);
    if (f === 0) return 0;
    return round2(((t - f) / Math.abs(f)) * 100);
}
