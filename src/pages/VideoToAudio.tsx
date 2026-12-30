import { For, Show, createMemo, createSignal, onSettled } from "solid-js";
import { SimpleToolLayout } from "../components/SimpleToolLayout";
import ToolIcon from "../components/ToolIcon";
import { usePageI18n } from "../i18n/index";
import { playPageEntrance } from "../utils/animations";
import { downloadBlobAsFile } from "../utils/snsShare";
import { trackEvent } from "../utils/analytics";
import {
    AUDIO_FORMAT_OPTIONS,
    type AudioOutputFormat,
    clampAudioNumber,
    encodeAudioByFormat,
    encodePcmWavBlob,
    estimateAudioBytes,
    formatAudioDuration,
    getTrimmedDurationSec,
    isM4aEncodingSupported,
} from "../utils/videoToAudio";

export default function VideoToAudio() {
    const { title, description } = usePageI18n("/video-to-audio", {
        defaultTitle: "動画から音声抽出 (MP3/WAV/M4A)",
        defaultDescription:
            "MP4・WebM・MOVなどの動画ファイルから音声トラックを完全ブラウザ処理で抽出し、MP3・WAV・M4A・AIFFとしてダウンロードできる無料ツールです。",
    });

    let containerRef: HTMLDivElement | undefined;
    let fileInputRef: HTMLInputElement | undefined;
    let decodedBuffer: AudioBuffer | null = null;
    let activeAudioUrl = "";

    const [sourceFile, setSourceFile] = createSignal<File | null>(null);
    const [durationSec, setDurationSec] = createSignal(0);
    const [sampleRate, setSampleRate] = createSignal(44100);
    const [channelsCount, setChannelsCount] = createSignal(2);
    const [outputFormat, setOutputFormat] = createSignal<AudioOutputFormat>("mp3");
    const [m4aSupported, setM4aSupported] = createSignal(true);
    const [mono, setMono] = createSignal(false);
    const [normalize, setNormalize] = createSignal(false);
    const [fadeInSec, setFadeInSec] = createSignal(0);
    const [fadeOutSec, setFadeOutSec] = createSignal(0);
    const [trimStartSec, setTrimStartSec] = createSignal(0);
    const [trimEndSec, setTrimEndSec] = createSignal(0);
    const [previewAudioUrl, setPreviewAudioUrl] = createSignal("");
    const [isDragging, setIsDragging] = createSignal(false);
    const [isProcessing, setIsProcessing] = createSignal(false);
    const [statusMessage, setStatusMessage] = createSignal("");
    const [errorMessage, setErrorMessage] = createSignal("");

    const selectedFormatInfo = createMemo(
        () => AUDIO_FORMAT_OPTIONS.find((f) => f.id === outputFormat()) ?? AUDIO_FORMAT_OPTIONS[0],
    );

    const effectiveDurationSec = createMemo(() =>
        getTrimmedDurationSec(durationSec(), trimStartSec(), trimEndSec() > 0 ? trimEndSec() : durationSec()),
    );

    const estimatedSizeMb = createMemo(() => {
        const bytes = estimateAudioBytes(
            outputFormat(),
            effectiveDurationSec(),
            sampleRate(),
            mono() ? 1 : channelsCount(),
        );
        return (bytes / (1024 * 1024)).toFixed(2);
    });

    onSettled(() => {
        if (containerRef) playPageEntrance(containerRef, ".ba-card");
        void isM4aEncodingSupported().then((ok) => setM4aSupported(ok));
        return () => {
            if (activeAudioUrl.startsWith("blob:")) URL.revokeObjectURL(activeAudioUrl);
        };
    });

    const loadMediaFile = async (file: File) => {
        if (!file.type.startsWith("video/") && !file.type.startsWith("audio/")) {
            setErrorMessage("動画または音声ファイル（MP4 / WebM / MOV / MP3 / M4A 等）を選択してください。");
            return;
        }
        setErrorMessage("");
        setStatusMessage("音声トラックを解析しています...");
        setIsProcessing(true);

        try {
            const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
            if (!AudioCtx) {
                throw new Error("お使いのブラウザは Web Audio API に対応していません。");
            }
            const ctx = new AudioCtx();
            try {
                const arrayBuffer = await file.arrayBuffer();
                const audioBuf = await ctx.decodeAudioData(arrayBuffer);
                decodedBuffer = audioBuf;
                setSourceFile(file);
                setDurationSec(audioBuf.duration);
                setTrimStartSec(0);
                setTrimEndSec(Math.round(audioBuf.duration * 10) / 10);
                setSampleRate(audioBuf.sampleRate);
                setChannelsCount(audioBuf.numberOfChannels);

                const channels: Float32Array[] = [];
                for (let c = 0; c < Math.min(2, audioBuf.numberOfChannels); c++) {
                    channels.push(audioBuf.getChannelData(c));
                }
                const previewBlob = encodePcmWavBlob(channels, audioBuf.sampleRate);
                if (activeAudioUrl.startsWith("blob:")) URL.revokeObjectURL(activeAudioUrl);
                activeAudioUrl = URL.createObjectURL(previewBlob);
                setPreviewAudioUrl(activeAudioUrl);
                setStatusMessage(`音声を抽出しました（${formatAudioDuration(audioBuf.duration)} / ${audioBuf.sampleRate}Hz）`);
            } finally {
                await ctx.close().catch(() => {});
            }
        } catch (err) {
            decodedBuffer = null;
            setErrorMessage(
                err instanceof Error
                    ? `音声の抽出に失敗しました: ${err.message}`
                    : "音声トラックが見つからないか、未対応の形式です。",
            );
            setStatusMessage("");
        } finally {
            setIsProcessing(false);
        }
    };

    const handleDownloadAudio = async () => {
        if (!decodedBuffer || isProcessing()) return;
        setErrorMessage("");
        setIsProcessing(true);
        const fmt = selectedFormatInfo();
        setStatusMessage(`${fmt.label} に変換しています...`);
        try {
            const channels: Float32Array[] = [];
            for (let c = 0; c < Math.min(2, decodedBuffer.numberOfChannels); c++) {
                channels.push(decodedBuffer.getChannelData(c));
            }
            const outBlob = await encodeAudioByFormat(fmt.id, channels, decodedBuffer.sampleRate, {
                mono: mono(),
                normalize: normalize(),
                fadeInSec: fadeInSec(),
                fadeOutSec: fadeOutSec(),
                trimStartSec: trimStartSec(),
                trimEndSec: trimEndSec() > trimStartSec() ? trimEndSec() : undefined,
            });
            const base = (sourceFile()?.name || "extracted-audio").replace(/\.[^.]+$/, "");
            const outName = `${base}.${fmt.ext}`;
            downloadBlobAsFile(outBlob, outName);
            trackEvent("tool_download", { tool: "/video-to-audio", format: fmt.ext });
            setStatusMessage(`${outName}（${(outBlob.size / (1024 * 1024)).toFixed(2)} MB）を保存しました。`);
        } catch (err) {
            setErrorMessage(err instanceof Error ? err.message : `${fmt.label}書き出しに失敗しました。`);
            setStatusMessage("");
        } finally {
            setIsProcessing(false);
        }
    };

    return (
        <SimpleToolLayout
            mobileOrder="controls-first"
            containerRef={(el) => {
                containerRef = el;
            }}
            toolPath="/video-to-audio"
            nextActions={[
                { label: "動画⇄GIF変換", href: "/gif-maker/" },
                { label: "動画容量圧縮 (MB指定)", href: "/video-compressor/" },
                { label: "マイク・スピーカー診断", href: "/audio-device-test/" },
            ]}
            title={title()}
            description={description()}
            preview={
                <section class="ba-card" aria-label="抽出結果とダウンロード">
                    <div class="ba-card-body" style={{ display: "flex", "flex-direction": "column", gap: "0.9rem" }}>
                        <h2 class="ba-text-base ba-font-semibold">抽出された音声</h2>

                        <Show
                            when={sourceFile()}
                            fallback={
                                <div
                                    style={{
                                        padding: "2.5rem 1rem",
                                        "text-align": "center",
                                        "background-color": "var(--ba-surface-2)",
                                        "border-radius": "var(--ba-radius)",
                                        border: "1px solid var(--ba-border)",
                                        display: "flex",
                                        "flex-direction": "column",
                                        "align-items": "center",
                                        gap: "0.75rem",
                                    }}
                                >
                                    <ToolIcon name="music" />
                                    <p class="ba-text-sm" style={{ color: "var(--ba-text-muted)" }}>
                                        動画を選ぶとここに再生プレイヤーと保存ボタンが表示されます
                                    </p>
                                    <button
                                        type="button"
                                        class="ba-btn ba-btn--primary ba-btn--sm"
                                        onClick={() => fileInputRef?.click()}
                                    >
                                        動画ファイルを選択
                                    </button>
                                </div>
                            }
                        >
                            <div
                                style={{
                                    padding: "1rem",
                                    "border-radius": "var(--ba-radius)",
                                    "background-color": "var(--ba-surface-2)",
                                    border: "1px solid var(--ba-border)",
                                    display: "flex",
                                    "flex-direction": "column",
                                    gap: "0.75rem",
                                }}
                            >
                                <div class="ba-text-xs ba-mono">
                                    切り出し: {formatAudioDuration(effectiveDurationSec())} / 全体: {formatAudioDuration(durationSec())} / 推定: 約 {estimatedSizeMb()} MB
                                </div>
                                <Show when={previewAudioUrl()}>
                                    <audio controls src={previewAudioUrl()} style={{ width: "100%" }} />
                                </Show>
                            </div>

                            <Show when={errorMessage()}>
                                <div role="alert" class="ba-alert ba-alert--error">{errorMessage()}</div>
                            </Show>
                            <Show when={statusMessage()}>
                                <div role="status" class="ba-alert ba-alert--info">{statusMessage()}</div>
                            </Show>

                            <button
                                type="button"
                                class="ba-btn ba-btn--primary ba-btn--lg ba-w-full"
                                disabled={isProcessing()}
                                onClick={() => void handleDownloadAudio()}
                            >
                                <ToolIcon name="download" class="w-4 h-4" />
                                {isProcessing()
                                    ? "変換・処理中..."
                                    : `${selectedFormatInfo().label}音声をダウンロード`}
                            </button>
                        </Show>
                    </div>
                </section>
            }
            controls={
                <section class="ba-card" aria-label="音声抽出設定">
                    <div class="ba-card-body" style={{ display: "flex", "flex-direction": "column", gap: "1.1rem" }}>
                        <input
                            ref={fileInputRef}
                            type="file"
                            accept="video/*,audio/*"
                            aria-label="音声を抽出する動画ファイルを選択"
                            style={{ display: "none" }}
                            onChange={(e) => {
                                const f = e.currentTarget.files?.[0];
                                if (f) void loadMediaFile(f);
                                e.currentTarget.value = "";
                            }}
                        />

                        <div
                            role="region"
                            aria-label="動画ドロップエリア"
                            onDragOver={(e) => {
                                e.preventDefault();
                                setIsDragging(true);
                            }}
                            onDragLeave={() => setIsDragging(false)}
                            onDrop={(e) => {
                                e.preventDefault();
                                setIsDragging(false);
                                const f = e.dataTransfer?.files?.[0];
                                if (f) void loadMediaFile(f);
                            }}
                            onClick={() => fileInputRef?.click()}
                            style={{
                                border: isDragging()
                                    ? "2px dashed var(--ba-primary)"
                                    : "2px dashed var(--ba-border-strong)",
                                "border-radius": "var(--ba-radius)",
                                padding: "1.25rem",
                                "text-align": "center",
                                "background-color": isDragging() ? "var(--ba-surface-3)" : "var(--ba-surface-2)",
                                cursor: "pointer",
                            }}
                        >
                            <span class="ba-text-sm ba-font-semibold">
                                {sourceFile()
                                    ? `選択中: ${sourceFile()!.name}`
                                    : "タップまたはドロップで動画を選択（外部送信なし）"}
                            </span>
                        </div>

                        <div class="ba-stack-2">
                            <div class="ba-text-xs ba-font-bold">出力ファイル形式</div>
                            <div class="ba-grid-cols-2 sm:grid-cols-4 gap-1.5" role="group" aria-label="出力ファイル形式">
                                <For each={AUDIO_FORMAT_OPTIONS}>
                                    {(fmt) => (
                                        <button
                                            type="button"
                                            class={`ba-btn ba-btn--sm ${
                                                outputFormat() === fmt.id ? "ba-btn--primary" : "ba-btn--outline"
                                            }`}
                                            onClick={() => setOutputFormat(fmt.id)}
                                        >
                                            {fmt.label}
                                        </button>
                                    )}
                                </For>
                            </div>
                            <p class="ba-text-xs" style={{ color: "var(--ba-text-muted)" }}>
                                {selectedFormatInfo().note}
                                <Show when={outputFormat() === "m4a" && !m4aSupported()}>
                                    <span>（このブラウザでは M4A 非対応のため MP3/WAV を推奨）</span>
                                </Show>
                            </p>
                        </div>

                        <div class="ba-stack-2">
                            <div class="ba-text-xs ba-font-bold">チャンネル・音量</div>
                            <div class="ba-flex ba-flex-wrap ba-gap-2">
                                <button
                                    type="button"
                                    class={`ba-btn ba-btn--sm ${!mono() ? "ba-btn--primary" : "ba-btn--outline"}`}
                                    onClick={() => setMono(false)}
                                >
                                    ステレオ維持
                                </button>
                                <button
                                    type="button"
                                    class={`ba-btn ba-btn--sm ${mono() ? "ba-btn--primary" : "ba-btn--outline"}`}
                                    onClick={() => setMono(true)}
                                >
                                    モノラル化（軽量）
                                </button>
                                <button
                                    type="button"
                                    class={`ba-btn ba-btn--sm ${normalize() ? "ba-btn--primary" : "ba-btn--outline"}`}
                                    onClick={() => setNormalize((v) => !v)}
                                >
                                    音量ノーマライズ
                                </button>
                            </div>
                        </div>

                        <div class="ba-stack-2">
                            <div class="ba-flex ba-items-center ba-justify-between ba-gap-2">
                                <span class="ba-text-xs ba-font-bold">切り出し範囲（開始〜終了秒）</span>
                                <button
                                    type="button"
                                    class="ba-btn ba-btn--xs ba-btn--outline"
                                    onClick={() => {
                                        setTrimStartSec(0);
                                        setTrimEndSec(Math.round(durationSec() * 10) / 10);
                                    }}
                                >
                                    全範囲に戻す
                                </button>
                            </div>
                            <div class="ba-grid-cols-2 ba-gap-2">
                                <label class="ba-field">
                                    <span class="ba-text-xs">開始 (秒)</span>
                                    <input
                                        type="number"
                                        aria-label="開始秒"
                                        class="ba-input"
                                        min="0"
                                        step="0.1"
                                        value={trimStartSec()}
                                        onInput={(e) => {
                                            const maxVal = durationSec() > 0 ? durationSec() : 86400;
                                            setTrimStartSec(clampAudioNumber(Number(e.currentTarget.value), 0, maxVal, 0));
                                        }}
                                    />
                                </label>
                                <label class="ba-field">
                                    <span class="ba-text-xs">終了 (秒・0で末尾まで)</span>
                                    <input
                                        type="number"
                                        aria-label="終了秒"
                                        class="ba-input"
                                        min="0"
                                        step="0.1"
                                        value={trimEndSec()}
                                        onInput={(e) => {
                                            const maxVal = durationSec() > 0 ? durationSec() : 86400;
                                            setTrimEndSec(clampAudioNumber(Number(e.currentTarget.value), 0, maxVal, 0));
                                        }}
                                    />
                                </label>
                            </div>
                        </div>

                        <details class="ba-details">
                            <summary class="ba-details-summary ba-text-xs ba-font-bold ba-cursor-pointer">
                                詳細設定（フェードイン・フェードアウト）
                            </summary>
                            <div class="ba-pt-3" style={{ display: "flex", "flex-direction": "column", gap: "0.85rem" }}>
                                <label class="ba-flex ba-flex-col ba-gap-1 ba-text-xs">
                                    <span>フェードイン ({fadeInSec().toFixed(1)}秒)</span>
                                    <input
                                        type="range"
                                        aria-label="フェードイン秒数"
                                        class="ba-range"
                                        min="0"
                                        max="5"
                                        step="0.5"
                                        value={fadeInSec()}
                                        onInput={(e) =>
                                            setFadeInSec(clampAudioNumber(Number(e.currentTarget.value), 0, 5, 0))
                                        }
                                    />
                                </label>

                                <label class="ba-flex ba-flex-col ba-gap-1 ba-text-xs">
                                    <span>フェードアウト ({fadeOutSec().toFixed(1)}秒)</span>
                                    <input
                                        type="range"
                                        aria-label="フェードアウト秒数"
                                        class="ba-range"
                                        min="0"
                                        max="5"
                                        step="0.5"
                                        value={fadeOutSec()}
                                        onInput={(e) =>
                                            setFadeOutSec(clampAudioNumber(Number(e.currentTarget.value), 0, 5, 0))
                                        }
                                    />
                                </label>
                            </div>
                        </details>
                    </div>
                </section>
            }
        />
    );
}
