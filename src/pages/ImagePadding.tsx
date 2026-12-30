import { For, Show, createEffect, createMemo, createSignal, onSettled } from "solid-js";
import { SimpleToolLayout } from "../components/SimpleToolLayout";
import ToolIcon from "../components/ToolIcon";
import { usePageI18n } from "../i18n/index";
import { playPageEntrance } from "../utils/animations";
import { downloadBlobAsFile } from "../utils/snsShare";
import { trackEvent } from "../utils/analytics";
import { attachImagePasteListener } from "../utils/pasteImage";
import {
    ASPECT_RATIO_PRESETS,
    PADDING_COLOR_PRESETS,
    buildPaddedFileName,
    calculatePaddedCanvasLayout,
    clampFiniteNumber,
    extractEdgeAverageHexColor,
    normalizeHexColor,
    renderPaddedImageToCanvas,
    resolveTargetAspectRatio,
    type AspectRatioPresetId,
    type PaddingAlignment,
    type PaddingOutputFormat,
} from "../utils/imagePadding";

function triggerSafeBlobDownload(blob: Blob, fileName: string) {
    downloadBlobAsFile(blob, fileName);
    trackEvent("tool_download", { tool: "/image-padding" });
}

export default function ImagePadding() {
    const { title, description } = usePageI18n("/image-padding", {
        defaultTitle: "画像余白追加・比率調整",
        defaultDescription:
            "画像の上下や左右に指定色の余白（レターボックス・ピラーボックス）を追加し、1:1や4:5・16:9・9:16などSNSや投稿先向けのアスペクト比に調整できる無料Webツールです。",
    });

    let containerRef: HTMLDivElement | undefined;
    let fileInputRef: HTMLInputElement | undefined;
    let previewCanvasRef: HTMLCanvasElement | undefined;
    let loadedImageEl: HTMLImageElement | null = null;
    let activeObjectUrl = "";

    const [sourceFile, setSourceFile] = createSignal<File | null>(null);
    const [sourceSize, setSourceSize] = createSignal<{ width: number; height: number } | null>(null);
    const [imageVersion, setImageVersion] = createSignal(0);

    const [presetId, setPresetId] = createSignal<AspectRatioPresetId>("1:1");
    const [customWidthRatio, setCustomWidthRatio] = createSignal(4);
    const [customHeightRatio, setCustomHeightRatio] = createSignal(5);
    const [backgroundColor, setBackgroundColor] = createSignal("#ffffff");
    const [hexInput, setHexInput] = createSignal("#ffffff");
    const [isTransparent, setIsTransparent] = createSignal(false);
    const [extraMarginPercent, setExtraMarginPercent] = createSignal(0);
    const [alignment, setAlignment] = createSignal<PaddingAlignment>("center");
    const [outputFormat, setOutputFormat] = createSignal<PaddingOutputFormat>("image/png");
    const [qualityPercent, setQualityPercent] = createSignal(92);

    const [isDraggingOver, setIsDraggingOver] = createSignal(false);
    const [isExporting, setIsExporting] = createSignal(false);
    const [statusMessage, setStatusMessage] = createSignal("");
    const [errorMessage, setErrorMessage] = createSignal("");

    const targetRatio = createMemo(() =>
        resolveTargetAspectRatio(presetId(), customWidthRatio(), customHeightRatio()),
    );

    const layout = createMemo(() => {
        const size = sourceSize();
        if (!size) return null;
        const ratio = targetRatio();
        return calculatePaddedCanvasLayout({
            sourceWidth: size.width,
            sourceHeight: size.height,
            targetWidthRatio: ratio.widthRatio,
            targetHeightRatio: ratio.heightRatio,
            extraMarginPercent: extraMarginPercent(),
            alignment: alignment(),
        });
    });

    onSettled(() => {
        if (containerRef) {
            playPageEntrance(containerRef, ".ba-card");
        }
        const detachPaste = attachImagePasteListener((files) => {
            if (files[0]) loadImageFile(files[0]);
        });
        return () => {
            detachPaste();
            if (activeObjectUrl.startsWith("blob:")) {
                URL.revokeObjectURL(activeObjectUrl);
                activeObjectUrl = "";
            }
        };
    });

    createEffect(
        () =>
            [
                imageVersion(),
                layout(),
                backgroundColor(),
                isTransparent(),
                outputFormat(),
            ] as const,
        ([, currentLayout, bg, transparent, fmt]) => {
            if (!currentLayout || !loadedImageEl || !previewCanvasRef) return;
            renderPaddedImageToCanvas(previewCanvasRef, loadedImageEl, currentLayout, {
                backgroundColor: bg,
                transparent,
                outputFormat: fmt,
            });
        },
    );

    const loadImageFile = (file: File) => {
        setErrorMessage("");
        setStatusMessage("");
        if (!file.type.startsWith("image/")) {
            setErrorMessage("画像ファイル（PNG / JPEG / WebP など）を選択してください。");
            return;
        }
        if (activeObjectUrl.startsWith("blob:")) {
            URL.revokeObjectURL(activeObjectUrl);
            activeObjectUrl = "";
        }
        const url = URL.createObjectURL(file);
        if (!url.startsWith("blob:")) {
            setErrorMessage("画像の読み込みに失敗しました。");
            return;
        }
        activeObjectUrl = url;
        const img = new Image();
        img.onload = () => {
            loadedImageEl = img;
            setSourceFile(file);
            setSourceSize({
                width: Math.max(1, img.naturalWidth || img.width || 1),
                height: Math.max(1, img.naturalHeight || img.height || 1),
            });
            setImageVersion((v) => v + 1);
            setStatusMessage(`${file.name} を読み込みました。`);
        };
        img.onerror = () => {
            if (activeObjectUrl.startsWith("blob:")) {
                URL.revokeObjectURL(activeObjectUrl);
                activeObjectUrl = "";
            }
            setErrorMessage("画像をデコードできませんでした。別の画像でお試しください。");
        };
        img.src = url;
    };

    const handleColorChange = (rawHex: string) => {
        setHexInput(rawHex);
        const normalized = normalizeHexColor(rawHex, "");
        if (normalized) {
            setIsTransparent(false);
            setBackgroundColor(normalized);
        }
    };

    const handleExtractEdgeColor = () => {
        const size = sourceSize();
        if (!loadedImageEl || !size) return;
        const extracted = extractEdgeAverageHexColor(loadedImageEl, size.width, size.height);
        setIsTransparent(false);
        setBackgroundColor(extracted);
        setHexInput(extracted);
        setStatusMessage(`画像の端から色（${extracted}）を抽出しました。`);
    };

    const handleDownload = async () => {
        const currentLayout = layout();
        const file = sourceFile();
        if (!currentLayout || !loadedImageEl || !file) return;

        setIsExporting(true);
        setErrorMessage("");
        try {
            const exportCanvas = document.createElement("canvas");
            renderPaddedImageToCanvas(exportCanvas, loadedImageEl, currentLayout, {
                backgroundColor: backgroundColor(),
                transparent: isTransparent(),
                outputFormat: outputFormat(),
            });
            const quality = clampFiniteNumber(qualityPercent() / 100, 0.1, 1, 0.92);
            const blob = await new Promise<Blob | null>((resolve) => {
                exportCanvas.toBlob(resolve, outputFormat(), quality);
            });
            if (!blob) {
                throw new Error("画像の書き出しに失敗しました。");
            }
            const fileName = buildPaddedFileName(file.name, presetId(), outputFormat());
            triggerSafeBlobDownload(blob, fileName);
            setStatusMessage(`${fileName}（${currentLayout.canvasWidth} × ${currentLayout.canvasHeight}px）を保存しました。`);
        } catch (err) {
            setErrorMessage(err instanceof Error ? err.message : "画像の書き出しに失敗しました。");
        } finally {
            setIsExporting(false);
        }
    };

    const paddingSummaryText = createMemo(() => {
        const current = layout();
        if (!current) return "";
        if (current.direction === "none") return "余白なし（元画像と同じアスペクト比です）";
        if (current.direction === "vertical") {
            return `上下に余白を追加（上 ${current.paddingTop}px / 下 ${current.paddingBottom}px）`;
        }
        if (current.direction === "horizontal") {
            return `左右に余白を追加（左 ${current.paddingLeft}px / 右 ${current.paddingRight}px）`;
        }
        return `上下左右に余白を追加（上 ${current.paddingTop} / 下 ${current.paddingBottom} / 左 ${current.paddingLeft} / 右 ${current.paddingRight}px）`;
    });

    return (
        <SimpleToolLayout
            mobileOrder="controls-first"
            containerRef={(el) => {
                containerRef = el;
            }}
            toolPath="/image-padding"
            nextActions={[
                { label: "透過画像・背景追加", href: "/transparent-bg/" },
                { label: "EXIFフレーム生成", href: "/exif-frame/" },
                { label: "画像圧縮 (KB/MB)", href: "/image-compressor/" },
            ]}
            title={title()}
            description={description()}
            preview={
                <section class="ba-card" aria-label="仕上がりプレビュー">
                    <div class="ba-card-body" style={{ display: "flex", "flex-direction": "column", gap: "0.85rem" }}>
                        <div class="ba-flex ba-flex-wrap ba-items-center ba-justify-between ba-gap-2">
                            <h2 class="ba-text-base ba-font-semibold">仕上がりプレビュー</h2>
                            <Show when={sourceSize() && layout()}>
                                <span class="ba-text-xs" style={{ color: "var(--ba-text-muted)" }}>
                                    出力解像度: {layout()!.canvasWidth} × {layout()!.canvasHeight} px
                                </span>
                            </Show>
                        </div>

                        <Show
                            when={sourceSize() && layout()}
                            fallback={
                                <div
                                    style={{
                                        display: "flex",
                                        "flex-direction": "column",
                                        "align-items": "center",
                                        "justify-content": "center",
                                        gap: "0.75rem",
                                        padding: "2.5rem 1rem",
                                        "border-radius": "var(--ba-radius)",
                                        "background-color": "var(--ba-surface-2)",
                                        border: "1px solid var(--ba-border)",
                                        "text-align": "center",
                                    }}
                                >
                                    <ToolIcon name="frame" />
                                    <p class="ba-text-sm" style={{ color: "var(--ba-text-muted)" }}>
                                        画像を選択するとここにプレビューが表示されます
                                    </p>
                                    <button
                                        type="button"
                                        class="ba-btn ba-btn--primary ba-btn--sm"
                                        onClick={() => fileInputRef?.click()}
                                    >
                                        画像を選択
                                    </button>
                                </div>
                            }
                        >
                            <div
                                style={{
                                    display: "flex",
                                    "align-items": "center",
                                    "justify-content": "center",
                                    padding: "12px",
                                    "border-radius": "10px",
                                    "min-height": "260px",
                                    "background-color": "#e2e8f0",
                                    "background-image":
                                        "linear-gradient(45deg, #cbd5e1 25%, transparent 25%), linear-gradient(-45deg, #cbd5e1 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #cbd5e1 75%), linear-gradient(-45deg, transparent 75%, #cbd5e1 75%)",
                                    "background-size": "16px 16px",
                                    "background-position": "0 0, 0 8px, 8px -8px, -8px 0",
                                }}
                            >
                                <canvas
                                    ref={previewCanvasRef}
                                    aria-label="余白付き画像のプレビューキャンバス"
                                    style={{
                                        "max-width": "100%",
                                        "max-height": "420px",
                                        width: "auto",
                                        height: "auto",
                                        "box-shadow": "0 4px 16px rgba(15, 23, 42, 0.18)",
                                    }}
                                />
                            </div>

                            <p class="ba-text-xs" style={{ color: "var(--ba-text-muted)" }}>
                                {paddingSummaryText()}
                            </p>

                            <Show when={errorMessage()}>
                                <p role="alert" class="ba-alert ba-alert--error">
                                    {errorMessage()}
                                </p>
                            </Show>
                            <Show when={statusMessage() && !errorMessage()}>
                                <p role="status" class="ba-alert ba-alert--info">
                                    {statusMessage()}
                                </p>
                            </Show>

                            <button
                                type="button"
                                class="ba-btn ba-btn--primary ba-btn--lg ba-w-full"
                                disabled={isExporting()}
                                onClick={() => void handleDownload()}
                            >
                                <ToolIcon name="download" class="w-4 h-4" />
                                {isExporting() ? "書き出し中..." : "余白付き画像をダウンロード"}
                            </button>
                        </Show>
                    </div>
                </section>
            }
            controls={
                <section class="ba-card" aria-label="余白とアスペクト比の設定">
                    <div class="ba-card-body" style={{ display: "flex", "flex-direction": "column", gap: "1.15rem" }}>
                        <input
                            ref={fileInputRef}
                            type="file"
                            accept="image/*"
                            aria-label="余白を追加する画像ファイルを選択"
                            style={{ display: "none" }}
                            onChange={(e) => {
                                const f = e.currentTarget.files?.[0];
                                if (f) loadImageFile(f);
                                e.currentTarget.value = "";
                            }}
                        />

                        <div
                            role="region"
                            aria-label="画像ドロップエリア"
                            onDragOver={(e) => {
                                e.preventDefault();
                                setIsDraggingOver(true);
                            }}
                            onDragLeave={() => setIsDraggingOver(false)}
                            onDrop={(e) => {
                                e.preventDefault();
                                setIsDraggingOver(false);
                                const f = e.dataTransfer?.files?.[0];
                                if (f) loadImageFile(f);
                            }}
                            onClick={() => fileInputRef?.click()}
                            style={{
                                border: isDraggingOver()
                                    ? "2px dashed var(--ba-primary)"
                                    : "2px dashed var(--ba-border-strong)",
                                "border-radius": "var(--ba-radius)",
                                padding: "1.15rem",
                                "text-align": "center",
                                "background-color": isDraggingOver()
                                    ? "var(--ba-surface-3)"
                                    : "var(--ba-surface-2)",
                                cursor: "pointer",
                            }}
                        >
                            <div class="ba-flex ba-flex-wrap ba-items-center ba-justify-center ba-gap-2">
                                <ToolIcon name="frame" />
                                <span class="ba-text-sm ba-font-semibold">
                                    {sourceFile()
                                        ? `選択中: ${sourceFile()!.name} (${sourceSize()?.width ?? 0} × ${sourceSize()?.height ?? 0}px)`
                                        : "タップまたはドロップで画像を選択"}
                                </span>
                            </div>
                        </div>

                        <Show when={sourceSize() && layout()}>
                            <div>
                                <h2 class="ba-text-sm ba-font-bold ba-mb-2">目標アスペクト比</h2>
                                <div class="ba-flex ba-flex-wrap ba-gap-1.5">
                                    <For each={ASPECT_RATIO_PRESETS}>
                                        {(preset) => (
                                            <button
                                                type="button"
                                                aria-pressed={presetId() === preset.id ? "true" : "false"}
                                                class={`ba-btn ba-btn--sm ${
                                                    presetId() === preset.id ? "ba-btn--primary" : "ba-btn--outline"
                                                }`}
                                                onClick={() => setPresetId(preset.id)}
                                            >
                                                {preset.label}
                                            </button>
                                        )}
                                    </For>
                                    <button
                                        type="button"
                                        aria-pressed={presetId() === "custom" ? "true" : "false"}
                                        class={`ba-btn ba-btn--sm ${
                                            presetId() === "custom" ? "ba-btn--primary" : "ba-btn--outline"
                                        }`}
                                        onClick={() => setPresetId("custom")}
                                    >
                                        カスタム
                                    </button>
                                </div>

                                <Show when={presetId() === "custom"}>
                                    <div class="ba-flex ba-items-center ba-gap-2 ba-mt-3">
                                        <label class="ba-flex ba-items-center ba-gap-1 ba-text-xs">
                                            幅比
                                            <input
                                                type="number"
                                                aria-label="カスタム幅比"
                                                class="ba-input"
                                                style={{ width: "80px" }}
                                                min="1"
                                                max="100"
                                                step="1"
                                                value={customWidthRatio()}
                                                onInput={(e) =>
                                                    setCustomWidthRatio(
                                                        clampFiniteNumber(Number(e.currentTarget.value), 0.1, 1000, 1),
                                                    )
                                                }
                                            />
                                        </label>
                                        <span>:</span>
                                        <label class="ba-flex ba-items-center ba-gap-1 ba-text-xs">
                                            高さ比
                                            <input
                                                type="number"
                                                aria-label="カスタム高さ比"
                                                class="ba-input"
                                                style={{ width: "80px" }}
                                                min="1"
                                                max="100"
                                                step="1"
                                                value={customHeightRatio()}
                                                onInput={(e) =>
                                                    setCustomHeightRatio(
                                                        clampFiniteNumber(Number(e.currentTarget.value), 0.1, 1000, 1),
                                                    )
                                                }
                                            />
                                        </label>
                                    </div>
                                </Show>
                            </div>

                            <div>
                                <h2 class="ba-text-sm ba-font-bold ba-mb-2">余白の色</h2>
                                <div class="ba-flex ba-flex-wrap ba-gap-1.5 ba-mb-2">
                                    <For each={PADDING_COLOR_PRESETS}>
                                        {(preset) => (
                                            <button
                                                type="button"
                                                aria-pressed={!isTransparent() && backgroundColor() === preset.value ? "true" : "false"}
                                                class={`ba-btn ba-btn--sm ${
                                                    !isTransparent() && backgroundColor() === preset.value
                                                        ? "ba-btn--primary"
                                                        : "ba-btn--outline"
                                                }`}
                                                onClick={() => {
                                                    setIsTransparent(false);
                                                    setBackgroundColor(preset.value);
                                                    setHexInput(preset.value);
                                                }}
                                            >
                                                <span
                                                    aria-hidden="true"
                                                    style={{
                                                        width: "12px",
                                                        height: "12px",
                                                        "border-radius": "9999px",
                                                        background: preset.value,
                                                        border: "1px solid rgba(148, 163, 184, 0.7)",
                                                        display: "inline-block",
                                                    }}
                                                />
                                                {preset.label}
                                            </button>
                                        )}
                                    </For>
                                    <button
                                        type="button"
                                        aria-pressed={isTransparent() ? "true" : "false"}
                                        class={`ba-btn ba-btn--sm ${isTransparent() ? "ba-btn--primary" : "ba-btn--outline"}`}
                                        onClick={() => {
                                            setIsTransparent(true);
                                            if (outputFormat() === "image/jpeg") {
                                                setOutputFormat("image/png");
                                            }
                                        }}
                                    >
                                        透過 (PNG/WebP)
                                    </button>
                                    <button
                                        type="button"
                                        class="ba-btn ba-btn--outline ba-btn--sm"
                                        onClick={handleExtractEdgeColor}
                                    >
                                        画像の端の色を使う
                                    </button>
                                </div>
                            </div>

                            <details class="ba-details">
                                <summary class="ba-details-summary ba-text-xs ba-font-bold ba-cursor-pointer">
                                    詳細設定（カラー指定・配置・追加余白・保存形式）
                                </summary>
                                <div class="ba-pt-3" style={{ display: "flex", "flex-direction": "column", gap: "1rem" }}>
                                    <div class="ba-flex ba-flex-wrap ba-items-center ba-gap-2">
                                        <label class="ba-flex ba-items-center ba-gap-2 ba-text-xs">
                                            カラー選択
                                            <input
                                                type="color"
                                                aria-label="余白カラーピッカー"
                                                value={backgroundColor()}
                                                onInput={(e) => {
                                                    setIsTransparent(false);
                                                    setBackgroundColor(e.currentTarget.value);
                                                    setHexInput(e.currentTarget.value);
                                                }}
                                            />
                                        </label>
                                        <input
                                            type="text"
                                            aria-label="余白カラーのHEXコード"
                                            class="ba-input"
                                            style={{ width: "110px" }}
                                            value={hexInput()}
                                            placeholder="#ffffff"
                                            onInput={(e) => handleColorChange(e.currentTarget.value)}
                                        />
                                    </div>

                                    <div class="ba-flex ba-flex-wrap ba-items-center ba-gap-1.5">
                                        <span class="ba-text-xs ba-font-semibold">画像位置:</span>
                                        <button
                                            type="button"
                                            aria-pressed={alignment() === "start" ? "true" : "false"}
                                            class={`ba-btn ba-btn--xs ${alignment() === "start" ? "ba-btn--primary" : "ba-btn--outline"}`}
                                            onClick={() => setAlignment("start")}
                                        >
                                            上 / 左寄せ
                                        </button>
                                        <button
                                            type="button"
                                            aria-pressed={alignment() === "center" ? "true" : "false"}
                                            class={`ba-btn ba-btn--xs ${alignment() === "center" ? "ba-btn--primary" : "ba-btn--outline"}`}
                                            onClick={() => setAlignment("center")}
                                        >
                                            中央
                                        </button>
                                        <button
                                            type="button"
                                            aria-pressed={alignment() === "end" ? "true" : "false"}
                                            class={`ba-btn ba-btn--xs ${alignment() === "end" ? "ba-btn--primary" : "ba-btn--outline"}`}
                                            onClick={() => setAlignment("end")}
                                        >
                                            下 / 右寄せ
                                        </button>
                                    </div>

                                    <label class="ba-flex ba-flex-col ba-gap-1 ba-text-xs">
                                        <span>外周追加余白: {extraMarginPercent()}%</span>
                                        <input
                                            type="range"
                                            aria-label="外周追加余白の割合"
                                            class="ba-range"
                                            min="0"
                                            max="25"
                                            step="1"
                                            value={extraMarginPercent()}
                                            onInput={(e) =>
                                                setExtraMarginPercent(
                                                    clampFiniteNumber(Number(e.currentTarget.value), 0, 25, 0),
                                                )
                                            }
                                        />
                                    </label>

                                    <div class="ba-flex ba-flex-wrap ba-items-center ba-gap-3">
                                        <label class="ba-flex ba-items-center ba-gap-2 ba-text-xs">
                                            形式
                                            <select
                                                aria-label="出力画像形式"
                                                class="ba-select"
                                                value={outputFormat()}
                                                onChange={(e) => {
                                                    const next = e.currentTarget.value as PaddingOutputFormat;
                                                    setOutputFormat(next);
                                                    if (next === "image/jpeg" && isTransparent()) {
                                                        setIsTransparent(false);
                                                    }
                                                }}
                                            >
                                                <option value="image/png">PNG (高画質・透過対応)</option>
                                                <option value="image/jpeg">JPEG (軽量)</option>
                                                <option value="image/webp">WebP (軽量・透過対応)</option>
                                            </select>
                                        </label>
                                        <Show when={outputFormat() !== "image/png"}>
                                            <label class="ba-flex ba-items-center ba-gap-2 ba-text-xs">
                                                画質 {qualityPercent()}%
                                                <input
                                                    type="range"
                                                    aria-label="出力画質"
                                                    class="ba-range"
                                                    min="10"
                                                    max="100"
                                                    step="2"
                                                    value={qualityPercent()}
                                                    onInput={(e) =>
                                                        setQualityPercent(
                                                            clampFiniteNumber(Number(e.currentTarget.value), 10, 100, 92),
                                                        )
                                                    }
                                                />
                                            </label>
                                        </Show>
                                    </div>
                                </div>
                            </details>
                        </Show>
                    </div>
                </section>
            }
        />
    );
}
