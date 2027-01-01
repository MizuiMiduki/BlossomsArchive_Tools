import { createMemo, createSignal, onSettled, Show } from "solid-js";
import { SimpleToolLayout, SnsShareIconBar } from "../components/SimpleToolLayout";
import ToolIcon from "../components/ToolIcon";
import { usePageI18n } from "../i18n/index";
import { trackEvent } from "../utils/analytics";
import { playPageEntrance } from "../utils/animations";
import {
    clampTrimRange,
    formatAudioTime,
    sliceAudioBufferToWavBlob,
} from "../utils/audioCutter";
import { buildSnsShareLinks, downloadBlobAsFile } from "../utils/snsShare";

export default function AudioCutter() {
    let containerRef: HTMLDivElement | undefined;
    let fileInputRef: HTMLInputElement | undefined;
    let decodedBuffer: AudioBuffer | null = null;
    let audioCtx: AudioContext | null = null;
    let previewUrl: string | null = null;

    const { title, description } = usePageI18n("/audio-cutter", {
        defaultTitle: "音声カット・トリミング（MP3/WAV切り出し）",
        defaultDescription:
            "MP3・WAV・M4Aなどの音声ファイルの開始位置と終了位置を指定して、必要な区間だけをサーバー送信なしで切り出してWAV保存できる無料音声トリミングツールです。",
    });

    const [hasAudio, setHasAudio] = createSignal(false);
    const [fileName, setFileName] = createSignal("trimmed-audio");
    const [durationSec, setDurationSec] = createSignal(0);
    const [startInput, setStartInput] = createSignal("0");
    const [endInput, setEndInput] = createSignal("0");
    const [audioSrc, setAudioSrc] = createSignal("");
    const [statusMessage, setStatusMessage] = createSignal("");
    const [errorMessage, setErrorMessage] = createSignal("");

    onSettled(() => {
        if (containerRef) playPageEntrance(containerRef);
        return () => {
            if (previewUrl) URL.revokeObjectURL(previewUrl);
            void audioCtx?.close();
        };
    });

    const trimRange = createMemo(() => {
        const s = startInput().trim() === "" ? 0 : Number(startInput());
        const e = endInput().trim() === "" ? durationSec() : Number(endInput());
        return clampTrimRange(s, e, durationSec());
    });

    const shareLinks = createMemo(() =>
        buildSnsShareLinks(`${title()} | BlossomsArchive Tools`, "/audio-cutter/"),
    );

    const handleFile = async (file: File) => {
        setErrorMessage("");
        setStatusMessage("");
        try {
            if (!audioCtx) {
                const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
                audioCtx = new Ctx();
            }
            const arr = await file.arrayBuffer();
            const buf = await audioCtx.decodeAudioData(arr);
            decodedBuffer = buf;
            setDurationSec(buf.duration);
            setStartInput("0");
            setEndInput(buf.duration.toFixed(1));
            setFileName(file.name.replace(/\.[^.]+$/, "") || "trimmed-audio");
            if (previewUrl) URL.revokeObjectURL(previewUrl);
            previewUrl = URL.createObjectURL(file);
            setAudioSrc(previewUrl);
            setHasAudio(true);
        } catch {
            setErrorMessage("音声ファイルのデコードに失敗しました。別の音声形式をお試しください。");
        }
    };

    const handleExportWav = () => {
        if (!decodedBuffer) return;
        const r = trimRange();
        const blob = sliceAudioBufferToWavBlob(decodedBuffer, r.startSec, r.endSec);
        downloadBlobAsFile(blob, `${fileName()}_cut.wav`);
        trackEvent("tool_download", { tool: "audio-cutter", format: "wav" });
        setStatusMessage(
            `${formatAudioTime(r.startSec)} 〜 ${formatAudioTime(r.endSec)} を WAV で保存しました。`,
        );
    };

    return (
        <SimpleToolLayout
            containerRef={(el) => {
                containerRef = el;
            }}
            toolPath="/audio-cutter"
            nextActions={[
                { label: "動画から音声抽出", href: "/video-to-audio/" },
                { label: "動画・音声カット編集", href: "/video-editor/" },
                { label: "BPMディレイ換算機", href: "/bpm-calculator/" },
            ]}
            title={title()}
            description={description()}
            preview={
                <section class="ba-card" aria-label="音声トリミングプレビュー">
                    <div class="ba-card-body ba-stack-4">
                        <Show
                            when={hasAudio()}
                            fallback={
                                <div class="ba-surface-muted ba-stack-2" style={{ padding: "2rem", "text-align": "center", "border-radius": "var(--ba-radius-sm)" }}>
                                    <p class="ba-text-sm ba-text-muted">音声ファイルを選択すると切り出し範囲を設定できます</p>
                                    <button
                                        type="button"
                                        class="ba-btn ba-btn--primary ba-btn--sm"
                                        onClick={() => fileInputRef?.click()}
                                    >
                                        音声ファイルを選択
                                    </button>
                                </div>
                            }
                        >
                            <div class="ba-surface-muted ba-stack-2" style={{ padding: "1rem", "border-radius": "var(--ba-radius-sm)" }}>
                                <div class="ba-text-xs ba-text-muted">切り出し範囲</div>
                                <div class="ba-mono ba-font-black ba-text-primary" style={{ "font-size": "1.6rem" }} data-testid="audio-range">
                                    {formatAudioTime(trimRange().startSec)} 〜 {formatAudioTime(trimRange().endSec)}
                                </div>
                                <div class="ba-text-xs ba-text-muted ba-mono">
                                    出力長さ: {(trimRange().endSec - trimRange().startSec).toFixed(1)} 秒 / 全体 {durationSec().toFixed(1)} 秒
                                </div>
                                <audio controls src={audioSrc()} style={{ width: "100%", "margin-top": "0.5rem" }} />
                            </div>

                            <Show when={errorMessage()}>
                                <div role="alert" class="ba-alert ba-alert--error">{errorMessage()}</div>
                            </Show>
                            <Show when={statusMessage()}>
                                <div role="status" class="ba-alert ba-alert--info">{statusMessage()}</div>
                            </Show>

                            <div class="ba-flex ba-flex-wrap ba-gap-2 ba-items-center">
                                <button
                                    type="button"
                                    class="ba-btn ba-btn--primary ba-btn--sm"
                                    onClick={handleExportWav}
                                >
                                    <ToolIcon name="download" class="w-4 h-4" />
                                    選択区間をWAVで保存
                                </button>
                                <SnsShareIconBar links={shareLinks()} />
                            </div>
                        </Show>
                    </div>
                </section>
            }
            controls={
                <section class="ba-card" aria-label="トリミング設定">
                    <div class="ba-card-body ba-stack-4">
                        <input
                            ref={fileInputRef}
                            type="file"
                            accept="audio/*"
                            aria-label="カットする音声ファイルを選択"
                            style={{ display: "none" }}
                            onChange={(e) => {
                                const file = e.currentTarget.files?.[0];
                                if (file) void handleFile(file);
                            }}
                        />

                        <button
                            type="button"
                            class="ba-btn ba-btn--outline ba-btn--sm ba-w-full"
                            onClick={() => fileInputRef?.click()}
                        >
                            音声ファイルを選択 (MP3 / WAV / M4A)
                        </button>

                        <div class="ba-grid-2 ba-gap-2">
                            <div class="ba-stack-1">
                                <label class="ba-label" for="audio-start-sec">開始時間 (秒)</label>
                                <input
                                    id="audio-start-sec"
                                    type="number"
                                    min="0"
                                    step="0.1"
                                    class="ba-input ba-mono"
                                    value={startInput()}
                                    onInput={(e) => setStartInput(e.currentTarget.value)}
                                />
                            </div>
                            <div class="ba-stack-1">
                                <label class="ba-label" for="audio-end-sec">終了時間 (秒)</label>
                                <input
                                    id="audio-end-sec"
                                    type="number"
                                    min="0"
                                    step="0.1"
                                    class="ba-input ba-mono"
                                    value={endInput()}
                                    onInput={(e) => setEndInput(e.currentTarget.value)}
                                />
                            </div>
                        </div>
                    </div>
                </section>
            }
        />
    );
}
