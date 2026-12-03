export type EraId = "reiwa" | "heisei" | "showa" | "taisho" | "meiji";

export interface EraDefinition {
    id: EraId;
    name: string;
    startYear: number;
    startMonth: number;
    startDay: number;
    maxYear: number;
}

export const JAPANESE_ERAS: EraDefinition[] = [
    { id: "reiwa", name: "令和", startYear: 2019, startMonth: 5, startDay: 1, maxYear: 50 },
    { id: "heisei", name: "平成", startYear: 1989, startMonth: 1, startDay: 8, maxYear: 31 },
    { id: "showa", name: "昭和", startYear: 1926, startMonth: 12, startDay: 25, maxYear: 64 },
    { id: "taisho", name: "大正", startYear: 1912, startMonth: 7, startDay: 30, maxYear: 15 },
    { id: "meiji", name: "明治", startYear: 1868, startMonth: 1, startDay: 25, maxYear: 45 },
];

export const ZODIAC_ANIMALS = [
    "子（ね）",
    "丑（うし）",
    "寅（とら）",
    "卯（うさぎ）",
    "辰（たつ）",
    "巳（へび）",
    "午（うま）",
    "未（ひつじ）",
    "申（さる）",
    "酉（とり）",
    "戌（いぬ）",
    "亥（いのしし）",
];

export interface SchoolMilestone {
    label: string;
    year: number;
    wareki: string;
    month: number;
}

export interface AgeEraSummary {
    birthYear: number;
    birthMonth: number;
    birthDay: number;
    warekiBirth: string;
    zodiac: string;
    age: number;
    kazoeAge: number;
    isHayaumare: boolean;
    schoolCohortBaseYear: number;
    milestones: SchoolMilestone[];
    daysSinceBirth: number;
}

export interface EraTableRow {
    year: number;
    wareki: string;
    eraId: EraId | "before";
    zodiac: string;
    ageAfterBirthday: number;
    ageBeforeBirthday: number;
    univGradYear: number;
    highGradYear: number;
}

export function getZodiacForYear(year: number): string {
    if (!Number.isFinite(year)) return ZODIAC_ANIMALS[0];
    const idx = (((Math.floor(year) - 4) % 12) + 12) % 12;
    return ZODIAC_ANIMALS[idx];
}

export function formatWarekiFromDate(year: number, month = 6, day = 1): {
    eraId: EraId | "before";
    eraName: string;
    eraYear: number;
    label: string;
} {
    const y = Math.floor(year);
    const m = Math.max(1, Math.min(12, Math.floor(month)));
    const d = Math.max(1, Math.min(31, Math.floor(day)));
    const ymd = y * 10000 + m * 100 + d;

    for (const era of JAPANESE_ERAS) {
        const startYmd = era.startYear * 10000 + era.startMonth * 100 + era.startDay;
        if (ymd >= startYmd) {
            const eraYear = y - era.startYear + 1;
            const yearStr = eraYear === 1 ? "元年" : `${eraYear}年`;
            return {
                eraId: era.id,
                eraName: era.name,
                eraYear,
                label: `${era.name}${yearStr}`,
            };
        }
    }

    return {
        eraId: "before",
        eraName: "明治以前",
        eraYear: y,
        label: `西暦${y}年`,
    };
}

export function convertWarekiToSeireki(eraId: EraId, eraYear: number): number {
    const def = JAPANESE_ERAS.find((e) => e.id === eraId);
    if (!def) return 2000;
    const safeYear = Number.isFinite(eraYear) ? Math.max(1, Math.min(99, Math.floor(eraYear))) : 1;
    return def.startYear + safeYear - 1;
}

/**
 * 日本の学校教育法に基づく学年基準年を返す（4月2日〜翌年4月1日生まれが同学年）
 */
export function getSchoolCohortStartYear(
    birthYear: number,
    birthMonth: number,
    birthDay: number,
): { cohortBaseYear: number; isHayaumare: boolean } {
    const isHayaumare =
        birthMonth < 4 || (birthMonth === 4 && birthDay === 1);
    return {
        cohortBaseYear: isHayaumare ? birthYear - 1 : birthYear,
        isHayaumare,
    };
}

export function calculateAgeAndSchoolYears(
    birthYear: number,
    birthMonth: number,
    birthDay: number,
    refYear: number,
    refMonth: number,
    refDay: number,
): AgeEraSummary {
    const by = Math.max(1868, Math.min(2100, Math.floor(birthYear)));
    const bm = Math.max(1, Math.min(12, Math.floor(birthMonth)));
    const bd = Math.max(1, Math.min(31, Math.floor(birthDay)));

    const ry = Math.max(1868, Math.min(2100, Math.floor(refYear)));
    const rm = Math.max(1, Math.min(12, Math.floor(refMonth)));
    const rd = Math.max(1, Math.min(31, Math.floor(refDay)));

    let age = ry - by;
    if (rm < bm || (rm === bm && rd < bd)) {
        age -= 1;
    }
    age = Math.max(0, age);
    const kazoeAge = Math.max(1, ry - by + 1);

    const birthUtc = Date.UTC(by, bm - 1, bd);
    const refUtc = Date.UTC(ry, rm - 1, rd);
    const daysSinceBirth = Math.max(0, Math.floor((refUtc - birthUtc) / 86_400_000));

    const { cohortBaseYear, isHayaumare } = getSchoolCohortStartYear(by, bm, bd);

    const makeMilestone = (label: string, year: number, month: number): SchoolMilestone => ({
        label,
        year,
        wareki: formatWarekiFromDate(year, month, 1).label,
        month,
    });

    const milestones: SchoolMilestone[] = [
        makeMilestone("小学校 入学", cohortBaseYear + 7, 4),
        makeMilestone("小学校 卒業", cohortBaseYear + 13, 3),
        makeMilestone("中学校 入学", cohortBaseYear + 13, 4),
        makeMilestone("中学校 卒業", cohortBaseYear + 16, 3),
        makeMilestone("高校 入学", cohortBaseYear + 16, 4),
        makeMilestone("高校 卒業", cohortBaseYear + 19, 3),
        makeMilestone("大学（4年制）入学", cohortBaseYear + 19, 4),
        makeMilestone("大学（4年制）卒業", cohortBaseYear + 23, 3),
    ];

    return {
        birthYear: by,
        birthMonth: bm,
        birthDay: bd,
        warekiBirth: formatWarekiFromDate(by, bm, bd).label,
        zodiac: getZodiacForYear(by),
        age,
        kazoeAge,
        isHayaumare,
        schoolCohortBaseYear: cohortBaseYear,
        milestones,
        daysSinceBirth,
    };
}

export function buildAgeEraReferenceTable(
    currentYear: number,
    minYear = 1926,
): EraTableRow[] {
    const safeCurrent = Math.max(minYear, Math.min(2100, Math.floor(currentYear)));
    const rows: EraTableRow[] = [];

    for (let y = safeCurrent; y >= minYear; y--) {
        const w = formatWarekiFromDate(y, 12, 31);
        const ageAfter = Math.max(0, safeCurrent - y);
        rows.push({
            year: y,
            wareki: w.label,
            eraId: w.eraId,
            zodiac: getZodiacForYear(y),
            ageAfterBirthday: ageAfter,
            ageBeforeBirthday: Math.max(0, ageAfter - 1),
            highGradYear: y + 19,
            univGradYear: y + 23,
        });
    }

    return rows;
}
