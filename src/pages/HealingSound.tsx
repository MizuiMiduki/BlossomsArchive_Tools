import { For, Show, createEffect, createMemo, createSignal, onSettled } from "solid-js";
import AdSense from "../components/AdSense";
import BudouX from "../components/BudouX";
import { usePageI18n } from "../i18n/index";
import { playPageEntrance } from "../utils/animations";
import {
    BINAURAL_BANDS,
    BREATH_MODES,
    HEALING_CHANNELS,
    HEALING_PRESETS,
    HealingAudioEngine,
    SOLFEGGIO_FREQUENCIES,
    clampFinite,
    createInitialVolumes,
    formatCountdown,
    type BinauralBandId,
    type BreathModeId,
    type HealingChannelCategory,
    type HealingChannelId,
    type HealingPreset,
} from "../utils/healingAudio";

const TIMER_OPTIONS = [
    { label: "タイマーOFF", minutes: 0 },
    { label: "15分", minutes: 15 },
    { label: "30分", minutes: 30 },
    { label: "45分", minutes: 45 },
    { label: "60分", minutes: 60 },
] as const;

const CATEGORY_SECTIONS: { id: HealingChannelCategory; title: string; subtitle: string }[] = [
    {
        id: "nature",
        title: "自然音・環境音",
        subtitle: "長尺非周期ノイズとポアソン間隔イベントで、同じパターンを繰り返さない自然な揺らぎを生成",
    },
    {
        id: "noise",
        title: "ノイズ（集中・マスキング）",
        subtitle: "周囲の雑音を和らげ、作業や入眠をサポートする連続ノイズ",
    },
    {
        id: "tone",
        title: "ヒーリング・瞑想トーン",
        subtitle: "倍音豊かなシンギングボウルやソルフェジオ周波数、バイノーラルビート",
    },
];

export default function HealingSound() {
    const { title, description } = usePageI18n("/healing-sound", {
        defaultTitle: "ヒーリングサウンド生成・自然音ミキサー",
        defaultDescription:
            "雨音・波・焚き火・風・せせらぎ等の自然音や528Hz・シンギングボウル・バイノーラルビートをWeb Audio APIで非周期生成し、自由にブレンドできる無料ヒーリング音ツールです。",
    });

    let containerRef: HTMLDivElement | undefined;
    const engine = new HealingAudioEngine();

    // 初期状態として「雨夜の焚き火」相当の心地よいバランスをセット
    const initialVolumes = createInitialVolumes();
    initialVolumes.rain = 58;
    initialVolumes.bonfire = 46;
    initialVolumes.wind = 18;

    const [isPlaying, setIsPlaying] = createSignal(false);
    const [activePresetId, setActivePresetId] = createSignal<string>("rainy-bonfire");
    const [volumes, setVolumes] = createSignal<Record<HealingChannelId, number>>(initialVolumes);
    const [masterVolume, setMasterVolume] = createSignal(70);
    const [organicRandomness, setOrganicRandomness] = createSignal(85);
    const [solfeggioHz, setSolfeggioHz] = createSignal(528);
    const [binauralBand, setBinauralBand] = createSignal<BinauralBandId>("alpha");
    const [timerMinutes, setTimerMinutes] = createSignal(0);
    const [remainingSeconds, setRemainingSeconds] = createSignal(0);
    const [breathMode, setBreathMode] = createSignal<BreathModeId>("off");
    const [breathTickSec, setBreathTickSec] = createSignal(0);
    const [statusMessage, setStatusMessage] = createSignal("");

    onSettled(() => {
        if (containerRef) {
            playPageEntrance(containerRef);
        }

        // 初期音量をエンジンに同期
        const initVols = volumes();
        for (const def of HEALING_CHANNELS) {
            engine.setChannelVolume(def.id, initVols[def.id]);
        }
        engine.setMasterVolume(masterVolume());
        engine.setOrganicRandomness(organicRandomness());
        engine.setSolfeggioHz(solfeggioHz());

        const intervalId = window.setInterval(() => {
            if (isPlaying() && timerMinutes() > 0) {
                const current = remainingSeconds();
                if (current <= 1) {
                    engine.stop();
                    setIsPlaying(false);
                    setRemainingSeconds(0);
                    setTimerMinutes(0);
                    engine.applyFadeMultiplier(1);
                    setStatusMessage("スリープタイマーが終了したため、サウンドをフェードアウト停止しました。");
                } else {
                    const next = current - 1;
                    setRemainingSeconds(next);
                    if (next <= 30) {
                        engine.applyFadeMultiplier(next / 30);
                    }
                }
            }

            if (breathMode() !== "off") {
                setBreathTickSec((prev) => prev + 1);
            }
        }, 1000);

        return () => {
            window.clearInterval(intervalId);
            engine.dispose();
        };
    });

    createEffect(
        () => masterVolume(),
        (val) => {
            engine.setMasterVolume(val);
        }
    );

    createEffect(
        () => organicRandomness(),
        (val) => {
            engine.setOrganicRandomness(val);
        }
    );

    createEffect(
        () => solfeggioHz(),
        (hz) => {
            engine.setSolfeggioHz(hz);
        }
    );

    createEffect(
        () => binauralBand(),
        (bandId) => {
            const band = BINAURAL_BANDS.find((b) => b.id === bandId);
            if (band) {
                engine.setBinauralBeatHz(band.hz);
            }
        }
    );

    const activeChannelCount = createMemo(() => {
        const v = volumes();
        return HEALING_CHANNELS.filter((c) => v[c.id] > 0).length;
    });

    const breathState = createMemo(() => {
        const mode = BREATH_MODES.find((m) => m.id === breathMode());
        if (!mode || mode.id === "off") {
            return { phase: "OFF", secLeft: 0, scale: 1 };
        }
        const total = mode.inhaleSec + mode.holdSec + mode.exhaleSec + mode.holdAfterSec;
        if (total <= 0) {
            return { phase: "OFF", secLeft: 0, scale: 1 };
        }
        const t = breathTickSec() % total;
        if (t < mode.inhaleSec) {
            const progress = (t + 1) / mode.inhaleSec;
            return { phase: "ゆっくり吸う", secLeft: mode.inhaleSec - t, scale: 0.72 + 0.38 * progress };
        }
        if (t < mode.inhaleSec + mode.holdSec) {
            return { phase: "息を止める", secLeft: mode.inhaleSec + mode.holdSec - t, scale: 1.1 };
        }
        if (t < mode.inhaleSec + mode.holdSec + mode.exhaleSec) {
            const elapsed = t - mode.inhaleSec - mode.holdSec;
            const progress = (elapsed + 1) / mode.exhaleSec;
            return {
                phase: "静かに吐く",
                secLeft: mode.inhaleSec + mode.holdSec + mode.exhaleSec - t,
                scale: 1.1 - 0.38 * progress,
            };
        }
        return { phase: "余韻を味わう", secLeft: total - t, scale: 0.72 };
    });

    const togglePlay = async () => {
        if (isPlaying()) {
            engine.stop();
            setIsPlaying(false);
            setStatusMessage("サウンドを停止しました。");
            return;
        }
        await engine.start();
        engine.applyFadeMultiplier(1);
        setIsPlaying(true);
        setStatusMessage("非周期ヒーリングサウンドを再生中です。各スライダーで自由に音を重ねられます。");
    };

    const handleChannelVolumeChange = (id: HealingChannelId, rawValue: string) => {
        const clamped = Math.round(clampFinite(Number(rawValue), 0, 100, 0));
        setVolumes((prev) => ({ ...prev, [id]: clamped }));
        engine.setChannelVolume(id, clamped);
        setActivePresetId("");
    };

    const applyPreset = async (preset: HealingPreset) => {
        const nextVolumes = createInitialVolumes();
        for (const [id, val] of Object.entries(preset.volumes)) {
            if (typeof val === "number") {
                nextVolumes[id as HealingChannelId] = clampFinite(val, 0, 100, 0);
            }
        }
        setVolumes(nextVolumes);
        for (const def of HEALING_CHANNELS) {
            engine.setChannelVolume(def.id, nextVolumes[def.id]);
        }
        if (preset.solfeggioHz) {
            setSolfeggioHz(preset.solfeggioHz);
        }
        if (preset.binauralBand) {
            setBinauralBand(preset.binauralBand);
        }
        setActivePresetId(preset.id);
        setStatusMessage(`プリセット「${preset.label}」を適用しました。`);
        if (!isPlaying()) {
            await engine.start();
            engine.applyFadeMultiplier(1);
            setIsPlaying(true);
        }
    };

    const resetAllChannels = () => {
        const empty = createInitialVolumes();
        setVolumes(empty);
        for (const def of HEALING_CHANNELS) {
            engine.setChannelVolume(def.id, 0);
        }
        setActivePresetId("");
        setStatusMessage("すべてのチャンネル音量を 0% にリセットしました。");
    };

    const handleSelectTimer = (minutes: number) => {
        const safeMin = Math.round(clampFinite(minutes, 0, 180, 0));
        setTimerMinutes(safeMin);
        setRemainingSeconds(safeMin * 60);
        engine.applyFadeMultiplier(1);
        if (safeMin > 0) {
            setStatusMessage(`スリープタイマーを ${safeMin} 分に設定しました（終了30秒前から自動で音量を下げます）。`);
        } else {
            setStatusMessage("スリープタイマーを解除しました。");
        }
    };

    const handleStrikeBowlNow = async () => {
        if (!isPlaying()) {
            if (volumes().singingBowl === 0) {
                handleChannelVolumeChange("singingBowl", "50");
            }
            await engine.start();
            setIsPlaying(true);
        } else if (volumes().singingBowl === 0) {
            handleChannelVolumeChange("singingBowl", "50");
        }
        engine.strikeSingingBowlNow();
        setStatusMessage("シンギングボウルを鳴らしました。");
    };

    return (
        <div ref={containerRef} class="ba-page-container">
            <header class="ba-page-header">
                <h1 class="ba-page-title">
                    <BudouX text={title()} />
                </h1>
                <p class="ba-page-description">
                    <BudouX text={description()} />
                </p>
            </header>

            <div class="ba-stack-6">
                {/* メインコントロールパネル */}
                <section class="ba-card ba-stack-4" aria-label="マスター再生コントロール">
                    <div class="ba-flex ba-flex-wrap ba-items-center ba-justify-between ba-gap-4">
                        <div class="ba-flex ba-flex-wrap ba-items-center ba-gap-3">
                            <button
                                type="button"
                                class={`ba-btn ${isPlaying() ? "ba-btn-secondary" : "ba-btn-primary"}`}
                                onClick={() => void togglePlay()}
                            >
                                {isPlaying() ? "停止する" : "再生を開始"}
                            </button>
                            <span class="ba-badge ba-badge--audio">
                                {isPlaying() ? `再生中 (${activeChannelCount()}音ブレンド)` : "待機中"}
                            </span>
                            <Show when={timerMinutes() > 0}>
                                <span class="ba-badge ba-badge--neutral">
                                    残り {formatCountdown(remainingSeconds())}
                                </span>
                            </Show>
                        </div>

                        <div class="ba-flex ba-flex-wrap ba-items-center ba-gap-2">
                            <label for="sleep-timer-select" class="ba-text-xs ba-text-muted">
                                スリープタイマー
                            </label>
                            <select
                                id="sleep-timer-select"
                                class="ba-select"
                                value={String(timerMinutes())}
                                onChange={(e) => handleSelectTimer(Number(e.currentTarget.value))}
                            >
                                <For each={TIMER_OPTIONS}>
                                    {(opt) => <option value={String(opt.minutes)}>{opt.label}</option>}
                                </For>
                            </select>
                        </div>
                    </div>

                    <div
                        style={{
                            display: "grid",
                            "grid-template-columns": "repeat(auto-fit, minmax(220px, 1fr))",
                            gap: "1rem",
                        }}
                    >
                        <div class="ba-stack-1">
                            <div class="ba-flex ba-justify-between ba-items-center">
                                <label for="master-volume-slider" class="ba-text-sm ba-font-bold">
                                    マスター音量
                                </label>
                                <span class="ba-text-xs ba-text-muted">{masterVolume()}%</span>
                            </div>
                            <input
                                id="master-volume-slider"
                                type="range"
                                min="0"
                                max="100"
                                value={masterVolume()}
                                onInput={(e) =>
                                    setMasterVolume(Math.round(clampFinite(Number(e.currentTarget.value), 0, 100, 70)))
                                }
                                style={{ width: "100%" }}
                            />
                        </div>

                        <div class="ba-stack-1">
                            <div class="ba-flex ba-justify-between ba-items-center">
                                <label for="organic-randomness-slider" class="ba-text-sm ba-font-bold">
                                    自然な揺らぎ（非周期ランダム性）
                                </label>
                                <span class="ba-text-xs ba-text-muted">{organicRandomness()}%</span>
                            </div>
                            <input
                                id="organic-randomness-slider"
                                type="range"
                                min="0"
                                max="100"
                                value={organicRandomness()}
                                onInput={(e) =>
                                    setOrganicRandomness(
                                        Math.round(clampFinite(Number(e.currentTarget.value), 0, 100, 85))
                                    )
                                }
                                style={{ width: "100%" }}
                            />
                        </div>
                    </div>

                    <Show when={statusMessage()}>
                        <p class="ba-text-xs ba-text-muted" role="status" aria-live="polite" style={{ margin: 0 }}>
                            {statusMessage()}
                        </p>
                    </Show>
                </section>

                {/* シーン別プリセット */}
                <section class="ba-card ba-stack-3" aria-label="シーン別プリセット">
                    <div class="ba-flex ba-flex-wrap ba-items-center ba-justify-between ba-gap-2">
                        <h2 class="ba-text-base ba-font-bold" style={{ margin: 0 }}>
                            シーン別プリセット
                        </h2>
                        <button type="button" class="ba-btn ba-btn-ghost ba-btn-sm" onClick={resetAllChannels}>
                            すべてリセット
                        </button>
                    </div>
                    <div class="ba-flex ba-flex-wrap ba-gap-2">
                        <For each={HEALING_PRESETS}>
                            {(preset) => (
                                <button
                                    type="button"
                                    class={`ba-btn ba-btn-sm ${
                                        activePresetId() === preset.id ? "ba-btn-primary" : "ba-btn-secondary"
                                    }`}
                                    title={preset.description}
                                    onClick={() => void applyPreset(preset)}
                                >
                                    {preset.label}
                                </button>
                            )}
                        </For>
                    </div>
                </section>

                {/* カテゴリ別サウンドミキサー */}
                <For each={CATEGORY_SECTIONS}>
                    {(section) => {
                        const items = HEALING_CHANNELS.filter((c) => c.category === section.id);
                        return (
                            <section class="ba-card ba-stack-4" aria-label={section.title}>
                                <div class="ba-stack-1">
                                    <h2 class="ba-text-base ba-font-bold" style={{ margin: 0 }}>
                                        {section.title}
                                    </h2>
                                    <p class="ba-text-xs ba-text-muted" style={{ margin: 0 }}>
                                        {section.subtitle}
                                    </p>
                                </div>

                                <div
                                    style={{
                                        display: "grid",
                                        "grid-template-columns": "repeat(auto-fit, minmax(260px, 1fr))",
                                        gap: "1rem",
                                    }}
                                >
                                    <For each={items}>
                                        {(ch) => {
                                            const vol = () => volumes()[ch.id];
                                            const sliderId = `channel-slider-${ch.id}`;
                                            return (
                                                <div
                                                    class="ba-stack-2"
                                                    style={{
                                                        padding: "0.875rem",
                                                        "border-radius": "0.5rem",
                                                        border: `1px solid ${
                                                            vol() > 0 ? "var(--ba-primary)" : "var(--ba-border)"
                                                        }`,
                                                        background: "var(--ba-surface-subtle, rgba(128, 128, 128, 0.04))",
                                                    }}
                                                >
                                                    <div class="ba-flex ba-justify-between ba-items-center ba-gap-2">
                                                        <label for={sliderId} class="ba-text-sm ba-font-bold">
                                                            {ch.label}
                                                        </label>
                                                        <span class="ba-text-xs ba-text-muted">{vol()}%</span>
                                                    </div>
                                                    <input
                                                        id={sliderId}
                                                        type="range"
                                                        min="0"
                                                        max="100"
                                                        value={vol()}
                                                        onInput={(e) =>
                                                            handleChannelVolumeChange(ch.id, e.currentTarget.value)
                                                        }
                                                        style={{ width: "100%" }}
                                                    />
                                                    <p class="ba-text-xs ba-text-muted" style={{ margin: 0 }}>
                                                        {ch.description}
                                                    </p>

                                                    <Show when={ch.id === "singingBowl"}>
                                                        <button
                                                            type="button"
                                                            class="ba-btn ba-btn-secondary ba-btn-sm"
                                                            onClick={() => void handleStrikeBowlNow()}
                                                        >
                                                            今すぐ一打鳴らす
                                                        </button>
                                                    </Show>

                                                    <Show when={ch.id === "solfeggio"}>
                                                        <div class="ba-stack-1">
                                                            <label
                                                                for="solfeggio-hz-select"
                                                                class="ba-text-xs ba-text-muted"
                                                            >
                                                                周波数選択
                                                            </label>
                                                            <select
                                                                id="solfeggio-hz-select"
                                                                class="ba-select"
                                                                value={String(solfeggioHz())}
                                                                onChange={(e) =>
                                                                    setSolfeggioHz(
                                                                        clampFinite(
                                                                            Number(e.currentTarget.value),
                                                                            100,
                                                                            1200,
                                                                            528
                                                                        )
                                                                    )
                                                                }
                                                            >
                                                                <For each={SOLFEGGIO_FREQUENCIES}>
                                                                    {(freq) => (
                                                                        <option value={String(freq.hz)}>
                                                                            {freq.label}
                                                                        </option>
                                                                    )}
                                                                </For>
                                                            </select>
                                                        </div>
                                                    </Show>

                                                    <Show when={ch.id === "binaural"}>
                                                        <div class="ba-stack-1">
                                                            <label
                                                                for="binaural-band-select"
                                                                class="ba-text-xs ba-text-muted"
                                                            >
                                                                脳波ターゲット帯域
                                                            </label>
                                                            <select
                                                                id="binaural-band-select"
                                                                class="ba-select"
                                                                value={binauralBand()}
                                                                onChange={(e) =>
                                                                    setBinauralBand(
                                                                        e.currentTarget.value as BinauralBandId
                                                                    )
                                                                }
                                                            >
                                                                <For each={BINAURAL_BANDS}>
                                                                    {(band) => (
                                                                        <option value={band.id}>{band.label}</option>
                                                                    )}
                                                                </For>
                                                            </select>
                                                        </div>
                                                    </Show>
                                                </div>
                                            );
                                        }}
                                    </For>
                                </div>
                            </section>
                        );
                    }}
                </For>

                {/* 呼吸ガイド（オプション） */}
                <section class="ba-card ba-stack-4" aria-label="呼吸ガイド">
                    <div class="ba-flex ba-flex-wrap ba-items-center ba-justify-between ba-gap-3">
                        <div class="ba-stack-1">
                            <h2 class="ba-text-base ba-font-bold" style={{ margin: 0 }}>
                                呼吸ガイド（リラックス補助）
                            </h2>
                            <p class="ba-text-xs ba-text-muted" style={{ margin: 0 }}>
                                音に合わせてゆっくり深呼吸したいときにご利用ください
                            </p>
                        </div>
                        <div class="ba-flex ba-items-center ba-gap-2">
                            <label for="breath-mode-select" class="ba-text-xs ba-text-muted">
                                パターン
                            </label>
                            <select
                                id="breath-mode-select"
                                class="ba-select"
                                value={breathMode()}
                                onChange={(e) => {
                                    setBreathMode(e.currentTarget.value as BreathModeId);
                                    setBreathTickSec(0);
                                }}
                            >
                                <For each={BREATH_MODES}>
                                    {(m) => <option value={m.id}>{m.label}</option>}
                                </For>
                            </select>
                        </div>
                    </div>

                    <Show when={breathMode() !== "off"}>
                        <div
                            class="ba-flex ba-flex-col ba-items-center ba-justify-center ba-gap-3"
                            style={{ padding: "1.25rem 0" }}
                        >
                            <div
                                style={{
                                    width: "112px",
                                    height: "112px",
                                    "border-radius": "9999px",
                                    background: "radial-gradient(circle, rgba(99, 102, 241, 0.35), rgba(16, 185, 129, 0.18))",
                                    border: "2px solid var(--ba-primary)",
                                    display: "flex",
                                    "align-items": "center",
                                    "justify-content": "center",
                                    transform: `scale(${breathState().scale})`,
                                    transition: "transform 0.9s ease-in-out",
                                }}
                            >
                                <span class="ba-text-lg ba-font-bold">{breathState().secLeft}秒</span>
                            </div>
                            <p class="ba-text-sm ba-font-bold" style={{ margin: 0 }}>
                                {breathState().phase}
                            </p>
                        </div>
                    </Show>
                </section>

                {/* 非周期合成の仕組み説明 */}
                <section class="ba-card ba-stack-2" aria-label="自然な音づくりの仕組み">
                    <h2 class="ba-text-base ba-font-bold" style={{ margin: 0 }}>
                        機械的なループを感じさせない音づくり
                    </h2>
                    <p class="ba-text-sm ba-text-muted" style={{ margin: 0 }}>
                        すべてブラウザ内の Web Audio API でリアルタイム合成しています。13.7秒・17.3秒の長尺ノイズバッファにランダム開始オフセットを組み合わせ、波・風・雨粒・焚き火のパチパチ音・シンギングボウルはポアソン過程（指数分布）による不規則な間合いとランダムウォーク変調で生成しているため、同じリズムの繰り返しによる違和感を抑えた自然な音空間を楽しめます。
                    </p>
                </section>
            </div>

            <AdSense />
        </div>
    );
}
