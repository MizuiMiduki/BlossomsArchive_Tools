import { For, Show, createEffect, createMemo, createSignal, onSettled } from "solid-js";
import AdSense from "../components/AdSense";
import BudouX from "../components/BudouX";
import ToolIcon from "../components/ToolIcon";
import { usePageI18n } from "../i18n/index";
import { playPageEntrance } from "../utils/animations";
import { buildSnsShareLinks, downloadBlobAsFile } from "../utils/snsShare";
import {
    EMOJI_ANIMATIONS,
    EMOJI_FONT_PRESETS,
    EMOJI_PLATFORMS,
    checkPlatformCompliance,
    clampFiniteNumber,
    createDefaultEmojiConfig,
    exportEmojiBlob,
    renderEmojiFrame,
    sanitizeShortcode,
    type EmojiAnimation,
    type EmojiConfig,
    type EmojiFontPresetId,
    type EmojiImageFit,
    type EmojiImageShape,
    type EmojiMode,
    type EmojiPlatform,
    type EmojiStaticFormat,
} from "../utils/emojiGenerator";

const SIZE_OPTIONS = [64, 128, 256, 512];

const COLOR_SWATCHES = [
    { hex: "#ec4899", label: "ピンク" },
    { hex: "#ef4444", label: "あか" },
    { hex: "#f97316", label: "オレンジ" },
    { hex: "#eab308", label: "きいろ" },
    { hex: "#22c55e", label: "みどり" },
    { hex: "#06b6d4", label: "みずいろ" },
    { hex: "#3b82f6", label: "あお" },
    { hex: "#8b5cf6", label: "むらさき" },
    { hex: "#111827", label: "くろ" },
    { hex: "#ffffff", label: "しろ" },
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
    let mainPreviewCanvasRef: HTMLCanvasElement | undefined;
    let miniPreviewCanvasRef: HTMLCanvasElement | undefined;
    let loadedImageEl: HTMLImageElement | null = null;
    let activeObjectUrl = "";
    let rafId = 0;

    const [config, setConfig] = createSignal<EmojiConfig>(createDefaultEmojiConfig());
    const [imageVersion, setImageVersion] = createSignal(0);
    const [imageFileName, setImageFileName] = createSignal("");
    const [previewDarkBg, setPreviewDarkBg] = createSignal(false);
    const [isDraggingOver, setIsDraggingOver] = createSignal(false);
    const [isExporting, setIsExporting] = createSignal(false);
    const [lastByteSize, setLastByteSize] = createSignal<number | null>(null);
    const [statusMessage, setStatusMessage] = createSignal("");
    const [errorMessage, setErrorMessage] = createSignal("");

    const updateConfig = <K extends keyof EmojiConfig>(key: K, value: EmojiConfig[K]) => {
        setConfig((prev) => ({ ...prev, [key]: value }));
        setLastByteSize(null);
    };

    const sanitizedShortcode = createMemo(() =>
        sanitizeShortcode(config().shortcode, config().platform),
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

    onSettled(() => {
        if (containerRef) {
            playPageEntrance(containerRef, ".ba-card");
        }
        return () => {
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
            const img = ver > 0 ? loadedImageEl : null;
            if (cfg.animation === "none") {
                renderAllPreviewCanvases(cfg, img, 0);
                return;
            }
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
        <div ref={containerRef} class="ba-page-container">
            <header class="ba-page-header">
                <h1 class="ba-page-title">
                    <BudouX text={title()} />
                </h1>
                <p class="ba-page-description">
                    <BudouX text={description()} />
                </p>
            </header>

            <form
                {...({
                    toolname: "generate_custom_emoji",
                    tooldescription:
                        "文字や画像からカスタム絵文字（静止画PNG/WebP・アニメGIF）をかんたんに作成する",
                } as Record<string, string>)}
                onSubmit={handleExport}
                class="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start"
            >
                {/* Left / Sticky Preview & One-Tap Save */}
                <div class="lg:col-span-5 lg:sticky lg:top-20 space-y-4">
                    <section class="ba-card">
                        <div class="ba-card-body space-y-4">
                            {/* Preview Stage */}
                            <div
                                class={`rounded-xl border border-base-300 p-4 flex flex-col items-center gap-3 transition-colors ${
                                    previewDarkBg() ? "bg-[#1a1d21] text-slate-100" : "bg-white text-slate-900"
                                }`}
                            >
                                <div class="w-full flex items-center justify-between text-xs">
                                    <span class="font-bold">できあがり</span>
                                    <button
                                        type="button"
                                        class="ba-btn ba-btn--xs ba-btn--outline"
                                        onClick={() => setPreviewDarkBg((v) => !v)}
                                    >
                                        <ToolIcon name={previewDarkBg() ? "sun" : "moon"} class="w-3.5 h-3.5" />
                                        {previewDarkBg() ? "明るい背景で見る" : "暗い背景で見る"}
                                    </button>
                                </div>

                                <div
                                    class="p-2 rounded-xl"
                                    style={{
                                        "background-image":
                                            "linear-gradient(45deg, rgba(128,128,128,0.14) 25%, transparent 25%), linear-gradient(-45deg, rgba(128,128,128,0.14) 25%, transparent 25%), linear-gradient(45deg, transparent 75%, rgba(128,128,128,0.14) 75%), linear-gradient(-45deg, transparent 75%, rgba(128,128,128,0.14) 75%)",
                                        "background-size": "16px 16px",
                                        "background-position": "0 0, 0 8px, 8px -8px, -8px 0",
                                    }}
                                >
                                    <canvas
                                        ref={mainPreviewCanvasRef}
                                        width={160}
                                        height={160}
                                        aria-label="カスタム絵文字プレビュー"
                                        class="w-36 h-36 sm:w-40 sm:h-40 block"
                                    />
                                </div>

                                {/* Actual chat reaction size */}
                                <div
                                    class={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-xs font-semibold ${
                                        previewDarkBg()
                                            ? "bg-[#2b2f36] border-[#444a54] text-slate-100"
                                            : "bg-slate-100 border-slate-300 text-slate-900"
                                    }`}
                                >
                                    <canvas
                                        ref={miniPreviewCanvasRef}
                                        width={48}
                                        height={48}
                                        aria-label="チャット表示サイズプレビュー"
                                        class="w-5 h-5"
                                    />
                                    <span>1</span>
                                    <span class="font-mono opacity-80">:{sanitizedShortcode()}:</span>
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
                            <div class="flex flex-col sm:flex-row gap-2">
                                <button
                                    type="submit"
                                    class="ba-btn ba-btn--primary ba-btn--lg flex-1"
                                    disabled={isExporting()}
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

                            {/* SNS Share Links */}
                            <div class="pt-2 border-t border-base-300 space-y-2">
                                <div class="text-xs font-semibold">SNSでシェア</div>
                                <div class="flex flex-wrap gap-1.5">
                                    <For each={shareLinks()}>
                                        {(link) => (
                                            <a
                                                href={link.href}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                class="ba-btn ba-btn--outline ba-btn--xs"
                                            >
                                                {link.label}
                                            </a>
                                        )}
                                    </For>
                                </div>
                            </div>
                        </div>
                    </section>
                </div>

                {/* Right / Simple Step-by-Step Controls */}
                <div class="lg:col-span-7 space-y-4">
                    <section class="ba-card">
                        <div class="ba-card-body space-y-5">
                            {/* Mode Switcher */}
                            <div class="ba-tabs w-full" role="group" aria-label="つくりかたをえらぶ">
                                <button
                                    type="button"
                                    class={`ba-tab flex-1 ${config().mode === "text" ? "is-active" : ""}`}
                                    onClick={() => updateConfig("mode", "text" as EmojiMode)}
                                >
                                    文字で作る
                                </button>
                                <button
                                    type="button"
                                    class={`ba-tab flex-1 ${config().mode === "image" ? "is-active" : ""}`}
                                    onClick={() => updateConfig("mode", "image" as EmojiMode)}
                                >
                                    画像から作る
                                </button>
                            </div>

                            <Show
                                when={config().mode === "text"}
                                fallback={
                                    <div class="space-y-4">
                                        <div
                                            class={`border-2 border-dashed rounded-xl p-6 text-center transition-colors cursor-pointer ${
                                                isDraggingOver()
                                                    ? "border-primary bg-primary/5"
                                                    : "border-base-300 hover:border-primary/60"
                                            }`}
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
                                            <p class="text-sm font-bold">
                                                {imageFileName()
                                                    ? `えらんだ画像: ${imageFileName()}`
                                                    : "ここをタップして画像をえらぶ"}
                                            </p>
                                            <p class="text-xs ba-text-muted mt-1">
                                                写真やイラストをそのまま絵文字にできます
                                            </p>
                                        </div>

                                        {/* Shape Pills */}
                                        <div class="space-y-2">
                                            <div class="text-xs font-bold">かたち</div>
                                            <div class="grid grid-cols-3 gap-2" role="group" aria-label="切り抜き形状">
                                                {(
                                                    [
                                                        { id: "square", label: "しかく" },
                                                        { id: "rounded", label: "かどまる" },
                                                        { id: "circle", label: "まる" },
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
                                        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
                                            <div class="space-y-2">
                                                <div class="text-xs font-bold">おさめかた</div>
                                                <div class="grid grid-cols-2 gap-2" role="group" aria-label="フィット方法">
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
                                                        ぜんぶ入れる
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
                                                        いっぱいに埋める
                                                    </button>
                                                </div>
                                            </div>

                                            <div class="ba-field">
                                                <label class="ba-label" for="image-scale-range">
                                                    <span>おおきさ ({Math.round(config().imageScale * 100)}%)</span>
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
                                    </div>
                                }
                            >
                                {/* Simple Text Mode */}
                                <div class="space-y-4">
                                    <div class="ba-field">
                                        <label class="ba-label" for="emoji-text-input">
                                            <span>文字を入れる（改行もできます）</span>
                                        </label>
                                        <textarea
                                            id="emoji-text-input"
                                            rows={2}
                                            class="ba-textarea font-bold text-lg"
                                            value={config().text}
                                            onInput={(e) => updateConfig("text", e.currentTarget.value)}
                                            placeholder="例: LGTM / 了解！ / すごい"
                                        />
                                    </div>

                                    {/* Color Swatches */}
                                    <div class="space-y-2">
                                        <div class="text-xs font-bold">文字の色</div>
                                        <div class="flex flex-wrap items-center gap-2" role="group" aria-label="文字の色">
                                            <For each={COLOR_SWATCHES}>
                                                {(swatch) => (
                                                    <button
                                                        type="button"
                                                        aria-label={`文字色 ${swatch.label}`}
                                                        title={swatch.label}
                                                        class="w-8 h-8 rounded-full border-2 transition-transform cursor-pointer"
                                                        style={{
                                                            "background-color": swatch.hex,
                                                            "border-color":
                                                                config().textColor.toLowerCase() === swatch.hex
                                                                    ? "var(--ba-primary)"
                                                                    : "var(--ba-border-strong)",
                                                            transform:
                                                                config().textColor.toLowerCase() === swatch.hex
                                                                    ? "scale(1.15)"
                                                                    : "scale(1)",
                                                        }}
                                                        onClick={() => updateConfig("textColor", swatch.hex)}
                                                    />
                                                )}
                                            </For>
                                            <input
                                                id="emoji-text-color"
                                                type="color"
                                                aria-label="好きな文字色をえらぶ"
                                                class="w-8 h-8 rounded-full border border-base-300 cursor-pointer"
                                                value={config().textColor}
                                                onInput={(e) =>
                                                    updateConfig("textColor", e.currentTarget.value)
                                                }
                                            />
                                        </div>
                                    </div>

                                    {/* Outline & Background Presets */}
                                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                        <div class="space-y-2">
                                            <div class="text-xs font-bold">フチ取り</div>
                                            <div class="grid grid-cols-3 gap-1.5" role="group" aria-label="フチ取り">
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

                                        <div class="space-y-2">
                                            <div class="text-xs font-bold">背景</div>
                                            <div class="flex flex-wrap gap-1.5" role="group" aria-label="背景">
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
                                    <div class="space-y-2">
                                        <div class="text-xs font-bold">文字のデザイン</div>
                                        <div class="flex flex-wrap gap-1.5" role="group" aria-label="フォント">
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
                                        </div>
                                    </div>
                                </div>
                            </Show>

                            <hr class="border-base-300" />

                            {/* One-Tap Animation */}
                            <div class="space-y-2">
                                <div class="text-xs font-bold">動きをつける（アニメGIFになります）</div>
                                <div
                                    class="grid grid-cols-2 sm:grid-cols-4 gap-1.5"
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
                            </div>

                            <hr class="border-base-300" />

                            {/* Platform Preset */}
                            <div class="space-y-2">
                                <div class="text-xs font-bold">使う場所に合わせて自動調整</div>
                                <div class="grid grid-cols-3 gap-2" role="group" aria-label="投稿先プラットフォーム">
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
                                <summary class="ba-details-summary text-xs font-bold cursor-pointer">
                                    くわしい設定（サイズ・ファイル名・動きの速さ）
                                </summary>
                                <div class="pt-3 space-y-3">
                                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                        <div class="ba-field">
                                            <label class="ba-label" for="emoji-shortcode-input">
                                                <span>ファイル名</span>
                                            </label>
                                            <input
                                                id="emoji-shortcode-input"
                                                type="text"
                                                class="ba-input font-mono"
                                                value={config().shortcode}
                                                onInput={(e) =>
                                                    updateConfig("shortcode", e.currentTarget.value)
                                                }
                                                placeholder="lgtm"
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
                                        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
                </div>
            </form>

            <div class="mt-8">
                <AdSense />
            </div>
        </div>
    );
}
