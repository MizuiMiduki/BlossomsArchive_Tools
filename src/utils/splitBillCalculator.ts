export type RoundingUnit = 1 | 10 | 100 | 500 | 1000;

export interface SplitBillResult {
    totalPeople: number;
    highPerPerson: number;
    normalPerPerson: number;
    lowPerPerson: number;
    collectedTotal: number;
    diffAmount: number;
}

export function clampCount(val: number, max = 1000): number {
    if (!Number.isFinite(val) || val < 0) return 0;
    return Math.min(max, Math.round(val));
}

export function clampAmount(val: number, max = 100_000_000): number {
    if (!Number.isFinite(val) || val < 0) return 0;
    return Math.min(max, Math.round(val));
}

function roundToUnit(amount: number, unit: RoundingUnit): number {
    if (unit <= 1) return Math.round(amount);
    return Math.ceil(amount / unit) * unit;
}

export function calculateSplitBill(
    totalYen: number,
    highCount: number,
    normalCount: number,
    lowCount: number,
    roundingUnit: RoundingUnit = 100,
    highRatio = 1.3,
    lowRatio = 0.7,
): SplitBillResult {
    const total = clampAmount(totalYen);
    const hCnt = clampCount(highCount);
    const nCnt = clampCount(normalCount);
    const lCnt = clampCount(lowCount);
    const totalPeople = hCnt + nCnt + lCnt;

    if (totalPeople === 0 || total === 0) {
        return {
            totalPeople,
            highPerPerson: 0,
            normalPerPerson: 0,
            lowPerPerson: 0,
            collectedTotal: 0,
            diffAmount: -total,
        };
    }

    const weightSum = hCnt * highRatio + nCnt * 1 + lCnt * lowRatio;
    const baseUnit = weightSum > 0 ? total / weightSum : 0;

    const highPerPerson = hCnt > 0 ? roundToUnit(baseUnit * highRatio, roundingUnit) : 0;
    const normalPerPerson = nCnt > 0 ? roundToUnit(baseUnit, roundingUnit) : 0;
    const lowPerPerson = lCnt > 0 ? roundToUnit(baseUnit * lowRatio, roundingUnit) : 0;

    const collectedTotal =
        highPerPerson * hCnt + normalPerPerson * nCnt + lowPerPerson * lCnt;

    return {
        totalPeople,
        highPerPerson,
        normalPerPerson,
        lowPerPerson,
        collectedTotal,
        diffAmount: collectedTotal - total,
    };
}
