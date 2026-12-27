export interface FpsSampleStats {
    currentFps: number;
    avgFrameMs: number;
    minFrameMs: number;
    maxFrameMs: number;
    detectedHz: number;
    droppedFrames: number;
}

export const STANDARD_REFRESH_RATES: ReadonlyArray<number> = [
    30, 60, 75, 90, 100, 120, 144, 165, 180, 240, 360,
];

export const FPS_SPEED_PRESETS: ReadonlyArray<{ label: string; pxPerSec: number }> = [
    { label: "240 px/s", pxPerSec: 240 },
    { label: "480 px/s", pxPerSec: 480 },
    { label: "960 px/s", pxPerSec: 960 },
    { label: "1440 px/s", pxPerSec: 1440 },
];

export function snapToStandardHz(fps: number): number {
    if (!Number.isFinite(fps) || fps <= 0) return 60;
    let best = STANDARD_REFRESH_RATES[0];
    let bestDiff = Math.abs(fps - best);
    for (const rate of STANDARD_REFRESH_RATES) {
        const diff = Math.abs(fps - rate);
        if (diff < bestDiff) {
            best = rate;
            bestDiff = diff;
        }
    }
    return best;
}

export function computeFpsStats(
    deltasMs: ReadonlyArray<number>,
    previousDropped = 0,
): FpsSampleStats {
    const valid = deltasMs.filter((d) => Number.isFinite(d) && d > 0 && d < 2000);
    if (valid.length === 0) {
        return {
            currentFps: 0,
            avgFrameMs: 0,
            minFrameMs: 0,
            maxFrameMs: 0,
            detectedHz: 60,
            droppedFrames: Math.max(0, Math.floor(previousDropped)),
        };
    }

    let sum = 0;
    let min = valid[0];
    let max = valid[0];
    for (const d of valid) {
        sum += d;
        if (d < min) min = d;
        if (d > max) max = d;
    }

    const avgFrameMs = sum / valid.length;
    const currentFps = avgFrameMs > 0 ? 1000 / avgFrameMs : 0;
    // 外れ値スパイクの影響を受けないよう中央値からモニターHzを推定
    const sorted = [...valid].sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    const medianMs =
        sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
    const detectedHz = snapToStandardHz(medianMs > 0 ? 1000 / medianMs : currentFps);
    const expectedMs = 1000 / detectedHz;
    const lastDelta = valid[valid.length - 1];
    const dropped =
        Math.max(0, Math.floor(previousDropped)) + (lastDelta > expectedMs * 1.65 ? 1 : 0);

    return {
        currentFps: Math.round(currentFps * 10) / 10,
        avgFrameMs: Math.round(avgFrameMs * 100) / 100,
        minFrameMs: Math.round(min * 100) / 100,
        maxFrameMs: Math.round(max * 100) / 100,
        detectedHz,
        droppedFrames: dropped,
    };
}

export function clampSpeedPxPerSec(val: number): number {
    if (!Number.isFinite(val)) return 480;
    return Math.max(60, Math.min(2400, Math.round(val)));
}

export function clampLaneFps(val: number): number | null {
    if (!Number.isFinite(val)) return null;
    const rounded = Math.round(val);
    if (rounded < 1 || rounded > 360) return null;
    return rounded;
}

export function computeLanePositionPx(
    elapsedSec: number,
    speedPxPerSec: number,
    laneFps: number,
    trackWidthPx: number,
): number {
    if (
        !Number.isFinite(elapsedSec) ||
        !Number.isFinite(speedPxPerSec) ||
        !Number.isFinite(laneFps) ||
        !Number.isFinite(trackWidthPx) ||
        laneFps <= 0 ||
        trackWidthPx <= 0
    ) {
        return 0;
    }
    const quantizedSec = Math.floor(elapsedSec * laneFps) / laneFps;
    const raw = quantizedSec * speedPxPerSec;
    return ((raw % trackWidthPx) + trackWidthPx) % trackWidthPx;
}
