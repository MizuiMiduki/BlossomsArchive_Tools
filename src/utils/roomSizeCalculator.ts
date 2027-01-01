export type RoomAreaUnit = "tatami" | "sqm" | "tsubo";
export type TatamiStandard = "fudosan" | "edoma" | "chukyoma" | "kyoma" | "danchima";

export const TATAMI_SQM_MAP: Record<TatamiStandard, { label: string; sqm: number }> = {
    fudosan: { label: "不動産標準 (1.62㎡)", sqm: 1.62 },
    edoma: { label: "江戸間 (1.55㎡)", sqm: 1.5488 },
    chukyoma: { label: "中京間 (1.66㎡)", sqm: 1.6562 },
    kyoma: { label: "京間 (1.82㎡)", sqm: 1.8241 },
    danchima: { label: "団地間 (1.45㎡)", sqm: 1.445 },
};

const TSUBO_TO_SQM = 3.305785;

export interface RoomAreaResult {
    sqm: number;
    tatami: number;
    tsubo: number;
    freeSqm: number;
    freeTatami: number;
}

export function clampAreaValue(val: number): number {
    if (!Number.isFinite(val) || val < 0) return 0;
    return Math.min(100_000, val);
}

export function convertRoomArea(
    value: number,
    unit: RoomAreaUnit,
    standard: TatamiStandard = "fudosan",
    furnitureSqm = 0,
): RoomAreaResult {
    const safeVal = clampAreaValue(value);
    const tatamiUnitSqm = TATAMI_SQM_MAP[standard].sqm;

    let sqm = safeVal;
    if (unit === "tatami") sqm = safeVal * tatamiUnitSqm;
    else if (unit === "tsubo") sqm = safeVal * TSUBO_TO_SQM;

    const tatami = sqm / tatamiUnitSqm;
    const tsubo = sqm / TSUBO_TO_SQM;
    const used = clampAreaValue(furnitureSqm);
    const freeSqm = Math.max(0, sqm - used);
    const freeTatami = freeSqm / tatamiUnitSqm;

    return {
        sqm,
        tatami,
        tsubo,
        freeSqm,
        freeTatami,
    };
}
