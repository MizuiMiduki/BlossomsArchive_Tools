import { For, Show, createEffect, createSignal, onSettled } from "solid-js";
import { SimpleToolLayout } from "../components/SimpleToolLayout";
import ToolIcon from "../components/ToolIcon";
import { usePageI18n } from "../i18n/index";
import { playPageEntrance } from "../utils/animations";
import { downloadBlobAsFile } from "../utils/snsShare";
import { trackEvent } from "../utils/analytics";
import { attachImagePasteListener } from "../utils/pasteImage";
import {
    MOCKUP_ASPECT_RATIOS,
    MOCKUP_BG_PRESETS,
    MOCKUP_FRAME_STYLES,
    clampMockupNumber,
    createDefaultMockupConfig,
    renderScreenshotMockup,
    type MockupAspectRatio,
    type MockupBgPresetId,
    type MockupConfig,
    type MockupFrameStyle,
} from "../utils/screenshotMockup";

export default function ScreenshotMockup() {
    const { title, description } = usePageI18n("/screenshot-mockup", {
        defaultTitle: "モックアップ画像ジェネレーター",
        defaultDescription:
            "スクリーンショットや画像にウィンドウ枠・ブラウザ枠・スマホ枠・グラデーション背景・立体シャドウを1タップで合成し、PNG/WebP画像として保存できる無料ツールです。",
    });

    let containerRef: HTMLDivElement | undefined;
    let fileInputRef: HTMLInputElement | undefined;
    let previewCanvasRef: HTMLCanvasElement | undefined;
    let loadedImg: HTMLImageElement | null = null;
    let activeUrl = "";

    const [config, setConfig] = createSignal<MockupConfig>(createDefaultMockupConfig());
    const [imageVersion, setImageVersion] = createSignal(0);
    const [fileName, setFileName] = createSignal("");
    const [imgSize, setImgSize] = createSignal<{ width: number; height: number } | null>(null);
    const [outputFormat, setOutputFormat] = createSignal<"image/png" | "image/webp">("image/png");
    const [isDragging, setIsDragging] = createSignal(false);
    const [isExporting, setIsExporting] = createSignal(false);
    const [statusMessage, setStatusMessage] = createSignal("");
    const [errorMessage, setErrorMessage] = createSignal("");

    const updateConfig = <K extends keyof MockupConfig>(key: K, value: MockupConfig[K]) => {
        setConfig((prev) => ({ ...prev, [key]: value }));
    };

    const loadImage = (file: File) => {
        if (!file.type.startsWith("image/")) {
            setErrorMessage("画像ファイル（PNG / JPEG / WebP）を選択してください。");
            return;
        }
        setErrorMessage("");
        setStatusMessage("");
        if (activeUrl.startsWith("blob:")) URL.revokeObjectURL(activeUrl);
        const url = URL.createObjectURL(file);
        if (!url.startsWith("blob:")) return;
        activeUrl = url;

        const img = new Image();
        img.onload = () => {
            loadedImg = img;
            setFileName(file.name);
            setImgSize({ width: img.naturalWidth || 1200, height: img.naturalHeight || 800 });
            setImageVersion((v) => v + 1);
        };
        img.onerror = () => {
            setErrorMessage("画像の読み込みに失敗しました。");
        };
        img.src = url;
    };

    onSettled(() => {
        if (containerRef) playPageEntrance(containerRef, ".ba-card");
        const detachPaste = attachImagePasteListener((files) => {
            if (files[0]) loadImage(files[0]);
        });
        return () => {
            detachPaste();
            if (activeUrl.startsWith("blob:")) URL.revokeObjectURL(activeUrl);
        };
    });

    createEffect(
        () => ({ cfg: config(), ver: imageVersion() }),
        ({ cfg, ver }) => {
            if (ver === 0 || !loadedImg || !previewCanvasRef) return;
            const ctx = previewCanvasRef.getContext("2d");
            if (!ctx) return;
            const dims = imgSize();
            if (!dims) return;
            renderScreenshotMockup(ctx, loadedImg, dims.width, dims.height, cfg);
        },
    );

    const handleDownload = async () => {
        if (!loadedImg || !imgSize() || isExporting()) return;
        setIsExporting(true);
        setErrorMessage("");
        try {
            const canvas = document.createElement("canvas");
            const ctx = canvas.getContext("2d");
            if (!ctx) throw new Error("Canvasが利用できません。");
            const dims = imgSize()!;
            const outDims = renderScreenshotMockup(ctx, loadedImg, dims.width, dims.height, config());
            const mime = outputFormat();
            const ext = mime === "image/webp" ? "webp" : "png";
            const blob = await new Promise<Blob>((resolve, reject) => {
                canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("書き出しに失敗しました。"))), mime, 0.92);
            });
            const base = (fileName() || "screenshot").replace(/\.[^.]+$/, "");
            const outName = `${base}-mockup.${ext}`;
            downloadBlobAsFile(blob, outName);
            trackEvent("tool_download", { tool: "/screenshot-mockup", format: ext });
            setStatusMessage(`${outName}（${outDims.width} × ${outDims.height}px）を保存しました。`);
        } catch (err) {
            setErrorMessage(err instanceof Error ? err.message : "保存中にエラーが発生しました。");
        } finally {
            setIsExporting(false);
        }
    };

    return (
        <SimpleToolLayout
            mobileOrder="controls-first"
            containerRef={(el) => {
                containerRef = el;
            }}
            toolPath="/screenshot-mockup"
            nextActions={[
                { label: "SNS用余白追加", href: "/image-padding/" },
                { label: "透過画像・背景追加", href: "/transparent-bg/" },
                { label: "画像圧縮 (KB/MB)", href: "/image-compressor/" },
            ]}
            title={title()}
            description={description()}
            preview={
                <section class="ba-card" aria-label="モックアッププレビュー">
                    <div class="ba-card-body" style={{ display: "flex", "flex-direction": "column", gap: "0.9rem" }}>
                        <h2 class="ba-text-base ba-font-semibold">プレビュー</h2>

                        <Show
                            when={imgSize()}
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
                                    <ToolIcon name="monitor" />
                                    <p class="ba-text-sm" style={{ color: "var(--ba-text-muted)" }}>
                                        スクショを選ぶとここに合成プレビューが表示されます
                                    </p>
                                    <button
                                        type="button"
                                        class="ba-btn ba-btn--primary ba-btn--sm"
                                        onClick={() => fileInputRef?.click()}
                                    >
                                        スクリーンショットを選択
                                    </button>
                                </div>
                            }
                        >
                            <div
                                style={{
                                    display: "flex",
                                    "justify-content": "center",
                                    "align-items": "center",
                                    padding: "0.75rem",
                                    "border-radius": "var(--ba-radius)",
                                    "background-color": "var(--ba-surface-2)",
                                    border: "1px solid var(--ba-border)",
                                }}
                            >
                                <canvas
                                    ref={previewCanvasRef}
                                    aria-label="モックアッププレビューキャンバス"
                                    style={{ "max-width": "100%", "max-height": "420px", width: "auto", height: "auto" }}
                                />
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
                                disabled={isExporting()}
                                onClick={() => void handleDownload()}
                            >
                                <ToolIcon name="download" class="w-4 h-4" />
                                {isExporting() ? "書き出し中..." : "モックアップ画像を保存"}
                            </button>
                        </Show>
                    </div>
                </section>
            }
            controls={
                <section class="ba-card" aria-label="モックアップ設定">
                    <div class="ba-card-body" style={{ display: "flex", "flex-direction": "column", gap: "1.1rem" }}>
                        <input
                            ref={fileInputRef}
                            type="file"
                            accept="image/*"
                            aria-label="モックアップにする画像を選択"
                            style={{ display: "none" }}
                            onChange={(e) => {
                                const f = e.currentTarget.files?.[0];
                                if (f) loadImage(f);
                                e.currentTarget.value = "";
                            }}
                        />

                        <div
                            role="region"
                            aria-label="画像ドロップエリア"
                            onDragOver={(e) => {
                                e.preventDefault();
                                setIsDragging(true);
                            }}
                            onDragLeave={() => setIsDragging(false)}
                            onDrop={(e) => {
                                e.preventDefault();
                                setIsDragging(false);
                                const f = e.dataTransfer?.files?.[0];
                                if (f) loadImage(f);
                            }}
                            onClick={() => fileInputRef?.click()}
                            style={{
                                border: isDragging()
                                    ? "2px dashed var(--ba-primary)"
                                    : "2px dashed var(--ba-border-strong)",
                                "border-radius": "var(--ba-radius)",
                                padding: "1.15rem",
                                "text-align": "center",
                                "background-color": isDragging() ? "var(--ba-surface-3)" : "var(--ba-surface-2)",
                                cursor: "pointer",
                            }}
                        >
                            <span class="ba-text-sm ba-font-semibold">
                                {fileName() ? `選択中: ${fileName()}` : "タップまたはドロップで画像を選択"}
                            </span>
                        </div>

                        <div class="ba-stack-2">
                            <div class="ba-text-xs ba-font-bold">背景スタイル</div>
                            <div class="ba-flex ba-flex-wrap ba-gap-1.5" role="group" aria-label="背景スタイル">
                                <For each={MOCKUP_BG_PRESETS}>
                                    {(preset) => (
                                        <button
                                            type="button"
                                            class={`ba-btn ba-btn--sm ${
                                                config().bgPreset === preset.id ? "ba-btn--primary" : "ba-btn--outline"
                                            }`}
                                            onClick={() => updateConfig("bgPreset", preset.id as MockupBgPresetId)}
                                        >
                                            <Show when={!preset.transparent}>
                                                <span
                                                    aria-hidden="true"
                                                    style={{
                                                        width: "12px",
                                                        height: "12px",
                                                        "border-radius": "9999px",
                                                        background: `linear-gradient(135deg, ${preset.stops[0]}, ${preset.stops[1]})`,
                                                        display: "inline-block",
                                                    }}
                                                />
                                            </Show>
                                            {preset.label}
                                        </button>
                                    )}
                                </For>
                            </div>
                        </div>

                        <div class="ba-stack-2">
                            <div class="ba-text-xs ba-font-bold">デバイス枠</div>
                            <div class="ba-grid-cols-2 sm:grid-cols-4 gap-1.5" role="group" aria-label="デバイス枠">
                                <For each={MOCKUP_FRAME_STYLES}>
                                    {(f) => (
                                        <button
                                            type="button"
                                            class={`ba-btn ba-btn--sm ${
                                                config().frameStyle === f.id ? "ba-btn--primary" : "ba-btn--outline"
                                            }`}
                                            onClick={() => updateConfig("frameStyle", f.id as MockupFrameStyle)}
                                        >
                                            {f.label}
                                        </button>
                                    )}
                                </For>
                            </div>
                        </div>

                        <div class="ba-stack-2">
                            <div class="ba-text-xs ba-font-bold">アスペクト比</div>
                            <div class="ba-flex ba-flex-wrap ba-gap-1.5" role="group" aria-label="アスペクト比">
                                <For each={MOCKUP_ASPECT_RATIOS}>
                                    {(ratio) => (
                                        <button
                                            type="button"
                                            class={`ba-btn ba-btn--sm ${
                                                config().aspectRatio === ratio.id ? "ba-btn--primary" : "ba-btn--outline"
                                            }`}
                                            onClick={() => updateConfig("aspectRatio", ratio.id as MockupAspectRatio)}
                                        >
                                            {ratio.label}
                                        </button>
                                    )}
                                </For>
                            </div>
                        </div>

                        <details class="ba-details">
                            <summary class="ba-details-summary ba-text-xs ba-font-bold ba-cursor-pointer">
                                詳細設定（余白・角丸・影・URLバー・保存形式）
                            </summary>
                            <div class="ba-pt-3" style={{ display: "flex", "flex-direction": "column", gap: "0.85rem" }}>
                                <Show when={config().frameStyle === "browser"}>
                                    <div class="ba-field">
                                        <label class="ba-label" for="mockup-browser-url">
                                            <span>ブラウザURL表示</span>
                                        </label>
                                        <input
                                            id="mockup-browser-url"
                                            type="text"
                                            class="ba-input ba-mono"
                                            value={config().browserUrl}
                                            onInput={(e) => updateConfig("browserUrl", e.currentTarget.value)}
                                        />
                                    </div>
                                </Show>

                                <label class="ba-flex ba-flex-col ba-gap-1 ba-text-xs">
                                    <span>余白 ({config().paddingPercent}%)</span>
                                    <input
                                        type="range"
                                        aria-label="余白の割合"
                                        class="ba-range"
                                        min="0"
                                        max="28"
                                        step="2"
                                        value={config().paddingPercent}
                                        onInput={(e) =>
                                            updateConfig("paddingPercent", clampMockupNumber(Number(e.currentTarget.value), 0, 28, 12))
                                        }
                                    />
                                </label>

                                <label class="ba-flex ba-flex-col ba-gap-1 ba-text-xs">
                                    <span>角丸 ({config().cornerRadius}px)</span>
                                    <input
                                        type="range"
                                        aria-label="角丸の大きさ"
                                        class="ba-range"
                                        min="0"
                                        max="40"
                                        step="2"
                                        value={config().cornerRadius}
                                        onInput={(e) =>
                                            updateConfig("cornerRadius", clampMockupNumber(Number(e.currentTarget.value), 0, 40, 16))
                                        }
                                    />
                                </label>

                                <div class="ba-field">
                                    <label class="ba-label" for="mockup-format-select">
                                        <span>保存形式</span>
                                    </label>
                                    <select
                                        id="mockup-format-select"
                                        class="ba-select"
                                        value={outputFormat()}
                                        onChange={(e) => setOutputFormat(e.currentTarget.value as "image/png" | "image/webp")}
                                    >
                                        <option value="image/png">PNG（高画質・透過対応）</option>
                                        <option value="image/webp">WebP（軽量）</option>
                                    </select>
                                </div>
                            </div>
                        </details>
                    </div>
                </section>
            }
        />
    );
}
