export type SleepCalcMode = "wake" | "bed";

export interface SleepCycleOption {
    cycles: number;
    totalSleepMinutes: number;
    sleepHoursText: string;
    timeMinutes: number;
    timeText: string;
    dayOffset: -1 | 0 | 1;
    dayOffsetLabel: string;
    recommended: boolean;
}

export const SLEEP_CYCLE_MINUTES = 90;

export function parseTimeHm(hm: string): number {
    const match = /^(\d{1,2}):(\d{2})$/.exec(hm.trim());
    if (!match) return 0;
    const h = Math.min(23, Math.max(0, Number(match[1])));
    const m = Math.min(59, Math.max(0, Number(match[2])));
    if (!Number.isFinite(h) || !Number.isFinite(m)) return 0;
    return h * 60 + m;
}

export function clampLatencyMinutes(val: number): number {
    if (!Number.isFinite(val)) return 0;
    return Math.min(120, Math.max(0, Math.round(val)));
}

export function formatMinutesAsHm(totalMinutes: number): {
    timeText: string;
    dayOffset: -1 | 0 | 1;
    dayOffsetLabel: string;
} {
    const dayOffset: -1 | 0 | 1 = totalMinutes < 0 ? -1 : totalMinutes >= 1440 ? 1 : 0;
    const normalized = ((totalMinutes % 1440) + 1440) % 1440;
    const h = Math.floor(normalized / 60);
    const m = normalized % 60;
    const timeText = `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
    const dayOffsetLabel = dayOffset === -1 ? "前日" : dayOffset === 1 ? "翌日" : "当日";
    return { timeText, dayOffset, dayOffsetLabel };
}

export function formatSleepDuration(totalMinutes: number): string {
    const h = Math.floor(totalMinutes / 60);
    const m = totalMinutes % 60;
    return m === 0 ? `${h}時間` : `${h}時間${m}分`;
}

export function calculateSleepCycles(
    mode: SleepCalcMode,
    targetHm: string,
    latencyMinutes: number,
): SleepCycleOption[] {
    const baseMinutes = parseTimeHm(targetHm);
    const latency = clampLatencyMinutes(latencyMinutes);
    const cycleCounts = mode === "wake" ? [6, 5, 4, 3] : [3, 4, 5, 6];

    return cycleCounts.map((cycles) => {
        const totalSleepMinutes = cycles * SLEEP_CYCLE_MINUTES;
        const rawTime =
            mode === "wake"
                ? baseMinutes - (totalSleepMinutes + latency)
                : baseMinutes + latency + totalSleepMinutes;
        const { timeText, dayOffset, dayOffsetLabel } = formatMinutesAsHm(rawTime);
        return {
            cycles,
            totalSleepMinutes,
            sleepHoursText: formatSleepDuration(totalSleepMinutes),
            timeMinutes: ((rawTime % 1440) + 1440) % 1440,
            timeText,
            dayOffset,
            dayOffsetLabel,
            recommended: cycles === 5 || cycles === 6,
        };
    });
}
