import { For, Show, createSignal, onSettled } from "solid-js";
import { SimpleToolLayout } from "../components/SimpleToolLayout";
import { usePageI18n } from "../i18n/index";
import { playPageEntrance } from "../utils/animations";
import {
    SPEAKER_TEST_PRESETS,
    clampTestFreq,
    clampTestVolume,
    computeRmsAndPeak,
} from "../utils/audioDeviceTest";

export default function AudioDeviceTest() {
    const { title, description } = usePageI18n("/audio-device-test", {
        defaultTitle: "マイク・スピーカー音質テスト",
        defaultDescription:
            "イヤホン・ヘッドホン・スピーカーの左右(L/R)定位や低音〜高音チェック、マイクの入力レベル確認・テスト録音をブラウザ完結で行える無料ツールです。",
    });

    let containerRef: HTMLDivElement | undefined;
    let audioCtx: AudioContext | null = null;
    let activeOsc: OscillatorNode | null = null;
    let micStream: MediaStream | null = null;
    let micRafId = 0;
    let mediaRecorder: MediaRecorder | null = null;
    let recordedUrl = "";

    const [activePresetId, setActivePresetId] = createSignal<string | null>(null);
    const [testFreq, setTestFreq] = createSignal(440);
    const [testPan, setTestPan] = createSignal(0);
    const [volume, setVolume] = createSignal(0.2);
    const [isPlayingTone, setIsPlayingTone] = createSignal(false);

    const [isMicMonitoring, setIsMicMonitoring] = createSignal(false);
    const [micRmsDb, setMicRmsDb] = createSignal(-60);
    const [micLevelPercent, setMicLevelPercent] = createSignal(0);
    const [isRecording, setIsRecording] = createSignal(false);
    const [recordedAudioUrl, setRecordedAudioUrl] = createSignal("");
    const [errorMessage, setErrorMessage] = createSignal("");

    const stopTone = () => {
        if (activeOsc) {
            try {
                activeOsc.stop();
                activeOsc.disconnect();
            } catch {
                // ignore
            }
            activeOsc = null;
        }
        setIsPlayingTone(false);
        setActivePresetId(null);
    };

    const stopMic = () => {
        if (micRafId) cancelAnimationFrame(micRafId);
        micRafId = 0;
        if (mediaRecorder && mediaRecorder.state === "recording") {
            mediaRecorder.stop();
        }
        if (micStream) {
            for (const track of micStream.getTracks()) track.stop();
            micStream = null;
        }
        setIsMicMonitoring(false);
        setIsRecording(false);
    };

    onSettled(() => {
        if (containerRef) playPageEntrance(containerRef, ".ba-card");
        return () => {
            stopTone();
            stopMic();
            if (recordedUrl.startsWith("blob:")) URL.revokeObjectURL(recordedUrl);
            if (audioCtx) void audioCtx.close().catch(() => {});
        };
    });

    const playTone = (freqHz: number, pan: number, presetId: string | null = null) => {
        setErrorMessage("");
        stopTone();
        try {
            const Ctx =
                window.AudioContext ||
                (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
            if (!Ctx) throw new Error("Web Audio API に非対応です。");
            if (!audioCtx || audioCtx.state === "closed") {
                audioCtx = new Ctx();
            }
            if (audioCtx.state === "suspended") {
                void audioCtx.resume();
            }

            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();
            const panner = audioCtx.createStereoPanner();

            osc.type = "sine";
            osc.frequency.value = clampTestFreq(freqHz);
            gain.gain.value = clampTestVolume(volume());
            panner.pan.value = Math.max(-1, Math.min(1, pan));

            osc.connect(panner);
            panner.connect(gain);
            gain.connect(audioCtx.destination);
            osc.start();

            activeOsc = osc;
            setTestFreq(clampTestFreq(freqHz));
            setTestPan(pan);
            setActivePresetId(presetId);
            setIsPlayingTone(true);
        } catch (err) {
            setErrorMessage(err instanceof Error ? err.message : "テスト音の再生に失敗しました。");
        }
    };

    const startMicCheck = async (withRecord: boolean) => {
        setErrorMessage("");
        stopMic();
        try {
            if (!navigator.mediaDevices?.getUserMedia) {
                throw new Error("このブラウザではマイク入力に対応していません。");
            }
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            micStream = stream;

            const Ctx =
                window.AudioContext ||
                (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
            if (!audioCtx || audioCtx.state === "closed") {
                audioCtx = new Ctx();
            }
            const src = audioCtx.createMediaStreamSource(stream);
            const analyser = audioCtx.createAnalyser();
            analyser.fftSize = 1024;
            src.connect(analyser);

            const buf = new Float32Array(analyser.fftSize);
            setIsMicMonitoring(true);

            const tick = () => {
                if (!isMicMonitoring()) return;
                analyser.getFloatTimeDomainData(buf);
                const stats = computeRmsAndPeak(buf);
                setMicRmsDb(stats.rmsDb);
                setMicLevelPercent(Math.round(Math.min(100, stats.rmsLinear * 250)));
                micRafId = requestAnimationFrame(tick);
            };
            micRafId = requestAnimationFrame(tick);

            if (withRecord && typeof MediaRecorder !== "undefined") {
                const chunks: BlobPart[] = [];
                const recorder = new MediaRecorder(stream);
                mediaRecorder = recorder;
                recorder.ondataavailable = (ev) => {
                    if (ev.data.size > 0) chunks.push(ev.data);
                };
                recorder.onstop = () => {
                    const blob = new Blob(chunks, { type: recorder.mimeType || "audio/webm" });
                    if (recordedUrl.startsWith("blob:")) URL.revokeObjectURL(recordedUrl);
                    recordedUrl = URL.createObjectURL(blob);
                    setRecordedAudioUrl(recordedUrl);
                    setIsRecording(false);
                };
                recorder.start();
                setIsRecording(true);
            }
        } catch (err) {
            setErrorMessage(
                err instanceof Error
                    ? `マイク起動に失敗しました: ${err.message}`
                    : "マイクへのアクセスが許可されませんでした。",
            );
        }
    };

    return (
        <SimpleToolLayout
            containerRef={(el) => {
                containerRef = el;
            }}
            toolPath="/audio-device-test"
            nextActionsLabel="関連診断ツール:"
            nextActions={[
                { label: "キーボード・マウス故障チェッカー", href: "/keyboard-mouse-test/" },
                { label: "フレームレート・Hz確認テスト", href: "/fps-test/" },
                { label: "画面ドット抜け・焼き付き確認", href: "/screen-test/" },
            ]}
            title={title()}
            description={description()}
            preview={
                <section class="ba-card" aria-label="テスト結果とモニター">
                    <div class="ba-card-body" style={{ display: "flex", "flex-direction": "column", gap: "1rem" }}>
                        <h2 class="ba-text-base ba-font-semibold">再生・入力モニター</h2>

                        <Show when={errorMessage()}>
                            <div role="alert" class="ba-alert ba-alert--error">{errorMessage()}</div>
                        </Show>

                        <div
                            style={{
                                padding: "1rem",
                                "border-radius": "var(--ba-radius)",
                                "background-color": "var(--ba-surface-2)",
                                border: "1px solid var(--ba-border)",
                                display: "flex",
                                "flex-direction": "column",
                                gap: "0.5rem",
                            }}
                        >
                            <div class="ba-flex ba-items-center ba-justify-between ba-gap-2">
                                <span class="ba-text-xs ba-font-bold">スピーカー / イヤホン出力</span>
                                <span class="ba-mono ba-text-xs">
                                    {isPlayingTone()
                                        ? `${testFreq()} Hz / ${testPan() < 0 ? "Lのみ" : testPan() > 0 ? "Rのみ" : "L+R"}`
                                        : "停止中"}
                                </span>
                            </div>
                            <Show when={isPlayingTone()}>
                                <button
                                    type="button"
                                    class="ba-btn ba-btn--primary ba-btn--sm"
                                    onClick={stopTone}
                                >
                                    テスト音を停止
                                </button>
                            </Show>
                        </div>

                        <div
                            style={{
                                padding: "1rem",
                                "border-radius": "var(--ba-radius)",
                                "background-color": "var(--ba-surface-2)",
                                border: "1px solid var(--ba-border)",
                                display: "flex",
                                "flex-direction": "column",
                                gap: "0.6rem",
                            }}
                        >
                            <div class="ba-flex ba-items-center ba-justify-between ba-gap-2">
                                <span class="ba-text-xs ba-font-bold">マイク入力レベル</span>
                                <span class="ba-mono ba-text-xs">{micRmsDb()} dBFS</span>
                            </div>
                            <div
                                style={{
                                    width: "100%",
                                    height: "14px",
                                    "border-radius": "9999px",
                                    "background-color": "var(--ba-surface-3)",
                                    overflow: "hidden",
                                }}
                            >
                                <div
                                    style={{
                                        width: `${micLevelPercent()}%`,
                                        height: "100%",
                                        "background-color": "var(--ba-primary)",
                                        transition: "width 0.08s linear",
                                    }}
                                />
                            </div>
                            <Show when={recordedAudioUrl()}>
                                <audio controls src={recordedAudioUrl()} style={{ width: "100%" }} />
                            </Show>
                        </div>
                    </div>
                </section>
            }
            controls={
                <section class="ba-card" aria-label="音質チェック操作">
                    <div class="ba-card-body" style={{ display: "flex", "flex-direction": "column", gap: "1.1rem" }}>
                        <div class="ba-stack-2">
                            <div class="ba-text-xs ba-font-bold">ワンタップ左右・帯域テスト</div>
                            <div class="ba-grid-cols-2 gap-1.5" role="group" aria-label="スピーカーテストプリセット">
                                <For each={SPEAKER_TEST_PRESETS}>
                                    {(preset) => (
                                        <button
                                            type="button"
                                            class={`ba-btn ba-btn--sm ${
                                                activePresetId() === preset.id ? "ba-btn--primary" : "ba-btn--outline"
                                            }`}
                                            onClick={() => playTone(preset.freqHz, preset.pan, preset.id)}
                                        >
                                            {preset.label}
                                        </button>
                                    )}
                                </For>
                            </div>
                        </div>

                        <label class="ba-flex ba-flex-col ba-gap-1 ba-text-xs">
                            <span class="ba-font-bold">出力音量 ({Math.round(volume() * 100)}%)</span>
                            <input
                                type="range"
                                aria-label="出力音量"
                                class="ba-range"
                                min="0.02"
                                max="0.6"
                                step="0.02"
                                value={volume()}
                                onInput={(e) => setVolume(clampTestVolume(Number(e.currentTarget.value)))}
                            />
                        </label>

                        <div class="ba-stack-2">
                            <div class="ba-text-xs ba-font-bold">マイク確認・録音テスト</div>
                            <div class="ba-flex ba-flex-wrap ba-gap-2">
                                <button
                                    type="button"
                                    class={`ba-btn ba-btn--sm ${isMicMonitoring() ? "ba-btn--primary" : "ba-btn--outline"}`}
                                    onClick={() => void startMicCheck(false)}
                                >
                                    レベル確認開始
                                </button>
                                <button
                                    type="button"
                                    class={`ba-btn ba-btn--sm ${isRecording() ? "ba-btn--primary" : "ba-btn--outline"}`}
                                    onClick={() => void startMicCheck(true)}
                                >
                                    テスト録音開始
                                </button>
                                <Show when={isMicMonitoring()}>
                                    <button
                                        type="button"
                                        class="ba-btn ba-btn--sm ba-btn--outline"
                                        onClick={stopMic}
                                    >
                                        マイク停止
                                    </button>
                                </Show>
                            </div>
                        </div>
                    </div>
                </section>
            }
        />
    );
}
