import { For, Show, createEffect, createMemo, createSignal, onSettled } from "solid-js";
import { SimpleToolLayout, SnsShareIconBar } from "../components/SimpleToolLayout";
import ToolIcon from "../components/ToolIcon";
import { usePageI18n } from "../i18n/index";
import { buildSnsShareLinks, downloadBlobAsFile } from "../utils/snsShare";
import { trackEvent } from "../utils/analytics";
import {
    EMOJI_ANIMATIONS,
    EMOJI_DECORATIONS,
    EMOJI_FONT_PRESETS,
    EMOJI_PLATFORMS,
    applyStampPreset,
    buildEmojiDownloadBaseName,
    checkPlatformCompliance,
    clampFiniteNumber,
    createDefaultEmojiConfig,
    exportEmojiBlob,
    loadEmojiHistory,
    removeEmojiHistoryItem,
    renderEmojiFrame,
    sanitizeShortcode,
    saveEmojiToHistory,
    type EmojiAnimation,
    type EmojiConfig,
    type EmojiDecoration,
    type EmojiFontPresetId,
    type EmojiHistoryEntry,
    type EmojiImageFit,
    type EmojiImageShape,
    type EmojiMode,
    type EmojiPlatform,
    type EmojiStaticFormat,
    type EmojiTextAlign,
} from "../utils/emojiGenerator";

const SIZE_OPTIONS = [64, 128, 256, 512];

const COLOR_SWATCHES = [
    { hex: "#ec4899", label: "ピンク" },
    { hex: "#ef4444", label: "赤" },
    { hex: "#f97316", label: "オレンジ" },
    { hex: "#eab308", label: "黄" },
    { hex: "#22c55e", label: "緑" },
    { hex: "#06b6d4", label: "水色" },
    { hex: "#3b82f6", label: "青" },
    { hex: "#8b5cf6", label: "紫" },
    { hex: "#111827", label: "黒" },
    { hex: "#ffffff", label: "白" },
];

const OUTLINE_PRESETS = [
    { id: "white", label: "白フチ", color: "#ffffff", width: 6 },
    { id: "black", label: "黒フチ", color: "#111827", width: 6 },
    { id: "none", label: "フチなし", color: "#ffffff", width: 0 },
] as const;

const BG_PRESETS = [
    { id: "transparent", label: "透明", transparent: true, color: "#ffffff", rounded: false },
    { id: "white", label: "白", transparent: false, color: "#ffffff", rounded: true },
    { id: "dark", label: "黒", transparent: false, color: "#111827", rounded: true },
    { id: "blue", label: "青", transparent: false, color: "#3b82f6", rounded: true },
    { id: "pink", label: "ピンク", transparent: false, color: "#ec4899", rounded: true },
] as const;

export default function EmojiGenerator() {
    const { title, description } = usePageI18n("/emoji-generator", {
        defaultTitle: "カスタム絵文字ジェネレーター",
        defaultDescription:
            "テキストや画像からSlack・Misskey・Discord用のカスタム絵文字（静止画PNG/WebP・透過アニメGIF）をブラウザ完結で作成・容量チェックできる無料ツールです。",
    });

    let containerRef: HTMLDivElement | undefined;
    let fileInputRef: HTMLInputElement | undefined;
    let colorInputRef: HTMLInputElement | undefined;
    let mainPreviewCanvasRef: HTMLCanvasElement | undefined;
    let miniPreviewCanvasRef: HTMLCanvasElement | undefined;
    let loadedImageEl: HTMLImageElement | null = null;
    let activeObjectUrl = "";
    let rafId = 0;

    const detectInitialDarkTheme = (): boolean => {
        if (typeof document === "undefined") return false;
        const attr = document.documentElement.getAttribute("data-theme");
        if (attr === "dark") return true;
        if (attr === "light") return false;
        try {
            const stored = localStorage.getItem("theme");
            if (stored === "dark") return true;
            if (stored === "light") return false;
        } catch {
            // ignore storage errors
        }
        return Boolean(window.matchMedia?.("(prefers-color-scheme: dark)")?.matches);
    };

    const [config, setConfig] = createSignal<EmojiConfig>(createDefaultEmojiConfig());
    const [historyItems, setHistoryItems] = createSignal<EmojiHistoryEntry[]>(loadEmojiHistory());
    const [imageVersion, setImageVersion] = createSignal(0);
    const [imageFileName, setImageFileName] = createSignal("");
    const [previewDarkBg, setPreviewDarkBg] = createSignal(detectInitialDarkTheme());
    const [isDraggingOver, setIsDraggingOver] = createSignal(false);
    const [isExporting, setIsExporting] = createSignal(false);
    const [lastByteSize, setLastByteSize] = createSignal<number | null>(null);
    const [statusMessage, setStatusMessage] = createSignal("");
    const [errorMessage, setErrorMessage] = createSignal("");
    const [isShortcodeCustomized, setIsShortcodeCustomized] = createSignal(false);

    const updateConfig = <K extends keyof EmojiConfig>(key: K, value: EmojiConfig[K]) => {
        setConfig((prev) => ({ ...prev, [key]: value }));
        setLastByteSize(null);
    };

    const sanitizedShortcode = createMemo(() =>
        buildEmojiDownloadBaseName(config(), isShortcodeCustomized(), imageFileName()),
    );
    const compliance = createMemo(() => {
        const size = lastByteSize();
        if (size === null) return null;
        return checkPlatformCompliance(size, config().platform);
    });
    const shareText = createMemo(() => {
        const cfg = config();
        const kindLabel =
            cfg.animation === "none"
                ? cfg.staticFormat === "image/webp"
                    ? "WebP"
                    : "PNG"
                : "アニメGIF";
        return `カスタム絵文字「:${sanitizedShortcode()}:」(${cfg.size}×${cfg.size}px・${kindLabel})を作成しました！ #BlossomsArchiveTools`;
    });
    const shareLinks = createMemo(() =>
        buildSnsShareLinks(shareText(), "/emoji-generator"),
    );

    const activeOutlinePresetId = createMemo(() => {
        const cfg = config();
        if (cfg.outlineWidth <= 0) return "none";
        return cfg.outlineColor.toLowerCase() === "#111827" ? "black" : "white";
    });

    const activeBgPresetId = createMemo(() => {
        const cfg = config();
        if (cfg.transparentBg) return "transparent";
        const c = cfg.backgroundColor.toLowerCase();
        if (c === "#ffffff") return "white";
        if (c === "#111827") return "dark";
        if (c === "#3b82f6") return "blue";
        if (c === "#ec4899") return "pink";
        return "custom";
    });

    const handlePlatformChange = (platform: EmojiPlatform) => {
        const spec = EMOJI_PLATFORMS[platform];
        setConfig((prev) => ({
            ...prev,
            platform,
            size: spec.recommendedSize,
            staticFormat: spec.defaultStaticFormat,
        }));
        setLastByteSize(null);
    };

    const loadImageFile = (file: File) => {
        if (!file.type.startsWith("image/")) {
            setErrorMessage("画像ファイル（PNG / JPEG / WebP / GIF / SVG）をえらんでください。");
            return;
        }
        setErrorMessage("");
        setStatusMessage("");
        if (activeObjectUrl.startsWith("blob:")) {
            URL.revokeObjectURL(activeObjectUrl);
        }
        const url = URL.createObjectURL(file);
        if (!url.startsWith("blob:")) return;
        activeObjectUrl = url;

        const img = new Image();
        img.onload = () => {
            loadedImageEl = img;
            setImageFileName(file.name);
            setImageVersion((v) => v + 1);
            updateConfig("mode", "image");
            const baseName = file.name.replace(/\.[^.]+$/, "");
            if (baseName) {
                setIsShortcodeCustomized(false);
                updateConfig("shortcode", sanitizeShortcode(baseName, config().platform));
            }
        };
        img.onerror = () => {
            setErrorMessage("画像を読み込めませんでした。別の画像をお試しください。");
        };
        img.src = url;
    };

    const renderAllPreviewCanvases = (
        current: EmojiConfig,
        img: HTMLImageElement | null,
        progress: number,
    ) => {
        if (mainPreviewCanvasRef) {
            const ctx = mainPreviewCanvasRef.getContext("2d");
            if (ctx) {
                renderEmojiFrame(ctx, current, 160, progress, img);
            }
        }
        if (miniPreviewCanvasRef) {
            const ctx = miniPreviewCanvasRef.getContext("2d");
            if (ctx) {
                renderEmojiFrame(ctx, current, 48, progress, img);
            }
        }
    };

    let initialRenderTimer: ReturnType<typeof setTimeout> | undefined;
    let hasCompletedInitialRender = false;

    onSettled(() => {
        return () => {
            if (initialRenderTimer) {
                clearTimeout(initialRenderTimer);
                initialRenderTimer = undefined;
            }
            if (rafId) {
                window.cancelAnimationFrame(rafId);
                rafId = 0;
            }
            if (activeObjectUrl.startsWith("blob:")) {
                URL.revokeObjectURL(activeObjectUrl);
                activeObjectUrl = "";
            }
        };
    });

    createEffect(
        () => ({ cfg: config(), ver: imageVersion() }),
        ({ cfg, ver }) => {
            if (rafId) {
                window.cancelAnimationFrame(rafId);
                rafId = 0;
            }
            if (initialRenderTimer) {
                clearTimeout(initialRenderTimer);
                initialRenderTimer = undefined;
            }
            const img = ver > 0 ? loadedImageEl : null;
            if (cfg.animation === "none") {
                if (!hasCompletedInitialRender) {
                    hasCompletedInitialRender = true;
                    initialRenderTimer = setTimeout(() => {
                        initialRenderTimer = undefined;
                        renderAllPreviewCanvases(cfg, img, 0);
                    }, 500);
                    return;
                }
                rafId = window.requestAnimationFrame(() => {
                    rafId = 0;
                    renderAllPreviewCanvases(cfg, img, 0);
                });
                return;
            }
            hasCompletedInitialRender = true;
            const start = performance.now();
            const speed = clampFiniteNumber(cfg.animationSpeed, 0.4, 3, 1);
            const cycleMs = 1000 / speed;

            const tick = (now: number) => {
                const elapsed = now - start;
                const progress = (elapsed % cycleMs) / cycleMs;
                renderAllPreviewCanvases(cfg, img, progress);
                rafId = window.requestAnimationFrame(tick);
            };
            rafId = window.requestAnimationFrame(tick);
        },
    );

    const openNativeColorPicker = () => {
        const el = colorInputRef as (HTMLInputElement & { showPicker?: () => void }) | undefined;
        if (!el) return;
        if (typeof el.showPicker === "function") {
            try {
                el.showPicker();
                return;
            } catch {
                // fallback to click
            }
        }
        el.click();
    };

    const handleExport = async (e?: Event) => {
        e?.preventDefault();
        if (isExporting()) return;
        setErrorMessage("");
        setStatusMessage("");

        const current = config();
        if (current.mode === "image" && !loadedImageEl) {
            setErrorMessage("先に画像をえらんでください。");
            return;
        }

        setIsExporting(true);
        try {
            const img = current.mode === "image" ? loadedImageEl : null;
            const result = await exportEmojiBlob(current, img);
            setLastByteSize(result.blob.size);
            const fileName = `${sanitizedShortcode()}.${result.extension}`;
            downloadBlobAsFile(result.blob, fileName);
            trackEvent("tool_download", { tool: "/emoji-generator", format: result.extension });
            const kb = (result.blob.size / 1024).toFixed(1);
            setStatusMessage(`${fileName}（${kb} KB）を保存しました！`);
        } catch (err) {
            setErrorMessage(
                err instanceof Error ? err.message : "絵文字の保存中にエラーが発生しました。",
            );
        } finally {
            setIsExporting(false);
        }
    };

    const handleShareFile = async () => {
        if (isExporting()) return;
        setErrorMessage("");
        setStatusMessage("");
        const current = config();
        if (current.mode === "image" && !loadedImageEl) {
            setErrorMessage("先に画像をえらんでください。");
            return;
        }
        setIsExporting(true);
        try {
            const img = current.mode === "image" ? loadedImageEl : null;
            const result = await exportEmojiBlob(current, img);
            setLastByteSize(result.blob.size);
            const fileName = `${sanitizedShortcode()}.${result.extension}`;
            const file = new File([result.blob], fileName, { type: result.mimeType });
            if (
                typeof navigator !== "undefined" &&
                typeof navigator.share === "function" &&
                typeof navigator.canShare === "function" &&
                navigator.canShare({ files: [file] })
            ) {
                await navigator.share({
                    title: `:${sanitizedShortcode()}: | ${title()}`,
                    text: shareText(),
                    files: [file],
                });
                setStatusMessage("共有シートを開きました。");
                return;
            }
            if (
                result.extension === "png" &&
                typeof navigator !== "undefined" &&
                navigator.clipboard &&
                typeof navigator.clipboard.write === "function" &&
                typeof ClipboardItem !== "undefined"
            ) {
                await navigator.clipboard.write([
                    new ClipboardItem({ "image/png": result.blob }),
                ]);
                setStatusMessage("画像をコピーしました。そのままSNSに貼り付けできます。");
                return;
            }
            setStatusMessage("下のSNSボタンからシェア、または保存ボタンでダウンロードしてください。");
        } catch (err) {
            if (err instanceof Error && err.name === "AbortError") {
                return;
            }
            setErrorMessage(
                err instanceof Error ? err.message : "共有処理中にエラーが発生しました。",
            );
        } finally {
            setIsExporting(false);
        }
    };

    return (
        <SimpleToolLayout
            containerRef={(el) => {
                containerRef = el;
            }}
            toolPath="/emoji-generator"
            nextActions={[
                { label: "透過画像・背景追加", href: "/transparent-bg/" },
                { label: "ファビコン一括生成", href: "/favicon-generator/" },
                { label: "SNS用余白追加", href: "/image-padding/" },
            ]}
            title={title()}
            description={description()}
            preview={
                <section class="ba-card">
                    <div class="ba-card-body" style={{ display: "flex", "flex-direction": "column", gap: "1rem" }}>
                        {/* Preview Stage */}
                        <div
                            style={{
                                "border-radius": "var(--ba-radius)",
                                border: "1px solid var(--ba-border-strong)",
                                padding: "1rem",
                                display: "flex",
                                "flex-direction": "column",
                                "align-items": "center",
                                gap: "0.75rem",
                                "background-color": previewDarkBg() ? "#1a1d21" : "#ffffff",
                                color: previewDarkBg() ? "#f1f5f9" : "#0f172a",
                                transition: "background-color 0.2s ease, color 0.2s ease",
                            }}
                        >
                            <div
                                style={{
                                    width: "100%",
                                    display: "flex",
                                    "align-items": "center",
                                    "justify-content": "space-between",
                                    "font-size": "0.75rem",
                                }}
                            >
                                <span style={{ "font-weight": "700" }}>プレビュー</span>
                                <button
                                    type="button"
                                    class="ba-btn ba-btn--xs ba-btn--outline"
                                    style={{
                                        "background-color": previewDarkBg() ? "#2b2f36" : "#f8fafc",
                                        color: previewDarkBg() ? "#f1f5f9" : "#0f172a",
                                        "border-color": previewDarkBg() ? "#4b5563" : "#cbd5e1",
                                    }}
                                    onClick={() => setPreviewDarkBg((v) => !v)}
                                >
                                    <ToolIcon name={previewDarkBg() ? "sun" : "moon"} class="w-3.5 h-3.5" />
                                    {previewDarkBg() ? "ライト背景" : "ダーク背景"}
                                </button>
                            </div>

                            <div
                                style={{
                                    padding: "0.5rem",
                                    "border-radius": "var(--ba-radius-sm)",
                                    "background-image":
                                        "linear-gradient(45deg, rgba(128,128,128,0.16) 25%, transparent 25%), linear-gradient(-45deg, rgba(128,128,128,0.16) 25%, transparent 25%), linear-gradient(45deg, transparent 75%, rgba(128,128,128,0.16) 75%), linear-gradient(-45deg, transparent 75%, rgba(128,128,128,0.16) 75%)",
                                    "background-size": "16px 16px",
                                    "background-position": "0 0, 0 8px, 8px -8px, -8px 0",
                                }}
                            >
                                <canvas
                                    ref={mainPreviewCanvasRef}
                                    width={160}
                                    height={160}
                                    aria-label="カスタム絵文字プレビュー"
                                    style={{ width: "160px", height: "160px", display: "block" }}
                                />
                            </div>

                            {/* Actual chat reaction size */}
                            <div
                                style={{
                                    display: "flex",
                                    "align-items": "center",
                                    gap: "0.5rem",
                                    "font-size": "0.75rem",
                                }}
                            >
                                <span
                                    style={{
                                        display: "inline-flex",
                                        "align-items": "center",
                                        gap: "0.35rem",
                                        padding: "0.2rem 0.6rem",
                                        "border-radius": "9999px",
                                        "font-weight": "600",
                                        "background-color": previewDarkBg() ? "#2b2f36" : "#f1f5f9",
                                        border: previewDarkBg()
                                            ? "1px solid #444a54"
                                            : "1px solid #cbd5e1",
                                        color: previewDarkBg() ? "#f1f5f9" : "#0f172a",
                                    }}
                                >
                                    <canvas
                                        ref={miniPreviewCanvasRef}
                                        width={48}
                                        height={48}
                                        aria-label="チャット表示サイズプレビュー"
                                        style={{ width: "20px", height: "20px", display: "block" }}
                                    />
                                    <span>1</span>
                                </span>
                                <span style={{ "font-family": "monospace", opacity: "0.85" }}>
                                    :{sanitizedShortcode()}:
                                </span>
                            </div>
                        </div>

                        {/* Status & Compliance */}
                        <Show when={compliance()}>
                            {(comp) => (
                                <div
                                    role="status"
                                    class={`ba-alert ${
                                        comp().ok ? "ba-alert--success" : "ba-alert--warning"
                                    }`}
                                >
                                    <span>{comp().label}</span>
                                </div>
                            )}
                        </Show>

                        <Show when={errorMessage()}>
                            <div role="alert" class="ba-alert ba-alert--error">
                                <span>{errorMessage()}</span>
                            </div>
                        </Show>

                        <Show when={statusMessage()}>
                            <div role="status" class="ba-alert ba-alert--info">
                                <span>{statusMessage()}</span>
                            </div>
                        </Show>

                        {/* Primary Download & Share */}
                        <div class="ba-flex ba-flex-col sm:flex-row ba-gap-2">
                            <button
                                type="button"
                                class="ba-btn ba-btn--primary ba-btn--lg flex-1"
                                disabled={isExporting()}
                                onClick={() => void handleExport()}
                            >
                                <ToolIcon name="download" class="w-4 h-4" />
                                {isExporting()
                                    ? "作成中..."
                                    : config().animation === "none"
                                      ? `${
                                            config().staticFormat === "image/webp" ? "WebP" : "PNG"
                                        }を保存`
                                      : "アニメGIFを保存"}
                            </button>
                            <button
                                type="button"
                                class="ba-btn ba-btn--outline ba-btn--lg"
                                onClick={handleShareFile}
                                disabled={isExporting()}
                            >
                                画像を共有/コピー
                            </button>
                        </div>

                        {/* SNS Share Links (Icon-only) */}
                        <SnsShareIconBar links={shareLinks()} />
                    </div>
                </section>
            }
            controls={
                <form
                    {...({
                        toolname: "generate_custom_emoji",
                        tooldescription:
                            "文字や画像からカスタム絵文字（静止画PNG/WebP・アニメGIF）をかんたんに作成する",
                    } as Record<string, string>)}
                    onSubmit={handleExport}
                >
                    <section class="ba-card">
                        <div class="ba-card-body" style={{ display: "flex", "flex-direction": "column", gap: "1.15rem" }}>
                            {/* Mode Switcher */}
                            <div class="ba-tabs ba-w-full" role="group" aria-label="作成モード">
                                <button
                                    type="button"
                                    class={`ba-tab flex-1 ${config().mode === "text" ? "is-active" : ""}`}
                                    onClick={() => updateConfig("mode", "text" as EmojiMode)}
                                >
                                    テキスト
                                </button>
                                <button
                                    type="button"
                                    class={`ba-tab flex-1 ${config().mode === "image" ? "is-active" : ""}`}
                                    onClick={() => updateConfig("mode", "image" as EmojiMode)}
                                >
                                    画像
                                </button>
                            </div>

                            <Show
                                when={config().mode === "text"}
                                fallback={
                                    <div class="ba-stack-4">
                                        <div
                                            style={{
                                                border: isDraggingOver()
                                                    ? "2px dashed var(--ba-primary)"
                                                    : "2px dashed var(--ba-border-strong)",
                                                "border-radius": "var(--ba-radius)",
                                                padding: "1.5rem 1rem",
                                                "text-align": "center",
                                                "background-color": isDraggingOver()
                                                    ? "var(--ba-surface-3)"
                                                    : "var(--ba-surface-2)",
                                                cursor: "pointer",
                                                transition: "border-color 0.15s ease, background-color 0.15s ease",
                                            }}
                                            onDragOver={(e) => {
                                                e.preventDefault();
                                                setIsDraggingOver(true);
                                            }}
                                            onDragLeave={() => setIsDraggingOver(false)}
                                            onDrop={(e) => {
                                                e.preventDefault();
                                                setIsDraggingOver(false);
                                                const file = e.dataTransfer?.files?.[0];
                                                if (file) loadImageFile(file);
                                            }}
                                            onClick={() => fileInputRef?.click()}
                                        >
                                            <input
                                                ref={fileInputRef}
                                                type="file"
                                                accept="image/*"
                                                aria-label="絵文字にする画像ファイルを選択"
                                                style={{ display: "none" }}
                                                onChange={(e) => {
                                                    const file = e.currentTarget.files?.[0];
                                                    if (file) loadImageFile(file);
                                                    e.currentTarget.value = "";
                                                }}
                                            />
                                            <p class="ba-text-sm ba-font-bold">
                                                {imageFileName()
                                                    ? `選択中: ${imageFileName()}`
                                                    : "タップまたはドロップで画像を選択"}
                                            </p>
                                            <p class="ba-text-xs ba-text-muted ba-mt-1">
                                                PNG / JPEG / WebP / GIF / SVG 対応
                                            </p>
                                        </div>

                                        {/* Shape Pills */}
                                        <div class="ba-stack-2">
                                            <div class="ba-text-xs ba-font-bold">切り抜き形状</div>
                                            <div class="ba-grid-3 ba-gap-2" role="group" aria-label="切り抜き形状">
                                                {(
                                                    [
                                                        { id: "square", label: "四角" },
                                                        { id: "rounded", label: "角丸" },
                                                        { id: "circle", label: "丸型" },
                                                    ] as const
                                                ).map((s) => (
                                                    <button
                                                        type="button"
                                                        class={`ba-btn ba-btn--sm ${
                                                            config().imageShape === s.id
                                                                ? "ba-btn--primary"
                                                                : "ba-btn--outline"
                                                        }`}
                                                        onClick={() =>
                                                            updateConfig("imageShape", s.id as EmojiImageShape)
                                                        }
                                                    >
                                                        {s.label}
                                                    </button>
                                                ))}
                                            </div>
                                        </div>

                                        {/* Fit Pills + Zoom */}
                                        <div class="ba-grid grid-cols-1 sm:grid-cols-2 ba-gap-3 items-end">
                                            <div class="ba-stack-2">
                                                <div class="ba-text-xs ba-font-bold">フィット</div>
                                                <div class="ba-grid-cols-2 ba-gap-2" role="group" aria-label="フィット方法">
                                                    <button
                                                        type="button"
                                                        class={`ba-btn ba-btn--sm ${
                                                            config().imageFit === "contain"
                                                                ? "ba-btn--primary"
                                                                : "ba-btn--outline"
                                                        }`}
                                                        onClick={() =>
                                                            updateConfig("imageFit", "contain" as EmojiImageFit)
                                                        }
                                                    >
                                                        全体収め
                                                    </button>
                                                    <button
                                                        type="button"
                                                        class={`ba-btn ba-btn--sm ${
                                                            config().imageFit === "cover"
                                                                ? "ba-btn--primary"
                                                                : "ba-btn--outline"
                                                        }`}
                                                        onClick={() =>
                                                            updateConfig("imageFit", "cover" as EmojiImageFit)
                                                        }
                                                    >
                                                        余白なし
                                                    </button>
                                                </div>
                                            </div>

                                            <div class="ba-field">
                                                <label class="ba-label" for="image-scale-range">
                                                    <span>拡大 ({Math.round(config().imageScale * 100)}%)</span>
                                                </label>
                                                <input
                                                    id="image-scale-range"
                                                    type="range"
                                                    min="0.5"
                                                    max="2.5"
                                                    step="0.05"
                                                    class="ba-range"
                                                    value={config().imageScale}
                                                    onInput={(e) =>
                                                        updateConfig(
                                                            "imageScale",
                                                            clampFiniteNumber(
                                                                Number(e.currentTarget.value),
                                                                0.5,
                                                                2.5,
                                                                1,
                                                            ),
                                                        )
                                                    }
                                                />
                                            </div>
                                        </div>

                                        {/* Position Nudge */}
                                        <div class="ba-stack-1.5">
                                            <div class="ba-text-xs ba-font-bold">位置調整</div>
                                            <div class="ba-flex ba-flex-wrap ba-items-center gap-1.5" role="group" aria-label="画像の位置調整">
                                                <button
                                                    type="button"
                                                    class="ba-btn ba-btn--xs ba-btn--outline"
                                                    aria-label="画像を左へ移動"
                                                    onClick={() =>
                                                        updateConfig("imageOffsetX", clampFiniteNumber(config().imageOffsetX - 5, -50, 50, 0))
                                                    }
                                                >
                                                    ← 左
                                                </button>
                                                <button
                                                    type="button"
                                                    class="ba-btn ba-btn--xs ba-btn--outline"
                                                    aria-label="画像を上へ移動"
                                                    onClick={() =>
                                                        updateConfig("imageOffsetY", clampFiniteNumber(config().imageOffsetY - 5, -50, 50, 0))
                                                    }
                                                >
                                                    ↑ 上
                                                </button>
                                                <button
                                                    type="button"
                                                    class="ba-btn ba-btn--xs ba-btn--outline"
                                                    onClick={() =>
                                                        setConfig((prev) => ({
                                                            ...prev,
                                                            imageOffsetX: 0,
                                                            imageOffsetY: 0,
                                                            imageScale: 1,
                                                        }))
                                                    }
                                                >
                                                    中央リセット
                                                </button>
                                                <button
                                                    type="button"
                                                    class="ba-btn ba-btn--xs ba-btn--outline"
                                                    aria-label="画像を下へ移動"
                                                    onClick={() =>
                                                        updateConfig("imageOffsetY", clampFiniteNumber(config().imageOffsetY + 5, -50, 50, 0))
                                                    }
                                                >
                                                    ↓ 下
                                                </button>
                                                <button
                                                    type="button"
                                                    class="ba-btn ba-btn--xs ba-btn--outline"
                                                    aria-label="画像を右へ移動"
                                                    onClick={() =>
                                                        updateConfig("imageOffsetX", clampFiniteNumber(config().imageOffsetX + 5, -50, 50, 0))
                                                    }
                                                >
                                                    → 右
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                }
                            >
                                {/* Simple Text Mode */}
                                <div class="ba-stack-4">
                                    <div class="ba-field">
                                        <label class="ba-label" for="emoji-text-input">
                                            <span>テキスト（改行で複数行）</span>
                                        </label>
                                        <textarea
                                            id="emoji-text-input"
                                            rows={2}
                                            class="ba-textarea ba-font-bold ba-text-lg"
                                            value={config().text}
                                            onInput={(e) => updateConfig("text", e.currentTarget.value)}
                                            placeholder="例: LGTM / 了解！ / すごい"
                                        />
                                    </div>

                                    {/* Color Swatches */}
                                    <div class="ba-stack-2">
                                        <div class="ba-flex ba-items-center ba-justify-between ba-gap-2">
                                            <span class="ba-text-xs ba-font-bold">文字の色</span>
                                            <span class="ba-inline-flex ba-items-center gap-1.5 ba-text-xs ba-mono">
                                                <span
                                                    aria-hidden="true"
                                                    style={{
                                                        width: "0.875rem",
                                                        height: "0.875rem",
                                                        "border-radius": "9999px",
                                                        "background-color": config().textColor,
                                                        border: "1.5px solid var(--ba-border-strong)",
                                                        "box-shadow": "0 0 0 1px rgba(0,0,0,0.08)",
                                                        display: "inline-block",
                                                    }}
                                                />
                                                {config().textColor.toUpperCase()}
                                            </span>
                                        </div>
                                        <div class="ba-flex ba-flex-wrap ba-items-center ba-gap-2" role="group" aria-label="文字の色">
                                            <For each={COLOR_SWATCHES}>
                                                {(swatch) => {
                                                    const isSelected = () =>
                                                        config().textColor.toLowerCase() === swatch.hex;
                                                    return (
                                                        <button
                                                            type="button"
                                                            aria-label={`文字色 ${swatch.label}`}
                                                            aria-pressed={isSelected() ? "true" : "false"}
                                                            title={swatch.label}
                                                            style={{
                                                                width: "2.25rem",
                                                                height: "2.25rem",
                                                                "border-radius": "9999px",
                                                                "background-color": swatch.hex,
                                                                border: isSelected()
                                                                    ? "3px solid var(--ba-primary)"
                                                                    : "2px solid var(--ba-border-strong)",
                                                                "box-shadow": isSelected()
                                                                    ? "0 0 0 2px var(--ba-surface) inset"
                                                                    : "none",
                                                                transform: isSelected() ? "scale(1.08)" : "scale(1)",
                                                                transition: "transform 0.12s ease, border-color 0.12s ease",
                                                                cursor: "pointer",
                                                                "flex-shrink": "0",
                                                            }}
                                                            onClick={() => updateConfig("textColor", swatch.hex)}
                                                        />
                                                    );
                                                }}
                                            </For>
                                            <button
                                                type="button"
                                                class="ba-btn ba-btn--outline ba-btn--sm"
                                                onClick={openNativeColorPicker}
                                                aria-label="カスタム文字色を選択"
                                            >
                                                ＋ カスタム
                                            </button>
                                            <button
                                                type="button"
                                                class={`ba-btn ba-btn--sm ${
                                                    config().useGradient ? "ba-btn--primary" : "ba-btn--outline"
                                                }`}
                                                onClick={() => updateConfig("useGradient", !config().useGradient)}
                                            >
                                                グラデ
                                            </button>
                                            <Show when={config().useGradient}>
                                                <input
                                                    type="color"
                                                    aria-label="グラデーション終端色"
                                                    style={{
                                                        width: "2rem",
                                                        height: "2rem",
                                                        "border-radius": "9999px",
                                                        border: "1px solid var(--ba-border-strong)",
                                                        cursor: "pointer",
                                                    }}
                                                    value={config().gradientEndColor}
                                                    onInput={(e) =>
                                                        updateConfig("gradientEndColor", e.currentTarget.value)
                                                    }
                                                />
                                            </Show>
                                            <input
                                                ref={colorInputRef}
                                                id="emoji-text-color"
                                                type="color"
                                                aria-label="カラーピッカーで文字色を指定"
                                                style={{
                                                    position: "absolute",
                                                    width: "1px",
                                                    height: "1px",
                                                    opacity: "0",
                                                    "pointer-events": "none",
                                                }}
                                                value={config().textColor}
                                                onInput={(e) =>
                                                    updateConfig("textColor", e.currentTarget.value)
                                                }
                                            />
                                        </div>
                                    </div>

                                    {/* Outline & Background Presets */}
                                    <div class="ba-grid grid-cols-1 sm:grid-cols-2 ba-gap-3">
                                        <div class="ba-stack-2">
                                            <div class="ba-text-xs ba-font-bold">フチ取り</div>
                                            <div class="ba-grid-3 gap-1.5" role="group" aria-label="フチ取り">
                                                <For each={OUTLINE_PRESETS}>
                                                    {(preset) => (
                                                        <button
                                                            type="button"
                                                            class={`ba-btn ba-btn--xs ${
                                                                activeOutlinePresetId() === preset.id
                                                                    ? "ba-btn--primary"
                                                                    : "ba-btn--outline"
                                                            }`}
                                                            onClick={() =>
                                                                setConfig((prev) => ({
                                                                    ...prev,
                                                                    outlineColor: preset.color,
                                                                    outlineWidth: preset.width,
                                                                }))
                                                            }
                                                        >
                                                            {preset.label}
                                                        </button>
                                                    )}
                                                </For>
                                            </div>
                                        </div>

                                        <div class="ba-stack-2">
                                            <div class="ba-text-xs ba-font-bold">背景</div>
                                            <div class="ba-flex ba-flex-wrap gap-1.5" role="group" aria-label="背景">
                                                <For each={BG_PRESETS}>
                                                    {(bg) => (
                                                        <button
                                                            type="button"
                                                            class={`ba-btn ba-btn--xs ${
                                                                activeBgPresetId() === bg.id
                                                                    ? "ba-btn--primary"
                                                                    : "ba-btn--outline"
                                                            }`}
                                                            onClick={() =>
                                                                setConfig((prev) => ({
                                                                    ...prev,
                                                                    transparentBg: bg.transparent,
                                                                    backgroundColor: bg.color,
                                                                    roundedBadgeBg: bg.rounded,
                                                                }))
                                                            }
                                                        >
                                                            {bg.label}
                                                        </button>
                                                    )}
                                                </For>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Font Pills */}
                                    <div class="ba-stack-2">
                                        <div class="ba-text-xs ba-font-bold">フォント・効果</div>
                                        <div class="ba-flex ba-flex-wrap gap-1.5" role="group" aria-label="フォント">
                                            <For each={EMOJI_FONT_PRESETS}>
                                                {(fp) => (
                                                    <button
                                                        type="button"
                                                        class={`ba-btn ba-btn--xs ${
                                                            config().fontPreset === fp.id
                                                                ? "ba-btn--primary"
                                                                : "ba-btn--outline"
                                                        }`}
                                                        onClick={() =>
                                                            updateConfig(
                                                                "fontPreset",
                                                                fp.id as EmojiFontPresetId,
                                                            )
                                                        }
                                                    >
                                                        {fp.label}
                                                    </button>
                                                )}
                                            </For>
                                            <button
                                                type="button"
                                                class={`ba-btn ba-btn--xs ${
                                                    config().textShadow ? "ba-btn--primary" : "ba-btn--outline"
                                                }`}
                                                onClick={() => updateConfig("textShadow", !config().textShadow)}
                                            >
                                                影あり
                                            </button>
                                            <button
                                                type="button"
                                                class={`ba-btn ba-btn--xs ${
                                                    config().textTiltDeg !== 0 ? "ba-btn--primary" : "ba-btn--outline"
                                                }`}
                                                onClick={() =>
                                                    updateConfig("textTiltDeg", config().textTiltDeg === 0 ? -8 : 0)
                                                }
                                            >
                                                ななめ
                                            </button>
                                        </div>
                                    </div>

                                    {/* Text Alignment Pills */}
                                    <div class="ba-stack-2">
                                        <div class="ba-text-xs ba-font-bold">文字揃え</div>
                                        <div class="ba-flex ba-flex-wrap gap-1.5" role="group" aria-label="文字揃え">
                                            {(
                                                [
                                                    { id: "left", label: "左揃え" },
                                                    { id: "center", label: "中央揃え" },
                                                    { id: "right", label: "右揃え" },
                                                ] as Array<{ id: EmojiTextAlign; label: string }>
                                            ).map((align) => (
                                                <button
                                                    type="button"
                                                    class={`ba-btn ba-btn--xs ${
                                                        config().textAlign === align.id
                                                            ? "ba-btn--primary"
                                                            : "ba-btn--outline"
                                                    }`}
                                                    onClick={() => {
                                                        setConfig((prev) => ({
                                                            ...prev,
                                                            textAlign: align.id,
                                                            stretchToFit:
                                                                align.id === "center"
                                                                    ? prev.stretchToFit
                                                                    : false,
                                                        }));
                                                        setLastByteSize(null);
                                                    }}
                                                >
                                                    {align.label}
                                                </button>
                                            ))}
                                            <button
                                                type="button"
                                                class={`ba-btn ba-btn--xs ${
                                                    config().stretchToFit ? "ba-btn--primary" : "ba-btn--outline"
                                                }`}
                                                onClick={() => updateConfig("stretchToFit", !config().stretchToFit)}
                                            >
                                                横幅フィット
                                            </button>
                                            <button
                                                type="button"
                                                class="ba-btn ba-btn--xs ba-btn--outline"
                                                onClick={() => {
                                                    setConfig((prev) => applyStampPreset(prev));
                                                    setLastByteSize(null);
                                                }}
                                            >
                                                スタンプ風
                                            </button>
                                        </div>
                                    </div>

                                    {/* Local Favorites / History */}
                                    <div class="ba-stack-2">
                                        <div class="ba-flex ba-items-center ba-justify-between ba-gap-2">
                                            <span class="ba-text-xs ba-font-bold">お気に入り・履歴</span>
                                            <button
                                                type="button"
                                                class="ba-btn ba-btn--xs ba-btn--outline"
                                                onClick={() => setHistoryItems(saveEmojiToHistory(config()))}
                                            >
                                                お気に入りに保存
                                            </button>
                                        </div>
                                        <Show when={historyItems().length > 0}>
                                            <div class="ba-flex ba-flex-wrap gap-1.5" role="group" aria-label="保存済み絵文字設定">
                                                <For each={historyItems()}>
                                                    {(item) => (
                                                        <div class="ba-inline-flex ba-items-center ba-gap-1">
                                                            <button
                                                                type="button"
                                                                class="ba-btn ba-btn--xs ba-btn--outline"
                                                                onClick={() => {
                                                                    setConfig({ ...item.config });
                                                                    setLastByteSize(null);
                                                                }}
                                                            >
                                                                {item.label}
                                                            </button>
                                                            <button
                                                                type="button"
                                                                class="ba-btn ba-btn--xs ba-btn--outline"
                                                                aria-label={`${item.label}を削除`}
                                                                onClick={() => setHistoryItems(removeEmojiHistoryItem(item.id))}
                                                            >
                                                                ×
                                                            </button>
                                                        </div>
                                                    )}
                                                </For>
                                            </div>
                                        </Show>
                                    </div>
                                </div>
                            </Show>

                            <hr class="border-base-300" />

                            {/* Decoration Overlay */}
                            <div class="ba-stack-2">
                                <div class="ba-text-xs ba-font-bold">デコレーション</div>
                                <div class="ba-grid-4 gap-1.5" role="group" aria-label="デコレーション">
                                    <For each={EMOJI_DECORATIONS}>
                                        {(dec) => (
                                            <button
                                                type="button"
                                                class={`ba-btn ba-btn--xs sm:ba-btn--sm ${
                                                    config().decoration === dec.id
                                                        ? "ba-btn--primary"
                                                        : "ba-btn--outline"
                                                }`}
                                                onClick={() =>
                                                    updateConfig("decoration", dec.id as EmojiDecoration)
                                                }
                                            >
                                                {dec.label}
                                            </button>
                                        )}
                                    </For>
                                </div>
                            </div>

                            <hr class="border-base-300" />

                            {/* One-Tap Animation */}
                            <div class="ba-stack-2">
                                <div class="ba-text-xs ba-font-bold">アニメーション（アニメGIF）</div>
                                <div
                                    class="ba-grid-cols-2 sm:grid-cols-4 gap-1.5"
                                    role="group"
                                    aria-label="アニメーション効果"
                                >
                                    <For each={EMOJI_ANIMATIONS}>
                                        {(anim) => (
                                            <button
                                                type="button"
                                                class={`ba-btn ba-btn--xs sm:ba-btn--sm ${
                                                    config().animation === anim.id
                                                        ? "ba-btn--primary"
                                                        : "ba-btn--outline"
                                                }`}
                                                onClick={() =>
                                                    updateConfig(
                                                        "animation",
                                                        anim.id as EmojiAnimation,
                                                    )
                                                }
                                            >
                                                {anim.label}
                                            </button>
                                        )}
                                    </For>
                                </div>

                                <Show when={config().animation !== "none"}>
                                    <div class="ba-flex ba-items-center ba-gap-2 ba-pt-1" role="group" aria-label="アニメーション速度">
                                        <span class="ba-text-xs ba-font-bold">速さ:</span>
                                        {(
                                            [
                                                { label: "ゆっくり", speed: 0.6 },
                                                { label: "ふつう", speed: 1.0 },
                                                { label: "はやい", speed: 1.8 },
                                            ] as const
                                        ).map((sp) => (
                                            <button
                                                type="button"
                                                class={`ba-btn ba-btn--xs ${
                                                    Math.abs(config().animationSpeed - sp.speed) < 0.15
                                                        ? "ba-btn--primary"
                                                        : "ba-btn--outline"
                                                }`}
                                                onClick={() => updateConfig("animationSpeed", sp.speed)}
                                            >
                                                {sp.label}
                                            </button>
                                        ))}
                                    </div>
                                </Show>
                            </div>

                            <hr class="border-base-300" />

                            {/* Platform Preset */}
                            <div class="ba-stack-2">
                                <div class="ba-text-xs ba-font-bold">投稿先プリセット</div>
                                <div class="ba-grid-3 ba-gap-2" role="group" aria-label="投稿先プラットフォーム">
                                    <For each={Object.values(EMOJI_PLATFORMS)}>
                                        {(spec) => (
                                            <button
                                                type="button"
                                                class={`ba-btn ba-btn--sm ${
                                                    config().platform === spec.id
                                                        ? "ba-btn--primary"
                                                        : "ba-btn--outline"
                                                }`}
                                                onClick={() => handlePlatformChange(spec.id)}
                                            >
                                                {spec.label}
                                            </button>
                                        )}
                                    </For>
                                </div>
                            </div>

                            {/* Collapsible Advanced Settings */}
                            <details class="ba-details">
                                <summary class="ba-details-summary ba-text-xs ba-font-bold ba-cursor-pointer">
                                    詳細設定（サイズ・ファイル名・速度）
                                </summary>
                                <div class="ba-pt-3 ba-stack-3">
                                    <div class="ba-grid grid-cols-1 sm:grid-cols-2 ba-gap-3">
                                        <div class="ba-field">
                                            <label class="ba-label" for="emoji-shortcode-input">
                                                <span>ファイル名</span>
                                            </label>
                                            <input
                                                id="emoji-shortcode-input"
                                                type="text"
                                                class="ba-input ba-mono"
                                                value={
                                                    isShortcodeCustomized()
                                                        ? config().shortcode
                                                        : sanitizedShortcode()
                                                }
                                                onInput={(e) => {
                                                    const v = e.currentTarget.value;
                                                    setIsShortcodeCustomized(v.trim().length > 0);
                                                    updateConfig("shortcode", v);
                                                }}
                                                placeholder="例: lgtm / 了解"
                                            />
                                        </div>

                                        <div class="ba-field">
                                            <label class="ba-label" for="emoji-size-select">
                                                <span>出力解像度</span>
                                            </label>
                                            <select
                                                id="emoji-size-select"
                                                class="ba-select"
                                                value={config().size}
                                                onChange={(e) =>
                                                    updateConfig(
                                                        "size",
                                                        clampFiniteNumber(
                                                            Number(e.currentTarget.value),
                                                            64,
                                                            512,
                                                            128,
                                                        ),
                                                    )
                                                }
                                            >
                                                <For each={SIZE_OPTIONS}>
                                                    {(sz) => (
                                                        <option value={sz}>
                                                            {sz} × {sz} px
                                                        </option>
                                                    )}
                                                </For>
                                            </select>
                                        </div>
                                    </div>

                                    <Show when={config().animation === "none"}>
                                        <div class="ba-field">
                                            <label class="ba-label" for="emoji-format-select">
                                                <span>画像形式</span>
                                            </label>
                                            <select
                                                id="emoji-format-select"
                                                class="ba-select"
                                                value={config().staticFormat}
                                                onChange={(e) =>
                                                    updateConfig(
                                                        "staticFormat",
                                                        e.currentTarget.value as EmojiStaticFormat,
                                                    )
                                                }
                                            >
                                                <option value="image/png">PNG（標準・高互換）</option>
                                                <option value="image/webp">WebP（軽量）</option>
                                            </select>
                                        </div>
                                    </Show>

                                    <Show when={config().animation !== "none"}>
                                        <div class="ba-grid grid-cols-1 sm:grid-cols-2 ba-gap-3">
                                            <div class="ba-field">
                                                <label class="ba-label" for="anim-speed-range">
                                                    <span>
                                                        動きの速さ ({config().animationSpeed.toFixed(1)}x)
                                                    </span>
                                                </label>
                                                <input
                                                    id="anim-speed-range"
                                                    type="range"
                                                    min="0.5"
                                                    max="2.5"
                                                    step="0.1"
                                                    class="ba-range"
                                                    value={config().animationSpeed}
                                                    onInput={(e) =>
                                                        updateConfig(
                                                            "animationSpeed",
                                                            clampFiniteNumber(
                                                                Number(e.currentTarget.value),
                                                                0.5,
                                                                2.5,
                                                                1,
                                                            ),
                                                        )
                                                    }
                                                />
                                            </div>

                                            <div class="ba-field">
                                                <label class="ba-label" for="anim-frames-range">
                                                    <span>フレーム数 ({config().gifFrames}枚)</span>
                                                </label>
                                                <input
                                                    id="anim-frames-range"
                                                    type="range"
                                                    min="8"
                                                    max="24"
                                                    step="2"
                                                    class="ba-range"
                                                    value={config().gifFrames}
                                                    onInput={(e) =>
                                                        updateConfig(
                                                            "gifFrames",
                                                            clampFiniteNumber(
                                                                Number(e.currentTarget.value),
                                                                8,
                                                                24,
                                                                16,
                                                            ),
                                                        )
                                                    }
                                                />
                                            </div>
                                        </div>
                                    </Show>
                                </div>
                            </details>
                        </div>
                    </section>
                </form>
            }
        />
    );
}
