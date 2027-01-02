import { createSignal, createMemo, createEffect, onSettled, Show, For } from "solid-js";
import { SimpleToolLayout, SnsShareIconBar } from "../components/SimpleToolLayout";
import ToolIcon from "../components/ToolIcon";
import { animatePop } from "../utils/animations";
import { usePageI18n } from "../i18n/index";
import { buildSnsShareLinks, downloadBlobAsFile } from "../utils/snsShare";
import { attachImagePasteListener } from "../utils/pasteImage";
import { loadToolPref, saveToolPref } from "../utils/toolPrefs";
import { trackEvent } from "../utils/analytics";
import { resolveImageSizePresetFromSearch } from "../utils/toolPresets";
import {
    TARGET_SIZE_PRESETS,
    parseTargetBytes,
    formatByteSize,
    computeReductionPercent,
    buildCompressedFileName,
    compressImageToTargetSize,
    buildStoreZip,
    type CompressionFormat,
} from "../utils/imageCompressor";

interface CompressedItem {
    id: string;
    fileName: string;
    originalName: string;
    originalBytes: number;
    compressedBytes: number;
    width: number;
    height: number;
    quality: number;
    format: CompressionFormat;
    reachedTarget: boolean;
    resized: boolean;
    blob: Blob;
    previewUrl: string;
}

const FORMAT_OPTIONS: ReadonlyArray<{
    value: CompressionFormat;
    label: string;
    hint: string;
}> = [
    { value: "image/webp", label: "WebP", hint: "高圧縮" },
    { value: "image/jpeg", label: "JPEG", hint: "汎用" },
    { value: "image/png", label: "PNG", hint: "可逆" },
];

const MAX_DIM_OPTIONS: ReadonlyArray<{ value: number; label: string }> = [
    { value: 0, label: "制限なし" },
    { value: 1920, label: "1920px" },
    { value: 1280, label: "1280px" },
    { value: 800, label: "800px" },
];

function loadImageElement(file: File): Promise<HTMLImageElement | null> {
    return new Promise((resolve) => {
        const url = URL.createObjectURL(file);
        const img = new Image();
        img.onload = () => {
            URL.revokeObjectURL(url);
            resolve(img);
        };
        img.onerror = () => {
            URL.revokeObjectURL(url);
            resolve(null);
        };
        img.src = url;
    });
}

export default function ImageCompressor() {
    const { title, description } = usePageI18n("/image-compressor", {
        defaultTitle: "画像圧縮（容量指定・軽量化）",
        defaultDescription:
            "画像を指定したファイルサイズ（KB・MB以下）に自動で圧縮・軽量化できる無料ツールです。WebP・JPEG・PNG対応、複数画像の一括処理やサイズ縮小もサーバー送信なしのブラウザ完結で安全に行えます。",
    });

    let containerRef: HTMLDivElement | undefined;
    let fileInputRef: HTMLInputElement | undefined;

    const savedPref = loadToolPref("image_compressor", {
        targetValue: 100,
        targetUnit: "KB" as "KB" | "MB",
        format: "image/webp" as CompressionFormat,
        maxDimension: 0,
        allowAutoResize: true,
    });

    const urlSizePreset =
        typeof window !== "undefined"
            ? resolveImageSizePresetFromSearch(window.location.search)
            : null;
    const [selectedFiles, setSelectedFiles] = createSignal<File[]>([]);
    const [targetValue, setTargetValue] = createSignal<number>(
        urlSizePreset?.value ?? savedPref.targetValue,
    );
    const [targetUnit, setTargetUnit] = createSignal<"KB" | "MB">(
        urlSizePreset?.unit ?? savedPref.targetUnit,
    );
    const [format, setFormat] = createSignal<CompressionFormat>(savedPref.format);
    const [maxDimension, setMaxDimension] = createSignal<number>(savedPref.maxDimension);
    const [allowAutoResize, setAllowAutoResize] = createSignal<boolean>(savedPref.allowAutoResize);
    const [mode, setMode] = createSignal<"target" | "quality">("target");
    const [manualQualityPct, setManualQualityPct] = createSignal<number>(80);

    const [results, setResults] = createSignal<CompressedItem[]>([]);
    const [activeIndex, setActiveIndex] = createSignal<number>(0);
    const [isProcessing, setIsProcessing] = createSignal<boolean>(false);
    const [copiedPresetUrl, setCopiedPresetUrl] = createSignal<boolean>(false);
    let presetCopyTimer: ReturnType<typeof setTimeout> | undefined;
    const [exifStrippedInfo, setExifStrippedInfo] = createSignal<string>("");
    const [statusMessage, setStatusMessage] = createSignal<string>(
        "画像を選択すると、指定した容量以下になるよう自動で圧縮します。",
    );

    const targetBytes = createMemo(() =>
        parseTargetBytes(targetValue(), targetUnit()),
    );

    const activeResult = createMemo(() => {
        const list = results();
        if (list.length === 0) return null;
        const idx = Math.max(0, Math.min(list.length - 1, activeIndex()));
        return list[idx] ?? null;
    });

    const totalOriginalBytes = createMemo(() =>
        results().reduce((sum, item) => sum + item.originalBytes, 0),
    );
    const totalCompressedBytes = createMemo(() =>
        results().reduce((sum, item) => sum + item.compressedBytes, 0),
    );

    const copyPresetUrl = async () => {
        const key = `${targetValue()}${targetUnit().toLowerCase()}`;
        const presetMatch = TARGET_SIZE_PRESETS.some(
            (p) => p.value === targetValue() && p.unit === targetUnit(),
        );
        const url = presetMatch
            ? `https://tools.blossomsarchive.com/image-compressor/?preset=${key}`
            : `https://tools.blossomsarchive.com/image-compressor/`;
        try {
            if (navigator.clipboard?.writeText) {
                await navigator.clipboard.writeText(url);
            }
            setCopiedPresetUrl(true);
            if (presetCopyTimer) clearTimeout(presetCopyTimer);
            presetCopyTimer = setTimeout(() => setCopiedPresetUrl(false), 1800);
        } catch {
            // Clipboard API not available
        }
    };

    const shareLinks = createMemo(() =>
        buildSnsShareLinks(`${title()} | BlossomsArchive Tools`, "/image-compressor/"),
    );

    const revokeResultUrls = (items: CompressedItem[]) => {
        for (const item of items) {
            if (item.previewUrl.startsWith("blob:")) {
                URL.revokeObjectURL(item.previewUrl);
            }
        }
    };

    onSettled(() => {
        const detachPaste = attachImagePasteListener((files) => {
            handleFilesSelected(files);
        });
        return () => {
            detachPaste();
            revokeResultUrls(results());
        };
    });

    let runSerial = 0;

    const runCompression = async (params?: {
        files: File[];
        bytes: number;
        fmt: CompressionFormat;
        maxDim: number;
        autoResize: boolean;
        m: "target" | "quality";
        q: number;
    }) => {
        const files = params ? params.files : selectedFiles();
        if (files.length === 0) return;

        const targetSize = params ? params.bytes : targetBytes();
        const outFmt = params ? params.fmt : format();
        const maxDim = params ? params.maxDim : maxDimension();
        const autoResize = params ? params.autoResize : allowAutoResize();
        const activeMode = params ? params.m : mode();
        const qualityPct = params ? params.q : manualQualityPct();

        const currentRun = ++runSerial;
        setIsProcessing(true);
        setStatusMessage("画像を圧縮しています...");

        const nextItems: CompressedItem[] = [];
        let foundExif = false;
        let foundGps = false;
        for (let i = 0; i < files.length; i++) {
            if (currentRun !== runSerial) {
                revokeResultUrls(nextItems);
                return;
            }
            const file = files[i];
            try {
                const exifr = await import("exifr");
                const exifData = await exifr.parse(file, { gps: true });
                if (exifData && typeof exifData === "object" && Object.keys(exifData).length > 0) {
                    foundExif = true;
                    if ("latitude" in exifData || "longitude" in exifData || "GPSLatitude" in exifData) {
                        foundGps = true;
                    }
                }
            } catch {
                // EXIF非対応形式時は無視
            }
            const img = await loadImageElement(file);
            if (!img || currentRun !== runSerial) {
                if (currentRun !== runSerial) {
                    revokeResultUrls(nextItems);
                    return;
                }
                continue;
            }
            const compressed = await compressImageToTargetSize(
                img,
                img.naturalWidth || img.width,
                img.naturalHeight || img.height,
                {
                    targetBytes: targetSize,
                    format: outFmt,
                    maxDimension: maxDim,
                    allowAutoResize: autoResize,
                    manualQuality:
                        activeMode === "quality" ? qualityPct / 100 : undefined,
                },
            );
            if (!compressed) continue;
            nextItems.push({
                id: `${i}-${file.name}-${file.size}`,
                fileName: buildCompressedFileName(file.name, compressed.format),
                originalName: file.name,
                originalBytes: file.size,
                compressedBytes: compressed.blob.size,
                width: compressed.width,
                height: compressed.height,
                quality: compressed.quality,
                format: compressed.format,
                reachedTarget: compressed.reachedTarget,
                resized: compressed.resized,
                blob: compressed.blob,
                previewUrl: URL.createObjectURL(compressed.blob),
            });
        }

        if (currentRun !== runSerial) {
            revokeResultUrls(nextItems);
            return;
        }

        revokeResultUrls(results());
        setResults(nextItems);
        setActiveIndex(0);
        setIsProcessing(false);
        setExifStrippedInfo(
            foundGps
                ? "GPS位置情報・EXIFメタデータを検出し、圧縮時に自動削除しました（プライバシー保護済み）。"
                : foundExif
                  ? "EXIF撮影情報を検出し、圧縮時に自動削除しました。"
                  : "EXIF・GPS位置情報なしで出力しました。",
        );

        if (nextItems.length === 0) {
            setStatusMessage("画像の読み込みに失敗しました。別の画像でお試しください。");
            return;
        }

        const totalBefore = nextItems.reduce((s, x) => s + x.originalBytes, 0);
        const totalAfter = nextItems.reduce((s, x) => s + x.compressedBytes, 0);
        const pct = computeReductionPercent(totalBefore, totalAfter);
        setStatusMessage(
            `${nextItems.length}件を圧縮完了（${formatByteSize(totalBefore)} → ${formatByteSize(totalAfter)} / ${pct}%削減）`,
        );
    };

    createEffect(
        () => ({
            files: selectedFiles(),
            bytes: targetBytes(),
            targetVal: targetValue(),
            targetUnit: targetUnit(),
            fmt: format(),
            maxDim: maxDimension(),
            autoResize: allowAutoResize(),
            m: mode(),
            q: manualQualityPct(),
        }),
        (deps) => {
            saveToolPref("image_compressor", {
                targetValue: deps.targetVal,
                targetUnit: deps.targetUnit,
                format: deps.fmt,
                maxDimension: deps.maxDim,
                allowAutoResize: deps.autoResize,
            });
            if (deps.files.length > 0) {
                void runCompression(deps);
            }
        },
    );

    const handleFilesSelected = (files: FileList | File[]) => {
        const list = Array.from(files).filter((f) => f.type.startsWith("image/") || f.size > 0);
        if (list.length === 0) return;
        setSelectedFiles(list);
    };

    const handleTargetValueInput = (e: Event) => {
        const raw = Number((e.currentTarget as HTMLInputElement).value);
        if (!Number.isFinite(raw)) return;
        const clamped = Math.max(5, Math.min(10000, Math.round(raw)));
        setTargetValue(clamped);
        setMode("target");
    };

    const handleManualQualityInput = (e: Event) => {
        const raw = Number((e.currentTarget as HTMLInputElement).value);
        if (!Number.isFinite(raw)) return;
        setManualQualityPct(Math.max(5, Math.min(100, Math.round(raw))));
    };

    const handleDownloadActive = (e: MouseEvent) => {
        const item = activeResult();
        if (!item) return;
        animatePop(e.currentTarget as HTMLElement);
        trackEvent("tool_download", { tool: "image-compressor", format: format() });
        downloadBlobAsFile(item.blob, item.fileName);
    };

    const handleDownloadAllZip = async (e: MouseEvent) => {
        const list = results();
        if (list.length === 0) return;
        animatePop(e.currentTarget as HTMLElement);
        const entries = await Promise.all(
            list.map(async (item) => ({
                name: item.fileName,
                data: new Uint8Array(await item.blob.arrayBuffer()),
            })),
        );
        const zipBlob = buildStoreZip(entries);
        downloadBlobAsFile(zipBlob, "compressed-images.zip");
    };

    return (
        <SimpleToolLayout
            mobileOrder="controls-first"
            containerRef={(el) => {
                containerRef = el;
            }}
            title={title()}
            description={description()}
            toolPath="/image-compressor"
            nextActions={[
                { label: "Exif情報一括削除", href: "/exif-remover/" },
                { label: "余白・比率を調整する", href: "/image-padding/" },
                { label: "アニメーションGIFにする", href: "/gif-maker/" },
            ]}
            preview={
                <div class="ba-card">
                    <div class="ba-card-body ba-stack-4">
                        <div
                            onDragOver={(e) => e.preventDefault()}
                            onDrop={(e) => {
                                e.preventDefault();
                                if (e.dataTransfer?.files?.length) {
                                    handleFilesSelected(e.dataTransfer.files);
                                }
                            }}
                            style={{
                                border: "2px dashed var(--ba-border-strong)",
                                "border-radius": "var(--ba-radius-md)",
                                padding: "1.25rem",
                                "text-align": "center",
                                "background-color": "var(--ba-surface-2)",
                            }}
                        >
                            <input
                                ref={fileInputRef}
                                id="image-compressor-file-input"
                                type="file"
                                accept="image/*"
                                multiple
                                aria-label="圧縮する画像を選択"
                                onChange={(e) => {
                                    if (e.currentTarget.files?.length) {
                                        handleFilesSelected(e.currentTarget.files);
                                    }
                                }}
                                style={{ display: "none" }}
                            />
                            <button
                                type="button"
                                class="ba-btn ba-btn--primary"
                                onClick={() => fileInputRef?.click()}
                            >
                                <ToolIcon name="image" class="ba-icon-sm" />
                                画像を選択（複数可）
                            </button>
                            <p
                                class="ba-text-xs"
                                style={{
                                    "margin-top": "0.5rem",
                                    color: "var(--ba-text-muted)",
                                }}
                            >
                                ドラッグ＆ドロップ対応・サーバー送信なしでブラウザ内処理
                            </p>
                        </div>

                        <Show when={activeResult()}>
                            {(item) => (
                                <div class="ba-stack-3">
                                    <div
                                        style={{
                                            display: "flex",
                                            "align-items": "center",
                                            "justify-content": "center",
                                            "background-color": "var(--ba-surface-2)",
                                            "border-radius": "var(--ba-radius-sm)",
                                            border: "1px solid var(--ba-border)",
                                            padding: "0.75rem",
                                            "min-height": "180px",
                                        }}
                                    >
                                        <img
                                            src={item().previewUrl}
                                            alt={`${item().fileName} の圧縮後プレビュー`}
                                            style={{
                                                "max-width": "100%",
                                                "max-height": "260px",
                                                "object-fit": "contain",
                                                "border-radius": "var(--ba-radius-sm)",
                                            }}
                                        />
                                    </div>

                                    <div
                                        style={{
                                            display: "grid",
                                            "grid-template-columns": "repeat(3, minmax(0, 1fr))",
                                            gap: "0.5rem",
                                            padding: "0.75rem",
                                            "border-radius": "var(--ba-radius-sm)",
                                            "background-color": "var(--ba-surface-2)",
                                            border: "1px solid var(--ba-border)",
                                        }}
                                    >
                                        <div>
                                            <div class="ba-text-xs" style={{ color: "var(--ba-text-muted)" }}>
                                                圧縮前
                                            </div>
                                            <div class="ba-text-sm ba-font-semibold">
                                                {formatByteSize(item().originalBytes)}
                                            </div>
                                        </div>
                                        <div>
                                            <div class="ba-text-xs" style={{ color: "var(--ba-text-muted)" }}>
                                                圧縮後
                                            </div>
                                            <div
                                                class="ba-text-sm ba-font-semibold"
                                                style={{ color: "var(--ba-primary)" }}
                                            >
                                                {formatByteSize(item().compressedBytes)}
                                            </div>
                                        </div>
                                        <div>
                                            <div class="ba-text-xs" style={{ color: "var(--ba-text-muted)" }}>
                                                削減率
                                            </div>
                                            <div class="ba-text-sm ba-font-semibold">
                                                {computeReductionPercent(
                                                    item().originalBytes,
                                                    item().compressedBytes,
                                                )}
                                                %
                                            </div>
                                        </div>
                                    </div>

                                    <p class="ba-text-xs" style={{ color: "var(--ba-text-muted)" }}>
                                        出力: {item().width} × {item().height}px
                                        {item().resized ? "（自動縮小あり）" : ""}
                                        {item().format !== "image/png"
                                            ? ` / 画質 ${Math.round(item().quality * 100)}%`
                                            : ""}
                                    </p>

                                    <div style={{ display: "flex", "flex-wrap": "wrap", gap: "0.5rem" }}>
                                        <button
                                            type="button"
                                            class="ba-btn ba-btn--primary"
                                            style={{ flex: "1 1 160px" }}
                                            disabled={isProcessing()}
                                            onClick={handleDownloadActive}
                                        >
                                            <ToolIcon name="download" class="ba-icon-sm" />
                                            画像を保存
                                        </button>
                                        <Show when={results().length > 1}>
                                            <button
                                                type="button"
                                                class="ba-btn ba-btn--outline"
                                                disabled={isProcessing()}
                                                onClick={(e) => void handleDownloadAllZip(e)}
                                            >
                                                すべてZIPで保存（{results().length}枚）
                                            </button>
                                        </Show>
                                    </div>
                                </div>
                            )}
                        </Show>

                        <Show when={results().length > 1}>
                            <div class="ba-stack-2">
                                <div class="ba-text-xs ba-font-semibold">
                                    一括結果（合計: {formatByteSize(totalOriginalBytes())} →{" "}
                                    {formatByteSize(totalCompressedBytes())}）
                                </div>
                                <div style={{ display: "flex", "flex-direction": "column", gap: "0.35rem" }}>
                                    <For each={results()}>
                                        {(item, idx) => (
                                            <button
                                                type="button"
                                                class={`ba-btn ba-btn--sm ${activeIndex() === idx() ? "ba-btn--primary" : "ba-btn--outline"}`}
                                                style={{
                                                    "justify-content": "space-between",
                                                    width: "100%",
                                                }}
                                                onClick={() => setActiveIndex(idx())}
                                            >
                                                <span style={{ overflow: "hidden", "text-overflow": "ellipsis", "white-space": "nowrap" }}>
                                                    {item.originalName}
                                                </span>
                                                <span>{formatByteSize(item.compressedBytes)}</span>
                                            </button>
                                        )}
                                    </For>
                                </div>
                            </div>
                        </Show>

                        <div
                            role="status"
                            aria-live="polite"
                            class="ba-text-xs"
                            style={{ color: "var(--ba-text-muted)" }}
                        >
                            {statusMessage()}
                        </div>
                        <Show when={exifStrippedInfo()}>
                            <div class="ba-text-xs ba-font-semibold" style={{ color: "var(--ba-primary)" }}>
                                {exifStrippedInfo()}
                            </div>
                        </Show>

                        <div style={{ display: "flex", "justify-content": "flex-end" }}>
                            <SnsShareIconBar links={shareLinks()} />
                        </div>
                    </div>
                </div>
            }
            controls={
                <form
                    {...({
                        toolname: "compress_image_to_target_size",
                        tooldescription: "画像を指定したファイルサイズ（KB/MB以下）に圧縮する",
                    } as Record<string, string>)}
                    onSubmit={(e) => {
                        e.preventDefault();
                        void runCompression();
                    }}
                    class="ba-card"
                >
                    <div class="ba-card-body ba-stack-4">
                        <div class="ba-stack-2">
                            <div class="ba-flex ba-items-center ba-justify-between" style={{ gap: "0.5rem" }}>
                                <h2 class="ba-text-sm ba-font-semibold" style={{ margin: 0 }}>
                                    1. 目標ファイルサイズ（ワンタップ）
                                </h2>
                                <button
                                    type="button"
                                    class="ba-btn ba-btn--ghost ba-btn--xs"
                                    onClick={() => void copyPresetUrl()}
                                    aria-label="URLコピー（この容量設定）"
                                >
                                    {copiedPresetUrl() ? "コピー済" : "URLコピー"}
                                </button>
                            </div>
                            <div style={{ display: "flex", "flex-wrap": "wrap", gap: "0.4rem" }}>
                                <For each={TARGET_SIZE_PRESETS}>
                                    {(preset) => {
                                        const isActive = () =>
                                            mode() === "target" &&
                                            targetValue() === preset.value &&
                                            targetUnit() === preset.unit;
                                        return (
                                            <button
                                                type="button"
                                                class={`ba-btn ba-btn--sm ${isActive() ? "ba-btn--primary" : "ba-btn--outline"}`}
                                                onClick={() => {
                                                    setMode("target");
                                                    setTargetValue(preset.value);
                                                    setTargetUnit(preset.unit);
                                                }}
                                            >
                                                {preset.label}
                                            </button>
                                        );
                                    }}
                                </For>
                            </div>
                            <div
                                style={{
                                    display: "flex",
                                    "align-items": "center",
                                    gap: "0.5rem",
                                    "margin-top": "0.35rem",
                                }}
                            >
                                <label
                                    for="target-size-number"
                                    class="ba-text-xs ba-font-semibold"
                                    style={{ "white-space": "nowrap" }}
                                >
                                    任意サイズ:
                                </label>
                                <input
                                    id="target-size-number"
                                    type="number"
                                    min={5}
                                    max={10000}
                                    value={targetValue()}
                                    onInput={handleTargetValueInput}
                                    class="ba-input"
                                    style={{ width: "110px" }}
                                />
                                <div style={{ display: "flex", gap: "0.25rem" }}>
                                    <button
                                        type="button"
                                        class={`ba-btn ba-btn--sm ${targetUnit() === "KB" ? "ba-btn--primary" : "ba-btn--outline"}`}
                                        onClick={() => {
                                            setMode("target");
                                            setTargetUnit("KB");
                                        }}
                                    >
                                        KB以下
                                    </button>
                                    <button
                                        type="button"
                                        class={`ba-btn ba-btn--sm ${targetUnit() === "MB" ? "ba-btn--primary" : "ba-btn--outline"}`}
                                        onClick={() => {
                                            setMode("target");
                                            setTargetUnit("MB");
                                        }}
                                    >
                                        MB以下
                                    </button>
                                </div>
                            </div>
                        </div>

                        <div class="ba-stack-2">
                            <h2 class="ba-text-sm ba-font-semibold">
                                2. 出力フォーマット
                            </h2>
                            <div class="ba-grid-pills-3">
                                <For each={FORMAT_OPTIONS}>
                                    {(opt) => (
                                        <button
                                            type="button"
                                            class={`ba-btn ba-btn--sm ${format() === opt.value ? "ba-btn--primary" : "ba-btn--outline"}`}
                                            onClick={() => setFormat(opt.value)}
                                        >
                                            {opt.label}
                                        </button>
                                    )}
                                </For>
                            </div>
                        </div>

                        <details class="ba-details">
                            <summary class="ba-text-sm ba-font-semibold">
                                詳細設定（リサイズ・画質モード）
                            </summary>
                            <div class="ba-stack-3" style={{ "margin-top": "0.75rem" }}>
                                <div class="ba-stack-2">
                                    <span class="ba-text-xs ba-font-semibold">最大解像度（長辺上限）</span>
                                    <div style={{ display: "flex", "flex-wrap": "wrap", gap: "0.4rem" }}>
                                        <For each={MAX_DIM_OPTIONS}>
                                            {(opt) => (
                                                <button
                                                    type="button"
                                                    class={`ba-btn ba-btn--xs ${maxDimension() === opt.value ? "ba-btn--primary" : "ba-btn--outline"}`}
                                                    onClick={() => setMaxDimension(opt.value)}
                                                >
                                                    {opt.label}
                                                </button>
                                            )}
                                        </For>
                                    </div>
                                </div>

                                <label
                                    style={{
                                        display: "flex",
                                        "align-items": "center",
                                        gap: "0.5rem",
                                        cursor: "pointer",
                                    }}
                                >
                                    <input
                                        type="checkbox"
                                        checked={allowAutoResize()}
                                        onChange={(e) =>
                                            setAllowAutoResize(e.currentTarget.checked)
                                        }
                                    />
                                    <span class="ba-text-xs">
                                        画質調整だけで目標容量を超えた場合、自動で解像度を縮小する
                                    </span>
                                </label>

                                <div class="ba-stack-2">
                                    <div style={{ display: "flex", gap: "0.4rem" }}>
                                        <button
                                            type="button"
                                            class={`ba-btn ba-btn--xs ${mode() === "target" ? "ba-btn--primary" : "ba-btn--outline"}`}
                                            onClick={() => setMode("target")}
                                        >
                                            容量指定モード
                                        </button>
                                        <button
                                            type="button"
                                            class={`ba-btn ba-btn--xs ${mode() === "quality" ? "ba-btn--primary" : "ba-btn--outline"}`}
                                            onClick={() => setMode("quality")}
                                        >
                                            画質%指定モード
                                        </button>
                                    </div>
                                    <Show when={mode() === "quality"}>
                                        <label
                                            for="manual-quality-range"
                                            class="ba-text-xs"
                                        >
                                            画質: {manualQualityPct()}%
                                        </label>
                                        <input
                                            id="manual-quality-range"
                                            type="range"
                                            min={5}
                                            max={100}
                                            value={manualQualityPct()}
                                            onInput={handleManualQualityInput}
                                        />
                                    </Show>
                                </div>
                            </div>
                        </details>
                    </div>
                </form>
            }
        />
    );
}
