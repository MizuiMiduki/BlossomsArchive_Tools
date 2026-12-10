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
    getActiveClips,
    getSupportedVideoCodecs,
    getTotalClipsDuration,
    removeClipSegment,
    renderVideoFrameToCanvas,
    snapTimeToAnchor,
    splitClipsAtTime,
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

type EditorTool = "crop" | "mask" | "caption" | "watermark" | "audio";

export default function VideoEditor() {
    const { title, description } = usePageI18n("/video-editor", {
        defaultTitle: "SNS動画エディタ・トリミング＆モザイク",
        defaultDescription:
            "SNS投稿向けに動画のカット・比率変換(16:9/9:16/1:1)・余白ぼかし・モザイク隠し・ミュート・倍速・テロップや透かし入れをブラウザ完結で行える無料動画編集ツールです。",
    });

    const isMizunaEmbed = createMemo(() => useMizunaMode() || detectMizunaQueryParam());

    let containerRef: HTMLDivElement | undefined;
    let fileInputRef: HTMLInputElement | undefined;
    let bgmInputRef: HTMLInputElement | undefined;
    let previewCanvasRef: HTMLCanvasElement | undefined;
    let hiddenVideoRef: HTMLVideoElement | undefined;
    let hiddenAudioRef: HTMLAudioElement | undefined;
    let timelineTrackRef: HTMLDivElement | undefined;
    let currentVideoUrl = "";
    let currentBgmUrl = "";
    let currentResultUrl = "";
    let previewRafId = 0;
    let exportAbortController: AbortController | null = null;
    let lastHandledReceivedAt = 0;
    let maskDrawStart: { x: number; y: number } | null = null;
    let timelineDragMode:
        | "playhead"
        | "trim-start"
        | "trim-end"
        | "caption"
        | "caption-start"
        | "caption-end"
        | "bgm"
        | null = null;
    let dragCaptionTarget: { id: string; grabOffsetSec: number; spanSec: number } | null = null;
    let dragBgmGrabOffsetSec = 0;
    let pendingSeekTime: number | null = null;
    let pendingSeekTimer: number | null = null;
    let lastSeekDispatchAt = 0;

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
    const [selectedClipId, setSelectedClipId] = createSignal<string>("clip-0");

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
        const clips = getActiveClips(cfg, dur);
        const firstStart = clips[0]?.startSec ?? cfg.trimStart;
        const lastEnd = clips[clips.length - 1]?.endSec ?? cfg.trimEnd;
        const startPct = clampFinite((firstStart / dur) * 100, 0, 100, 0);
        const endPct = clampFinite((lastEnd / dur) * 100, startPct, 100, 100);
        const playheadPct = clampFinite((previewTime() / dur) * 100, 0, 100, 0);
        const outputSec = getTotalClipsDuration(clips, cfg.playbackRate);
        const tickCount = 5;
        const ticks = Array.from({ length: tickCount + 1 }, (_, i) => ({
            pct: (i / tickCount) * 100,
            label: formatDuration((dur * i) / tickCount),
        }));
        const mappedClips = clips.map((clip) => {
            const leftPct = clampFinite((clip.startSec / dur) * 100, 0, 100, 0);
            const rightPct = clampFinite((clip.endSec / dur) * 100, leftPct, 100, 100);
            return {
                ...clip,
                leftPct,
                widthPct: Math.max(1.5, rightPct - leftPct),
            };
        });
        return {
            duration: dur,
            clips: mappedClips,
            startPct,
            endPct,
            widthPct: Math.max(1, endPct - startPct),
            playheadPct,
            outputSec,
            ticks,
        };
    });

    const drawCurrentPreview = (cfg = config(), size = outputCanvasSize()) => {
        if (!previewCanvasRef || !hiddenVideoRef) return;
        if (previewCanvasRef.width !== size.width || previewCanvasRef.height !== size.height) {
            previewCanvasRef.width = size.width;
            previewCanvasRef.height = size.height;
        }
        const ctx = previewCanvasRef.getContext("2d", { alpha: false });
        if (!ctx) return;
        renderVideoFrameToCanvas(ctx, hiddenVideoRef, size.width, size.height, cfg);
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
            const clips = getActiveClips(cfg, dur);
            const cur = hiddenVideoRef.currentTime;
            const inClip = clips.find((c) => cur >= c.startSec - 0.03 && cur < c.endSec - 0.02);
            if (!inClip) {
                const nextClip = clips.find((c) => c.startSec > cur) ?? clips[0];
                if (nextClip) {
                    hiddenVideoRef.currentTime = nextClip.startSec;
                }
            } else if (hiddenVideoRef.ended) {
                hiddenVideoRef.currentTime = clips[0]?.startSec ?? 0;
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
            const defaultCfg = createDefaultVideoEditConfig(meta.duration);
            setConfig(defaultCfg);
            setSelectedClipId(defaultCfg.clips[0]?.id ?? "clip-0");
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
            clearPendingSeekTimer();
            if (exportAbortController) {
                exportAbortController.abort();
            }
            if (currentVideoUrl) {
                URL.revokeObjectURL(currentVideoUrl);
            }
            if (currentBgmUrl) {
                URL.revokeObjectURL(currentBgmUrl);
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
        () => [config(), outputCanvasSize()] as const,
        ([cfg, size]) => {
            if (hiddenVideoRef) {
                hiddenVideoRef.playbackRate = clampFinite(cfg.playbackRate, 0.25, 4, 1);
                hiddenVideoRef.muted = cfg.muted || cfg.volumePercent <= 0;
                hiddenVideoRef.volume = clampFinite(cfg.volumePercent / 100, 0, 1, 1);
            }
            if (hiddenAudioRef) {
                hiddenAudioRef.volume = clampFinite(cfg.bgm.volumePercent / 100, 0, 1, 0.45);
                hiddenAudioRef.muted = !cfg.bgm.file || cfg.bgm.volumePercent <= 0;
            }
            drawCurrentPreview(cfg, size);
        },
    );

    const togglePreviewPlay = async () => {
        if (!hiddenVideoRef || !sourceFile()) return;
        if (isPreviewPlaying()) {
            hiddenVideoRef.pause();
            hiddenAudioRef?.pause();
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
        if (hiddenAudioRef && cfg.bgm.file && cfg.bgm.volumePercent > 0) {
            const bgmPos = Math.max(0, hiddenVideoRef.currentTime - cfg.bgm.startSec);
            hiddenAudioRef.currentTime = bgmPos;
            hiddenAudioRef.volume = clampFinite(cfg.bgm.volumePercent / 100, 0, 1, 0.45);
            void hiddenAudioRef.play().catch(() => {});
        }
        setIsPreviewPlaying(true);
        startPreviewLoop();
    };

    const clearPendingSeekTimer = () => {
        if (pendingSeekTimer !== null) {
            window.clearTimeout(pendingSeekTimer);
            pendingSeekTimer = null;
        }
    };

    const dispatchVideoSeek = (targetSec: number) => {
        if (!hiddenVideoRef) return;
        lastSeekDispatchAt = performance.now();
        if (Math.abs(hiddenVideoRef.currentTime - targetSec) > 0.005) {
            hiddenVideoRef.currentTime = targetSec;
        }
        drawCurrentPreview();
    };

    const seekPreview = (timeSec: number) => {
        if (!hiddenVideoRef || !metadata()) return;
        const clamped = clampFinite(timeSec, 0, metadata()!.duration, 0);
        setPreviewTime(clamped);

        const elapsedSinceDispatch = performance.now() - lastSeekDispatchAt;
        if (hiddenVideoRef.seeking && elapsedSinceDispatch < 120) {
            pendingSeekTime = clamped;
            if (pendingSeekTimer === null) {
                pendingSeekTimer = window.setTimeout(() => {
                    pendingSeekTimer = null;
                    if (pendingSeekTime !== null) {
                        const next = pendingSeekTime;
                        pendingSeekTime = null;
                        dispatchVideoSeek(next);
                    }
                }, 120);
            }
            return;
        }

        clearPendingSeekTimer();
        pendingSeekTime = null;
        dispatchVideoSeek(clamped);
    };

    const handleVideoSeeked = () => {
        clearPendingSeekTimer();
        drawCurrentPreview();
        if (pendingSeekTime !== null && hiddenVideoRef) {
            const next = pendingSeekTime;
            pendingSeekTime = null;
            dispatchVideoSeek(next);
        }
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
        if (timelineDragMode === "caption" && dragCaptionTarget) {
            const newStart = clampFinite(
                rawT - dragCaptionTarget.grabOffsetSec,
                0,
                Math.max(0, dur - dragCaptionTarget.spanSec),
                0,
            );
            const newEnd = Number(Math.min(dur, newStart + dragCaptionTarget.spanSec).toFixed(1));
            updateCaption(dragCaptionTarget.id, {
                startSec: Number(newStart.toFixed(1)),
                endSec: newEnd,
            });
            return;
        }
        if (timelineDragMode === "caption-start" && dragCaptionTarget) {
            const target = config().captions.find((c) => c.id === dragCaptionTarget?.id);
            if (!target) return;
            const maxStart = Math.max(0, target.endSec - 0.2);
            const newStart = Number(clampFinite(rawT, 0, maxStart, target.startSec).toFixed(1));
            updateCaption(target.id, { startSec: newStart });
            seekPreview(newStart);
            return;
        }
        if (timelineDragMode === "caption-end" && dragCaptionTarget) {
            const target = config().captions.find((c) => c.id === dragCaptionTarget?.id);
            if (!target) return;
            const minEnd = Math.min(dur, target.startSec + 0.2);
            const newEnd = Number(clampFinite(rawT, minEnd, dur, target.endSec).toFixed(1));
            updateCaption(target.id, { endSec: newEnd });
            seekPreview(newEnd);
            return;
        }
        if (timelineDragMode === "bgm") {
            const newStart = clampFinite(rawT - dragBgmGrabOffsetSec, 0, dur, 0);
            setConfig((prev) => ({
                ...prev,
                bgm: { ...prev.bgm, startSec: Number(newStart.toFixed(1)) },
            }));
            return;
        }
        const snappedResult = snapTimeToAnchor(rawT, snapAnchorTime(), dur);
        setIsSnappedToAnchor(snappedResult.snapped);
        const curClips = getActiveClips(config(), dur);
        if (timelineDragMode === "trim-start") {
            const firstClip = curClips[0];
            if (!firstClip) return;
            const maxStart = Math.max(0, firstClip.endSec - 0.2);
            const newStart = Number(clampFinite(snappedResult.timeSec, 0, maxStart, firstClip.startSec).toFixed(2));
            const updatedClips = [{ ...firstClip, startSec: newStart }, ...curClips.slice(1)];
            setConfig((prev) => ({
                ...prev,
                trimStart: newStart,
                clips: updatedClips,
            }));
            seekPreview(newStart);
            return;
        }
        const lastClip = curClips[curClips.length - 1];
        if (!lastClip) return;
        const minEnd = Math.min(dur, lastClip.startSec + 0.2);
        const newEnd = Number(clampFinite(snappedResult.timeSec, minEnd, dur, lastClip.endSec).toFixed(2));
        const updatedClips = [...curClips.slice(0, -1), { ...lastClip, endSec: newEnd }];
        setConfig((prev) => ({
            ...prev,
            trimEnd: newEnd,
            clips: updatedClips,
        }));
        seekPreview(newEnd);
    };

    const handleTimelinePointerDown = (
        mode: "playhead" | "trim-start" | "trim-end",
        e: PointerEvent,
    ) => {
        e.stopPropagation();
        timelineDragMode = mode;
        dragCaptionTarget = null;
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

    const captureTimelinePointer = (e: PointerEvent) => {
        const el = e.currentTarget as HTMLElement | null;
        if (el && typeof el.setPointerCapture === "function" && e.pointerId !== undefined) {
            try {
                el.setPointerCapture(e.pointerId);
            } catch {
                // ignore
            }
        }
    };

    const handleCaptionBarPointerDown = (cap: VideoCaptionItem, e: PointerEvent) => {
        e.stopPropagation();
        const t = clientXToTimelineTime(e.clientX);
        timelineDragMode = "caption";
        dragCaptionTarget = {
            id: cap.id,
            grabOffsetSec: Math.max(0, t - cap.startSec),
            spanSec: Math.max(0.4, cap.endSec - cap.startSec),
        };
        captureTimelinePointer(e);
        setActiveTool("caption");
    };

    const handleCaptionEdgePointerDown = (
        cap: VideoCaptionItem,
        edge: "start" | "end",
        e: PointerEvent,
    ) => {
        e.stopPropagation();
        timelineDragMode = edge === "start" ? "caption-start" : "caption-end";
        dragCaptionTarget = {
            id: cap.id,
            grabOffsetSec: 0,
            spanSec: Math.max(0.2, cap.endSec - cap.startSec),
        };
        captureTimelinePointer(e);
        setActiveTool("caption");
        applyTimelineDragAt(e.clientX);
    };

    const handleBgmBarPointerDown = (e: PointerEvent) => {
        e.stopPropagation();
        const t = clientXToTimelineTime(e.clientX);
        timelineDragMode = "bgm";
        dragBgmGrabOffsetSec = Math.max(0, t - config().bgm.startSec);
        setActiveTool("audio");
    };

    const handleTimelinePointerMove = (e: PointerEvent) => {
        if (!timelineDragMode) return;
        applyTimelineDragAt(e.clientX);
    };

    const handleTimelinePointerUp = () => {
        timelineDragMode = null;
        dragCaptionTarget = null;
        setSnapAnchorTime(null);
        setIsSnappedToAnchor(false);
    };

    const loadBgmFile = (file: File) => {
        if (currentBgmUrl) {
            URL.revokeObjectURL(currentBgmUrl);
            currentBgmUrl = "";
        }
        try {
            currentBgmUrl = createSafeObjectUrl(file);
            if (hiddenAudioRef) {
                hiddenAudioRef.src = currentBgmUrl;
            }
            setConfig((prev) => ({
                ...prev,
                bgm: {
                    ...prev.bgm,
                    file,
                    name: file.name,
                },
            }));
            setActiveTool("audio");
            setStatusMessage(`BGM「${file.name}」を追加しました。`);
        } catch (err) {
            setErrorMessage(err instanceof Error ? err.message : "BGMの読み込みに失敗しました。");
        }
    };

    const removeBgm = () => {
        if (hiddenAudioRef) {
            hiddenAudioRef.pause();
            hiddenAudioRef.removeAttribute("src");
        }
        if (currentBgmUrl) {
            URL.revokeObjectURL(currentBgmUrl);
            currentBgmUrl = "";
        }
        setConfig((prev) => ({
            ...prev,
            bgm: { ...prev.bgm, file: null, name: "", startSec: 0 },
        }));
    };

    const splitAtPlayhead = () => {
        const dur = metadata()?.duration || 0;
        if (dur <= 0) return;
        const curClips = getActiveClips(config(), dur);
        const splitSec = previewTime();
        const nextClips = splitClipsAtTime(curClips, splitSec, 0.2);
        if (nextClips.length === curClips.length) {
            setStatusMessage("クリップの端すぎるため分割できません。別の位置で「ここでカット」を押してください。");
            return;
        }
        const secondHalf = nextClips.find((c) => Math.abs(c.startSec - Number(splitSec.toFixed(2))) < 0.05);
        setConfig((prev) => ({ ...prev, clips: nextClips }));
        if (secondHalf) {
            setSelectedClipId(secondHalf.id);
        }
        setStatusMessage(`${splitSec.toFixed(1)}s でカット（分割）しました。不要な部分を選んで削除できます。`);
    };

    const deleteSelectedClip = () => {
        const dur = metadata()?.duration || 0;
        if (dur <= 0) return;
        const curClips = getActiveClips(config(), dur);
        if (curClips.length <= 1) {
            setStatusMessage("最後の1クリップは削除できません。先に「ここでカット」で分割してください。");
            return;
        }
        const targetId = curClips.some((c) => c.id === selectedClipId()) ? selectedClipId() : curClips[0].id;
        const nextClips = removeClipSegment(curClips, targetId);
        setConfig((prev) => ({
            ...prev,
            clips: nextClips,
            trimStart: nextClips[0]?.startSec ?? 0,
            trimEnd: nextClips[nextClips.length - 1]?.endSec ?? dur,
        }));
        setSelectedClipId(nextClips[0]?.id ?? "");
        if (nextClips[0]) {
            seekPreview(nextClips[0].startSec);
        }
        setStatusMessage("選択した部分を削除し、残りのクリップを切り出しました。");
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
                onSeeked={handleVideoSeeked}
                style={{
                    position: "fixed",
                    top: 0,
                    left: 0,
                    width: "2px",
                    height: "2px",
                    opacity: 0.001,
                    "pointer-events": "none",
                    "z-index": -1,
                }}
                aria-hidden="true"
            />
            <audio
                ref={hiddenAudioRef}
                loop
                preload="auto"
                style={{ display: "none" }}
                aria-hidden="true"
            />
            <input
                ref={bgmInputRef}
                type="file"
                accept="audio/*"
                aria-label="BGM音声ファイルを選択"
                style={{ display: "none" }}
                onChange={(e) => {
                    const f = e.currentTarget.files?.[0];
                    if (f) loadBgmFile(f);
                }}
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
                                    {timelineMetrics().outputSec.toFixed(1)}s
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

                        {/* 再生ボタン＋ここでカット＋選択部分を削除＋タイムコード */}
                        <div class="ba-flex ba-flex-wrap ba-items-center ba-justify-between ba-gap-2">
                            <div class="ba-flex ba-flex-wrap ba-items-center ba-gap-2">
                                <button
                                    type="button"
                                    class="ba-btn ba-btn-primary ba-btn-sm"
                                    aria-label={isPreviewPlaying() ? "一時停止" : "再生"}
                                    title={isPreviewPlaying() ? "一時停止" : "再生"}
                                    onClick={() => void togglePreviewPlay()}
                                    style={{
                                        width: "36px",
                                        height: "36px",
                                        padding: 0,
                                        "border-radius": "9999px",
                                        display: "inline-flex",
                                        "align-items": "center",
                                        "justify-content": "center",
                                    }}
                                >
                                    <Show
                                        when={isPreviewPlaying()}
                                        fallback={
                                            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                                                <path d="M8 5v14l11-7z" />
                                            </svg>
                                        }
                                    >
                                        <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                                            <path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z" />
                                        </svg>
                                    </Show>
                                </button>
                                <button
                                    type="button"
                                    class="ba-btn ba-btn-secondary ba-btn-sm"
                                    onClick={splitAtPlayhead}
                                >
                                    ここでカット
                                </button>
                                <button
                                    type="button"
                                    class="ba-btn ba-btn-ghost ba-btn-sm"
                                    disabled={timelineMetrics().clips.length <= 1}
                                    onClick={deleteSelectedClip}
                                >
                                    選択部分を削除
                                </button>
                            </div>
                            <span
                                class="ba-text-xs ba-text-muted"
                                style={{ "font-variant-numeric": "tabular-nums" }}
                            >
                                {formatDuration(previewTime())} / {formatDuration(metadata()?.duration || 0)}
                            </span>
                        </div>

                        {/* PC動画編集ソフト風タイムライン（ルーラー＋映像クリップ＋テロップ＋音声＋BGM） */}
                        <div
                            style={{
                                display: "flex",
                                background: "#111318",
                                "border-radius": "0.5rem",
                                border: "1px solid #2a3140",
                                overflow: "visible",
                            }}
                        >
                            {/* 左トラック名列（スリム46px） */}
                            <div
                                style={{
                                    width: "46px",
                                    "flex-shrink": 0,
                                    background: "#161922",
                                    "border-right": "1px solid #2a3140",
                                    "border-top-left-radius": "0.5rem",
                                    "border-bottom-left-radius": "0.5rem",
                                    display: "flex",
                                    "flex-direction": "column",
                                    gap: "3px",
                                    padding: "3px 2px",
                                    "font-size": "0.625rem",
                                    "font-weight": 700,
                                    color: "#94a3b8",
                                }}
                            >
                                <div style={{ height: "24px", display: "flex", "align-items": "center", "justify-content": "center" }}>
                                    時間
                                </div>
                                <div style={{ height: "54px", display: "flex", "align-items": "center", "justify-content": "center", color: "#93c5fd" }}>
                                    映像
                                </div>
                                <div style={{ height: "24px", display: "flex", "align-items": "center", "justify-content": "center", color: "#f9a8d4" }}>
                                    字幕
                                </div>
                                <div style={{ height: "24px", display: "flex", "align-items": "center", "justify-content": "center", color: "#6ee7b7" }}>
                                    音声
                                </div>
                                <div style={{ height: "24px", display: "flex", "align-items": "center", "justify-content": "center", color: "#c4b5fd" }}>
                                    BGM
                                </div>
                            </div>

                            {/* 右タイムライン領域（左右12px余白で端のハンドルや再生ヘッドが切れないようにする） */}
                            <div
                                style={{
                                    flex: 1,
                                    padding: "0 12px",
                                    "min-width": 0,
                                }}
                            >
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
                                    width: "100%",
                                    overflow: "visible",
                                    "user-select": "none",
                                    "touch-action": "none",
                                    cursor: "pointer",
                                    display: "flex",
                                    "flex-direction": "column",
                                    gap: "3px",
                                    padding: "3px 0",
                                }}
                            >
                                {/* 0. タイムルーラー */}
                                <div
                                    style={{
                                        position: "relative",
                                        height: "24px",
                                        "border-bottom": "1px solid #2a3140",
                                        "font-size": "0.65rem",
                                        color: "#94a3b8",
                                        "font-variant-numeric": "tabular-nums",
                                        display: "flex",
                                        "align-items": "center",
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

                                {/* 1. 映像フィルムストリップ・分割クリップトラック */}
                                <div style={{ position: "relative", height: "54px", overflow: "visible", background: "#090b10" }}>
                                    <div style={{ position: "absolute", inset: 0, display: "flex", overflow: "hidden" }}>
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
                                                            opacity: 0.4,
                                                        }}
                                                    />
                                                )}
                                            </For>
                                        </Show>
                                    </div>

                                    {/* 残っている各クリップ（クリックで選択、削除された部分は暗く表示） */}
                                    <For each={timelineMetrics().clips}>
                                        {(clip, idx) => {
                                            const isSelected = () => selectedClipId() === clip.id;
                                            return (
                                                <button
                                                    type="button"
                                                    aria-label={`クリップ ${idx() + 1} (${clip.startSec.toFixed(1)}秒〜${clip.endSec.toFixed(1)}秒)`}
                                                    onPointerDown={(e) => {
                                                        setSelectedClipId(clip.id);
                                                        handleTimelinePointerDown("playhead", e);
                                                    }}
                                                    style={{
                                                        position: "absolute",
                                                        left: `${clip.leftPct}%`,
                                                        width: `${clip.widthPct}%`,
                                                        top: "1px",
                                                        bottom: "1px",
                                                        background: isSelected()
                                                            ? "rgba(245, 158, 11, 0.22)"
                                                            : "rgba(59, 130, 246, 0.2)",
                                                        border: isSelected()
                                                            ? "2px solid #f59e0b"
                                                            : "1px solid rgba(147, 197, 253, 0.7)",
                                                        "border-radius": "4px",
                                                        padding: 0,
                                                        cursor: "pointer",
                                                        "z-index": 2,
                                                    }}
                                                />
                                            );
                                        }}
                                    </For>

                                    {/* 左トリムハンドル（ヒット領域24px・見た目12px） */}
                                    <button
                                        type="button"
                                        aria-label="開始位置ハンドル"
                                        onPointerDown={(e) => handleTimelinePointerDown("trim-start", e)}
                                        style={{
                                            position: "absolute",
                                            left: `${timelineMetrics().startPct}%`,
                                            top: 0,
                                            bottom: 0,
                                            width: "24px",
                                            transform: "translateX(-50%)",
                                            background: "transparent",
                                            border: "none",
                                            cursor: "ew-resize",
                                            "z-index": 3,
                                            padding: 0,
                                            display: "flex",
                                            "justify-content": "center",
                                        }}
                                    >
                                        <span
                                            style={{
                                                width: "10px",
                                                height: "100%",
                                                background: "#f59e0b",
                                                "border-radius": "3px",
                                                display: "block",
                                            }}
                                        />
                                    </button>

                                    {/* 右トリムハンドル（ヒット領域24px・見た目12px） */}
                                    <button
                                        type="button"
                                        aria-label="終了位置ハンドル"
                                        onPointerDown={(e) => handleTimelinePointerDown("trim-end", e)}
                                        style={{
                                            position: "absolute",
                                            left: `${timelineMetrics().endPct}%`,
                                            top: 0,
                                            bottom: 0,
                                            width: "24px",
                                            transform: "translateX(-50%)",
                                            background: "transparent",
                                            border: "none",
                                            cursor: "ew-resize",
                                            "z-index": 3,
                                            padding: 0,
                                            display: "flex",
                                            "justify-content": "center",
                                        }}
                                    >
                                        <span
                                            style={{
                                                width: "10px",
                                                height: "100%",
                                                background: "#f59e0b",
                                                "border-radius": "3px",
                                                display: "block",
                                            }}
                                        />
                                    </button>
                                </div>

                            {/* 2. テロップタイムライン行 */}
                            <div
                                role="region"
                                aria-label="テロップタイムライン"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    setActiveTool("caption");
                                }}
                                style={{
                                    position: "relative",
                                    height: "24px",
                                    background: "#181b23",
                                    overflow: "hidden",
                                }}
                            >
                                <Show
                                    when={config().captions.length > 0}
                                    fallback={
                                        <span
                                            style={{
                                                position: "absolute",
                                                left: "8px",
                                                top: "50%",
                                                transform: "translateY(-50%)",
                                                "font-size": "0.6875rem",
                                                color: "#94a3b8",
                                            }}
                                        >
                                            + テロップ
                                        </span>
                                    }
                                >
                                    <For each={config().captions}>
                                        {(cap, idx) => {
                                            const dur = timelineMetrics().duration;
                                            const leftPct = clampFinite((cap.startSec / dur) * 100, 0, 100, 0);
                                            const rightPct = clampFinite((cap.endSec / dur) * 100, leftPct, 100, 100);
                                            const captionLabel = cap.text.trim() || `テロップ #${idx() + 1}`;
                                            return (
                                                <div
                                                    onPointerDown={(e) => handleCaptionBarPointerDown(cap, e)}
                                                    style={{
                                                        position: "absolute",
                                                        left: `${leftPct}%`,
                                                        width: `${Math.max(4, rightPct - leftPct)}%`,
                                                        top: "2px",
                                                        bottom: "2px",
                                                        background: "rgba(236, 72, 153, 0.55)",
                                                        border: "1px solid #f472b6",
                                                        "border-radius": "4px",
                                                        display: "flex",
                                                        "align-items": "center",
                                                        padding: "0 14px",
                                                        cursor: "grab",
                                                        overflow: "hidden",
                                                    }}
                                                >
                                                    <button
                                                        type="button"
                                                        aria-label={`${captionLabel}の開始位置を調整`}
                                                        onPointerDown={(e) => handleCaptionEdgePointerDown(cap, "start", e)}
                                                        style={{
                                                            position: "absolute",
                                                            left: 0,
                                                            top: 0,
                                                            bottom: 0,
                                                            width: "14px",
                                                            background: "transparent",
                                                            border: "none",
                                                            padding: 0,
                                                            cursor: "ew-resize",
                                                            "touch-action": "none",
                                                            display: "flex",
                                                            "align-items": "center",
                                                            "justify-content": "center",
                                                        }}
                                                    >
                                                        <span
                                                            aria-hidden="true"
                                                            style={{
                                                                width: "3px",
                                                                height: "12px",
                                                                "border-radius": "2px",
                                                                background: "#fbcfe8",
                                                                display: "block",
                                                            }}
                                                        />
                                                    </button>
                                                    <span
                                                        style={{
                                                            "font-size": "0.6875rem",
                                                            color: "#fdf2f8",
                                                            "white-space": "nowrap",
                                                            "text-overflow": "ellipsis",
                                                            overflow: "hidden",
                                                        }}
                                                    >
                                                        {captionLabel}
                                                    </span>
                                                    <button
                                                        type="button"
                                                        aria-label={`${captionLabel}の終了位置を調整`}
                                                        onPointerDown={(e) => handleCaptionEdgePointerDown(cap, "end", e)}
                                                        style={{
                                                            position: "absolute",
                                                            right: 0,
                                                            top: 0,
                                                            bottom: 0,
                                                            width: "14px",
                                                            background: "transparent",
                                                            border: "none",
                                                            padding: 0,
                                                            cursor: "ew-resize",
                                                            "touch-action": "none",
                                                            display: "flex",
                                                            "align-items": "center",
                                                            "justify-content": "center",
                                                        }}
                                                    >
                                                        <span
                                                            aria-hidden="true"
                                                            style={{
                                                                width: "3px",
                                                                height: "12px",
                                                                "border-radius": "2px",
                                                                background: "#fbcfe8",
                                                                display: "block",
                                                            }}
                                                        />
                                                    </button>
                                                </div>
                                            );
                                        }}
                                    </For>
                                </Show>
                            </div>

                            {/* 3. 元音声タイムライン行 */}
                            <div
                                role="region"
                                aria-label="音声タイムライン"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    setActiveTool("audio");
                                }}
                                style={{
                                    position: "relative",
                                    height: "24px",
                                    background: "#181b23",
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
                                            ? "rgba(239, 68, 68, 0.25)"
                                            : "rgba(16, 185, 129, 0.35)",
                                        border: `1px solid ${config().muted ? "#f87171" : "#34d399"}`,
                                        "border-radius": "4px",
                                        display: "flex",
                                        "align-items": "center",
                                        padding: "0 6px",
                                        overflow: "hidden",
                                    }}
                                >
                                    <span
                                        style={{
                                            "font-size": "0.6875rem",
                                            color: config().muted ? "#fecaca" : "#d1fae5",
                                            "white-space": "nowrap",
                                        }}
                                    >
                                        {config().muted ? "元音声: 無音" : `元音声 ${config().volumePercent}%`}
                                    </span>
                                </div>
                            </div>

                            {/* 4. BGM タイムライン行 */}
                            <div
                                role="region"
                                aria-label="BGMタイムライン"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    setActiveTool("audio");
                                }}
                                style={{
                                    position: "relative",
                                    height: "24px",
                                    background: "#181b23",
                                    overflow: "hidden",
                                }}
                            >
                                <Show
                                    when={config().bgm.file}
                                    fallback={
                                        <span
                                            style={{
                                                position: "absolute",
                                                left: "8px",
                                                top: "50%",
                                                transform: "translateY(-50%)",
                                                "font-size": "0.6875rem",
                                                color: "#94a3b8",
                                            }}
                                        >
                                            + BGMを追加
                                        </span>
                                    }
                                >
                                    <div
                                        onPointerDown={handleBgmBarPointerDown}
                                        style={{
                                            position: "absolute",
                                            left: `${clampFinite(
                                                (config().bgm.startSec / timelineMetrics().duration) * 100,
                                                0,
                                                96,
                                                0,
                                            )}%`,
                                            right: "0%",
                                            top: "2px",
                                            bottom: "2px",
                                            background: "rgba(139, 92, 246, 0.42)",
                                            border: "1px solid #a78bfa",
                                            "border-radius": "4px",
                                            display: "flex",
                                            "align-items": "center",
                                            padding: "0 6px",
                                            cursor: "grab",
                                            overflow: "hidden",
                                        }}
                                    >
                                        <span
                                            style={{
                                                "font-size": "0.6875rem",
                                                color: "#ede9fe",
                                                "white-space": "nowrap",
                                                "text-overflow": "ellipsis",
                                                overflow: "hidden",
                                            }}
                                        >
                                            BGM: {config().bgm.name} ({config().bgm.volumePercent}%)
                                        </span>
                                    </div>
                                </Show>
                            </div>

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

                            {/* 再生ヘッド（白い縦線＋上部ドラッグつまみ） */}
                            <div
                                aria-hidden="true"
                                style={{
                                    position: "absolute",
                                    left: `${timelineMetrics().playheadPct}%`,
                                    top: 0,
                                    bottom: 0,
                                    width: "2px",
                                    transform: "translateX(-50%)",
                                    background: "#ffffff",
                                    "box-shadow": "0 0 6px rgba(0, 0, 0, 0.8)",
                                    "pointer-events": "none",
                                    "z-index": 5,
                                }}
                            >
                                <div
                                    style={{
                                        position: "absolute",
                                        top: "2px",
                                        left: "-6px",
                                        width: "14px",
                                        height: "14px",
                                        background: "#ef4444",
                                        border: "2px solid #ffffff",
                                        "border-radius": "3px",
                                    }}
                                />
                            </div>
                            </div>
                            </div>
                        </div>

                        {/* シンプル1行アイコンツールバー（5ボタンに集約） */}
                        <div class="ba-flex ba-flex-wrap ba-items-center ba-gap-2" role="toolbar" aria-label="編集ツール">
                            <For
                                each={[
                                    { id: "crop" as const, label: "比率・速度" },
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
                                    { id: "watermark" as const, label: "透かし" },
                                    { id: "audio" as const, label: "音声・BGM" },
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
                        <Show when={activeTool() === "crop"}>
                            <div class="ba-stack-2">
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
                                <div class="ba-flex ba-flex-wrap ba-items-center ba-gap-2">
                                    <span class="ba-text-xs ba-text-muted">速度:</span>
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
                            <div class="ba-stack-2">
                                <div class="ba-flex ba-flex-wrap ba-items-center ba-gap-3">
                                    <button
                                        type="button"
                                        class="ba-btn ba-btn-primary ba-btn-sm"
                                        onClick={() => bgmInputRef?.click()}
                                    >
                                        {config().bgm.file ? "BGMを変更" : "BGM音声を選択"}
                                    </button>
                                    <Show when={config().bgm.file}>
                                        <span class="ba-text-xs ba-font-bold">{config().bgm.name}</span>
                                        <label class="ba-flex ba-items-center ba-gap-2 ba-text-xs">
                                            BGM音量 {config().bgm.volumePercent}%
                                            <input
                                                type="range"
                                                aria-label="BGM音量"
                                                min="0"
                                                max="150"
                                                value={config().bgm.volumePercent}
                                                onInput={(e) =>
                                                    setConfig((prev) => ({
                                                        ...prev,
                                                        bgm: {
                                                            ...prev.bgm,
                                                            volumePercent: Math.round(
                                                                clampFinite(Number(e.currentTarget.value), 0, 150, 45),
                                                            ),
                                                        },
                                                    }))
                                                }
                                            />
                                        </label>
                                        <label class="ba-flex ba-items-center ba-gap-1 ba-text-xs">
                                            開始(秒)
                                            <input
                                                type="number"
                                                aria-label="BGM開始位置"
                                                class="ba-input"
                                                style={{ width: "76px" }}
                                                min="0"
                                                max={metadata()?.duration || 3600}
                                                step="0.1"
                                                value={config().bgm.startSec}
                                                onInput={(e) => {
                                                    const dur = metadata()?.duration || 3600;
                                                    const s = clampFinite(Number(e.currentTarget.value), 0, dur, 0);
                                                    setConfig((prev) => ({
                                                        ...prev,
                                                        bgm: { ...prev.bgm, startSec: Number(s.toFixed(1)) },
                                                    }));
                                                }}
                                            />
                                        </label>
                                        <label class="ba-flex ba-items-center ba-gap-1 ba-text-xs">
                                            <input
                                                type="checkbox"
                                                checked={config().bgm.fade}
                                                onChange={(e) =>
                                                    setConfig((prev) => ({
                                                        ...prev,
                                                        bgm: { ...prev.bgm, fade: e.currentTarget.checked },
                                                    }))
                                                }
                                            />
                                            BGMフェード
                                        </label>
                                        <button
                                            type="button"
                                            class="ba-btn ba-btn-ghost ba-btn-sm"
                                            onClick={removeBgm}
                                        >
                                            BGM削除
                                        </button>
                                    </Show>
                                </div>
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
