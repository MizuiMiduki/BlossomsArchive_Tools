export type JapaneseEra = "reiwa" | "heisei" | "showa" | "taisho" | "meiji";

export interface EraDefinition {
    id: JapaneseEra;
    label: string;
    shortLabel: string;
    startYear: number;
    endYear: number;
}

export const JAPANESE_ERAS: EraDefinition[] = [
    { id: "reiwa", label: "令和", shortLabel: "R", startYear: 2019, endYear: 2100 },
    { id: "heisei", label: "平成", shortLabel: "H", startYear: 1989, endYear: 2019 },
    { id: "showa", label: "昭和", shortLabel: "S", startYear: 1926, endYear: 1989 },
    { id: "taisho", label: "大正", shortLabel: "T", startYear: 1912, endYear: 1926 },
    { id: "meiji", label: "明治", shortLabel: "M", startYear: 1868, endYear: 1912 },
];

const ETO_LIST = ["子", "丑", "寅", "卯", "辰", "巳", "午", "未", "申", "酉", "戌", "亥"] as const;

export interface EducationMilestone {
    label: string;
    year: number;
    wareki: string;
}

export function clampYear(val: number): number {
    if (!Number.isFinite(val)) return 2000;
    return Math.max(1868, Math.min(2100, Math.floor(val)));
}

export function getEto(year: number): string {
    const safeYear = clampYear(year);
    // 2020年が子年
    const idx = ((safeYear - 2020) % 12 + 12) % 12;
    return ETO_LIST[idx];
}

export function formatSeirekiToWareki(year: number): string {
    const y = clampYear(year);
    for (const era of JAPANESE_ERAS) {
        if (y >= era.startYear) {
            const eraYear = y - era.startYear + 1;
            return `${era.label}${eraYear === 1 ? "元" : eraYear}年`;
        }
    }
    return `西暦${y}年`;
}

export function convertWarekiToSeireki(eraId: JapaneseEra, eraYear: number): number {
    const era = JAPANESE_ERAS.find((e) => e.id === eraId) ?? JAPANESE_ERAS[0];
    const safeEraYear = Number.isFinite(eraYear) ? Math.max(1, Math.min(100, Math.floor(eraYear))) : 1;
    return clampYear(era.startYear + safeEraYear - 1);
}

export function calculateEducationTimeline(
    birthYear: number,
    isEarlyBorn: boolean,
): EducationMilestone[] {
    const base = clampYear(birthYear) + (isEarlyBorn ? 0 : 1);
    const milestones = [
        { label: "小学校 入学", year: base + 6 },
        { label: "小学校 卒業", year: base + 12 },
        { label: "中学校 入学", year: base + 12 },
        { label: "中学校 卒業", year: base + 15 },
        { label: "高校 入学", year: base + 15 },
        { label: "高校 卒業", year: base + 18 },
        { label: "大学(4年) 入学", year: base + 18 },
        { label: "大学(4年) 卒業", year: base + 22 },
    ];
    return milestones.map((m) => ({
        label: m.label,
        year: m.year,
        wareki: formatSeirekiToWareki(m.year),
    }));
}
