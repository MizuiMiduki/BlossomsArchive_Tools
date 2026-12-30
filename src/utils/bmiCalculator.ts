export type GenderForBmr = "male" | "female";

export interface BmiResult {
    bmi: number;
    category: string;
    standardWeightKg: number;
    beautyWeightKg: number;
    diffFromStandardKg: number;
    bmrKcal: number;
    tdeeLightKcal: number;
    tdeeModerateKcal: number;
}

export function clampHeightCm(val: number): number {
    if (!Number.isFinite(val)) return 170;
    return Math.min(250, Math.max(80, Math.round(val * 10) / 10));
}

export function clampWeightKg(val: number): number {
    if (!Number.isFinite(val)) return 62;
    return Math.min(300, Math.max(20, Math.round(val * 10) / 10));
}

export function clampAge(val: number): number {
    if (!Number.isFinite(val)) return 30;
    return Math.min(120, Math.max(10, Math.round(val)));
}

export function getBmiCategoryLabel(bmi: number): string {
    if (bmi < 18.5) return "低体重 (やせ型)";
    if (bmi < 25) return "普通体重 (標準)";
    if (bmi < 30) return "肥満 (1度)";
    if (bmi < 35) return "肥満 (2度)";
    if (bmi < 40) return "肥満 (3度)";
    return "肥満 (4度)";
}

export function calculateBmiAndBmr(
    heightCm: number,
    weightKg: number,
    age: number,
    gender: GenderForBmr,
): BmiResult {
    const h = clampHeightCm(heightCm);
    const w = clampWeightKg(weightKg);
    const a = clampAge(age);
    const hm = h / 100;

    const bmi = Math.round((w / (hm * hm)) * 10) / 10;
    const standardWeightKg = Math.round(hm * hm * 22 * 10) / 10;
    const beautyWeightKg = Math.round(hm * hm * 20 * 10) / 10;
    const diffFromStandardKg = Math.round((w - standardWeightKg) * 10) / 10;

    // Mifflin-St Jeor 式による基礎代謝量 (kcal)
    const rawBmr = 10 * w + 6.25 * h - 5 * a + (gender === "male" ? 5 : -161);
    const bmrKcal = Math.max(500, Math.round(rawBmr));

    return {
        bmi,
        category: getBmiCategoryLabel(bmi),
        standardWeightKg,
        beautyWeightKg,
        diffFromStandardKg,
        bmrKcal,
        tdeeLightKcal: Math.round(bmrKcal * 1.375),
        tdeeModerateKcal: Math.round(bmrKcal * 1.55),
    };
}
