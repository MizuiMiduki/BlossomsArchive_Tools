export type FileSizeUnit = "KB" | "MB" | "GB" | "TB";
export type SpeedUnit = "Kbps" | "Mbps" | "Gbps" | "MB/s";

export interface DownloadTimeResult {
    totalBytes: number;
    effectiveBitsPerSec: number;
    seconds: number;
    formattedDuration: string;
    effectiveMBps: number;
    effectiveMbps: number;
}

const SIZE_UNIT_BYTES: Record<FileSizeUnit, number> = {
    KB: 1024,
    MB: 1024 ** 2,
    GB: 1024 ** 3,
    TB: 1024 ** 4,
};

const SPEED_UNIT_BPS: Record<SpeedUnit, number> = {
    Kbps: 1_000,
    Mbps: 1_000_000,
    Gbps: 1_000_000_000,
    "MB/s": 1024 ** 2 * 8,
};

export function clampNonNegativeFinite(val: number, max = 1_000_000): number {
    if (!Number.isFinite(val) || val < 0) return 0;
    return Math.min(max, val);
}

export function clampEfficiency(val: number): number {
    if (!Number.isFinite(val)) return 100;
    return Math.min(100, Math.max(10, Math.round(val)));
}

export function formatDurationSeconds(totalSeconds: number): string {
    if (!Number.isFinite(totalSeconds) || totalSeconds <= 0) return "0秒";
    if (totalSeconds < 1) return `${totalSeconds.toFixed(2)}秒`;
    const rounded = Math.round(totalSeconds);
    const days = Math.floor(rounded / 86400);
    const hours = Math.floor((rounded % 86400) / 3600);
    const mins = Math.floor((rounded % 3600) / 60);
    const secs = rounded % 60;

    const parts: string[] = [];
    if (days > 0) parts.push(`${days}日`);
    if (hours > 0) parts.push(`${hours}時間`);
    if (mins > 0) parts.push(`${mins}分`);
    if (secs > 0 || parts.length === 0) parts.push(`${secs}秒`);
    return parts.join(" ");
}

export function calculateDownloadTime(
    size: number,
    sizeUnit: FileSizeUnit,
    speed: number,
    speedUnit: SpeedUnit,
    efficiencyPercent = 100,
): DownloadTimeResult {
    const safeSize = clampNonNegativeFinite(size, 1_000_000_000);
    const safeSpeed = clampNonNegativeFinite(speed, 1_000_000_000);
    const eff = clampEfficiency(efficiencyPercent) / 100;

    const totalBytes = safeSize * SIZE_UNIT_BYTES[sizeUnit];
    const totalBits = totalBytes * 8;
    const rawBps = safeSpeed * SPEED_UNIT_BPS[speedUnit];
    const effectiveBitsPerSec = rawBps * eff;

    const seconds = effectiveBitsPerSec > 0 ? totalBits / effectiveBitsPerSec : 0;
    return {
        totalBytes,
        effectiveBitsPerSec,
        seconds,
        formattedDuration: effectiveBitsPerSec > 0 ? formatDurationSeconds(seconds) : "—",
        effectiveMBps: effectiveBitsPerSec / (8 * 1024 ** 2),
        effectiveMbps: effectiveBitsPerSec / 1_000_000,
    };
}
