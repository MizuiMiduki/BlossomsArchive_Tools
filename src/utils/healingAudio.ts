export type HealingChannelId =
    | "rain"
    | "ocean"
    | "bonfire"
    | "wind"
    | "stream"
    | "brownNoise"
    | "pinkNoise"
    | "ambientPad"
    | "singingBowl"
    | "solfeggio"
    | "binaural";

export type HealingChannelCategory = "nature" | "noise" | "tone";

export interface HealingChannelDef {
    id: HealingChannelId;
    label: string;
    category: HealingChannelCategory;
    description: string;
    defaultVolume: number;
}

export const HEALING_CHANNELS: HealingChannelDef[] = [
    {
        id: "rain",
        label: "雨音",
        category: "nature",
        description: "柔らかい雨音と不規則に散る雨粒",
        defaultVolume: 0,
    },
    {
        id: "ocean",
        label: "波の音",
        category: "nature",
        description: "毎回間隔と強さが変わる寄せ波・引き波",
        defaultVolume: 0,
    },
    {
        id: "bonfire",
        label: "焚き火",
        category: "nature",
        description: "揺らぐ炎の低音と不定期なパチパチ音",
        defaultVolume: 0,
    },
    {
        id: "wind",
        label: "風の音",
        category: "nature",
        description: "ランダムウォークで強弱が移ろう森の風",
        defaultVolume: 0,
    },
    {
        id: "stream",
        label: "せせらぎ・水滴",
        category: "nature",
        description: "小川の流れとポツンと響く水滴",
        defaultVolume: 0,
    },
    {
        id: "brownNoise",
        label: "ブラウンノイズ",
        category: "noise",
        description: "深く落ち着いた低域中心の集中用ノイズ",
        defaultVolume: 0,
    },
    {
        id: "pinkNoise",
        label: "ピンクノイズ",
        category: "noise",
        description: "耳に優しいバランスの自然なノイズ",
        defaultVolume: 0,
    },
    {
        id: "ambientPad",
        label: "アンビエントパッド",
        category: "tone",
        description: "緩やかに呼吸するように揺らぐ和音ドローン",
        defaultVolume: 0,
    },
    {
        id: "singingBowl",
        label: "シンギングボウル",
        category: "tone",
        description: "ランダムな間合いで響く倍音余韻",
        defaultVolume: 0,
    },
    {
        id: "solfeggio",
        label: "ソルフェジオ周波数",
        category: "tone",
        description: "528Hzや432Hzなどの有機的な純音トーン",
        defaultVolume: 0,
    },
    {
        id: "binaural",
        label: "バイノーラルビート",
        category: "tone",
        description: "左右の周波数差で脳波を導く（ヘッドホン推奨）",
        defaultVolume: 0,
    },
];

export const SOLFEGGIO_FREQUENCIES = [
    { hz: 174, label: "174Hz (安定・安らぎ)" },
    { hz: 285, label: "285Hz (自然回帰)" },
    { hz: 396, label: "396Hz (解放)" },
    { hz: 417, label: "417Hz (変化・リセット)" },
    { hz: 432, label: "432Hz (自然調律)" },
    { hz: 528, label: "528Hz (調和・リラックス)" },
    { hz: 639, label: "639Hz (つながり)" },
    { hz: 741, label: "741Hz (クリア)" },
    { hz: 852, label: "852Hz (直感)" },
    { hz: 963, label: "963Hz (静寂・高次)" },
] as const;

export const BINAURAL_BANDS = [
    { id: "delta", hz: 2, label: "デルタ波 2Hz (深い睡眠)" },
    { id: "theta", hz: 6, label: "シータ波 6Hz (深い瞑想)" },
    { id: "alpha", hz: 10, label: "アルファ波 10Hz (リラックス)" },
    { id: "beta", hz: 16, label: "ベータ波 16Hz (集中・作業)" },
] as const;

export type BinauralBandId = (typeof BINAURAL_BANDS)[number]["id"];

export interface HealingPreset {
    id: string;
    label: string;
    description: string;
    volumes: Partial<Record<HealingChannelId, number>>;
    solfeggioHz?: number;
    binauralBand?: BinauralBandId;
}

export const HEALING_PRESETS: HealingPreset[] = [
    {
        id: "rainy-bonfire",
        label: "雨夜の焚き火",
        description: "雨音と焚き火のパチパチ音に包まれるリラックス空間",
        volumes: { rain: 58, bonfire: 46, wind: 18 },
    },
    {
        id: "deep-forest",
        label: "深い森のせせらぎ",
        description: "小川の流れと木々の風、時折鳴るシンギングボウル",
        volumes: { stream: 54, wind: 36, singingBowl: 32 },
    },
    {
        id: "quiet-ocean",
        label: "静かな夜の海辺",
        description: "不規則な波の音と柔らかなアンビエントの余韻",
        volumes: { ocean: 65, ambientPad: 26, pinkNoise: 12 },
    },
    {
        id: "deep-focus",
        label: "集中ブラウンノイズ",
        description: "雑音を遮るブラウンノイズ＋穏やかなアルファ波",
        volumes: { brownNoise: 55, rain: 22, binaural: 18 },
        binauralBand: "alpha",
    },
    {
        id: "sound-bath-528",
        label: "528Hz 音浴・瞑想",
        description: "528Hzとシンギングボウル、アンビエントの調和",
        volumes: { solfeggio: 28, singingBowl: 42, ambientPad: 34, stream: 20 },
        solfeggioHz: 528,
    },
];

export type BreathModeId = "off" | "478" | "box" | "calm";

export interface BreathModeDef {
    id: BreathModeId;
    label: string;
    inhaleSec: number;
    holdSec: number;
    exhaleSec: number;
    holdAfterSec: number;
}

export const BREATH_MODES: BreathModeDef[] = [
    { id: "off", label: "呼吸ガイド OFF", inhaleSec: 0, holdSec: 0, exhaleSec: 0, holdAfterSec: 0 },
    { id: "478", label: "4-7-8 呼吸法 (入眠)", inhaleSec: 4, holdSec: 7, exhaleSec: 8, holdAfterSec: 0 },
    { id: "box", label: "ボックス呼吸 (4-4-4-4)", inhaleSec: 4, holdSec: 4, exhaleSec: 4, holdAfterSec: 4 },
    { id: "calm", label: "ゆったり呼吸 (5-5)", inhaleSec: 5, holdSec: 0, exhaleSec: 5, holdAfterSec: 0 },
];

export function clampFinite(value: number, min: number, max: number, fallback: number): number {
    if (!Number.isFinite(value)) return fallback;
    return Math.min(max, Math.max(min, value));
}

function createChunkedSecureRandom(): () => number {
    const CHUNK_SIZE = 16384; // 64KB limit of crypto.getRandomValues
    const buf = new Uint32Array(CHUNK_SIZE);
    let idx = CHUNK_SIZE;
    const cryptoObj = typeof globalThis !== "undefined" ? globalThis.crypto : undefined;
    return () => {
        if (idx >= CHUNK_SIZE) {
            if (cryptoObj && typeof cryptoObj.getRandomValues === "function") {
                cryptoObj.getRandomValues(buf);
            } else {
                buf.fill(0x80000000);
            }
            idx = 0;
        }
        return buf[idx++] / 4294967296;
    };
}

export function secureRandom(): number {
    const cryptoObj = typeof globalThis !== "undefined" ? globalThis.crypto : undefined;
    if (cryptoObj && typeof cryptoObj.getRandomValues === "function") {
        const arr = new Uint32Array(1);
        cryptoObj.getRandomValues(arr);
        return arr[0] / 4294967296;
    }
    return 0.5;
}

/**
 * 指数分布（ポアソン過程）に基づく非周期的な次のイベントまでの待機時間（ms）を返す。
 * 一定の拍やループ感を感じさせないために使用する。
 */
export function nextPoissonDelayMs(
    meanMs: number,
    minMs: number,
    maxMs: number,
    rand: () => number = secureRandom
): number {
    const safeMean = Math.max(10, Number.isFinite(meanMs) ? meanMs : 1000);
    const safeMin = Math.max(0, Number.isFinite(minMs) ? minMs : 0);
    const safeMax = Math.max(safeMin, Number.isFinite(maxMs) ? maxMs : safeMean * 4);
    const u = clampFinite(rand(), 1e-6, 0.999999, 0.5);
    const expDelay = -Math.log(1 - u) * safeMean;
    return Math.round(clampFinite(safeMin + expDelay, safeMin, safeMax, safeMean));
}

/**
 * 現在の値から滑らかに揺らぐ次のターゲット値（ランダムウォーク）を返す。
 */
export function nextRandomWalkTarget(
    current: number,
    min: number,
    max: number,
    maxStep: number,
    rand: () => number = secureRandom
): number {
    const safeMin = Number.isFinite(min) ? min : 0;
    const safeMax = Number.isFinite(max) ? Math.max(safeMin, max) : safeMin + 1;
    const safeCurrent = clampFinite(current, safeMin, safeMax, (safeMin + safeMax) / 2);
    const safeStep = Math.max(0, Number.isFinite(maxStep) ? maxStep : 0.1);
    const delta = (clampFinite(rand(), 0, 1, 0.5) * 2 - 1) * safeStep;
    // 端に寄りすぎたら中央へ緩やかに引き戻す（平均回帰）
    const center = (safeMin + safeMax) / 2;
    const pull = (center - safeCurrent) * 0.15;
    return clampFinite(safeCurrent + delta + pull, safeMin, safeMax, center);
}

export function formatCountdown(totalSeconds: number): string {
    const safe = Math.max(0, Math.floor(Number.isFinite(totalSeconds) ? totalSeconds : 0));
    const mins = Math.floor(safe / 60);
    const secs = safe % 60;
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function createInitialVolumes(): Record<HealingChannelId, number> {
    return {
        rain: 0,
        ocean: 0,
        bonfire: 0,
        wind: 0,
        stream: 0,
        brownNoise: 0,
        pinkNoise: 0,
        ambientPad: 0,
        singingBowl: 0,
        solfeggio: 0,
        binaural: 0,
    };
}

const BOWL_PENTATONIC_HZ = [174, 220, 261.63, 293.66, 329.63, 392, 432, 528];
const BOWL_PARTIALS = [
    { ratio: 1.0, gain: 0.55, decay: 6.8 },
    { ratio: 2.756, gain: 0.28, decay: 4.5 },
    { ratio: 5.404, gain: 0.14, decay: 3.1 },
    { ratio: 8.933, gain: 0.06, decay: 2.0 },
];

export class HealingAudioEngine {
    private ctx: AudioContext | null = null;
    private masterGain: GainNode | null = null;
    private compressor: DynamicsCompressorNode | null = null;
    private pinkBuffer: AudioBuffer | null = null;
    private brownBuffer: AudioBuffer | null = null;

    private channelGains: Partial<Record<HealingChannelId, GainNode>> = {};
    private volumes: Record<HealingChannelId, number> = createInitialVolumes();
    private masterVolume = 0.7;
    private organicRandomness = 0.85;
    private solfeggioHz = 528;
    private binauralBeatHz = 10;
    private isRunning = false;

    private timers = new Set<number>();
    private activeNodes: AudioNode[] = [];
    private activeSources: AudioScheduledSourceNode[] = [];

    // Dynamic tone nodes
    private solfeggioOsc1: OscillatorNode | null = null;
    private solfeggioOsc2: OscillatorNode | null = null;
    private binauralLeftOsc: OscillatorNode | null = null;
    private binauralRightOsc: OscillatorNode | null = null;

    private ensureContext(): AudioContext | null {
        if (typeof window === "undefined") return null;
        const AudioCtx =
            window.AudioContext ||
            (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return null;

        if (!this.ctx) {
            this.ctx = new AudioCtx();
            this.compressor = this.ctx.createDynamicsCompressor();
            this.compressor.threshold.value = -14;
            this.compressor.knee.value = 18;
            this.compressor.ratio.value = 4;
            this.compressor.attack.value = 0.02;
            this.compressor.release.value = 0.25;

            this.masterGain = this.ctx.createGain();
            this.masterGain.gain.value = 0;

            this.masterGain.connect(this.compressor);
            this.compressor.connect(this.ctx.destination);

            this.pinkBuffer = this.createPinkNoiseBuffer(this.ctx, 13.7);
            this.brownBuffer = this.createBrownNoiseBuffer(this.ctx, 17.3);
        }
        return this.ctx;
    }

    private createPinkNoiseBuffer(ctx: AudioContext, durationSec: number): AudioBuffer {
        const length = Math.max(1024, Math.floor(ctx.sampleRate * durationSec));
        const buffer = ctx.createBuffer(2, length, ctx.sampleRate);
        const nextRand = createChunkedSecureRandom();
        for (let ch = 0; ch < 2; ch++) {
            const data = buffer.getChannelData(ch);
            let b0 = 0;
            let b1 = 0;
            let b2 = 0;
            let b3 = 0;
            let b4 = 0;
            let b5 = 0;
            let b6 = 0;
            for (let i = 0; i < length; i++) {
                const white = nextRand() * 2 - 1;
                b0 = 0.99886 * b0 + white * 0.0555179;
                b1 = 0.99332 * b1 + white * 0.0750759;
                b2 = 0.96900 * b2 + white * 0.1538520;
                b3 = 0.86650 * b3 + white * 0.3104856;
                b4 = 0.55000 * b4 + white * 0.5329522;
                b5 = -0.7616 * b5 - white * 0.0168980;
                const sample = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11;
                b6 = white * 0.115926;
                data[i] = clampFinite(sample, -0.95, 0.95, 0);
            }
        }
        return buffer;
    }

    private createBrownNoiseBuffer(ctx: AudioContext, durationSec: number): AudioBuffer {
        const length = Math.max(1024, Math.floor(ctx.sampleRate * durationSec));
        const buffer = ctx.createBuffer(2, length, ctx.sampleRate);
        const nextRand = createChunkedSecureRandom();
        for (let ch = 0; ch < 2; ch++) {
            const data = buffer.getChannelData(ch);
            let lastOut = 0;
            for (let i = 0; i < length; i++) {
                const white = nextRand() * 2 - 1;
                lastOut = (lastOut + 0.02 * white) / 1.02;
                data[i] = clampFinite(lastOut * 3.2, -0.95, 0.95, 0);
            }
        }
        return buffer;
    }

    private createLoopingNoise(ctx: AudioContext, buffer: AudioBuffer, playbackRate = 1): AudioBufferSourceNode {
        const src = ctx.createBufferSource();
        src.buffer = buffer;
        src.loop = true;
        src.playbackRate.value = playbackRate;
        const offset = secureRandom() * Math.max(0.1, buffer.duration - 0.1);
        src.start(0, offset);
        this.activeSources.push(src);
        return src;
    }

    private scheduleTimeout(fn: () => void, delayMs: number) {
        if (!this.isRunning) return;
        const id = window.setTimeout(() => {
            this.timers.delete(id);
            if (this.isRunning) {
                fn();
            }
        }, delayMs);
        this.timers.add(id);
    }

    private scheduleRandomWalkParam(
        param: AudioParam,
        initialValue: number,
        min: number,
        max: number,
        maxStep: number,
        minDelayMs: number,
        maxDelayMs: number
    ) {
        let current = clampFinite(initialValue, min, max, (min + max) / 2);
        const step = () => {
            if (!this.isRunning || !this.ctx) return;
            const amount = this.organicRandomness;
            const effectiveStep = maxStep * (0.2 + amount * 0.8);
            const next = nextRandomWalkTarget(current, min, max, effectiveStep);
            const delayMs = nextPoissonDelayMs((minDelayMs + maxDelayMs) / 2, minDelayMs, maxDelayMs);
            const durationSec = delayMs / 1000;
            const now = this.ctx.currentTime;
            param.cancelScheduledValues(now);
            param.setValueAtTime(current, now);
            param.linearRampToValueAtTime(next, now + durationSec);
            current = next;
            this.scheduleTimeout(step, delayMs);
        };
        this.scheduleTimeout(step, nextPoissonDelayMs(minDelayMs, minDelayMs * 0.5, maxDelayMs));
    }

    private buildGraph(ctx: AudioContext) {
        if (!this.masterGain || !this.pinkBuffer || !this.brownBuffer) return;

        for (const def of HEALING_CHANNELS) {
            const gain = ctx.createGain();
            gain.gain.value = (this.volumes[def.id] / 100) * 0.85;
            gain.connect(this.masterGain);
            this.channelGains[def.id] = gain;
            this.activeNodes.push(gain);
        }

        this.setupRain(ctx, this.channelGains.rain!);
        this.setupOcean(ctx, this.channelGains.ocean!);
        this.setupBonfire(ctx, this.channelGains.bonfire!);
        this.setupWind(ctx, this.channelGains.wind!);
        this.setupStream(ctx, this.channelGains.stream!);
        this.setupBrownNoise(ctx, this.channelGains.brownNoise!);
        this.setupPinkNoise(ctx, this.channelGains.pinkNoise!);
        this.setupAmbientPad(ctx, this.channelGains.ambientPad!);
        this.setupSingingBowl(ctx, this.channelGains.singingBowl!);
        this.setupSolfeggio(ctx, this.channelGains.solfeggio!);
        this.setupBinaural(ctx, this.channelGains.binaural!);
    }

    private setupRain(ctx: AudioContext, out: GainNode) {
        const src = this.createLoopingNoise(ctx, this.pinkBuffer!, 0.98);
        const hp = ctx.createBiquadFilter();
        hp.type = "highpass";
        hp.frequency.value = 240;

        const lp = ctx.createBiquadFilter();
        lp.type = "lowpass";
        lp.frequency.value = 2600;

        const modGain = ctx.createGain();
        modGain.gain.value = 0.65;

        src.connect(hp);
        hp.connect(lp);
        lp.connect(modGain);
        modGain.connect(out);
        this.activeNodes.push(hp, lp, modGain);

        this.scheduleRandomWalkParam(lp.frequency, 2600, 1700, 3800, 420, 1400, 4200);
        this.scheduleRandomWalkParam(modGain.gain, 0.65, 0.48, 0.82, 0.12, 1600, 4500);

        // 不規則な雨粒のポツポツ音
        const triggerDrop = () => {
            if (!this.isRunning || !this.ctx) return;
            if (this.volumes.rain > 0) {
                const now = this.ctx.currentTime;
                const dropSrc = this.ctx.createBufferSource();
                dropSrc.buffer = this.pinkBuffer!;
                const bp = this.ctx.createBiquadFilter();
                bp.type = "bandpass";
                bp.frequency.value = 1100 + secureRandom() * 2600;
                bp.Q.value = 2.5 + secureRandom() * 3.5;

                const env = this.ctx.createGain();
                const peak = 0.08 + secureRandom() * 0.16;
                env.gain.setValueAtTime(0.0001, now);
                env.gain.linearRampToValueAtTime(peak, now + 0.004);
                env.gain.exponentialRampToValueAtTime(0.0001, now + 0.045 + secureRandom() * 0.055);

                const pan = this.ctx.createStereoPanner();
                pan.pan.value = (secureRandom() * 2 - 1) * 0.85;

                dropSrc.connect(bp);
                bp.connect(env);
                env.connect(pan);
                pan.connect(out);

                const offset = secureRandom() * (this.pinkBuffer!.duration - 0.2);
                dropSrc.start(now, offset, 0.12);
            }
            const baseDelay = this.organicRandomness > 0.2 ? 155 : 190;
            this.scheduleTimeout(triggerDrop, nextPoissonDelayMs(baseDelay, 45, 520));
        };
        this.scheduleTimeout(triggerDrop, 220);
    }

    private setupOcean(ctx: AudioContext, out: GainNode) {
        const surfSrc = this.createLoopingNoise(ctx, this.brownBuffer!, 1.03);
        const surfFilter = ctx.createBiquadFilter();
        surfFilter.type = "lowpass";
        surfFilter.frequency.value = 420;

        const foamSrc = this.createLoopingNoise(ctx, this.pinkBuffer!, 0.93);
        const foamFilter = ctx.createBiquadFilter();
        foamFilter.type = "bandpass";
        foamFilter.frequency.value = 1100;
        foamFilter.Q.value = 0.7;

        const surfGain = ctx.createGain();
        surfGain.gain.value = 0.2;
        const foamGain = ctx.createGain();
        foamGain.gain.value = 0.04;

        surfSrc.connect(surfFilter);
        surfFilter.connect(surfGain);
        surfGain.connect(out);

        foamSrc.connect(foamFilter);
        foamFilter.connect(foamGain);
        foamGain.connect(out);
        this.activeNodes.push(surfFilter, foamFilter, surfGain, foamGain);

        // 毎回ランダムな間隔・強さ・砕け方で寄せ波・引き波を生成
        const scheduleWave = () => {
            if (!this.isRunning || !this.ctx) return;
            const now = this.ctx.currentTime;
            const amount = this.organicRandomness;
            const wavePeriod = (5.8 + secureRandom() * 5.2 * (0.4 + amount * 0.6));
            const swellPeak = 0.45 + secureRandom() * 0.48;
            const crestTime = wavePeriod * (0.34 + secureRandom() * 0.14);

            surfGain.gain.cancelScheduledValues(now);
            surfGain.gain.setValueAtTime(Math.max(0.12, surfGain.gain.value), now);
            surfGain.gain.linearRampToValueAtTime(swellPeak, now + crestTime);
            surfGain.gain.linearRampToValueAtTime(0.14 + secureRandom() * 0.1, now + wavePeriod);

            surfFilter.frequency.cancelScheduledValues(now);
            surfFilter.frequency.setValueAtTime(surfFilter.frequency.value, now);
            surfFilter.frequency.linearRampToValueAtTime(620 + secureRandom() * 480, now + crestTime);
            surfFilter.frequency.linearRampToValueAtTime(240 + secureRandom() * 100, now + wavePeriod);

            foamGain.gain.cancelScheduledValues(now);
            foamGain.gain.setValueAtTime(Math.max(0.015, foamGain.gain.value), now);
            foamGain.gain.linearRampToValueAtTime(0.02, now + crestTime * 0.72);
            foamGain.gain.linearRampToValueAtTime(0.24 * swellPeak, now + crestTime * 1.06);
            foamGain.gain.linearRampToValueAtTime(0.02, now + wavePeriod * 0.94);

            this.scheduleTimeout(scheduleWave, Math.round(wavePeriod * 1000));
        };
        scheduleWave();
    }

    private setupBonfire(ctx: AudioContext, out: GainNode) {
        // 背景の炎の低鳴りはごく暗く控えめにし、「ザー」という定常ノイズ感を抑える
        const rumbleSrc = this.createLoopingNoise(ctx, this.brownBuffer!, 0.94);
        const rumbleLp = ctx.createBiquadFilter();
        rumbleLp.type = "lowpass";
        rumbleLp.frequency.value = 170;

        const warmBp = ctx.createBiquadFilter();
        warmBp.type = "peaking";
        warmBp.frequency.value = 110;
        warmBp.gain.value = 3;

        const rumbleGain = ctx.createGain();
        rumbleGain.gain.value = 0.2;

        rumbleSrc.connect(rumbleLp);
        rumbleLp.connect(warmBp);
        warmBp.connect(rumbleGain);
        rumbleGain.connect(out);
        this.activeNodes.push(rumbleLp, warmBp, rumbleGain);

        this.scheduleRandomWalkParam(rumbleGain.gain, 0.2, 0.1, 0.3, 0.08, 900, 2600);
        this.scheduleRandomWalkParam(rumbleLp.frequency, 170, 110, 240, 45, 1200, 3200);

        const spawnCrackAt = (startAt: number, intensity: number) => {
            if (!this.ctx) return;
            const spark = this.ctx.createBufferSource();
            spark.buffer = this.pinkBuffer!;
            const bp = this.ctx.createBiquadFilter();
            bp.type = "bandpass";
            bp.frequency.value = 1800 + secureRandom() * 3800;
            bp.Q.value = 1.3 + secureRandom() * 1.4;

            const env = this.ctx.createGain();
            const peak = clampFinite((0.55 + secureRandom() * 0.5) * intensity, 0.1, 1.2, 0.7);
            const decay = 0.01 + secureRandom() * 0.022;
            env.gain.setValueAtTime(0.0001, startAt);
            env.gain.linearRampToValueAtTime(peak, startAt + 0.0005);
            env.gain.exponentialRampToValueAtTime(0.0001, startAt + decay);

            const pan = this.ctx.createStereoPanner();
            pan.pan.value = (secureRandom() * 2 - 1) * 0.75;

            spark.connect(bp);
            bp.connect(env);
            env.connect(pan);
            pan.connect(out);

            const offset = secureRandom() * Math.max(0.1, this.pinkBuffer!.duration - 0.1);
            spark.start(startAt, offset, decay + 0.02);
        };

        // 薪が爆ぜる「パチパチ・バチバチ」音（単発＋クラスター連発＋木質ポップ）
        const triggerCrackle = () => {
            if (!this.isRunning || !this.ctx) return;
            if (this.volumes.bonfire > 0) {
                const now = this.ctx.currentTime;
                const roll = secureRandom();

                if (roll < 0.18) {
                    // 太い薪が割れる「ボフッ / カコッ」という低中域ポップ
                    const osc = this.ctx.createOscillator();
                    osc.type = "triangle";
                    const startFreq = 160 + secureRandom() * 220;
                    osc.frequency.setValueAtTime(startFreq, now);
                    osc.frequency.exponentialRampToValueAtTime(62, now + 0.042);

                    const env = this.ctx.createGain();
                    env.gain.setValueAtTime(0.0001, now);
                    env.gain.linearRampToValueAtTime(0.45 + secureRandom() * 0.3, now + 0.0015);
                    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.052);

                    const pan = this.ctx.createStereoPanner();
                    pan.pan.value = (secureRandom() * 2 - 1) * 0.65;

                    osc.connect(env);
                    env.connect(pan);
                    pan.connect(out);
                    osc.start(now);
                    osc.stop(now + 0.06);
                    spawnCrackAt(now, 0.85);
                } else if (roll < 0.48) {
                    // 2〜4連発の「バチバチッ！」クラスター
                    const burstCount = 2 + Math.floor(secureRandom() * 3);
                    let t = now;
                    for (let i = 0; i < burstCount; i++) {
                        spawnCrackAt(t, i === 0 ? 1.0 : 0.65 + secureRandom() * 0.35);
                        t += 0.018 + secureRandom() * 0.048;
                    }
                } else {
                    // 単発の乾いた「パチッ」
                    spawnCrackAt(now, 0.9);
                }
            }
            this.scheduleTimeout(triggerCrackle, nextPoissonDelayMs(165, 35, 620));
        };
        this.scheduleTimeout(triggerCrackle, 80);

        // 細かい「チリチリ・ピチピチ」という高域マイクロスパーク
        const triggerMicroSpark = () => {
            if (!this.isRunning || !this.ctx) return;
            if (this.volumes.bonfire > 0) {
                const now = this.ctx.currentTime;
                const spark = this.ctx.createBufferSource();
                spark.buffer = this.pinkBuffer!;
                const hp = this.ctx.createBiquadFilter();
                hp.type = "bandpass";
                hp.frequency.value = 3600 + secureRandom() * 4200;
                hp.Q.value = 2.0 + secureRandom() * 2.5;

                const env = this.ctx.createGain();
                const peak = 0.24 + secureRandom() * 0.28;
                env.gain.setValueAtTime(0.0001, now);
                env.gain.linearRampToValueAtTime(peak, now + 0.0005);
                env.gain.exponentialRampToValueAtTime(0.0001, now + 0.009 + secureRandom() * 0.012);

                const pan = this.ctx.createStereoPanner();
                pan.pan.value = (secureRandom() * 2 - 1) * 0.8;

                spark.connect(hp);
                hp.connect(env);
                env.connect(pan);
                pan.connect(out);

                const offset = secureRandom() * Math.max(0.1, this.pinkBuffer!.duration - 0.1);
                spark.start(now, offset, 0.03);
            }
            this.scheduleTimeout(triggerMicroSpark, nextPoissonDelayMs(110, 22, 340));
        };
        this.scheduleTimeout(triggerMicroSpark, 120);
    }

    private setupWind(ctx: AudioContext, out: GainNode) {
        const src = this.createLoopingNoise(ctx, this.pinkBuffer!, 1.02);
        const bp = ctx.createBiquadFilter();
        bp.type = "bandpass";
        bp.frequency.value = 360;
        bp.Q.value = 2.6;

        const modGain = ctx.createGain();
        modGain.gain.value = 0.45;

        const pan = ctx.createStereoPanner();
        pan.pan.value = 0;

        src.connect(bp);
        bp.connect(modGain);
        modGain.connect(pan);
        pan.connect(out);
        this.activeNodes.push(bp, modGain, pan);

        this.scheduleRandomWalkParam(bp.frequency, 360, 170, 740, 180, 1800, 4800);
        this.scheduleRandomWalkParam(modGain.gain, 0.45, 0.15, 0.85, 0.28, 1800, 5000);
        this.scheduleRandomWalkParam(pan.pan, 0, -0.55, 0.55, 0.3, 2400, 5800);
    }

    private setupStream(ctx: AudioContext, out: GainNode) {
        const src = this.createLoopingNoise(ctx, this.pinkBuffer!, 1.05);
        const bp1 = ctx.createBiquadFilter();
        bp1.type = "bandpass";
        bp1.frequency.value = 540;
        bp1.Q.value = 1.6;

        const bp2 = ctx.createBiquadFilter();
        bp2.type = "bandpass";
        bp2.frequency.value = 1320;
        bp2.Q.value = 2.0;

        const g1 = ctx.createGain();
        g1.gain.value = 0.55;
        const g2 = ctx.createGain();
        g2.gain.value = 0.35;

        src.connect(bp1);
        bp1.connect(g1);
        g1.connect(out);

        src.connect(bp2);
        bp2.connect(g2);
        g2.connect(out);
        this.activeNodes.push(bp1, bp2, g1, g2);

        this.scheduleRandomWalkParam(bp1.frequency, 540, 380, 820, 140, 1000, 2800);
        this.scheduleRandomWalkParam(bp2.frequency, 1320, 920, 1950, 280, 900, 2600);

        // 水滴・泡音
        const triggerDroplet = () => {
            if (!this.isRunning || !this.ctx) return;
            if (this.volumes.stream > 0) {
                const now = this.ctx.currentTime;
                const osc = this.ctx.createOscillator();
                osc.type = "sine";
                const baseFreq = 580 + secureRandom() * 980;
                osc.frequency.setValueAtTime(baseFreq, now);
                osc.frequency.exponentialRampToValueAtTime(baseFreq * (1.35 + secureRandom() * 0.45), now + 0.065);

                const env = this.ctx.createGain();
                env.gain.setValueAtTime(0.0001, now);
                env.gain.linearRampToValueAtTime(0.045 + secureRandom() * 0.05, now + 0.006);
                env.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);

                const pan = this.ctx.createStereoPanner();
                pan.pan.value = (secureRandom() * 2 - 1) * 0.8;

                osc.connect(env);
                env.connect(pan);
                pan.connect(out);
                osc.start(now);
                osc.stop(now + 0.1);
            }
            this.scheduleTimeout(triggerDroplet, nextPoissonDelayMs(720, 140, 2600));
        };
        this.scheduleTimeout(triggerDroplet, 450);
    }

    private setupBrownNoise(ctx: AudioContext, out: GainNode) {
        const src = this.createLoopingNoise(ctx, this.brownBuffer!, 1.0);
        const lp = ctx.createBiquadFilter();
        lp.type = "lowpass";
        lp.frequency.value = 650;
        src.connect(lp);
        lp.connect(out);
        this.activeNodes.push(lp);
    }

    private setupPinkNoise(ctx: AudioContext, out: GainNode) {
        const src = this.createLoopingNoise(ctx, this.pinkBuffer!, 1.0);
        const lp = ctx.createBiquadFilter();
        lp.type = "lowpass";
        lp.frequency.value = 4200;
        src.connect(lp);
        lp.connect(out);
        this.activeNodes.push(lp);
    }

    private setupAmbientPad(ctx: AudioContext, out: GainNode) {
        // 温かく溶け合うオープン和音 (A2, E3, B3, C#4 相当 / 432Hz基準寄り)
        const freqs = [108, 162, 243, 272.16];
        const lp = ctx.createBiquadFilter();
        lp.type = "lowpass";
        lp.frequency.value = 680;
        lp.connect(out);
        this.activeNodes.push(lp);

        freqs.forEach((f, idx) => {
            const osc = ctx.createOscillator();
            osc.type = idx === 0 ? "triangle" : "sine";
            osc.frequency.value = f;
            osc.detune.value = (idx - 1.5) * 3.5;

            const vGain = ctx.createGain();
            vGain.gain.value = idx === 0 ? 0.16 : 0.11;

            const pan = ctx.createStereoPanner();
            pan.pan.value = (idx - 1.5) * 0.3;

            osc.connect(vGain);
            vGain.connect(pan);
            pan.connect(lp);
            osc.start();

            this.activeSources.push(osc);
            this.activeNodes.push(vGain, pan);
            this.scheduleRandomWalkParam(vGain.gain, vGain.gain.value, 0.04, 0.2, 0.06, 2200, 6200);
        });
    }

    private setupSingingBowl(ctx: AudioContext, out: GainNode) {
        const triggerAutoBowl = () => {
            if (!this.isRunning) return;
            if (this.volumes.singingBowl > 0) {
                this.strikeSingingBowlInternal(ctx, out);
            }
            this.scheduleTimeout(triggerAutoBowl, nextPoissonDelayMs(10500, 4500, 22000));
        };
        this.scheduleTimeout(triggerAutoBowl, 1800);
    }

    private strikeSingingBowlInternal(ctx: AudioContext, out: GainNode) {
        const now = ctx.currentTime;
        const baseFreq = BOWL_PENTATONIC_HZ[Math.floor(secureRandom() * BOWL_PENTATONIC_HZ.length)] || 432;
        const pan = ctx.createStereoPanner();
        pan.pan.value = (secureRandom() * 2 - 1) * 0.65;
        pan.connect(out);

        for (const partial of BOWL_PARTIALS) {
            const osc = ctx.createOscillator();
            osc.type = "sine";
            osc.frequency.value = baseFreq * partial.ratio + (secureRandom() - 0.5) * 1.4;

            const env = ctx.createGain();
            env.gain.setValueAtTime(0.0001, now);
            env.gain.linearRampToValueAtTime(partial.gain * 0.45, now + 0.035);
            env.gain.exponentialRampToValueAtTime(0.0001, now + partial.decay);

            osc.connect(env);
            env.connect(pan);
            osc.start(now);
            osc.stop(now + partial.decay + 0.1);
        }
    }

    private setupSolfeggio(ctx: AudioContext, out: GainNode) {
        const osc1 = ctx.createOscillator();
        osc1.type = "sine";
        osc1.frequency.value = this.solfeggioHz;

        const osc2 = ctx.createOscillator();
        osc2.type = "sine";
        osc2.frequency.value = this.solfeggioHz * 2;

        const subGain = ctx.createGain();
        subGain.gain.value = 0.08;

        const breathGain = ctx.createGain();
        breathGain.gain.value = 0.28;

        osc1.connect(breathGain);
        osc2.connect(subGain);
        subGain.connect(breathGain);
        breathGain.connect(out);

        osc1.start();
        osc2.start();
        this.solfeggioOsc1 = osc1;
        this.solfeggioOsc2 = osc2;
        this.activeSources.push(osc1, osc2);
        this.activeNodes.push(subGain, breathGain);

        this.scheduleRandomWalkParam(breathGain.gain, 0.28, 0.18, 0.36, 0.06, 2400, 5600);
    }

    private setupBinaural(ctx: AudioContext, out: GainNode) {
        const baseCarrier = 200;
        const leftOsc = ctx.createOscillator();
        leftOsc.type = "sine";
        leftOsc.frequency.value = baseCarrier;

        const rightOsc = ctx.createOscillator();
        rightOsc.type = "sine";
        rightOsc.frequency.value = baseCarrier + this.binauralBeatHz;

        const leftPan = ctx.createStereoPanner();
        leftPan.pan.value = -1;
        const rightPan = ctx.createStereoPanner();
        rightPan.pan.value = 1;

        const level = ctx.createGain();
        level.gain.value = 0.24;

        leftOsc.connect(leftPan);
        leftPan.connect(level);
        rightOsc.connect(rightPan);
        rightPan.connect(level);
        level.connect(out);

        leftOsc.start();
        rightOsc.start();
        this.binauralLeftOsc = leftOsc;
        this.binauralRightOsc = rightOsc;
        this.activeSources.push(leftOsc, rightOsc);
        this.activeNodes.push(leftPan, rightPan, level);
    }

    public async start(): Promise<void> {
        const ctx = this.ensureContext();
        if (!ctx || !this.masterGain) return;
        if (ctx.state === "suspended") {
            await ctx.resume();
        }
        if (!this.isRunning) {
            this.isRunning = true;
            this.buildGraph(ctx);
        }
        const now = ctx.currentTime;
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, now);
        this.masterGain.gain.linearRampToValueAtTime(this.masterVolume, now + 0.8);
    }

    public stop(immediate = false): void {
        if (!this.isRunning) return;
        this.isRunning = false;
        for (const id of this.timers) {
            window.clearTimeout(id);
        }
        this.timers.clear();

        if (this.ctx && this.masterGain) {
            const now = this.ctx.currentTime;
            this.masterGain.gain.cancelScheduledValues(now);
            this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, now);
            if (!immediate) {
                this.masterGain.gain.linearRampToValueAtTime(0, now + 0.35);
            } else {
                this.masterGain.gain.setValueAtTime(0, now);
            }
        }

        const sourcesToStop = [...this.activeSources];
        const nodesToDisconnect = [...this.activeNodes];
        this.activeSources = [];
        this.activeNodes = [];
        this.channelGains = {};
        this.solfeggioOsc1 = null;
        this.solfeggioOsc2 = null;
        this.binauralLeftOsc = null;
        this.binauralRightOsc = null;

        const cleanup = () => {
            for (const s of sourcesToStop) {
                try {
                    s.stop();
                } catch {
                    // ignore already stopped
                }
                try {
                    s.disconnect();
                } catch {
                    // ignore
                }
            }
            for (const n of nodesToDisconnect) {
                try {
                    n.disconnect();
                } catch {
                    // ignore
                }
            }
        };

        if (immediate) {
            cleanup();
        } else {
            window.setTimeout(cleanup, 400);
        }
    }

    public setMasterVolume(volumePercent: number): void {
        const clamped = clampFinite(volumePercent, 0, 100, 70);
        this.masterVolume = clamped / 100;
        if (this.ctx && this.masterGain && this.isRunning) {
            const now = this.ctx.currentTime;
            this.masterGain.gain.setTargetAtTime(this.masterVolume, now, 0.08);
        }
    }

    public setChannelVolume(id: HealingChannelId, volumePercent: number): void {
        const clamped = clampFinite(volumePercent, 0, 100, 0);
        this.volumes[id] = clamped;
        const gainNode = this.channelGains[id];
        if (this.ctx && gainNode && this.isRunning) {
            const now = this.ctx.currentTime;
            gainNode.gain.setTargetAtTime((clamped / 100) * 0.85, now, 0.12);
        }
    }

    public setOrganicRandomness(percent: number): void {
        this.organicRandomness = clampFinite(percent, 0, 100, 85) / 100;
    }

    public setSolfeggioHz(hz: number): void {
        const safe = clampFinite(hz, 100, 1200, 528);
        this.solfeggioHz = safe;
        if (this.ctx && this.solfeggioOsc1 && this.solfeggioOsc2) {
            const now = this.ctx.currentTime;
            this.solfeggioOsc1.frequency.setTargetAtTime(safe, now, 0.08);
            this.solfeggioOsc2.frequency.setTargetAtTime(safe * 2, now, 0.08);
        }
    }

    public setBinauralBeatHz(hz: number): void {
        const safe = clampFinite(hz, 0.5, 40, 10);
        this.binauralBeatHz = safe;
        if (this.ctx && this.binauralRightOsc) {
            const now = this.ctx.currentTime;
            this.binauralRightOsc.frequency.setTargetAtTime(200 + safe, now, 0.08);
        }
    }

    public strikeSingingBowlNow(): void {
        if (!this.isRunning || !this.ctx || !this.channelGains.singingBowl) return;
        this.strikeSingingBowlInternal(this.ctx, this.channelGains.singingBowl);
    }

    public applyFadeMultiplier(multiplier: number): void {
        const safe = clampFinite(multiplier, 0, 1, 1);
        if (this.ctx && this.masterGain && this.isRunning) {
            const now = this.ctx.currentTime;
            this.masterGain.gain.setTargetAtTime(this.masterVolume * safe, now, 0.15);
        }
    }

    public dispose(): void {
        this.stop(true);
        if (this.ctx) {
            try {
                void this.ctx.close();
            } catch {
                // ignore
            }
            this.ctx = null;
        }
    }
}
