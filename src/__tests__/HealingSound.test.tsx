import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, fireEvent } from "@solidjs/testing-library";
import HealingSound from "../pages/HealingSound";
import {
    BINAURAL_BANDS,
    HEALING_CHANNELS,
    HEALING_PRESETS,
    SOLFEGGIO_FREQUENCIES,
    clampFinite,
    formatCountdown,
    nextPoissonDelayMs,
    nextRandomWalkTarget,
} from "../utils/healingAudio";

function createMockAudioContext() {
    const makeParam = (initial = 0) => ({
        value: initial,
        setValueAtTime: vi.fn(),
        linearRampToValueAtTime: vi.fn(),
        exponentialRampToValueAtTime: vi.fn(),
        cancelScheduledValues: vi.fn(),
        setTargetAtTime: vi.fn(),
    });
    const makeNode = () => ({
        connect: vi.fn(),
        disconnect: vi.fn(),
    });
    return vi.fn().mockImplementation(function MockAudioContext() {
        return {
            sampleRate: 44100,
            currentTime: 0,
            state: "running",
            destination: makeNode(),
            resume: vi.fn().mockResolvedValue(undefined),
            close: vi.fn().mockResolvedValue(undefined),
            createGain: vi.fn(() => ({ ...makeNode(), gain: makeParam(0) })),
            createDynamicsCompressor: vi.fn(() => ({
                ...makeNode(),
                threshold: makeParam(-14),
                knee: makeParam(18),
                ratio: makeParam(4),
                attack: makeParam(0.02),
                release: makeParam(0.25),
            })),
            createBiquadFilter: vi.fn(() => ({
                ...makeNode(),
                type: "lowpass",
                frequency: makeParam(1000),
                Q: makeParam(1),
                gain: makeParam(0),
            })),
            createStereoPanner: vi.fn(() => ({
                ...makeNode(),
                pan: makeParam(0),
            })),
            createOscillator: vi.fn(() => ({
                ...makeNode(),
                type: "sine",
                frequency: makeParam(440),
                detune: makeParam(0),
                start: vi.fn(),
                stop: vi.fn(),
            })),
            createBuffer: vi.fn((channels: number, length: number) => ({
                numberOfChannels: channels,
                length,
                duration: length / 44100,
                getChannelData: vi.fn(() => new Float32Array(length)),
            })),
            createBufferSource: vi.fn(() => ({
                ...makeNode(),
                buffer: null,
                loop: false,
                playbackRate: makeParam(1),
                start: vi.fn(),
                stop: vi.fn(),
            })),
        };
    });
}

describe("healingAudio utils", () => {
    it("数値クランプ・カウントダウン整形が境界値やNaNに対しても安全に動作すること", () => {
        expect(clampFinite(Number.NaN, 0, 100, 50)).toBe(50);
        expect(clampFinite(Number.POSITIVE_INFINITY, 0, 100, 50)).toBe(50);
        expect(clampFinite(-10, 0, 100, 50)).toBe(0);
        expect(clampFinite(150, 0, 100, 50)).toBe(100);

        expect(formatCountdown(0)).toBe("00:00");
        expect(formatCountdown(905)).toBe("15:05");
        expect(formatCountdown(Number.NaN)).toBe("00:00");
    });

    it("ポアソン遅延とランダムウォークが指定範囲内に収まり、乱数に応じて非周期値を返すこと", () => {
        const d1 = nextPoissonDelayMs(1000, 100, 3000, () => 0.1);
        const d2 = nextPoissonDelayMs(1000, 100, 3000, () => 0.85);
        expect(d1).toBeGreaterThanOrEqual(100);
        expect(d1).toBeLessThanOrEqual(3000);
        expect(d2).toBeGreaterThan(d1);

        const wLow = nextRandomWalkTarget(50, 10, 90, 20, () => 0.05);
        const wHigh = nextRandomWalkTarget(50, 10, 90, 20, () => 0.95);
        expect(wLow).toBeGreaterThanOrEqual(10);
        expect(wHigh).toBeLessThanOrEqual(90);
        expect(wHigh).toBeGreaterThan(wLow);
    });

    it("全11チャンネルとプリセットが妥当な範囲で定義されていること", () => {
        expect(HEALING_CHANNELS.length).toBe(11);
        expect(HEALING_PRESETS.length).toBeGreaterThanOrEqual(5);
        for (const freq of SOLFEGGIO_FREQUENCIES) {
            expect(freq.label).not.toMatch(/[()（）]/);
        }
        for (const band of BINAURAL_BANDS) {
            expect(band.label).not.toMatch(/[()（）]/);
        }
    });
});

describe("HealingSound page", () => {
    beforeEach(() => {
        vi.restoreAllMocks();
        (window as unknown as { AudioContext: unknown }).AudioContext = createMockAudioContext();
    });

    it("初期描画・再生/停止・プリセット適用・スライダー調整・タイマー・呼吸ガイドが動作すること", async () => {
        render(() => <HealingSound />);

        expect(
            screen.getByRole("heading", { level: 1, name: "ヒーリングサウンド生成・自然音ミキサー" })
        ).toBeInTheDocument();
        expect(screen.queryByRole("heading", { name: "機械的なループを感じさせない音づくり" })).not.toBeInTheDocument();

        // 再生開始・停止
        const playBtn = screen.getByRole("button", { name: "再生を開始" });
        fireEvent.click(playBtn);
        expect(await screen.findByRole("button", { name: "停止する" })).toBeInTheDocument();

        // プリセット「528Hz 音浴・瞑想」の適用
        fireEvent.click(screen.getByRole("button", { name: "528Hz 音浴・瞑想" }));
        const solfeggioSlider = screen.getByLabelText("ソルフェジオ周波数") as HTMLInputElement;
        expect(solfeggioSlider.value).toBe("28");

        // 雨音スライダー変更・シンギングボウル単発鳴動
        const rainSlider = screen.getByLabelText("雨音") as HTMLInputElement;
        fireEvent.input(rainSlider, { target: { value: "72" } });
        expect(rainSlider.value).toBe("72");

        fireEvent.click(screen.getByRole("button", { name: "今すぐ一打鳴らす" }));
        expect(screen.getByRole("status")).toHaveTextContent("シンギングボウルを鳴らしました");

        // 周波数・バイノーラル帯域・タイマー・呼吸ガイドの操作
        fireEvent.change(screen.getByLabelText("周波数選択"), { target: { value: "432" } });
        fireEvent.change(screen.getByLabelText("脳波ターゲット帯域"), { target: { value: "theta" } });

        fireEvent.change(screen.getByLabelText("スリープタイマー"), { target: { value: "15" } });
        expect(screen.getByText("残り 15:00")).toBeInTheDocument();

        fireEvent.change(screen.getByLabelText("パターン"), { target: { value: "478" } });
        expect(screen.getByText("ゆっくり吸う")).toBeInTheDocument();

        // すべてリセット
        fireEvent.click(screen.getByRole("button", { name: "すべてリセット" }));
        expect((screen.getByLabelText("雨音") as HTMLInputElement).value).toBe("0");
    });

    it("焚き火再生時に背景ノイズだけでなくパチパチ・チリチリ音が動的にスケジュールされること", async () => {
        vi.useFakeTimers();
        const mockCtxFactory = createMockAudioContext();
        (window as unknown as { AudioContext: unknown }).AudioContext = mockCtxFactory;

        render(() => <HealingSound />);

        fireEvent.click(screen.getByRole("button", { name: "すべてリセット" }));
        fireEvent.input(screen.getByLabelText("焚き火"), { target: { value: "80" } });
        fireEvent.click(screen.getByRole("button", { name: "再生を開始" }));

        await Promise.resolve();
        const ctxInstance = mockCtxFactory.mock.results[0]?.value;
        const initialSources = ctxInstance.createBufferSource.mock.calls.length;

        vi.advanceTimersByTime(500);
        expect(ctxInstance.createBufferSource.mock.calls.length).toBeGreaterThan(initialSources);

        vi.useRealTimers();
    });
});
