export type SpeakerChannelMode = "left" | "right" | "center";

export interface SpeakerTestPreset {
    id: string;
    label: string;
    freqHz: number;
    pan: number;
    note: string;
}

export const SPEAKER_TEST_PRESETS: SpeakerTestPreset[] = [
    { id: "left", label: "左 (L) テスト", freqHz: 440, pan: -1, note: "左チャンネルのみ 440Hz" },
    { id: "right", label: "右 (R) テスト", freqHz: 440, pan: 1, note: "右チャンネルのみ 440Hz" },
    { id: "center", label: "両耳・中央 (L+R)", freqHz: 440, pan: 0, note: "左右均等 440Hz" },
    { id: "bass", label: "重低音 (60Hz)", freqHz: 60, pan: 0, note: "低域再生チェック" },
    { id: "mid", label: "中音域 (1000Hz)", freqHz: 1000, pan: 0, note: "基準トーン 1kHz" },
    { id: "treble", label: "高音域 (8000Hz)", freqHz: 8000, pan: 0, note: "高域再生チェック" },
];

export function clampTestFreq(freq: number): number {
    if (!Number.isFinite(freq)) return 440;
    return Math.max(20, Math.min(20000, Math.round(freq)));
}

export function clampTestVolume(vol: number): number {
    if (!Number.isFinite(vol)) return 0.25;
    return Math.max(0, Math.min(0.8, vol));
}

export function computeRmsAndPeak(samples: Float32Array): {
    rmsLinear: number;
    peakLinear: number;
    rmsDb: number;
    peakDb: number;
} {
    if (!samples || samples.length === 0) {
        return { rmsLinear: 0, peakLinear: 0, rmsDb: -60, peakDb: -60 };
    }
    let sumSq = 0;
    let peak = 0;
    for (let i = 0; i < samples.length; i++) {
        const s = Math.abs(samples[i] ?? 0);
        if (s > peak) peak = s;
        sumSq += s * s;
    }
    const rms = Math.sqrt(sumSq / samples.length);
    const toDb = (lin: number) =>
        lin <= 0.001 ? -60 : Math.max(-60, Math.min(0, 20 * Math.log10(lin)));

    return {
        rmsLinear: Math.min(1, rms),
        peakLinear: Math.min(1, peak),
        rmsDb: Math.round(toDb(rms) * 10) / 10,
        peakDb: Math.round(toDb(peak) * 10) / 10,
    };
}
