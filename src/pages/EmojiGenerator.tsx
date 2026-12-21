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
    normalizeHexColor,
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
    type EmojiTextAlign,
} from "../utils/emojiGenerator";

const SIZE_OPTIONS = [64, 128, 256, 512];

export default function EmojiGenerator() {
    const { title, description } = usePageI18n("/emoji-generator", {
        defaultTitle: "Slack・Misskey絵文字ジェネレーター",
        defaultDescription:
            "テキストや画像からSlack・Misskey・Discord用のカスタム絵文字（静止画PNG/WebP・透過アニメGIF）をブラウザ完結で作成・容量チェックできる無料ツールです。",
    });

    let containerRef: HTMLDivElement | undefined;
    let fileInputRef: HTMLInputElement | undefined;
    let mainPreviewCanvasRef: HTMLCanvasElement | undefined;
    let lightSmallCanvasRef: HTMLCanvasElement | undefined;
    let darkSmallCanvasRef: HTMLCanvasElement | undefined;
    let loadedImageEl: HTMLImageElement | null = null;
    let activeObjectUrl = "";
    let rafId = 0;

    const [config, setConfig] = createSignal<EmojiConfig>(createDefaultEmojiConfig());
    const [imageVersion, setImageVersion] = createSignal(0);
    const [imageFileName, setImageFileName] = createSignal("");
    const [isDraggingOver, setIsDraggingOver] = createSignal(false);
    const [isExporting, setIsExporting] = createSignal(false);
    const [lastByteSize, setLastByteSize] = createSignal<number | null>(null);
    const [statusMessage, setStatusMessage] = createSignal("");
    const [errorMessage, setErrorMessage] = createSignal("");

    const updateConfig = <K extends keyof EmojiConfig>(key: K, value: EmojiConfig[K]) => {
        setConfig((prev) => ({ ...prev, [key]: value }));
        setLastByteSize(null);
    };

    const platformSpec = createMemo(() => EMOJI_PLATFORMS[config().platform]);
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
            setErrorMessage("画像ファイル（PNG / JPEG / WebP / GIF / SVG）を選択してください。");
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
            setErrorMessage("画像の読み込みに失敗しました。別のファイルをお試しください。");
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
        if (lightSmallCanvasRef) {
            const ctx = lightSmallCanvasRef.getContext("2d");
            if (ctx) {
                renderEmojiFrame(ctx, current, 48, progress, img);
            }
        }
        if (darkSmallCanvasRef) {
            const ctx = darkSmallCanvasRef.getContext("2d");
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
            setErrorMessage("画像モードで出力するには先に画像をアップロードしてください。");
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
            setStatusMessage(
                `${fileName} (${result.width}×${result.height}px, ${kb} KB, ${result.frameCount}フレーム) を保存しました。`,
            );
        } catch (err) {
            setErrorMessage(
                err instanceof Error ? err.message : "絵文字の生成中にエラーが発生しました。",
            );
        } finally {
            setIsExporting(false);
        }
    };

    const handleCheckSizeOnly = async () => {
        if (isExporting()) return;
        setErrorMessage("");
        const current = config();
        if (current.mode === "image" && !loadedImageEl) {
            setErrorMessage("画像モードでは先に画像をアップロードしてください。");
            return;
        }
        setIsExporting(true);
        try {
            const img = current.mode === "image" ? loadedImageEl : null;
            const result = await exportEmojiBlob(current, img);
            setLastByteSize(result.blob.size);
            const kb = (result.blob.size / 1024).toFixed(1);
            setStatusMessage(`出力サイズを計測しました: ${kb} KB (${result.extension.toUpperCase()})`);
        } catch (err) {
            setErrorMessage(
                err instanceof Error ? err.message : "サイズ計測に失敗しました。",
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
            setErrorMessage("画像モードで共有するには先に画像をアップロードしてください。");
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
                setStatusMessage("絵文字画像をクリップボードにコピーしました。SNSにそのまま貼り付けできます。");
                return;
            }
            setStatusMessage("お使いの環境ではファイル直接共有に未対応のため、下のSNSシェアボタンまたはダウンロードをご利用ください。");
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
                        "Slack・Misskey・Discord向けのカスタム絵文字（テキストまたは画像、静止画PNG/WebP・アニメGIF）を生成する",
                } as Record<string, string>)}
                onSubmit={handleExport}
                class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
            >
                {/* Left / Preview & Export Column */}
                <div class="lg:col-span-5 lg:sticky lg:top-20 space-y-4">
                    <section class="ba-card">
                        <div class="ba-card-body space-y-4">
                            <div class="flex items-center justify-between gap-2">
                                <h2 class="text-base font-bold">ライブプレビュー</h2>
                                <span class="ba-badge ba-badge--outline font-mono">
                                    {config().size}×{config().size}px
                                </span>
                            </div>

                            {/* Checkerboard Canvas Preview */}
                            <div class="flex justify-center">
                                <div
                                    class="p-3 rounded-xl border border-base-300"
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
                                        class="w-40 h-40 block"
                                    />
                                </div>
                            </div>

                            {/* Light & Dark Chat Reaction Mockups */}
                            <div class="grid grid-cols-2 gap-2.5">
                                <div class="rounded-lg border border-base-300 p-2.5 bg-white text-slate-900">
                                    <div class="text-[11px] font-semibold text-slate-700 mb-1.5">
                                        ライトテーマ表示例
                                    </div>
                                    <div class="flex items-center gap-2">
                                        <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-100 border border-slate-300 text-xs font-medium text-slate-900">
                                            <canvas
                                                ref={lightSmallCanvasRef}
                                                width={48}
                                                height={48}
                                                aria-label="ライト背景リアクション表示例"
                                                class="w-5 h-5"
                                            />
                                            <span>1</span>
                                        </span>
                                        <span class="text-xs font-mono truncate text-slate-800">
                                            :{sanitizedShortcode()}:
                                        </span>
                                    </div>
                                </div>

                                <div class="rounded-lg border border-base-300 p-2.5 bg-[#1a1d21] text-slate-100">
                                    <div class="text-[11px] font-semibold text-slate-200 mb-1.5">
                                        ダークテーマ表示例
                                    </div>
                                    <div class="flex items-center gap-2">
                                        <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#2b2f36] border border-[#444a54] text-xs font-medium text-slate-100">
                                            <canvas
                                                ref={darkSmallCanvasRef}
                                                width={48}
                                                height={48}
                                                aria-label="ダーク背景リアクション表示例"
                                                class="w-5 h-5"
                                            />
                                            <span>1</span>
                                        </span>
                                        <span class="text-xs font-mono truncate text-slate-200">
                                            :{sanitizedShortcode()}:
                                        </span>
                                    </div>
                                </div>
                            </div>

                            {/* Shortcode & Export */}
                            <div class="ba-field">
                                <label class="ba-label" for="emoji-shortcode-input">
                                    <span>絵文字コード名（ファイル名）</span>
                                    <span class="font-mono text-xs">:{sanitizedShortcode()}:</span>
                                </label>
                                <input
                                    id="emoji-shortcode-input"
                                    type="text"
                                    class="ba-input font-mono"
                                    value={config().shortcode}
                                    onInput={(e) => updateConfig("shortcode", e.currentTarget.value)}
                                    placeholder="lgtm"
                                />
                            </div>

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

                            <div class="flex flex-col sm:flex-row gap-2">
                                <button
                                    type="submit"
                                    class="ba-btn ba-btn--primary flex-1"
                                    disabled={isExporting()}
                                >
                                    <ToolIcon name="download" class="w-4 h-4" />
                                    {isExporting()
                                        ? "生成中..."
                                        : config().animation === "none"
                                          ? `${
                                                config().staticFormat === "image/webp" ? "WebP" : "PNG"
                                            }をダウンロード`
                                          : "アニメGIFをダウンロード"}
                                </button>
                                <button
                                    type="button"
                                    class="ba-btn ba-btn--outline"
                                    onClick={handleCheckSizeOnly}
                                    disabled={isExporting()}
                                >
                                    容量チェック
                                </button>
                                <button
                                    type="button"
                                    class="ba-btn ba-btn--outline"
                                    onClick={handleShareFile}
                                    disabled={isExporting()}
                                >
                                    画像を共有/コピー
                                </button>
                            </div>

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

                {/* Right / Configuration Column */}
                <div class="lg:col-span-7 space-y-4">
                    {/* Platform & Output Settings */}
                    <section class="ba-card">
                        <div class="ba-card-body space-y-4">
                            <h2 class="text-base font-bold">1. 投稿先・出力設定</h2>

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

                            <p class="text-xs ba-text-muted">
                                目安: {platformSpec().note}
                            </p>

                            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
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

                                <Show when={config().animation === "none"}>
                                    <div class="ba-field">
                                        <label class="ba-label" for="emoji-format-select">
                                            <span>静止画フォーマット</span>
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
                                            <option value="image/png">PNG（透過・高互換）</option>
                                            <option value="image/webp">WebP（軽量・Misskey向け）</option>
                                        </select>
                                    </div>
                                </Show>
                            </div>
                        </div>
                    </section>

                    {/* Content Mode: Text vs Image */}
                    <section class="ba-card">
                        <div class="ba-card-body space-y-4">
                            <div class="flex flex-wrap items-center justify-between gap-2">
                                <h2 class="text-base font-bold">2. 絵文字の内容</h2>
                                <div class="ba-tabs" role="group" aria-label="作成モード切り替え">
                                    <button
                                        type="button"
                                        class={`ba-tab ${
                                            config().mode === "text" ? "is-active" : ""
                                        }`}
                                        onClick={() => updateConfig("mode", "text" as EmojiMode)}
                                    >
                                        テキスト絵文字
                                    </button>
                                    <button
                                        type="button"
                                        class={`ba-tab ${
                                            config().mode === "image" ? "is-active" : ""
                                        }`}
                                        onClick={() => updateConfig("mode", "image" as EmojiMode)}
                                    >
                                        画像から作成
                                    </button>
                                </div>
                            </div>

                            <Show
                                when={config().mode === "text"}
                                fallback={
                                    <div class="space-y-4">
                                        <div
                                            class={`border-2 border-dashed rounded-xl p-5 text-center transition-colors cursor-pointer ${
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
                                                }}
                                            />
                                            <p class="text-sm font-semibold">
                                                {imageFileName()
                                                    ? `選択中: ${imageFileName()}`
                                                    : "画像をドラッグ＆ドロップ、またはクリックして選択"}
                                            </p>
                                            <p class="text-xs ba-text-muted mt-1">
                                                PNG / JPEG / WebP / GIF / SVG（完全ブラウザ内処理）
                                            </p>
                                        </div>

                                        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                            <div class="ba-field">
                                                <label class="ba-label" for="image-shape-select">
                                                    <span>切り抜き形状</span>
                                                </label>
                                                <select
                                                    id="image-shape-select"
                                                    class="ba-select"
                                                    value={config().imageShape}
                                                    onChange={(e) =>
                                                        updateConfig(
                                                            "imageShape",
                                                            e.currentTarget.value as EmojiImageShape,
                                                        )
                                                    }
                                                >
                                                    <option value="square">四角</option>
                                                    <option value="rounded">角丸</option>
                                                    <option value="circle">丸型</option>
                                                </select>
                                            </div>

                                            <div class="ba-field">
                                                <label class="ba-label" for="image-fit-select">
                                                    <span>フィット方法</span>
                                                </label>
                                                <select
                                                    id="image-fit-select"
                                                    class="ba-select"
                                                    value={config().imageFit}
                                                    onChange={(e) =>
                                                        updateConfig(
                                                            "imageFit",
                                                            e.currentTarget.value as EmojiImageFit,
                                                        )
                                                    }
                                                >
                                                    <option value="contain">全体を収める (Contain)</option>
                                                    <option value="cover">隙間なく埋める (Cover)</option>
                                                </select>
                                            </div>
                                        </div>

                                        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                            <div class="ba-field">
                                                <label class="ba-label" for="image-scale-range">
                                                    <span>
                                                        拡大率 ({Math.round(config().imageScale * 100)}%)
                                                    </span>
                                                </label>
                                                <input
                                                    id="image-scale-range"
                                                    type="range"
                                                    min="0.4"
                                                    max="3"
                                                    step="0.05"
                                                    class="ba-range"
                                                    value={config().imageScale}
                                                    onInput={(e) =>
                                                        updateConfig(
                                                            "imageScale",
                                                            clampFiniteNumber(
                                                                Number(e.currentTarget.value),
                                                                0.4,
                                                                3,
                                                                1,
                                                            ),
                                                        )
                                                    }
                                                />
                                            </div>

                                            <div class="ba-field">
                                                <label class="ba-label" for="image-offset-x-range">
                                                    <span>横位置 ({config().imageOffsetX}%)</span>
                                                </label>
                                                <input
                                                    id="image-offset-x-range"
                                                    type="range"
                                                    min="-50"
                                                    max="50"
                                                    step="1"
                                                    class="ba-range"
                                                    value={config().imageOffsetX}
                                                    onInput={(e) =>
                                                        updateConfig(
                                                            "imageOffsetX",
                                                            clampFiniteNumber(
                                                                Number(e.currentTarget.value),
                                                                -50,
                                                                50,
                                                                0,
                                                            ),
                                                        )
                                                    }
                                                />
                                            </div>

                                            <div class="ba-field">
                                                <label class="ba-label" for="image-offset-y-range">
                                                    <span>縦位置 ({config().imageOffsetY}%)</span>
                                                </label>
                                                <input
                                                    id="image-offset-y-range"
                                                    type="range"
                                                    min="-50"
                                                    max="50"
                                                    step="1"
                                                    class="ba-range"
                                                    value={config().imageOffsetY}
                                                    onInput={(e) =>
                                                        updateConfig(
                                                            "imageOffsetY",
                                                            clampFiniteNumber(
                                                                Number(e.currentTarget.value),
                                                                -50,
                                                                50,
                                                                0,
                                                            ),
                                                        )
                                                    }
                                                />
                                            </div>
                                        </div>
                                    </div>
                                }
                            >
                                {/* Text Mode Controls */}
                                <div class="space-y-4">
                                    <div class="ba-field">
                                        <label class="ba-label" for="emoji-text-input">
                                            <span>表示テキスト（改行で複数行対応）</span>
                                        </label>
                                        <textarea
                                            id="emoji-text-input"
                                            rows={3}
                                            class="ba-textarea font-bold text-base"
                                            value={config().text}
                                            onInput={(e) => updateConfig("text", e.currentTarget.value)}
                                            placeholder="例: LGTM&#10;了解です！"
                                        />
                                    </div>

                                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                        <div class="ba-field">
                                            <label class="ba-label" for="emoji-font-select">
                                                <span>フォント</span>
                                            </label>
                                            <select
                                                id="emoji-font-select"
                                                class="ba-select"
                                                value={config().fontPreset}
                                                onChange={(e) =>
                                                    updateConfig(
                                                        "fontPreset",
                                                        e.currentTarget.value as EmojiFontPresetId,
                                                    )
                                                }
                                            >
                                                <For each={EMOJI_FONT_PRESETS}>
                                                    {(fp) => <option value={fp.id}>{fp.label}</option>}
                                                </For>
                                            </select>
                                        </div>

                                        <div class="ba-field">
                                            <label class="ba-label" for="emoji-align-select">
                                                <span>文字揃え</span>
                                            </label>
                                            <select
                                                id="emoji-align-select"
                                                class="ba-select"
                                                value={config().textAlign}
                                                onChange={(e) =>
                                                    updateConfig(
                                                        "textAlign",
                                                        e.currentTarget.value as EmojiTextAlign,
                                                    )
                                                }
                                            >
                                                <option value="center">中央揃え</option>
                                                <option value="left">左揃え</option>
                                                <option value="right">右揃え</option>
                                            </select>
                                        </div>
                                    </div>

                                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                        <div class="ba-field">
                                            <label class="ba-label" for="emoji-text-color">
                                                <span>文字色</span>
                                            </label>
                                            <div class="flex items-center gap-2">
                                                <input
                                                    id="emoji-text-color"
                                                    type="color"
                                                    class="w-10 h-9 rounded border border-base-300 cursor-pointer"
                                                    value={config().textColor}
                                                    onInput={(e) =>
                                                        updateConfig("textColor", e.currentTarget.value)
                                                    }
                                                />
                                                <input
                                                    type="text"
                                                    aria-label="文字色のHEXコード"
                                                    class="ba-input font-mono flex-1"
                                                    value={config().textColor}
                                                    onChange={(e) =>
                                                        updateConfig(
                                                            "textColor",
                                                            normalizeHexColor(
                                                                e.currentTarget.value,
                                                                config().textColor,
                                                            ),
                                                        )
                                                    }
                                                />
                                            </div>
                                        </div>

                                        <div class="ba-field">
                                            <label class="ba-label" for="emoji-outline-color">
                                                <span>縁取り色・太さ ({config().outlineWidth}px)</span>
                                            </label>
                                            <div class="flex items-center gap-2">
                                                <input
                                                    id="emoji-outline-color"
                                                    type="color"
                                                    class="w-10 h-9 rounded border border-base-300 cursor-pointer"
                                                    value={config().outlineColor}
                                                    onInput={(e) =>
                                                        updateConfig("outlineColor", e.currentTarget.value)
                                                    }
                                                />
                                                <input
                                                    type="range"
                                                    aria-label="縁取りの太さ"
                                                    min="0"
                                                    max="18"
                                                    step="1"
                                                    class="ba-range flex-1"
                                                    value={config().outlineWidth}
                                                    onInput={(e) =>
                                                        updateConfig(
                                                            "outlineWidth",
                                                            clampFiniteNumber(
                                                                Number(e.currentTarget.value),
                                                                0,
                                                                18,
                                                                6,
                                                            ),
                                                        )
                                                    }
                                                />
                                            </div>
                                        </div>
                                    </div>

                                    <div class="flex flex-wrap items-center gap-4">
                                        <label class="inline-flex items-center gap-2 cursor-pointer text-xs font-semibold">
                                            <input
                                                type="checkbox"
                                                class="ba-checkbox"
                                                checked={config().stretchToFit}
                                                onChange={(e) =>
                                                    updateConfig("stretchToFit", e.currentTarget.checked)
                                                }
                                            />
                                            <span>横幅いっぱいに自動フィット</span>
                                        </label>

                                        <label class="inline-flex items-center gap-2 cursor-pointer text-xs font-semibold">
                                            <input
                                                type="checkbox"
                                                class="ba-checkbox"
                                                checked={config().useGradient}
                                                onChange={(e) =>
                                                    updateConfig("useGradient", e.currentTarget.checked)
                                                }
                                            />
                                            <span>縦グラデーション</span>
                                        </label>

                                        <Show when={config().useGradient}>
                                            <input
                                                type="color"
                                                aria-label="グラデーション終端色"
                                                class="w-8 h-7 rounded border border-base-300 cursor-pointer"
                                                value={config().gradientEndColor}
                                                onInput={(e) =>
                                                    updateConfig(
                                                        "gradientEndColor",
                                                        e.currentTarget.value,
                                                    )
                                                }
                                            />
                                        </Show>
                                    </div>
                                </div>
                            </Show>
                        </div>
                    </section>

                    {/* Background & Animation */}
                    <section class="ba-card">
                        <div class="ba-card-body space-y-4">
                            <h2 class="text-base font-bold">3. 背景・アニメーション効果</h2>

                            <div class="flex flex-wrap items-center gap-4">
                                <label class="inline-flex items-center gap-2 cursor-pointer text-xs font-semibold">
                                    <input
                                        type="checkbox"
                                        class="ba-checkbox"
                                        checked={config().transparentBg}
                                        onChange={(e) =>
                                            updateConfig("transparentBg", e.currentTarget.checked)
                                        }
                                    />
                                    <span>背景を透過する</span>
                                </label>

                                <Show when={!config().transparentBg}>
                                    <div class="flex items-center gap-2">
                                        <input
                                            type="color"
                                            aria-label="背景色"
                                            class="w-8 h-7 rounded border border-base-300 cursor-pointer"
                                            value={config().backgroundColor}
                                            onInput={(e) =>
                                                updateConfig("backgroundColor", e.currentTarget.value)
                                            }
                                        />
                                        <label class="inline-flex items-center gap-2 cursor-pointer text-xs font-semibold">
                                            <input
                                                type="checkbox"
                                                class="ba-checkbox"
                                                checked={config().roundedBadgeBg}
                                                onChange={(e) =>
                                                    updateConfig(
                                                        "roundedBadgeBg",
                                                        e.currentTarget.checked,
                                                    )
                                                }
                                            />
                                            <span>角丸バッジ背景</span>
                                        </label>
                                    </div>
                                </Show>

                                <div class="flex items-center gap-2 flex-1 min-w-[160px]">
                                    <label class="text-xs font-semibold whitespace-nowrap" for="emoji-padding-range">
                                        余白 ({config().paddingPercent}%)
                                    </label>
                                    <input
                                        id="emoji-padding-range"
                                        type="range"
                                        min="0"
                                        max="24"
                                        step="1"
                                        class="ba-range flex-1"
                                        value={config().paddingPercent}
                                        onInput={(e) =>
                                            updateConfig(
                                                "paddingPercent",
                                                clampFiniteNumber(
                                                    Number(e.currentTarget.value),
                                                    0,
                                                    24,
                                                    8,
                                                ),
                                            )
                                        }
                                    />
                                </div>
                            </div>

                            <hr class="border-base-300" />

                            <div class="space-y-3">
                                <div class="text-xs font-semibold">
                                    アニメーション効果（選択すると透過アニメGIFとして出力）
                                </div>
                                <div
                                    class="grid grid-cols-2 sm:grid-cols-4 gap-2"
                                    role="group"
                                    aria-label="アニメーション効果"
                                >
                                    <For each={EMOJI_ANIMATIONS}>
                                        {(anim) => (
                                            <button
                                                type="button"
                                                class={`ba-btn ba-btn--sm ${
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
                                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                                        <div class="ba-field">
                                            <label class="ba-label" for="anim-speed-range">
                                                <span>
                                                    再生速度 ({config().animationSpeed.toFixed(1)}x)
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
                                                <span>
                                                    フレーム数 ({config().gifFrames}枚 / 軽量化調整)
                                                </span>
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
