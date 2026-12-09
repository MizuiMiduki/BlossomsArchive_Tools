import { For, Show, createEffect, createMemo, createSignal, onSettled } from "solid-js";
import AdSense from "../components/AdSense";
import BudouX from "../components/BudouX";
import { usePageI18n } from "../i18n/index";
import { playPageEntrance } from "../utils/animations";
import {
    detectMizunaQueryParam,
    getMizunaIncomingVideo,
    registerMizunaExporter,
    sendMizunaExportProgress,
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
    extractTimelineThumbnails,
    extractVideoMetadata,
    formatBytes,
    formatDuration,
    getSupportedVideoCodecs,
    renderVideoFrameToCanvas,
    snapTimeToAnchor,
    type CornerPosition,
    type SupportedCodec,
    type VideoAspectPreset,
    type VideoCaptionItem,
    type VideoEditConfig,
    type VideoFilterPreset,
    type VideoFitMode,
    type VideoMetadata,
    type VideoPrivacyMask,
    type VideoQualityPreset,
    type WatermarkPattern,
} from "../utils/videoEditor";

type EditorTool = "speed" | "crop" | "mask" | "caption" | "watermark" | "audio";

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
    let timelineTrackRef: HTMLDivElement | undefined;
    let currentVideoUrl = "";
    let currentResultUrl = "";
    let previewRafId = 0;
    let exportAbortController: AbortController | null = null;
    let lastHandledReceivedAt = 0;
    let maskDrawStart: { x: number; y: number } | null = null;
    let timelineDragMode: "playhead" | "trim-start" | "trim-end" | null = null;

    const [sourceFile, setSourceFile] = createSignal<File | null>(null);
    const [metadata, setMetadata] = createSignal<VideoMetadata | null>(null);
    const [config, setConfig] = createSignal<VideoEditConfig>(createDefaultVideoEditConfig(0));
    const [activeTool, setActiveTool] = createSignal<EditorTool | null>(null);
    const [isPreviewPlaying, setIsPreviewPlaying] = createSignal(false);
    const [previewTime, setPreviewTime] = createSignal(0);
    const [isMaskDrawMode, setIsMaskDrawMode] = createSignal(false);
    const [thumbnails, setThumbnails] = createSignal<string[]>([]);
    const [snapAnchorTime, setSnapAnchorTime] = createSignal<number | null>(null);
    const [isSnappedToAnchor, setIsSnappedToAnchor] = createSignal(false);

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
        return {
            duration: dur,
            startPct,
            endPct,
            widthPct: Math.max(1, endPct - startPct),
            playheadPct,
            outputSec,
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
        setThumbnails([]);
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

            void extractTimelineThumbnails(file, 8).then((thumbs) => {
                if (sourceFile() === file && thumbs.length > 0) {
                    setThumbnails(thumbs);
                }
            });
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
        let lastSentProgress = 0;
        sendMizunaExportProgress(0);
        setErrorMessage("");
        setStatusMessage("書き出し中...");
        exportAbortController = new AbortController();

        try {
            const blob = await exportEditedVideo({
                file,
                config: config(),
                mimeType: selectedMimeType(),
                onProgress: (p) => {
                    setExportProgress(p);
                    const rounded = Math.max(0, Math.min(100, Math.round(p)));
                    if (rounded !== lastSentProgress) {
                        lastSentProgress = rounded;
                        sendMizunaExportProgress(rounded);
                    }
                },
                signal: exportAbortController.signal,
            });
            const ext =
                blob.type.includes("mp4") || selectedMimeType().includes("mp4") ? "mp4" : "webm";
            const baseName = file.name.replace(/\.[^.]+$/, "") || "edited-video";
            const outName = `${baseName}-sns.${ext}`;
            setResultBlob(blob);
            setResultFileName(outName);
            setStatusMessage(`書き出し完了（${formatBytes(blob.size)}）`);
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
        const rawT = clientXToTimelineTime(clientX);
        if (timelineDragMode === "playhead") {
            setIsSnappedToAnchor(false);
            seekPreview(rawT);
            return;
        }
        const snappedResult = snapTimeToAnchor(rawT, snapAnchorTime(), dur);
        setIsSnappedToAnchor(snappedResult.snapped);
        if (timelineDragMode === "trim-start") {
            const next = clampTrimRange(snappedResult.timeSec, config().trimEnd, dur);
            setConfig((prev) => ({ ...prev, ...next }));
            seekPreview(next.trimStart);
            return;
        }
        const next = clampTrimRange(config().trimStart, snappedResult.timeSec, dur);
        setConfig((prev) => ({ ...prev, ...next }));
        seekPreview(next.trimEnd);
    };

    const handleTimelinePointerDown = (
        mode: "playhead" | "trim-start" | "trim-end",
        e: PointerEvent,
    ) => {
        e.stopPropagation();
        timelineDragMode = mode;
        if (mode === "trim-start" || mode === "trim-end") {
            setSnapAnchorTime(previewTime());
        } else {
            setSnapAnchorTime(null);
            setIsSnappedToAnchor(false);
        }
        const el = e.currentTarget as HTMLElement | null;
        if (el && typeof el.setPointerCapture === "function" && e.pointerId !== undefined) {
            try {
                el.setPointerCapture(e.pointerId);
            } catch {
                // ignore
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
        setSnapAnchorTime(null);
        setIsSnappedToAnchor(false);
    };

    const cutBeforePlayhead = () => {
        const dur = metadata()?.duration || 0;
        if (dur <= 0) return;
        const next = clampTrimRange(previewTime(), config().trimEnd, dur);
        setConfig((prev) => ({ ...prev, ...next }));
        setStatusMessage(`${next.trimStart.toFixed(1)}s より前をカットしました。`);
    };

    const cutAfterPlayhead = () => {
        const dur = metadata()?.duration || 0;
        if (dur <= 0) return;
        const next = clampTrimRange(config().trimStart, previewTime(), dur);
        setConfig((prev) => ({ ...prev, ...next }));
        setStatusMessage(`${next.trimEnd.toFixed(1)}s より後ろをカットしました。`);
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

    const addCaptionAtPlayhead = () => {
        const dur = Math.max(0.5, metadata()?.duration || 10);
        const start = clampFinite(previewTime(), 0, Math.max(0, dur - 0.2), 0);
        const end = clampFinite(start + 3, start + 0.2, dur, dur);
        const newCap: VideoCaptionItem = {
            id: `cap-${Date.now()}-${config().captions.length}`,
            text: "",
            startSec: Number(start.toFixed(1)),
            endSec: Number(end.toFixed(1)),
            position: "bottom",
        };
        setConfig((prev) => ({ ...prev, captions: [...prev.captions, newCap] }));
    };

    const updateCaption = (id: string, patch: Partial<VideoCaptionItem>) => {
        setConfig((prev) => ({
            ...prev,
            captions: prev.captions.map((c) => (c.id === id ? { ...c, ...patch } : c)),
        }));
    };

    const removeCaption = (id: string) => {
        setConfig((prev) => ({
            ...prev,
            captions: prev.captions.filter((c) => c.id !== id),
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

    const toggleTool = (tool: EditorTool) => {
        setActiveTool((cur) => (cur === tool ? null : tool));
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

            <video
                ref={hiddenVideoRef}
                playsinline
                preload="auto"
                style={{ display: "none" }}
                aria-hidden="true"
            />

            <div class="ba-stack-4">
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
                    <section
                        class="ba-card ba-stack-3"
                        aria-label="動画タイムラインエディタ"
                        style={{ padding: "0.875rem" }}
                    >
                        {/* コンパクトヘッダー：情報 + クイックミュート + 書き出し */}
                        <div class="ba-flex ba-flex-wrap ba-items-center ba-justify-between ba-gap-2">
                            <div class="ba-flex ba-flex-wrap ba-items-center ba-gap-2">
                                <span
                                    class="ba-badge ba-badge--neutral"
                                    style={{ "font-variant-numeric": "tabular-nums" }}
                                >
                                    {timelineMetrics().outputSec.toFixed(1)}秒 ({outputCanvasSize().width}×
                                    {outputCanvasSize().height})
                                </span>
                                <Show when={!isMizunaEmbed()}>
                                    <button
                                        type="button"
                                        class="ba-btn ba-btn-ghost ba-btn-sm"
                                        onClick={() => fileInputRef?.click()}
                                    >
                                        別の動画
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

                            <div class="ba-flex ba-flex-wrap ba-items-center ba-gap-2">
                                <button
                                    type="button"
                                    class={`ba-btn ba-btn-sm ${
                                        config().muted ? "ba-btn-primary" : "ba-btn-secondary"
                                    }`}
                                    onClick={() => setConfig((prev) => ({ ...prev, muted: !prev.muted }))}
                                >
                                    {config().muted ? "無音 ON" : "音声 ON"}
                                </button>
                                <Show when={!isMizunaEmbed()}>
                                    <button
                                        type="button"
                                        class="ba-btn ba-btn-primary ba-btn-sm"
                                        disabled={isExporting()}
                                        onClick={() => void runExport()}
                                    >
                                        {isExporting() ? `書き出し中 ${exportProgress()}%` : "書き出す"}
                                    </button>
                                    <Show when={resultBlob()}>
                                        <button
                                            type="button"
                                            class="ba-btn ba-btn-secondary ba-btn-sm"
                                            onClick={handleDownloadResult}
                                        >
                                            保存
                                        </button>
                                    </Show>
                                </Show>
                            </div>
                        </div>

                        <Show when={isExporting()}>
                            <div
                                class="ba-stack-1"
                                style={{
                                    padding: "0.5rem 0.75rem",
                                    "border-radius": "0.5rem",
                                    background: "var(--ba-surface-subtle, rgba(99, 102, 241, 0.08))",
                                    border: "1px solid var(--ba-border)",
                                }}
                            >
                                <div class="ba-flex ba-items-center ba-justify-between ba-gap-2">
                                    <span class="ba-text-xs ba-font-bold" style={{ "font-variant-numeric": "tabular-nums" }}>
                                        書き出し中... {exportProgress()}%
                                    </span>
                                    <button
                                        type="button"
                                        class="ba-btn ba-btn-ghost ba-btn-sm"
                                        onClick={() => exportAbortController?.abort()}
                                    >
                                        中止
                                    </button>
                                </div>
                                <div
                                    role="progressbar"
                                    aria-label="動画書き出しの進捗"
                                    aria-valuemin={0}
                                    aria-valuemax={100}
                                    aria-valuenow={exportProgress()}
                                    style={{
                                        height: "6px",
                                        width: "100%",
                                        background: "rgba(148, 163, 184, 0.25)",
                                        "border-radius": "9999px",
                                        overflow: "hidden",
                                    }}
                                >
                                    <div
                                        style={{
                                            height: "100%",
                                            width: `${exportProgress()}%`,
                                            background: "var(--ba-primary)",
                                            transition: "width 0.15s ease-out",
                                        }}
                                    />
                                </div>
                            </div>
                        </Show>

                        {/* 中央プレビューモニター */}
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
                                    "max-height": isMizunaEmbed() ? "42vh" : "50vh",
                                    "object-fit": "contain",
                                    cursor: isMaskDrawMode() ? "crosshair" : "default",
                                    "border-radius": "0.375rem",
                                }}
                            />
                        </div>

                        {/* 再生ボタン＋ここでカット＋タイムコード */}
                        <div class="ba-flex ba-flex-wrap ba-items-center ba-justify-between ba-gap-2">
                            <div class="ba-flex ba-flex-wrap ba-items-center ba-gap-2">
                                <button
                                    type="button"
                                    class="ba-btn ba-btn-secondary ba-btn-sm"
                                    onClick={() => void togglePreviewPlay()}
                                >
                                    {isPreviewPlaying() ? "一時停止" : "再生"}
                                </button>
                                <button
                                    type="button"
                                    class="ba-btn ba-btn-ghost ba-btn-sm"
                                    onClick={cutBeforePlayhead}
                                >
                                    ここで前をカット
                                </button>
                                <button
                                    type="button"
                                    class="ba-btn ba-btn-ghost ba-btn-sm"
                                    onClick={cutAfterPlayhead}
                                >
                                    ここで後ろをカット
                                </button>
                            </div>
                            <span
                                class="ba-text-xs ba-text-muted"
                                style={{ "font-variant-numeric": "tabular-nums" }}
                            >
                                {formatDuration(previewTime())} / {formatDuration(metadata()?.duration || 0)}
                            </span>
                        </div>

                        {/* iMovie / ショート動画風 フィルムストリップ・カットバー（タイムライン） */}
                        <div
                            ref={timelineTrackRef}
                            role="region"
                            aria-label="タイムラインカットバー"
                            onPointerDown={(e) => handleTimelinePointerDown("playhead", e)}
                            onPointerMove={handleTimelinePointerMove}
                            onPointerUp={handleTimelinePointerUp}
                            onPointerCancel={handleTimelinePointerUp}
                            style={{
                                position: "relative",
                                height: "58px",
                                background: "#111318",
                                "border-radius": "0.5rem",
                                overflow: "hidden",
                                border: "1px solid #2a3140",
                                "user-select": "none",
                                "touch-action": "none",
                                cursor: "pointer",
                            }}
                        >
                            {/* フィルムストリップ（連続サムネイル） */}
                            <div
                                style={{
                                    position: "absolute",
                                    inset: 0,
                                    display: "flex",
                                }}
                            >
                                <Show
                                    when={thumbnails().length > 0}
                                    fallback={
                                        <div
                                            style={{
                                                flex: 1,
                                                background:
                                                    "linear-gradient(90deg, #1e293b 0%, #334155 50%, #1e293b 100%)",
                                            }}
                                        />
                                    }
                                >
                                    <For each={thumbnails()}>
                                        {(thumb) => (
                                            <img
                                                src={thumb}
                                                alt=""
                                                aria-hidden="true"
                                                draggable={false}
                                                style={{
                                                    flex: 1,
                                                    width: "0",
                                                    height: "100%",
                                                    "object-fit": "cover",
                                                    "pointer-events": "none",
                                                }}
                                            />
                                        )}
                                    </For>
                                </Show>
                            </div>

                            {/* カット範囲外の暗転マスク（左・右） */}
                            <div
                                style={{
                                    position: "absolute",
                                    left: 0,
                                    top: 0,
                                    bottom: 0,
                                    width: `${timelineMetrics().startPct}%`,
                                    background: "rgba(0, 0, 0, 0.72)",
                                }}
                            />
                            <div
                                style={{
                                    position: "absolute",
                                    right: 0,
                                    top: 0,
                                    bottom: 0,
                                    width: `${Math.max(0, 100 - timelineMetrics().endPct)}%`,
                                    background: "rgba(0, 0, 0, 0.72)",
                                }}
                            />

                            {/* 選択範囲の黄色フレーム */}
                            <div
                                style={{
                                    position: "absolute",
                                    left: `${timelineMetrics().startPct}%`,
                                    width: `${timelineMetrics().widthPct}%`,
                                    top: 0,
                                    bottom: 0,
                                    border: "2px solid #f59e0b",
                                    "box-sizing": "border-box",
                                    "pointer-events": "none",
                                }}
                            />

                            {/* 左トリムハンドル */}
                            <button
                                type="button"
                                aria-label="開始位置ハンドル"
                                onPointerDown={(e) => handleTimelinePointerDown("trim-start", e)}
                                style={{
                                    position: "absolute",
                                    left: `${timelineMetrics().startPct}%`,
                                    top: 0,
                                    bottom: 0,
                                    width: "16px",
                                    transform: "translateX(-50%)",
                                    background: "#f59e0b",
                                    border: "none",
                                    "border-radius": "4px",
                                    cursor: "ew-resize",
                                    "z-index": 3,
                                    padding: 0,
                                }}
                            />

                            {/* 右トリムハンドル */}
                            <button
                                type="button"
                                aria-label="終了位置ハンドル"
                                onPointerDown={(e) => handleTimelinePointerDown("trim-end", e)}
                                style={{
                                    position: "absolute",
                                    left: `${timelineMetrics().endPct}%`,
                                    top: 0,
                                    bottom: 0,
                                    width: "16px",
                                    transform: "translateX(-50%)",
                                    background: "#f59e0b",
                                    border: "none",
                                    "border-radius": "4px",
                                    cursor: "ew-resize",
                                    "z-index": 3,
                                    padding: 0,
                                }}
                            />

                            {/* テロップ配置区間バー */}
                            <For each={config().captions}>
                                {(cap) => {
                                    const dur = timelineMetrics().duration;
                                    const leftPct = clampFinite((cap.startSec / dur) * 100, 0, 100, 0);
                                    const rightPct = clampFinite((cap.endSec / dur) * 100, leftPct, 100, 100);
                                    return (
                                        <div
                                            aria-hidden="true"
                                            style={{
                                                position: "absolute",
                                                left: `${leftPct}%`,
                                                width: `${Math.max(1.5, rightPct - leftPct)}%`,
                                                bottom: "3px",
                                                height: "5px",
                                                background: "#f472b6",
                                                "border-radius": "9999px",
                                                "pointer-events": "none",
                                                "z-index": 2,
                                            }}
                                        />
                                    );
                                }}
                            </For>

                            {/* 見ていた位置のスナップガイド線 */}
                            <Show when={snapAnchorTime() !== null}>
                                <div
                                    aria-hidden="true"
                                    style={{
                                        position: "absolute",
                                        left: `${clampFinite(
                                            ((snapAnchorTime() ?? 0) / timelineMetrics().duration) * 100,
                                            0,
                                            100,
                                            0,
                                        )}%`,
                                        top: 0,
                                        bottom: 0,
                                        width: isSnappedToAnchor() ? "3px" : "2px",
                                        background: isSnappedToAnchor() ? "#38bdf8" : "rgba(56, 189, 248, 0.55)",
                                        "box-shadow": isSnappedToAnchor()
                                            ? "0 0 8px rgba(56, 189, 248, 0.9)"
                                            : "none",
                                        "pointer-events": "none",
                                        "z-index": 4,
                                    }}
                                />
                            </Show>

                            {/* 再生ヘッド（白い縦線） */}
                            <div
                                aria-hidden="true"
                                style={{
                                    position: "absolute",
                                    left: `${timelineMetrics().playheadPct}%`,
                                    top: 0,
                                    bottom: 0,
                                    width: "2px",
                                    background: "#ffffff",
                                    "box-shadow": "0 0 6px rgba(0, 0, 0, 0.8)",
                                    "pointer-events": "none",
                                    "z-index": 4,
                                }}
                            />
                        </div>

                        {/* シンプル1行アイコンツールバー */}
                        <div class="ba-flex ba-flex-wrap ba-items-center ba-gap-2" role="toolbar" aria-label="編集ツール">
                            <For
                                each={[
                                    { id: "speed" as const, label: `速度 (${config().playbackRate}x)` },
                                    { id: "crop" as const, label: `比率 (${config().aspectRatio})` },
                                    {
                                        id: "mask" as const,
                                        label:
                                            config().masks.length > 0
                                                ? `モザイク (${config().masks.length})`
                                                : "モザイク",
                                    },
                                    {
                                        id: "caption" as const,
                                        label:
                                            config().captions.length > 0
                                                ? `テロップ (${config().captions.length})`
                                                : "テロップ",
                                    },
                                    { id: "watermark" as const, label: "透かし・署名" },
                                    { id: "audio" as const, label: "音量・色・画質" },
                                ]}
                            >
                                {(tool) => (
                                    <button
                                        type="button"
                                        aria-pressed={activeTool() === tool.id ? "true" : "false"}
                                        class={`ba-btn ba-btn-sm ${
                                            activeTool() === tool.id ? "ba-btn-primary" : "ba-btn-secondary"
                                        }`}
                                        onClick={() => toggleTool(tool.id)}
                                    >
                                        {tool.label}
                                    </button>
                                )}
                            </For>
                        </div>

                        {/* 選択中ツールのみ表示するコンパクトエリア */}
                        <Show when={activeTool() === "speed"}>
                            <div class="ba-flex ba-flex-wrap ba-items-center ba-gap-2">
                                <For each={PLAYBACK_SPEED_OPTIONS}>
                                    {(spd) => (
                                        <button
                                            type="button"
                                            class={`ba-btn ba-btn-sm ${
                                                config().playbackRate === spd ? "ba-btn-primary" : "ba-btn-secondary"
                                            }`}
                                            onClick={() => setConfig((prev) => ({ ...prev, playbackRate: spd }))}
                                        >
                                            {spd}x
                                        </button>
                                    )}
                                </For>
                            </div>
                        </Show>

                        <Show when={activeTool() === "crop"}>
                            <div class="ba-flex ba-flex-wrap ba-items-center ba-gap-2">
                                <select
                                    aria-label="SNSアスペクト比"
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
                                <select
                                    aria-label="余白の埋め方"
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
                                    class={`ba-btn ba-btn-sm ${config().flipH ? "ba-btn-primary" : "ba-btn-secondary"}`}
                                    onClick={() => setConfig((prev) => ({ ...prev, flipH: !prev.flipH }))}
                                >
                                    左右反転
                                </button>
                            </div>
                        </Show>

                        <Show when={activeTool() === "mask"}>
                            <div class="ba-stack-2">
                                <div class="ba-flex ba-flex-wrap ba-gap-2">
                                    <button
                                        type="button"
                                        class={`ba-btn ba-btn-sm ${
                                            isMaskDrawMode() ? "ba-btn-primary" : "ba-btn-secondary"
                                        }`}
                                        onClick={() => setIsMaskDrawMode((v) => !v)}
                                    >
                                        {isMaskDrawMode() ? "プレビュー上をドラッグ中..." : "画面をなぞって隠す"}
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
                                        <div class="ba-flex ba-flex-wrap ba-items-center ba-gap-2">
                                            <span class="ba-text-xs ba-font-bold">マスク #{idx() + 1}</span>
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
                                            <button
                                                type="button"
                                                class="ba-btn ba-btn-ghost ba-btn-sm"
                                                onClick={() => removeMask(mask.id)}
                                            >
                                                削除
                                            </button>
                                        </div>
                                    )}
                                </For>
                            </div>
                        </Show>

                        <Show when={activeTool() === "caption"}>
                            <div class="ba-stack-2">
                                <div class="ba-flex ba-flex-wrap ba-items-center ba-justify-between ba-gap-2">
                                    <button
                                        type="button"
                                        class="ba-btn ba-btn-primary ba-btn-sm"
                                        onClick={addCaptionAtPlayhead}
                                    >
                                        今の再生位置にテロップを追加
                                    </button>
                                    <span class="ba-text-xs ba-text-muted">
                                        複数追加して表示タイミングを個別に設定できます
                                    </span>
                                </div>
                                <For each={config().captions}>
                                    {(cap, idx) => (
                                        <div
                                            class="ba-stack-2"
                                            style={{
                                                padding: "0.625rem",
                                                border: "1px solid var(--ba-border)",
                                                "border-radius": "0.5rem",
                                            }}
                                        >
                                            <div class="ba-flex ba-items-center ba-justify-between ba-gap-2">
                                                <span class="ba-text-xs ba-font-bold">テロップ #{idx() + 1}</span>
                                                <div class="ba-flex ba-items-center ba-gap-2">
                                                    <select
                                                        aria-label={`テロップ${idx() + 1}の位置`}
                                                        class="ba-select"
                                                        value={cap.position}
                                                        onChange={(e) =>
                                                            updateCaption(cap.id, {
                                                                position: e.currentTarget.value as "bottom" | "top",
                                                            })
                                                        }
                                                    >
                                                        <option value="bottom">下</option>
                                                        <option value="top">上</option>
                                                    </select>
                                                    <button
                                                        type="button"
                                                        class="ba-btn ba-btn-ghost ba-btn-sm"
                                                        onClick={() => removeCaption(cap.id)}
                                                    >
                                                        削除
                                                    </button>
                                                </div>
                                            </div>
                                            <input
                                                type="text"
                                                aria-label={`テロップ${idx() + 1}の文字`}
                                                class="ba-input"
                                                placeholder="表示する文字を入力..."
                                                value={cap.text}
                                                onInput={(e) =>
                                                    updateCaption(cap.id, { text: e.currentTarget.value })
                                                }
                                            />
                                            <div class="ba-flex ba-flex-wrap ba-items-center ba-gap-2">
                                                <label class="ba-flex ba-items-center ba-gap-1 ba-text-xs">
                                                    開始(秒)
                                                    <input
                                                        type="number"
                                                        aria-label={`テロップ${idx() + 1}の開始秒`}
                                                        class="ba-input"
                                                        style={{ width: "76px" }}
                                                        min="0"
                                                        max={metadata()?.duration || 3600}
                                                        step="0.1"
                                                        value={cap.startSec}
                                                        onInput={(e) => {
                                                            const dur = metadata()?.duration || 3600;
                                                            const s = clampFinite(Number(e.currentTarget.value), 0, dur, 0);
                                                            updateCaption(cap.id, {
                                                                startSec: Number(s.toFixed(1)),
                                                                endSec: Math.max(Number(s.toFixed(1)), cap.endSec),
                                                            });
                                                        }}
                                                    />
                                                </label>
                                                <button
                                                    type="button"
                                                    class="ba-btn ba-btn-ghost ba-btn-sm"
                                                    onClick={() => {
                                                        const s = Number(previewTime().toFixed(1));
                                                        updateCaption(cap.id, {
                                                            startSec: s,
                                                            endSec: Math.max(s, cap.endSec),
                                                        });
                                                    }}
                                                >
                                                    現在位置を開始に
                                                </button>
                                                <label class="ba-flex ba-items-center ba-gap-1 ba-text-xs">
                                                    終了(秒)
                                                    <input
                                                        type="number"
                                                        aria-label={`テロップ${idx() + 1}の終了秒`}
                                                        class="ba-input"
                                                        style={{ width: "76px" }}
                                                        min="0"
                                                        max={metadata()?.duration || 3600}
                                                        step="0.1"
                                                        value={cap.endSec}
                                                        onInput={(e) => {
                                                            const dur = metadata()?.duration || 3600;
                                                            const end = clampFinite(
                                                                Number(e.currentTarget.value),
                                                                cap.startSec,
                                                                dur,
                                                                dur,
                                                            );
                                                            updateCaption(cap.id, {
                                                                endSec: Number(end.toFixed(1)),
                                                            });
                                                        }}
                                                    />
                                                </label>
                                                <button
                                                    type="button"
                                                    class="ba-btn ba-btn-ghost ba-btn-sm"
                                                    onClick={() => {
                                                        const end = Math.max(cap.startSec, Number(previewTime().toFixed(1)));
                                                        updateCaption(cap.id, { endSec: end });
                                                    }}
                                                >
                                                    現在位置を終了に
                                                </button>
                                            </div>
                                        </div>
                                    )}
                                </For>
                            </div>
                        </Show>

                        <Show when={activeTool() === "watermark"}>
                            <div class="ba-flex ba-flex-wrap ba-items-center ba-gap-3">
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
                                    透かし
                                </label>
                                <Show when={config().watermarkEnabled}>
                                    <input
                                        type="text"
                                        aria-label="透かし文字"
                                        class="ba-input"
                                        placeholder="@username"
                                        value={config().watermarkText}
                                        onInput={(e) =>
                                            setConfig((prev) => ({ ...prev, watermarkText: e.currentTarget.value }))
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
                                    署名
                                </label>
                                <Show when={config().signatureEnabled}>
                                    <input
                                        type="text"
                                        aria-label="署名テキスト"
                                        class="ba-input"
                                        placeholder="© Name"
                                        value={config().signatureText}
                                        onInput={(e) =>
                                            setConfig((prev) => ({ ...prev, signatureText: e.currentTarget.value }))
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
                                </Show>
                            </div>
                        </Show>

                        <Show when={activeTool() === "audio"}>
                            <div class="ba-flex ba-flex-wrap ba-items-center ba-gap-3">
                                <label class="ba-flex ba-items-center ba-gap-2 ba-text-xs">
                                    音量 {config().volumePercent}%
                                    <input
                                        type="range"
                                        aria-label="音量"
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
                                </label>
                                <label class="ba-flex ba-items-center ba-gap-2 ba-text-xs">
                                    <input
                                        type="checkbox"
                                        checked={config().audioFade}
                                        onChange={(e) =>
                                            setConfig((prev) => ({ ...prev, audioFade: e.currentTarget.checked }))
                                        }
                                    />
                                    音声フェード
                                </label>
                                <select
                                    aria-label="映像フィルター"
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
                        </Show>

                        <Show when={statusMessage()}>
                            <p class="ba-text-xs ba-text-muted" role="status" aria-live="polite" style={{ margin: 0 }}>
                                {statusMessage()}
                            </p>
                        </Show>
                    </section>
                </Show>
            </div>

            <Show when={!isMizunaEmbed()}>
                <AdSense />
            </Show>
        </div>
    );
}
