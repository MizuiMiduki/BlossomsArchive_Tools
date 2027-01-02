export type ScheduleStyleId = "business" | "casual" | "stream";

export interface ScheduleSlotItem {
    dateStr: string; // YYYY-MM-DD
    timeText: string;
}

const WEEKDAYS_JA = ["日", "月", "火", "水", "木", "金", "土"] as const;

export const TIME_RANGE_PRESETS = [
    "10:00〜12:00",
    "13:00〜15:00",
    "15:00〜17:00",
    "19:00〜21:00",
    "21:00〜23:00",
    "終日調整可能",
];

export function formatJapaneseDateLabel(dateStr: string): string {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
    if (!match) return dateStr;
    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    const d = new Date(year, month - 1, day);
    if (Number.isNaN(d.getTime())) return dateStr;
    const weekday = WEEKDAYS_JA[d.getDay()];
    return `${month}月${day}日(${weekday})`;
}

export function getUpcomingDateOptions(days = 14, baseDate = new Date()): Array<{ dateStr: string; label: string }> {
    const safeDays = Number.isFinite(days) ? Math.max(1, Math.min(31, Math.floor(days))) : 14;
    const list: Array<{ dateStr: string; label: string }> = [];
    for (let i = 0; i < safeDays; i++) {
        const d = new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate() + i);
        const yyyy = d.getFullYear();
        const mm = String(d.getMonth() + 1).padStart(2, "0");
        const dd = String(d.getDate()).padStart(2, "0");
        const dateStr = `${yyyy}-${mm}-${dd}`;
        list.push({
            dateStr,
            label: `${d.getMonth() + 1}/${d.getDate()}(${WEEKDAYS_JA[d.getDay()]})`,
        });
    }
    return list;
}

export function buildScheduleMessage(
    slots: ReadonlyArray<ScheduleSlotItem>,
    style: ScheduleStyleId,
    durationNote = "",
): string {
    if (slots.length === 0) {
        return "候補日を1つ以上選択してください。";
    }
    const sorted = [...slots].sort((a, b) => a.dateStr.localeCompare(b.dateStr));
    const lines = sorted.map((s) => `・${formatJapaneseDateLabel(s.dateStr)} ${s.timeText}`.trim());
    const noteLine = durationNote.trim() ? `\n（所要時間目安: ${durationNote.trim()}）` : "";

    if (style === "business") {
        return `お世話になっております。\n下記の日程にてご都合のよい日時はございますでしょうか。${noteLine}\n\n${lines.join("\n")}\n\nご確認のほどよろしくお願いいたします。`;
    }
    if (style === "stream") {
        return `コラボ・配信の日程候補です！ご都合あう日があれば教えてください${noteLine}\n\n${lines.join("\n")}`;
    }
    return `次の候補日で空いている日ありますか？${noteLine}\n\n${lines.join("\n")}\n\nよろしくお願いします！`;
}
