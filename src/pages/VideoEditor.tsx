import { For, Show, createEffect, createMemo, createSignal, onSettled } from "solid-js";
import AdSense from "../components/AdSense";
import BudouX from "../components/BudouX";
import { usePageI18n } from "../i18n/index";
import { playPageEntrance } from "../utils/animations";
import {
    detectMizunaQueryParam,
    getMizunaIncomingVideo,
    registerMizunaExporter,
    sendMizunaVideoResult,
    useMizunaMode,
    type MizunaEditorPresets,
} from "../utils/mizunaBridge";
import {
    ASPECT_RATIO_OPTIONS,
    FILTER_PRESET_OPTIONS,
    FIT_MODE_OPTIONS,
    PLAYBACK_SPEED_OPTIONS,
    QUALITY_PRESET_MAP,
    calculateCanvasOutputSize,
    clampFinite,
    clampTrimRange,
    createDefaultVideoEditConfig,
    createSafeObjectUrl,
    exportEditedVideo,
    extractVideoMetadata,
    formatBytes,
    formatDuration,
    getSupportedVideoCodecs,
    renderVideoFrameToCanvas,
    type CornerPosition,
    type SupportedCodec,
    type VideoAspectPreset,
    type VideoEditConfig,
    type VideoFilterPreset,
    type VideoFitMode,
    type VideoMetadata,
    type VideoPrivacyMask,
    type VideoQualityPreset,
    type WatermarkPattern,
} from "../utils/videoEditor";

type EditorTab = "trim" | "crop" | "mask" | "overlay" | "audio";

export default function VideoEditor() {
    const { title, description } = usePageI18n("/video-editor", {
        defaultTitle: "SNS動画エディタ・トリミング＆モザイク",
        defaultDescription:
            "SNS投稿向けに動画のカット・比率変換(16:9/9:16/1:1)・余白ぼかし・モザイク隠し・ミュート・倍速・テロップや透かし入れをブラウザ完結で行える無料動画編集ツールです。",
    });

    const isMizunaEmbed = createMemo(() => useMizunaMode() || detectMizunaQueryParam());

    let containerRef: HTMLDivElement | undefined;
    let fileInputRef: HTMLInputElement | undefined;
    let previewCanvasRef: HTMLCanvasElement | undefined;
    let hiddenVideoRef: HTMLVideoElement | undefined;
    let currentVideoUrl = "";
    let currentResultUrl = "";
    let previewRafId = 0;
    let exportAbortController: AbortController | null = null;
    let lastHandledReceivedAt = 0;
    let maskDrawStart: { x: number; y: number } | null = null;
    let timelineTrackRef: HTMLDivElement | undefined;
    let timelineDragMode: "playhead" | "trim-start" | "trim-end" | null = null;

    const [sourceFile, setSourceFile] = createSignal<File | null>(null);
    const [metadata, setMetadata] = createSignal<VideoMetadata | null>(null);
    const [config, setConfig] = createSignal<VideoEditConfig>(createDefaultVideoEditConfig(0));
    const [activeTab, setActiveTab] = createSignal<EditorTab>("trim");
    const [isPreviewPlaying, setIsPreviewPlaying] = createSignal(false);
    const [previewTime, setPreviewTime] = createSignal(0);
    const [isMaskDrawMode, setIsMaskDrawMode] = createSignal(false);

    const [supportedCodecs, setSupportedCodecs] = createSignal<SupportedCodec[]>([]);
    const [selectedMimeType, setSelectedMimeType] = createSignal("video/webm");
    const [isExporting, setIsExporting] = createSignal(false);
    const [exportProgress, setExportProgress] = createSignal(0);
    const [resultBlob, setResultBlob] = createSignal<Blob | null>(null);
    const [resultFileName, setResultFileName] = createSignal("");
    const [statusMessage, setStatusMessage] = createSignal("");
    const [errorMessage, setErrorMessage] = createSignal("");

    const outputCanvasSize = createMemo(() => {
        const meta = metadata();
        const cfg = config();
        const quality = QUALITY_PRESET_MAP[cfg.qualityPreset] ?? QUALITY_PRESET_MAP["sns-720p"];
        const previewMax = Math.min(960, quality.maxDimension);
        return calculateCanvasOutputSize(
            meta?.width || 1280,
            meta?.height || 720,
            cfg.aspectRatio,
            cfg.rotation,
            previewMax,
        );
    });

    const timelineMetrics = createMemo(() => {
        const dur = Math.max(0.1, metadata()?.duration || 0.1);
        const cfg = config();
        const startPct = clampFinite((cfg.trimStart / dur) * 100, 0, 100, 0);
        const endPct = clampFinite((cfg.trimEnd / dur) * 100, startPct, 100, 100);
        const playheadPct = clampFinite((previewTime() / dur) * 100, 0, 100, 0);
        const spanSec = Math.max(0, cfg.trimEnd - cfg.trimStart);
        const outputSec = spanSec / clampFinite(cfg.playbackRate, 0.25, 4, 1);
        const tickCount = 5;
        const ticks = Array.from({ length: tickCount + 1 }, (_, i) => ({
            pct: (i / tickCount) * 100,
            label: formatDuration((dur * i) / tickCount),
        }));
        return {
            duration: dur,
            startPct,
            endPct,
            widthPct: Math.max(1, endPct - startPct),
            playheadPct,
            spanSec,
            outputSec,
            ticks,
        };
    });

    const drawCurrentPreview = () => {
        if (!previewCanvasRef || !hiddenVideoRef) return;
        const size = outputCanvasSize();
        if (previewCanvasRef.width !== size.width || previewCanvasRef.height !== size.height) {
            previewCanvasRef.width = size.width;
            previewCanvasRef.height = size.height;
        }
        const ctx = previewCanvasRef.getContext("2d", { alpha: false });
        if (!ctx) return;
        renderVideoFrameToCanvas(ctx, hiddenVideoRef, size.width, size.height, config());
    };

    const stopPreviewLoop = () => {
        if (previewRafId) {
            cancelAnimationFrame(previewRafId);
            previewRafId = 0;
        }
    };

    const startPreviewLoop = () => {
        stopPreviewLoop();
        const tick = () => {
            if (!hiddenVideoRef || !isPreviewPlaying()) return;
            const cfg = config();
            const dur = metadata()?.duration || hiddenVideoRef.duration || 0;
            const { trimStart, trimEnd } = clampTrimRange(cfg.trimStart, cfg.trimEnd, dur);
            if (hiddenVideoRef.currentTime >= trimEnd - 0.03 || hiddenVideoRef.ended) {
                hiddenVideoRef.currentTime = trimStart;
            }
            setPreviewTime(hiddenVideoRef.currentTime);
            drawCurrentPreview();
            previewRafId = requestAnimationFrame(tick);
        };
        previewRafId = requestAnimationFrame(tick);
    };

    const applyMizunaPresets = (presets?: MizunaEditorPresets) => {
        if (!presets) return;
        setConfig((prev) => ({
            ...prev,
            ...(presets.watermark
                ? {
                      watermarkEnabled: Boolean(presets.watermark.enabled),
                      watermarkText: presets.watermark.text ?? prev.watermarkText,
                      watermarkPattern: presets.watermark.pattern ?? prev.watermarkPattern,
                      watermarkOpacity: clampFinite(
                          presets.watermark.opacity ?? prev.watermarkOpacity,
                          0.05,
                          0.9,
                          prev.watermarkOpacity,
                      ),
                  }
                : {}),
            ...(presets.signature
                ? {
                      signatureEnabled: Boolean(presets.signature.enabled),
                      signatureText: presets.signature.text ?? prev.signatureText,
                      signaturePosition: presets.signature.position ?? prev.signaturePosition,
                      signatureOpacity: clampFinite(
                          presets.signature.opacity ?? prev.signatureOpacity,
                          0.1,
                          1,
                          prev.signatureOpacity,
                      ),
                  }
                : {}),
        }));
    };

    const loadVideoFile = async (file: File, presets?: MizunaEditorPresets) => {
        setErrorMessage("");
        setStatusMessage("");
        setResultBlob(null);
        setIsPreviewPlaying(false);
        stopPreviewLoop();

        if (currentVideoUrl) {
            URL.revokeObjectURL(currentVideoUrl);
            currentVideoUrl = "";
        }

        try {
            const meta = await extractVideoMetadata(file);
            setSourceFile(file);
            setMetadata(meta);
            setConfig(createDefaultVideoEditConfig(meta.duration));
            applyMizunaPresets(presets);
            setPreviewTime(0);

            if (hiddenVideoRef) {
                currentVideoUrl = createSafeObjectUrl(file);
                hiddenVideoRef.src = currentVideoUrl;
                hiddenVideoRef.muted = false;
                hiddenVideoRef.onloadeddata = () => {
                    if (hiddenVideoRef) {
                        hiddenVideoRef.currentTime = 0;
                    }
                    drawCurrentPreview();
                };
            }
            setStatusMessage(`${file.name} (${meta.width}×${meta.height}, ${formatDuration(meta.duration)}) を読み込みました。`);
        } catch (err) {
            setErrorMessage(err instanceof Error ? err.message : "動画の読み込みに失敗しました。");
        }
    };

    const runExport = async (): Promise<{ blob: Blob; fileName: string } | null> => {
        const file = sourceFile();
        if (!file) {
            setErrorMessage("先に動画ファイルを読み込んでください。");
            return null;
        }
        if (isExporting()) return null;

        setIsPreviewPlaying(false);
        stopPreviewLoop();
        if (hiddenVideoRef) {
            hiddenVideoRef.pause();
        }

        setIsExporting(true);
        setExportProgress(0);
        setErrorMessage("");
        setStatusMessage("動画をレンダリング・書き出し中です...");
        exportAbortController = new AbortController();

        try {
            const blob = await exportEditedVideo({
                file,
                config: config(),
                mimeType: selectedMimeType(),
                onProgress: (p) => setExportProgress(p),
                signal: exportAbortController.signal,
            });
            const ext = selectedMimeType().includes("mp4") ? "mp4" : "webm";
            const baseName = file.name.replace(/\.[^.]+$/, "") || "edited-video";
            const outName = `${baseName}-sns.${ext}`;
            setResultBlob(blob);
            setResultFileName(outName);
            setStatusMessage(`書き出しが完了しました（${formatBytes(blob.size)}）。`);
            return { blob, fileName: outName };
        } catch (err) {
            setErrorMessage(err instanceof Error ? err.message : "動画の書き出しに失敗しました。");
            return null;
        } finally {
            setIsExporting(false);
            exportAbortController = null;
        }
    };

    onSettled(() => {
        if (containerRef) {
            playPageEntrance(containerRef);
        }

        const codecs = getSupportedVideoCodecs();
        setSupportedCodecs(codecs);
        if (codecs.length > 0) {
            setSelectedMimeType(codecs[0].mimeType);
        }

        const unregisterExporter = registerMizunaExporter({
            label: "編集済み動画を Mizuna に反映",
            mediaType: "video",
            exportImage: async () => {
                const existing = resultBlob();
                if (existing && resultFileName()) {
                    return { blob: existing, fileName: resultFileName() };
                }
                return runExport();
            },
        });

        return () => {
            unregisterExporter();
            stopPreviewLoop();
            if (exportAbortController) {
                exportAbortController.abort();
            }
            if (currentVideoUrl) {
                URL.revokeObjectURL(currentVideoUrl);
            }
            if (currentResultUrl) {
                URL.revokeObjectURL(currentResultUrl);
            }
        };
    });

    createEffect(
        () => getMizunaIncomingVideo(),
        (incoming) => {
            if (!incoming || incoming.receivedAt === lastHandledReceivedAt) return;
            lastHandledReceivedAt = incoming.receivedAt;
            void loadVideoFile(incoming.file, incoming.presets);
        },
    );

    createEffect(
        () => config(),
        (cfg) => {
            if (hiddenVideoRef) {
                hiddenVideoRef.playbackRate = clampFinite(cfg.playbackRate, 0.25, 4, 1);
                hiddenVideoRef.muted = cfg.muted || cfg.volumePercent <= 0;
                hiddenVideoRef.volume = clampFinite(cfg.volumePercent / 100, 0, 1, 1);
            }
            drawCurrentPreview();
        },
    );

    const togglePreviewPlay = async () => {
        if (!hiddenVideoRef || !sourceFile()) return;
        if (isPreviewPlaying()) {
            hiddenVideoRef.pause();
            setIsPreviewPlaying(false);
            stopPreviewLoop();
            return;
        }
        const cfg = config();
        const dur = metadata()?.duration || hiddenVideoRef.duration || 0;
        const { trimStart, trimEnd } = clampTrimRange(cfg.trimStart, cfg.trimEnd, dur);
        if (hiddenVideoRef.currentTime < trimStart || hiddenVideoRef.currentTime >= trimEnd) {
            hiddenVideoRef.currentTime = trimStart;
        }
        hiddenVideoRef.playbackRate = clampFinite(cfg.playbackRate, 0.25, 4, 1);
        hiddenVideoRef.muted = cfg.muted || cfg.volumePercent <= 0;
        hiddenVideoRef.volume = clampFinite(cfg.volumePercent / 100, 0, 1, 1);
        await hiddenVideoRef.play();
        setIsPreviewPlaying(true);
        startPreviewLoop();
    };

    const seekPreview = (timeSec: number) => {
        if (!hiddenVideoRef || !metadata()) return;
        const clamped = clampFinite(timeSec, 0, metadata()!.duration, 0);
        hiddenVideoRef.currentTime = clamped;
        setPreviewTime(clamped);
        window.setTimeout(() => drawCurrentPreview(), 40);
    };

    const clientXToTimelineTime = (clientX: number): number => {
        const dur = metadata()?.duration || 0;
        if (!timelineTrackRef || dur <= 0) return 0;
        const rect = timelineTrackRef.getBoundingClientRect();
        if (rect.width <= 0) return 0;
        const ratio = clampFinite((clientX - rect.left) / rect.width, 0, 1, 0);
        return Number((ratio * dur).toFixed(2));
    };

    const applyTimelineDragAt = (clientX: number) => {
        if (!timelineDragMode) return;
        const dur = metadata()?.duration || 0;
        if (dur <= 0) return;
        const t = clientXToTimelineTime(clientX);
        if (timelineDragMode === "playhead") {
            seekPreview(t);
            return;
        }
        if (timelineDragMode === "trim-start") {
            const next = clampTrimRange(t, config().trimEnd, dur);
            setConfig((prev) => ({ ...prev, ...next }));
            seekPreview(next.trimStart);
            return;
        }
        const next = clampTrimRange(config().trimStart, t, dur);
        setConfig((prev) => ({ ...prev, ...next }));
        seekPreview(next.trimEnd);
    };

    const handleTimelinePointerDown = (
        mode: "playhead" | "trim-start" | "trim-end",
        e: PointerEvent,
    ) => {
        e.stopPropagation();
        timelineDragMode = mode;
        const el = e.currentTarget as HTMLElement | null;
        if (el && typeof el.setPointerCapture === "function" && e.pointerId !== undefined) {
            try {
                el.setPointerCapture(e.pointerId);
            } catch {
                // ignore in test/jsdom
            }
        }
        applyTimelineDragAt(e.clientX);
    };

    const handleTimelinePointerMove = (e: PointerEvent) => {
        if (!timelineDragMode) return;
        applyTimelineDragAt(e.clientX);
    };

    const handleTimelinePointerUp = () => {
        timelineDragMode = null;
    };

    const setInPointAtPlayhead = () => {
        const dur = metadata()?.duration || 0;
        if (dur <= 0) return;
        const next = clampTrimRange(previewTime(), config().trimEnd, dur);
        setConfig((prev) => ({ ...prev, ...next }));
        setStatusMessage(`開始点 (IN) を ${next.trimStart.toFixed(1)}s に設定しました。`);
    };

    const setOutPointAtPlayhead = () => {
        const dur = metadata()?.duration || 0;
        if (dur <= 0) return;
        const next = clampTrimRange(config().trimStart, previewTime(), dur);
        setConfig((prev) => ({ ...prev, ...next }));
        setStatusMessage(`終了点 (OUT) を ${next.trimEnd.toFixed(1)}s に設定しました。`);
    };

    const addCenterMask = () => {
        const newMask: VideoPrivacyMask = {
            id: `mask-${Date.now()}-${config().masks.length}`,
            x: 0.35,
            y: 0.35,
            width: 0.3,
            height: 0.2,
            mode: "mosaic",
            strength: 18,
        };
        setConfig((prev) => ({ ...prev, masks: [...prev.masks, newMask] }));
    };

    const updateMask = (id: string, patch: Partial<VideoPrivacyMask>) => {
        setConfig((prev) => ({
            ...prev,
            masks: prev.masks.map((m) => (m.id === id ? { ...m, ...patch } : m)),
        }));
    };

    const removeMask = (id: string) => {
        setConfig((prev) => ({
            ...prev,
            masks: prev.masks.filter((m) => m.id !== id),
        }));
    };

    const handleCanvasPointerDown = (e: PointerEvent) => {
        if (!isMaskDrawMode() || !previewCanvasRef) return;
        const rect = previewCanvasRef.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) return;
        maskDrawStart = {
            x: clampFinite((e.clientX - rect.left) / rect.width, 0, 1, 0),
            y: clampFinite((e.clientY - rect.top) / rect.height, 0, 1, 0),
        };
    };

    const handleCanvasPointerUp = (e: PointerEvent) => {
        if (!isMaskDrawMode() || !maskDrawStart || !previewCanvasRef) return;
        const rect = previewCanvasRef.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) {
            maskDrawStart = null;
            return;
        }
        const endX = clampFinite((e.clientX - rect.left) / rect.width, 0, 1, 0);
        const endY = clampFinite((e.clientY - rect.top) / rect.height, 0, 1, 0);
        const x = Math.min(maskDrawStart.x, endX);
        const y = Math.min(maskDrawStart.y, endY);
        const width = Math.max(0.08, Math.abs(endX - maskDrawStart.x));
        const height = Math.max(0.08, Math.abs(endY - maskDrawStart.y));
        maskDrawStart = null;

        const newMask: VideoPrivacyMask = {
            id: `mask-${Date.now()}-${config().masks.length}`,
            x,
            y,
            width: Math.min(width, 1 - x),
            height: Math.min(height, 1 - y),
            mode: "mosaic",
            strength: 18,
        };
        setConfig((prev) => ({ ...prev, masks: [...prev.masks, newMask] }));
        setIsMaskDrawMode(false);
        setStatusMessage("ドラッグ領域にモザイクマスクを追加しました。");
    };

    const handleDownloadResult = () => {
        const blob = resultBlob();
        if (!blob) return;
        if (currentResultUrl) {
            URL.revokeObjectURL(currentResultUrl);
        }
        currentResultUrl = createSafeObjectUrl(blob);
        const a = document.createElement("a");
        a.href = currentResultUrl;
        a.download = resultFileName() || "edited-video.webm";
        a.click();
    };

    const handleSendToMizuna = () => {
        const blob = resultBlob();
        if (!blob) return;
        const ok = sendMizunaVideoResult(blob, resultFileName() || "edited-video.webm");
        setStatusMessage(
            ok ? "編集済み動画を Mizuna に反映しました。" : "Mizuna 側のウィンドウが見つかりません。",
        );
    };

    return (
        <div
            ref={containerRef}
            class={isMizunaEmbed() ? "ba-flex ba-flex-col" : "ba-page-container"}
            style={isMizunaEmbed() ? { padding: "0.75rem", gap: "0.75rem" } : undefined}
        >
            <Show when={!isMizunaEmbed()}>
                <header class="ba-page-header">
                    <h1 class="ba-page-title">
                        <BudouX text={title()} />
                    </h1>
                    <p class="ba-page-description">
                        <BudouX text={description()} />
                    </p>
                </header>
            </Show>
            <Show when={isMizunaEmbed()}>
                <h1 class="ba-sr-only">{title()}</h1>
            </Show>

            {/* 隠し動画要素（Canvasレンダリングソース） */}
            <video
                ref={hiddenVideoRef}
                playsinline
                preload="auto"
                style={{ display: "none" }}
                aria-hidden="true"
            />

            <div class="ba-stack-5">
                {/* 動画ファイル読み込み */}
                <Show when={!sourceFile()}>
                    <Show
                        when={!isMizunaEmbed()}
                        fallback={
                            <section class="ba-card ba-stack-2" aria-label="Mizuna動画読み込み待機">
                                <h2 class="ba-text-base ba-font-bold" style={{ margin: 0 }}>
                                    Mizuna から動画を読み込み中...
                                </h2>
                                <p class="ba-text-sm ba-text-muted" style={{ margin: 0 }}>
                                    Mizuna から動画データが送信されるまでお待ちください。
                                </p>
                            </section>
                        }
                    >
                        <section class="ba-card ba-stack-4" aria-label="動画ファイル選択">
                            <h2 class="ba-text-base ba-font-bold" style={{ margin: 0 }}>
                                動画ファイルを選択
                            </h2>
                            <div
                                onDragOver={(e) => e.preventDefault()}
                                onDrop={(e) => {
                                    e.preventDefault();
                                    const f = e.dataTransfer?.files?.[0];
                                    if (f) void loadVideoFile(f);
                                }}
                                style={{
                                    border: "2px dashed var(--ba-border)",
                                    "border-radius": "0.75rem",
                                    padding: "2rem 1rem",
                                    "text-align": "center",
                                }}
                            >
                                <p class="ba-text-sm ba-text-muted" style={{ "margin-bottom": "1rem" }}>
                                    MP4 / WebM / MOV などの動画をドラッグ＆ドロップ、またはボタンから選択してください。
                                </p>
                                <input
                                    ref={fileInputRef}
                                    id="video-editor-file-input"
                                    type="file"
                                    accept="video/*"
                                    aria-label="編集する動画ファイルを選択"
                                    style={{ display: "none" }}
                                    onChange={(e) => {
                                        const f = e.currentTarget.files?.[0];
                                        if (f) void loadVideoFile(f);
                                    }}
                                />
                                <button
                                    type="button"
                                    class="ba-btn ba-btn-primary"
                                    onClick={() => fileInputRef?.click()}
                                >
                                    動画ファイルを選択
                                </button>
                            </div>
                        </section>
                    </Show>
                </Show>

                <Show when={errorMessage()}>
                    <div class="ba-alert ba-alert-error" role="alert">
                        <span>{errorMessage()}</span>
                    </div>
                </Show>

                <Show when={sourceFile()}>
                    <div
                        style={{
                            display: "grid",
                            "grid-template-columns": "repeat(auto-fit, minmax(300px, 1fr))",
                            gap: "1rem",
                            "align-items": "start",
                        }}
                    >
                        {/* 左: リアルタイムCanvasプレビュー */}
                        <section class="ba-card ba-stack-3" aria-label="動画プレビュー">
                            <div class="ba-flex ba-flex-wrap ba-items-center ba-justify-between ba-gap-2">
                                <h2 class="ba-text-base ba-font-bold" style={{ margin: 0 }}>
                                    プレビュー ({outputCanvasSize().width}×{outputCanvasSize().height})
                                </h2>
                                <Show when={!isMizunaEmbed()}>
                                    <button
                                        type="button"
                                        class="ba-btn ba-btn-ghost ba-btn-sm"
                                        onClick={() => fileInputRef?.click()}
                                    >
                                        別の動画を開く
                                    </button>
                                    <input
                                        ref={fileInputRef}
                                        type="file"
                                        accept="video/*"
                                        aria-label="別の動画ファイルを選択"
                                        style={{ display: "none" }}
                                        onChange={(e) => {
                                            const f = e.currentTarget.files?.[0];
                                            if (f) void loadVideoFile(f);
                                        }}
                                    />
                                </Show>
                            </div>

                            <div
                                style={{
                                    display: "flex",
                                    "justify-content": "center",
                                    "align-items": "center",
                                    background: "#09090b",
                                    "border-radius": "0.5rem",
                                    padding: "0.5rem",
                                }}
                            >
                                <canvas
                                    ref={previewCanvasRef}
                                    role="img"
                                    aria-label="編集中の動画プレビューキャンバス"
                                    onPointerDown={handleCanvasPointerDown}
                                    onPointerUp={handleCanvasPointerUp}
                                    style={{
                                        "max-width": "100%",
                                        "max-height": isMizunaEmbed() ? "44vh" : "56vh",
                                        "object-fit": "contain",
                                        cursor: isMaskDrawMode() ? "crosshair" : "default",
                                        "border-radius": "0.375rem",
                                    }}
                                />
                            </div>

                            <div class="ba-flex ba-flex-wrap ba-items-center ba-justify-between ba-gap-2">
                                <div class="ba-flex ba-flex-wrap ba-items-center ba-gap-2">
                                    <button
                                        type="button"
                                        class="ba-btn ba-btn-ghost ba-btn-sm"
                                        onClick={() => seekPreview(config().trimStart)}
                                    >
                                        先頭へ
                                    </button>
                                    <button
                                        type="button"
                                        class="ba-btn ba-btn-secondary ba-btn-sm"
                                        onClick={() => void togglePreviewPlay()}
                                    >
                                        {isPreviewPlaying() ? "一時停止" : "プレビュー再生"}
                                    </button>
                                    <button
                                        type="button"
                                        class="ba-btn ba-btn-ghost ba-btn-sm"
                                        onClick={() => seekPreview(previewTime() - 1)}
                                    >
                                        -1秒
                                    </button>
                                    <button
                                        type="button"
                                        class="ba-btn ba-btn-ghost ba-btn-sm"
                                        onClick={() => seekPreview(previewTime() + 1)}
                                    >
                                        +1秒
                                    </button>
                                </div>
                                <span
                                    class="ba-text-xs ba-font-bold"
                                    style={{ "font-variant-numeric": "tabular-nums" }}
                                >
                                    {previewTime().toFixed(1)}s / {(metadata()?.duration || 0).toFixed(1)}s
                                </span>
                            </div>
                        </section>

                        {/* 右: SNS編集コントロール */}
                        <section class="ba-card ba-stack-4" aria-label="SNS動画編集メニュー">
                            <h2 class="ba-text-base ba-font-bold" style={{ margin: 0 }}>
                                編集メニュー
                            </h2>

                            <div class="ba-flex ba-flex-wrap ba-gap-2" role="tablist" aria-label="編集カテゴリ">
                                <For
                                    each={[
                                        { id: "trim" as const, label: "カット・速度" },
                                        { id: "crop" as const, label: "比率・回転" },
                                        { id: "mask" as const, label: "モザイク隠し" },
                                        { id: "overlay" as const, label: "テロップ・透かし" },
                                        { id: "audio" as const, label: "音声・色調" },
                                    ]}
                                >
                                    {(tab) => (
                                        <button
                                            type="button"
                                            role="tab"
                                            aria-selected={activeTab() === tab.id ? "true" : "false"}
                                            class={`ba-btn ba-btn-sm ${
                                                activeTab() === tab.id ? "ba-btn-primary" : "ba-btn-secondary"
                                            }`}
                                            onClick={() => setActiveTab(tab.id)}
                                        >
                                            {tab.label}
                                        </button>
                                    )}
                                </For>
                            </div>

                            {/* カット・速度 */}
                            <Show when={activeTab() === "trim"}>
                                <div class="ba-stack-3">
                                    <div class="ba-stack-1">
                                        <label for="trim-start-input" class="ba-text-xs ba-font-bold">
                                            開始時間 (秒): {config().trimStart.toFixed(1)}s
                                        </label>
                                        <input
                                            id="trim-start-input"
                                            type="range"
                                            min="0"
                                            max={Math.max(0.2, metadata()?.duration || 1)}
                                            step="0.1"
                                            value={config().trimStart}
                                            onInput={(e) => {
                                                const next = clampTrimRange(
                                                    Number(e.currentTarget.value),
                                                    config().trimEnd,
                                                    metadata()?.duration || 1,
                                                );
                                                setConfig((prev) => ({ ...prev, ...next }));
                                                seekPreview(next.trimStart);
                                            }}
                                        />
                                    </div>
                                    <div class="ba-stack-1">
                                        <label for="trim-end-input" class="ba-text-xs ba-font-bold">
                                            終了時間 (秒): {config().trimEnd.toFixed(1)}s
                                        </label>
                                        <input
                                            id="trim-end-input"
                                            type="range"
                                            min="0.2"
                                            max={Math.max(0.2, metadata()?.duration || 1)}
                                            step="0.1"
                                            value={config().trimEnd}
                                            onInput={(e) => {
                                                const next = clampTrimRange(
                                                    config().trimStart,
                                                    Number(e.currentTarget.value),
                                                    metadata()?.duration || 1,
                                                );
                                                setConfig((prev) => ({ ...prev, ...next }));
                                            }}
                                        />
                                    </div>
                                    <div class="ba-stack-1">
                                        <span class="ba-text-xs ba-font-bold">再生速度</span>
                                        <div class="ba-flex ba-flex-wrap ba-gap-2">
                                            <For each={PLAYBACK_SPEED_OPTIONS}>
                                                {(spd) => (
                                                    <button
                                                        type="button"
                                                        class={`ba-btn ba-btn-sm ${
                                                            config().playbackRate === spd
                                                                ? "ba-btn-primary"
                                                                : "ba-btn-secondary"
                                                        }`}
                                                        onClick={() =>
                                                            setConfig((prev) => ({ ...prev, playbackRate: spd }))
                                                        }
                                                    >
                                                        {spd}x
                                                    </button>
                                                )}
                                            </For>
                                        </div>
                                    </div>
                                </div>
                            </Show>

                            {/* 比率・回転 */}
                            <Show when={activeTab() === "crop"}>
                                <div class="ba-stack-3">
                                    <div class="ba-stack-1">
                                        <label for="aspect-select" class="ba-text-xs ba-font-bold">
                                            SNSアスペクト比
                                        </label>
                                        <select
                                            id="aspect-select"
                                            class="ba-select"
                                            value={config().aspectRatio}
                                            onChange={(e) =>
                                                setConfig((prev) => ({
                                                    ...prev,
                                                    aspectRatio: e.currentTarget.value as VideoAspectPreset,
                                                }))
                                            }
                                        >
                                            <For each={ASPECT_RATIO_OPTIONS}>
                                                {(opt) => <option value={opt.id}>{opt.label}</option>}
                                            </For>
                                        </select>
                                    </div>
                                    <div class="ba-stack-1">
                                        <label for="fit-mode-select" class="ba-text-xs ba-font-bold">
                                            余白の埋め方
                                        </label>
                                        <select
                                            id="fit-mode-select"
                                            class="ba-select"
                                            value={config().fitMode}
                                            onChange={(e) =>
                                                setConfig((prev) => ({
                                                    ...prev,
                                                    fitMode: e.currentTarget.value as VideoFitMode,
                                                }))
                                            }
                                        >
                                            <For each={FIT_MODE_OPTIONS}>
                                                {(opt) => <option value={opt.id}>{opt.label}</option>}
                                            </For>
                                        </select>
                                    </div>
                                    <div class="ba-flex ba-flex-wrap ba-gap-2">
                                        <button
                                            type="button"
                                            class="ba-btn ba-btn-secondary ba-btn-sm"
                                            onClick={() =>
                                                setConfig((prev) => ({
                                                    ...prev,
                                                    rotation: (((prev.rotation + 90) % 360) as 0 | 90 | 180 | 270),
                                                }))
                                            }
                                        >
                                            90°回転 ({config().rotation}°)
                                        </button>
                                        <button
                                            type="button"
                                            class={`ba-btn ba-btn-sm ${
                                                config().flipH ? "ba-btn-primary" : "ba-btn-secondary"
                                            }`}
                                            onClick={() =>
                                                setConfig((prev) => ({ ...prev, flipH: !prev.flipH }))
                                            }
                                        >
                                            左右反転
                                        </button>
                                    </div>
                                </div>
                            </Show>

                            {/* モザイク隠し */}
                            <Show when={activeTab() === "mask"}>
                                <div class="ba-stack-3">
                                    <div class="ba-flex ba-flex-wrap ba-gap-2">
                                        <button
                                            type="button"
                                            class={`ba-btn ba-btn-sm ${
                                                isMaskDrawMode() ? "ba-btn-primary" : "ba-btn-secondary"
                                            }`}
                                            onClick={() => setIsMaskDrawMode((v) => !v)}
                                        >
                                            {isMaskDrawMode()
                                                ? "プレビュー上をドラッグ中..."
                                                : "プレビューをドラッグして追加"}
                                        </button>
                                        <button
                                            type="button"
                                            class="ba-btn ba-btn-secondary ba-btn-sm"
                                            onClick={addCenterMask}
                                        >
                                            中央に追加
                                        </button>
                                    </div>

                                    <For each={config().masks}>
                                        {(mask, idx) => (
                                            <div
                                                class="ba-stack-2"
                                                style={{
                                                    padding: "0.625rem",
                                                    border: "1px solid var(--ba-border)",
                                                    "border-radius": "0.5rem",
                                                }}
                                            >
                                                <div class="ba-flex ba-justify-between ba-items-center">
                                                    <span class="ba-text-xs ba-font-bold">
                                                        マスク #{idx() + 1}
                                                    </span>
                                                    <button
                                                        type="button"
                                                        class="ba-btn ba-btn-ghost ba-btn-sm"
                                                        onClick={() => removeMask(mask.id)}
                                                    >
                                                        削除
                                                    </button>
                                                </div>
                                                <div class="ba-flex ba-flex-wrap ba-gap-2">
                                                    <select
                                                        aria-label={`マスク${idx() + 1}の種類`}
                                                        class="ba-select"
                                                        value={mask.mode}
                                                        onChange={(e) =>
                                                            updateMask(mask.id, {
                                                                mode: e.currentTarget.value as "mosaic" | "blur",
                                                            })
                                                        }
                                                    >
                                                        <option value="mosaic">モザイク</option>
                                                        <option value="blur">ぼかし</option>
                                                    </select>
                                                    <input
                                                        type="range"
                                                        aria-label={`マスク${idx() + 1}の横位置`}
                                                        min="0"
                                                        max="0.9"
                                                        step="0.02"
                                                        value={mask.x}
                                                        onInput={(e) =>
                                                            updateMask(mask.id, {
                                                                x: clampFinite(Number(e.currentTarget.value), 0, 0.9, 0.3),
                                                            })
                                                        }
                                                    />
                                                    <input
                                                        type="range"
                                                        aria-label={`マスク${idx() + 1}の縦位置`}
                                                        min="0"
                                                        max="0.9"
                                                        step="0.02"
                                                        value={mask.y}
                                                        onInput={(e) =>
                                                            updateMask(mask.id, {
                                                                y: clampFinite(Number(e.currentTarget.value), 0, 0.9, 0.3),
                                                            })
                                                        }
                                                    />
                                                </div>
                                            </div>
                                        )}
                                    </For>
                                </div>
                            </Show>

                            {/* テロップ・透かし */}
                            <Show when={activeTab() === "overlay"}>
                                <div class="ba-stack-3">
                                    <div class="ba-stack-1">
                                        <label for="caption-text-input" class="ba-text-xs ba-font-bold">
                                            テロップ / 一言字幕
                                        </label>
                                        <input
                                            id="caption-text-input"
                                            type="text"
                                            class="ba-input"
                                            placeholder="例: 今日の散歩風景"
                                            value={config().captionText}
                                            onInput={(e) =>
                                                setConfig((prev) => ({ ...prev, captionText: e.currentTarget.value }))
                                            }
                                        />
                                    </div>

                                    <label class="ba-flex ba-items-center ba-gap-2 ba-text-xs">
                                        <input
                                            type="checkbox"
                                            checked={config().watermarkEnabled}
                                            onChange={(e) =>
                                                setConfig((prev) => ({
                                                    ...prev,
                                                    watermarkEnabled: e.currentTarget.checked,
                                                }))
                                            }
                                        />
                                        ウォーターマーク（透かし）を表示
                                    </label>
                                    <Show when={config().watermarkEnabled}>
                                        <div class="ba-flex ba-flex-wrap ba-gap-2">
                                            <input
                                                type="text"
                                                aria-label="透かし文字"
                                                class="ba-input"
                                                placeholder="@username"
                                                value={config().watermarkText}
                                                onInput={(e) =>
                                                    setConfig((prev) => ({
                                                        ...prev,
                                                        watermarkText: e.currentTarget.value,
                                                    }))
                                                }
                                            />
                                            <select
                                                aria-label="透かしパターン"
                                                class="ba-select"
                                                value={config().watermarkPattern}
                                                onChange={(e) =>
                                                    setConfig((prev) => ({
                                                        ...prev,
                                                        watermarkPattern: e.currentTarget.value as WatermarkPattern,
                                                    }))
                                                }
                                            >
                                                <option value="diagonal">斜め</option>
                                                <option value="grid">格子</option>
                                                <option value="center-huge">中央大</option>
                                            </select>
                                        </div>
                                    </Show>

                                    <label class="ba-flex ba-items-center ba-gap-2 ba-text-xs">
                                        <input
                                            type="checkbox"
                                            checked={config().signatureEnabled}
                                            onChange={(e) =>
                                                setConfig((prev) => ({
                                                    ...prev,
                                                    signatureEnabled: e.currentTarget.checked,
                                                }))
                                            }
                                        />
                                        署名クレジットを表示
                                    </label>
                                    <Show when={config().signatureEnabled}>
                                        <div class="ba-flex ba-flex-wrap ba-gap-2">
                                            <input
                                                type="text"
                                                aria-label="署名テキスト"
                                                class="ba-input"
                                                placeholder="© BlossomsArchive"
                                                value={config().signatureText}
                                                onInput={(e) =>
                                                    setConfig((prev) => ({
                                                        ...prev,
                                                        signatureText: e.currentTarget.value,
                                                    }))
                                                }
                                            />
                                            <select
                                                aria-label="署名位置"
                                                class="ba-select"
                                                value={config().signaturePosition}
                                                onChange={(e) =>
                                                    setConfig((prev) => ({
                                                        ...prev,
                                                        signaturePosition: e.currentTarget.value as CornerPosition,
                                                    }))
                                                }
                                            >
                                                <option value="bottom-right">右下</option>
                                                <option value="bottom-left">左下</option>
                                                <option value="top-right">右上</option>
                                                <option value="top-left">左上</option>
                                            </select>
                                        </div>
                                    </Show>
                                </div>
                            </Show>

                            {/* 音声・色調 */}
                            <Show when={activeTab() === "audio"}>
                                <div class="ba-stack-3">
                                    <div class="ba-flex ba-flex-wrap ba-items-center ba-gap-3">
                                        <label class="ba-flex ba-items-center ba-gap-2 ba-text-xs ba-font-bold">
                                            <input
                                                type="checkbox"
                                                checked={config().muted}
                                                onChange={(e) =>
                                                    setConfig((prev) => ({ ...prev, muted: e.currentTarget.checked }))
                                                }
                                            />
                                            音声をミュート（無音化）
                                        </label>
                                        <label class="ba-flex ba-items-center ba-gap-2 ba-text-xs">
                                            <input
                                                type="checkbox"
                                                checked={config().audioFade}
                                                onChange={(e) =>
                                                    setConfig((prev) => ({
                                                        ...prev,
                                                        audioFade: e.currentTarget.checked,
                                                    }))
                                                }
                                            />
                                            開始/終了フェード
                                        </label>
                                    </div>
                                    <div class="ba-stack-1">
                                        <label for="video-volume-slider" class="ba-text-xs ba-font-bold">
                                            音量: {config().volumePercent}%
                                        </label>
                                        <input
                                            id="video-volume-slider"
                                            type="range"
                                            min="0"
                                            max="150"
                                            value={config().volumePercent}
                                            disabled={config().muted}
                                            onInput={(e) =>
                                                setConfig((prev) => ({
                                                    ...prev,
                                                    volumePercent: Math.round(
                                                        clampFinite(Number(e.currentTarget.value), 0, 150, 100),
                                                    ),
                                                }))
                                            }
                                        />
                                    </div>
                                    <div class="ba-stack-1">
                                        <label for="filter-preset-select" class="ba-text-xs ba-font-bold">
                                            映像フィルター
                                        </label>
                                        <select
                                            id="filter-preset-select"
                                            class="ba-select"
                                            value={config().filterPreset}
                                            onChange={(e) =>
                                                setConfig((prev) => ({
                                                    ...prev,
                                                    filterPreset: e.currentTarget.value as VideoFilterPreset,
                                                }))
                                            }
                                        >
                                            <For each={FILTER_PRESET_OPTIONS}>
                                                {(opt) => <option value={opt.id}>{opt.label}</option>}
                                            </For>
                                        </select>
                                    </div>
                                </div>
                            </Show>

                            {/* 書き出しパネル */}
                            <div
                                class="ba-stack-3"
                                style={{
                                    "border-top": "1px solid var(--ba-border)",
                                    "padding-top": "0.875rem",
                                }}
                            >
                                <div class="ba-flex ba-flex-wrap ba-gap-2">
                                    <select
                                        aria-label="書き出し画質"
                                        class="ba-select"
                                        value={config().qualityPreset}
                                        onChange={(e) =>
                                            setConfig((prev) => ({
                                                ...prev,
                                                qualityPreset: e.currentTarget.value as VideoQualityPreset,
                                            }))
                                        }
                                    >
                                        <For each={Object.entries(QUALITY_PRESET_MAP)}>
                                            {([key, val]) => <option value={key}>{val.label}</option>}
                                        </For>
                                    </select>
                                    <Show when={supportedCodecs().length > 0}>
                                        <select
                                            aria-label="出力フォーマット"
                                            class="ba-select"
                                            value={selectedMimeType()}
                                            onChange={(e) => setSelectedMimeType(e.currentTarget.value)}
                                        >
                                            <For each={supportedCodecs()}>
                                                {(c) => <option value={c.mimeType}>{c.label}</option>}
                                            </For>
                                        </select>
                                    </Show>
                                </div>

                                <div class="ba-flex ba-flex-wrap ba-gap-2">
                                    <button
                                        type="button"
                                        class="ba-btn ba-btn-primary"
                                        disabled={isExporting()}
                                        onClick={() => void runExport()}
                                    >
                                        {isExporting() ? `書き出し中 (${exportProgress()}%)` : "編集して書き出す"}
                                    </button>
                                    <Show when={isExporting()}>
                                        <button
                                            type="button"
                                            class="ba-btn ba-btn-ghost ba-btn-sm"
                                            onClick={() => exportAbortController?.abort()}
                                        >
                                            キャンセル
                                        </button>
                                    </Show>
                                    <Show when={resultBlob()}>
                                        <Show when={!isMizunaEmbed()}>
                                            <button
                                                type="button"
                                                class="ba-btn ba-btn-secondary"
                                                onClick={handleDownloadResult}
                                            >
                                                動画をダウンロード
                                            </button>
                                        </Show>
                                        <Show when={isMizunaEmbed()}>
                                            <button
                                                type="button"
                                                class="ba-btn ba-btn-secondary"
                                                onClick={handleSendToMizuna}
                                            >
                                                Mizuna に反映
                                            </button>
                                        </Show>
                                    </Show>
                                </div>

                                <Show when={statusMessage()}>
                                    <p class="ba-text-xs ba-text-muted" role="status" aria-live="polite" style={{ margin: 0 }}>
                                        {statusMessage()}
                                    </p>
                                </Show>
                            </div>
                        </section>
                    </div>

                    {/* 下段: 動画編集ソフト風マルチトラックタイムライン */}
                    <section
                        class="ba-card ba-stack-3"
                        aria-label="マルチトラックタイムライン"
                        style={{
                            background: "#111318",
                            color: "#e2e8f0",
                            border: "1px solid #2a3140",
                        }}
                    >
                        <div class="ba-flex ba-flex-wrap ba-items-center ba-justify-between ba-gap-2">
                            <div class="ba-flex ba-flex-wrap ba-items-center ba-gap-2">
                                <h2 class="ba-text-sm ba-font-bold" style={{ margin: 0, color: "#f8fafc" }}>
                                    タイムライン
                                </h2>
                                <span
                                    class="ba-badge"
                                    style={{
                                        background: "rgba(99, 102, 241, 0.22)",
                                        color: "#c7d2fe",
                                        "font-variant-numeric": "tabular-nums",
                                    }}
                                >
                                    IN {config().trimStart.toFixed(1)}s 〜 OUT {config().trimEnd.toFixed(1)}s（出力{" "}
                                    {timelineMetrics().outputSec.toFixed(1)}s）
                                </span>
                            </div>

                            <div class="ba-flex ba-flex-wrap ba-items-center ba-gap-2">
                                <button
                                    type="button"
                                    class="ba-btn ba-btn-secondary ba-btn-sm"
                                    onClick={setInPointAtPlayhead}
                                >
                                    現在位置をIN点に
                                </button>
                                <button
                                    type="button"
                                    class="ba-btn ba-btn-secondary ba-btn-sm"
                                    onClick={setOutPointAtPlayhead}
                                >
                                    現在位置をOUT点に
                                </button>
                            </div>
                        </div>

                        <div style={{ display: "flex", gap: "0.5rem", "align-items": "stretch" }}>
                            {/* 左: トラックヘッダー列 */}
                            <div
                                style={{
                                    width: "76px",
                                    "flex-shrink": 0,
                                    display: "flex",
                                    "flex-direction": "column",
                                    gap: "6px",
                                    "padding-top": "24px",
                                }}
                            >
                                <div
                                    style={{
                                        height: "44px",
                                        display: "flex",
                                        "align-items": "center",
                                        "justify-content": "center",
                                        background: "#1a1f29",
                                        "border-radius": "0.375rem",
                                        "font-size": "0.75rem",
                                        "font-weight": 700,
                                        color: "#93c5fd",
                                    }}
                                >
                                    V1 映像
                                </div>
                                <div
                                    style={{
                                        height: "34px",
                                        display: "flex",
                                        "align-items": "center",
                                        "justify-content": "center",
                                        background: "#1a1f29",
                                        "border-radius": "0.375rem",
                                        "font-size": "0.75rem",
                                        "font-weight": 700,
                                        color: "#c4b5fd",
                                    }}
                                >
                                    FX 効果
                                </div>
                                <div
                                    style={{
                                        height: "38px",
                                        display: "flex",
                                        "align-items": "center",
                                        "justify-content": "center",
                                        background: "#1a1f29",
                                        "border-radius": "0.375rem",
                                        "font-size": "0.75rem",
                                        "font-weight": 700,
                                        color: config().muted ? "#fca5a5" : "#6ee7b7",
                                    }}
                                >
                                    A1 音声
                                </div>
                            </div>

                            {/* 右: スクラブ・トリム可能トラック領域 */}
                            <div
                                ref={timelineTrackRef}
                                role="region"
                                aria-label="タイムライントラック領域"
                                onPointerDown={(e) => handleTimelinePointerDown("playhead", e)}
                                onPointerMove={handleTimelinePointerMove}
                                onPointerUp={handleTimelinePointerUp}
                                onPointerCancel={handleTimelinePointerUp}
                                style={{
                                    position: "relative",
                                    flex: 1,
                                    "user-select": "none",
                                    "touch-action": "none",
                                    cursor: "pointer",
                                    display: "flex",
                                    "flex-direction": "column",
                                    gap: "6px",
                                }}
                            >
                                {/* タイムルーラー */}
                                <div
                                    style={{
                                        position: "relative",
                                        height: "18px",
                                        "border-bottom": "1px solid #334155",
                                        "font-size": "0.6875rem",
                                        color: "#94a3b8",
                                        "font-variant-numeric": "tabular-nums",
                                    }}
                                >
                                    <For each={timelineMetrics().ticks}>
                                        {(tick, i) => (
                                            <span
                                                style={{
                                                    position: "absolute",
                                                    left: `${tick.pct}%`,
                                                    transform:
                                                        i() === 0
                                                            ? "none"
                                                            : i() === timelineMetrics().ticks.length - 1
                                                              ? "translateX(-100%)"
                                                              : "translateX(-50%)",
                                                    "white-space": "nowrap",
                                                }}
                                            >
                                                {tick.label}
                                            </span>
                                        )}
                                    </For>
                                </div>

                                {/* V1 映像クリップ＆トリムハンドル */}
                                <div
                                    style={{
                                        position: "relative",
                                        height: "44px",
                                        background: "#0f172a",
                                        "border-radius": "0.375rem",
                                        overflow: "hidden",
                                        border: "1px solid #334155",
                                    }}
                                >
                                    {/* トリム外（左） */}
                                    <div
                                        style={{
                                            position: "absolute",
                                            left: 0,
                                            top: 0,
                                            bottom: 0,
                                            width: `${timelineMetrics().startPct}%`,
                                            background: "rgba(2, 6, 23, 0.72)",
                                        }}
                                    />
                                    {/* トリム外（右） */}
                                    <div
                                        style={{
                                            position: "absolute",
                                            right: 0,
                                            top: 0,
                                            bottom: 0,
                                            width: `${Math.max(0, 100 - timelineMetrics().endPct)}%`,
                                            background: "rgba(2, 6, 23, 0.72)",
                                        }}
                                    />
                                    {/* 選択中クリップ */}
                                    <div
                                        style={{
                                            position: "absolute",
                                            left: `${timelineMetrics().startPct}%`,
                                            width: `${timelineMetrics().widthPct}%`,
                                            top: "2px",
                                            bottom: "2px",
                                            background:
                                                "linear-gradient(90deg, rgba(37, 99, 235, 0.55), rgba(99, 102, 241, 0.65))",
                                            border: "1px solid #60a5fa",
                                            "border-radius": "0.25rem",
                                            display: "flex",
                                            "align-items": "center",
                                            "justify-content": "center",
                                            overflow: "hidden",
                                            "pointer-events": "none",
                                        }}
                                    >
                                        <span
                                            style={{
                                                "font-size": "0.75rem",
                                                "font-weight": 600,
                                                color: "#f8fafc",
                                                "white-space": "nowrap",
                                                "text-overflow": "ellipsis",
                                                overflow: "hidden",
                                                padding: "0 14px",
                                            }}
                                        >
                                            {sourceFile()?.name} ({config().playbackRate}x)
                                        </span>
                                    </div>

                                    {/* INトリムハンドル */}
                                    <button
                                        type="button"
                                        aria-label="開始位置(IN)ハンドル"
                                        onPointerDown={(e) => handleTimelinePointerDown("trim-start", e)}
                                        style={{
                                            position: "absolute",
                                            left: `${timelineMetrics().startPct}%`,
                                            top: 0,
                                            bottom: 0,
                                            width: "14px",
                                            transform: "translateX(-50%)",
                                            background: "#f59e0b",
                                            border: "none",
                                            "border-radius": "3px",
                                            cursor: "ew-resize",
                                            "z-index": 3,
                                            padding: 0,
                                        }}
                                    />
                                    {/* OUTトリムハンドル */}
                                    <button
                                        type="button"
                                        aria-label="終了位置(OUT)ハンドル"
                                        onPointerDown={(e) => handleTimelinePointerDown("trim-end", e)}
                                        style={{
                                            position: "absolute",
                                            left: `${timelineMetrics().endPct}%`,
                                            top: 0,
                                            bottom: 0,
                                            width: "14px",
                                            transform: "translateX(-50%)",
                                            background: "#f59e0b",
                                            border: "none",
                                            "border-radius": "3px",
                                            cursor: "ew-resize",
                                            "z-index": 3,
                                            padding: 0,
                                        }}
                                    />
                                </div>

                                {/* FX 効果・モザイク・テロップトラック */}
                                <div
                                    style={{
                                        position: "relative",
                                        height: "34px",
                                        background: "#0f172a",
                                        "border-radius": "0.375rem",
                                        border: "1px solid #334155",
                                        display: "flex",
                                        "align-items": "center",
                                        gap: "6px",
                                        padding: "0 8px",
                                        overflow: "hidden",
                                    }}
                                >
                                    <button
                                        type="button"
                                        class="ba-badge"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            setActiveTab("mask");
                                        }}
                                        style={{
                                            background:
                                                config().masks.length > 0
                                                    ? "rgba(139, 92, 246, 0.35)"
                                                    : "rgba(148, 163, 184, 0.14)",
                                            color: "#e9d5ff",
                                            border: "1px solid rgba(167, 139, 250, 0.45)",
                                            cursor: "pointer",
                                        }}
                                    >
                                        モザイク {config().masks.length}件
                                    </button>
                                    <button
                                        type="button"
                                        class="ba-badge"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            setActiveTab("overlay");
                                        }}
                                        style={{
                                            background: config().captionText.trim()
                                                ? "rgba(236, 72, 153, 0.35)"
                                                : "rgba(148, 163, 184, 0.14)",
                                            color: "#fbcfe8",
                                            border: "1px solid rgba(244, 114, 182, 0.45)",
                                            cursor: "pointer",
                                        }}
                                    >
                                        {config().captionText.trim()
                                            ? `テロップ: ${config().captionText.trim()}`
                                            : "テロップなし"}
                                    </button>
                                    <button
                                        type="button"
                                        class="ba-badge"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            setActiveTab("crop");
                                        }}
                                        style={{
                                            background: "rgba(56, 189, 248, 0.2)",
                                            color: "#bae6fd",
                                            border: "1px solid rgba(56, 189, 248, 0.4)",
                                            cursor: "pointer",
                                        }}
                                    >
                                        比率 {config().aspectRatio}
                                    </button>
                                </div>

                                {/* A1 音声トラック */}
                                <div
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        setActiveTab("audio");
                                    }}
                                    style={{
                                        position: "relative",
                                        height: "38px",
                                        background: "#0f172a",
                                        "border-radius": "0.375rem",
                                        border: "1px solid #334155",
                                        overflow: "hidden",
                                    }}
                                >
                                    <div
                                        style={{
                                            position: "absolute",
                                            left: `${timelineMetrics().startPct}%`,
                                            width: `${timelineMetrics().widthPct}%`,
                                            top: "2px",
                                            bottom: "2px",
                                            background: config().muted
                                                ? "rgba(239, 68, 68, 0.2)"
                                                : "rgba(16, 185, 129, 0.28)",
                                            border: `1px solid ${config().muted ? "#f87171" : "#34d399"}`,
                                            "border-radius": "0.25rem",
                                            display: "flex",
                                            "align-items": "center",
                                            "justify-content": "space-between",
                                            padding: "0 8px",
                                            gap: "2px",
                                        }}
                                    >
                                        <span
                                            style={{
                                                "font-size": "0.7rem",
                                                "font-weight": 700,
                                                color: config().muted ? "#fca5a5" : "#a7f3d0",
                                                "white-space": "nowrap",
                                            }}
                                        >
                                            {config().muted
                                                ? "MUTE (無音)"
                                                : `音量 ${config().volumePercent}%${
                                                      config().audioFade ? " / フェード" : ""
                                                  }`}
                                        </span>
                                    </div>
                                </div>

                                {/* 再生ヘッド（赤い縦線） */}
                                <div
                                    aria-hidden="true"
                                    style={{
                                        position: "absolute",
                                        left: `${timelineMetrics().playheadPct}%`,
                                        top: 0,
                                        bottom: 0,
                                        width: "2px",
                                        background: "#ef4444",
                                        "pointer-events": "none",
                                        "z-index": 4,
                                    }}
                                >
                                    <div
                                        style={{
                                            position: "absolute",
                                            top: "2px",
                                            left: "-5px",
                                            width: "12px",
                                            height: "12px",
                                            background: "#ef4444",
                                            "border-radius": "2px",
                                            transform: "rotate(45deg)",
                                        }}
                                    />
                                </div>
                            </div>
                        </div>
                    </section>
                </Show>
            </div>

            <Show when={!isMizunaEmbed()}>
                <AdSense />
            </Show>
        </div>
    );
}
