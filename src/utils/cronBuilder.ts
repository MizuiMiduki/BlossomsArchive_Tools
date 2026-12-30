export interface CronPreset {
    label: string;
    expression: string;
}

export const CRON_PRESETS: ReadonlyArray<CronPreset> = [
    { label: "毎分", expression: "* * * * *" },
    { label: "5分ごと", expression: "*/5 * * * *" },
    { label: "毎時0分", expression: "0 * * * *" },
    { label: "毎日 0:00", expression: "0 0 * * *" },
    { label: "毎日 9:00", expression: "0 9 * * *" },
    { label: "平日 9:00", expression: "0 9 * * 1-5" },
    { label: "毎週月曜 9:00", expression: "0 9 * * 1" },
    { label: "毎月1日 0:00", expression: "0 0 1 * *" },
];

function matchCronField(field: string, value: number, min: number, max: number): boolean {
    const trimmed = field.trim();
    if (!trimmed || trimmed === "*") return true;

    const parts = trimmed.split(",");
    for (const part of parts) {
        const [rangePart, stepPart] = part.split("/");
        const step = stepPart ? Number(stepPart) : 1;
        if (!Number.isInteger(step) || step <= 0) return false;

        if (rangePart === "*") {
            if ((value - min) % step === 0) return true;
            continue;
        }
        if (rangePart.includes("-")) {
            const [sStr, eStr] = rangePart.split("-");
            const start = Number(sStr);
            const end = Number(eStr);
            if (!Number.isInteger(start) || !Number.isInteger(end) || start > end) return false;
            if (value >= Math.max(min, start) && value <= Math.min(max, end) && (value - start) % step === 0) {
                return true;
            }
            continue;
        }
        const exact = Number(rangePart);
        if (!Number.isInteger(exact)) return false;
        if (value === exact) return true;
    }
    return false;
}

export function isValidCronField(field: string, min: number, max: number): boolean {
    const trimmed = field.trim();
    if (!trimmed) return false;
    if (trimmed === "*") return true;
    for (const part of trimmed.split(",")) {
        const [rangePart, stepPart] = part.split("/");
        if (part.split("/").length > 2) return false;
        if (stepPart !== undefined) {
            const step = Number(stepPart);
            if (!Number.isInteger(step) || step <= 0 || step > max) return false;
        }
        if (rangePart === "*") continue;
        if (rangePart.includes("-")) {
            const segs = rangePart.split("-");
            if (segs.length !== 2) return false;
            const s = Number(segs[0]);
            const e = Number(segs[1]);
            if (!Number.isInteger(s) || !Number.isInteger(e) || s < min || e > max || s > e) return false;
            continue;
        }
        const n = Number(rangePart);
        if (!Number.isInteger(n) || n < min || n > max) return false;
    }
    return true;
}

export function parseCronParts(expr: string): [string, string, string, string, string] | null {
    const parts = expr.trim().split(/\s+/);
    if (parts.length !== 5) return null;
    const [m, h, dom, mon, dow] = parts;
    if (
        !isValidCronField(m, 0, 59) ||
        !isValidCronField(h, 0, 23) ||
        !isValidCronField(dom, 1, 31) ||
        !isValidCronField(mon, 1, 12) ||
        !isValidCronField(dow, 0, 7)
    ) {
        return null;
    }
    return [m, h, dom, mon, dow];
}

export function describeCronExpression(expr: string): string {
    const parts = parseCronParts(expr);
    if (!parts) return "無効な Cron 式です（半角スペース区切り5項目: 分 時 日 月 曜日）。";
    const [m, h, dom, mon, dow] = parts;

    const dowNames: Record<string, string> = {
        "0": "日曜",
        "1": "月曜",
        "2": "火曜",
        "3": "水曜",
        "4": "木曜",
        "5": "金曜",
        "6": "土曜",
        "7": "日曜",
        "1-5": "平日(月〜金)",
        "0,6": "週末(土日)",
    };

    const monDesc = mon === "*" ? "毎月" : `${mon}月`;
    const domDesc = dom === "*" ? "" : `${dom}日`;
    const dowDesc = dow === "*" ? "" : dowNames[dow] ?? `曜日(${dow})`;
    const hDesc = h === "*" ? "毎時" : h.startsWith("*/") ? `${h.slice(2)}時間ごと` : `${h}時`;
    const mDesc = m === "*" ? "毎分" : m.startsWith("*/") ? `${m.slice(2)}分ごと` : `${m}分`;

    return [monDesc, domDesc, dowDesc, hDesc, mDesc].filter(Boolean).join(" ") + " に実行";
}

export function computeNextCronRuns(
    expr: string,
    fromDate = new Date(),
    count = 5,
): Date[] {
    const parts = parseCronParts(expr);
    if (!parts) return [];
    const [m, h, dom, mon, dow] = parts;
    const normalizedDow = dow.replace(/\b7\b/g, "0");

    const results: Date[] = [];
    const cursor = new Date(fromDate.getTime());
    cursor.setSeconds(0, 0);
    cursor.setMinutes(cursor.getMinutes() + 1);

    // 最大 60日分（86,400分）まで走査して安全に次回実行時刻を算出
    for (let i = 0; i < 86400 && results.length < count; i++) {
        const min = cursor.getMinutes();
        const hour = cursor.getHours();
        const day = cursor.getDate();
        const month = cursor.getMonth() + 1;
        const weekday = cursor.getDay();

        if (
            matchCronField(m, min, 0, 59) &&
            matchCronField(h, hour, 0, 23) &&
            matchCronField(dom, day, 1, 31) &&
            matchCronField(mon, month, 1, 12) &&
            matchCronField(normalizedDow, weekday, 0, 6)
        ) {
            results.push(new Date(cursor.getTime()));
        }
        cursor.setMinutes(cursor.getMinutes() + 1);
    }
    return results;
}
