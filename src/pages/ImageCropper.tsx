import { createEffect, createMemo, createSignal, For, onSettled, Show } from "solid-js";
import { SimpleToolLayout, SnsShareIconBar } from "../components/SimpleToolLayout";
import ToolIcon from "../components/ToolIcon";
import { usePageI18n } from "../i18n/index";
import { trackEvent } from "../utils/analytics";
import { playPageEntrance } from "../utils/animations";
import {
    CROP_ASPECT_PRESETS,
    clampCropRect,
    computeAspectCropRect,
    renderCroppedCanvas,
    type CropAspectId,
} from "../utils/imageCropper";
import { buildSnsShareLinks, downloadBlobAsFile } from "../utils/snsShare";

export default function ImageCropper() {
    let containerRef: HTMLDivElement | undefined;
    let fileInputRef: HTMLInputElement | undefined;
    let previewCanvasRef: HTMLCanvasElement | undefined;
    let loadedImg: HTMLImageElement | null = null;

    const { title, description } = usePageI18n("/image-cropper", {
        defaultTitle: "画像切り抜き・アスペクト比クロップ",
        defaultDescription:
            "PNG・JPEG・WebP画像をSNSアイコン(1:1)・YouTube(16:9)・OGP(1.91:1)などの比率プリセットや自由サイズでブラウザ完結で切り抜き保存できる無料ツールです。",
    });

    const [imageVersion, setImageVersion] = createSignal(0);
    const [fileName, setFileName] = createSignal("cropped-image");
    const [imgWidth, setImgWidth] = createSignal(0);
    const [imgHeight, setImgHeight] = createSignal(0);
    const [aspectId, setAspectId] = createSignal<CropAspectId>("1:1");
    const [cropX, setCropX] = createSignal(0);
    const [cropY, setCropY] = createSignal(0);
    const [cropW, setCropW] = createSignal(100);
    const [cropH, setCropH] = createSignal(100);
    const [outputMime, setOutputMime] = createSignal<"image/png" | "image/jpeg" | "image/webp">("image/png");
    const [statusMessage, setStatusMessage] = createSignal("");
    const [errorMessage, setErrorMessage] = createSignal("");

    onSettled(() => {
        if (containerRef) playPageEntrance(containerRef);
    });

    const safeRect = createMemo(() =>
        clampCropRect(
            { x: cropX(), y: cropY(), width: cropW(), height: cropH() },
            imgWidth() || 1,
            imgHeight() || 1,
        ),
    );

    const shareLinks = createMemo(() =>
        buildSnsShareLinks(`${title()} | BlossomsArchive Tools`, "/image-cropper/"),
    );

    const applyAspectPreset = (id: CropAspectId) => {
        setAspectId(id);
        const preset = CROP_ASPECT_PRESETS.find((p) => p.id === id);
        if (!imgWidth() || !imgHeight()) return;
        const rect = computeAspectCropRect(imgWidth(), imgHeight(), preset?.ratio ?? null);
        setCropX(rect.x);
        setCropY(rect.y);
        setCropW(rect.width);
        setCropH(rect.height);
    };

    const loadFile = (file: File) => {
        setErrorMessage("");
        setStatusMessage("");
        const reader = new FileReader();
        reader.onload = () => {
            const img = new Image();
            img.onload = () => {
                loadedImg = img;
                const w = img.naturalWidth || img.width || 1;
                const h = img.naturalHeight || img.height || 1;
                setImgWidth(w);
                setImgHeight(h);
                setFileName(file.name.replace(/\.[^.]+$/, "") || "cropped-image");
                const preset = CROP_ASPECT_PRESETS.find((p) => p.id === aspectId());
                const rect = computeAspectCropRect(w, h, preset?.ratio ?? null);
                setCropX(rect.x);
                setCropY(rect.y);
                setCropW(rect.width);
                setCropH(rect.height);
                setImageVersion((v) => v + 1);
            };
            img.onerror = () => setErrorMessage("画像の読み込みに失敗しました。");
            if (typeof reader.result === "string") img.src = reader.result;
        };
        reader.readAsDataURL(file);
    };

    createEffect(
        () => ({
            ver: imageVersion(),
            rect: safeRect(),
            w: imgWidth(),
            h: imgHeight(),
        }),
        ({ ver, rect, w, h }) => {
            if (ver === 0 || !loadedImg || !previewCanvasRef) return;
            renderCroppedCanvas(previewCanvasRef, loadedImg, rect, w, h);
        },
    );

    const handleDownload = () => {
        if (!loadedImg || !imgWidth() || !imgHeight()) return;
        const canvas = document.createElement("canvas");
        renderCroppedCanvas(canvas, loadedImg, safeRect(), imgWidth(), imgHeight());
        const ext = outputMime() === "image/jpeg" ? "jpg" : outputMime() === "image/webp" ? "webp" : "png";
        canvas.toBlob(
            (blob) => {
                if (!blob) {
                    setErrorMessage("画像の書き出しに失敗しました。");
                    return;
                }
                downloadBlobAsFile(blob, `${fileName()}_crop.${ext}`);
                trackEvent("tool_download", { tool: "image-cropper", format: ext });
                setStatusMessage(`${safeRect().width}×${safeRect().height}px で保存しました。`);
            },
            outputMime(),
            0.92,
        );
    };

    return (
        <SimpleToolLayout
            containerRef={(el) => {
                containerRef = el;
            }}
            toolPath="/image-cropper"
            nextActions={[
                { label: "画像リサイズ", href: "/image-resize/" },
                { label: "画像圧縮", href: "/image-compressor/" },
                { label: "ファビコン・アイコン一括生成", href: "/favicon-generator/" },
            ]}
            title={title()}
            description={description()}
            preview={
                <section class="ba-card" aria-label="切り抜きプレビュー">
                    <div class="ba-card-body ba-stack-4">
                        <Show
                            when={imageVersion() > 0}
                            fallback={
                                <div class="ba-surface-muted ba-stack-2" style={{ padding: "2rem", "text-align": "center", "border-radius": "var(--ba-radius-sm)" }}>
                                    <p class="ba-text-sm ba-text-muted">画像を選択すると切り抜きプレビューが表示されます</p>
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
                            <div class="ba-surface-muted" style={{ padding: "1rem", "text-align": "center", "border-radius": "var(--ba-radius-sm)" }}>
                                <canvas
                                    ref={previewCanvasRef}
                                    aria-label="切り抜き後プレビュー"
                                    style={{ "max-width": "100%", "max-height": "260px", margin: "0 auto", display: "block" }}
                                />
                                <div class="ba-text-xs ba-text-muted ba-mono" style={{ "margin-top": "0.5rem" }}>
                                    出力サイズ: {safeRect().width} × {safeRect().height} px（元画像 {imgWidth()} × {imgHeight()} px）
                                </div>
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
                                    onClick={handleDownload}
                                >
                                    <ToolIcon name="download" class="w-4 h-4" />
                                    切り抜き画像を保存
                                </button>
                                <SnsShareIconBar links={shareLinks()} />
                            </div>
                        </Show>
                    </div>
                </section>
            }
            controls={
                <section class="ba-card" aria-label="切り抜き設定">
                    <div class="ba-card-body ba-stack-4">
                        <input
                            ref={fileInputRef}
                            type="file"
                            accept="image/*"
                            aria-label="切り抜く画像を選択"
                            style={{ display: "none" }}
                            onChange={(e) => {
                                const file = e.currentTarget.files?.[0];
                                if (file) loadFile(file);
                            }}
                        />

                        <button
                            type="button"
                            class="ba-btn ba-btn--outline ba-btn--sm ba-w-full"
                            onClick={() => fileInputRef?.click()}
                        >
                            画像を選択 / 差し替え
                        </button>

                        <div class="ba-stack-1">
                            <span class="ba-label">アスペクト比プリセット</span>
                            <div class="ba-flex ba-flex-wrap ba-gap-1" role="group" aria-label="アスペクト比プリセット">
                                <For each={CROP_ASPECT_PRESETS}>
                                    {(preset) => (
                                        <button
                                            type="button"
                                            class={`ba-btn ba-btn--xs ${aspectId() === preset.id ? "ba-btn--primary" : "ba-btn--outline"}`}
                                            onClick={() => applyAspectPreset(preset.id)}
                                        >
                                            {preset.label}
                                        </button>
                                    )}
                                </For>
                            </div>
                        </div>

                        <div class="ba-stack-1">
                            <span class="ba-label">保存フォーマット</span>
                            <div class="ba-flex ba-flex-wrap ba-gap-1">
                                <For each={[
                                    { label: "PNG", mime: "image/png" as const },
                                    { label: "JPEG", mime: "image/jpeg" as const },
                                    { label: "WebP", mime: "image/webp" as const },
                                ]}>
                                    {(fmt) => (
                                        <button
                                            type="button"
                                            class={`ba-btn ba-btn--xs ${outputMime() === fmt.mime ? "ba-btn--primary" : "ba-btn--outline"}`}
                                            onClick={() => setOutputMime(fmt.mime)}
                                        >
                                            {fmt.label}
                                        </button>
                                    )}
                                </For>
                            </div>
                        </div>

                        <details class="ba-details">
                            <summary>詳細設定（座標・サイズをpx指定）</summary>
                            <div class="ba-grid-2 ba-gap-2" style={{ "padding-top": "0.75rem" }}>
                                <div class="ba-stack-1">
                                    <label class="ba-label" for="crop-x">開始 X (px)</label>
                                    <input
                                        id="crop-x"
                                        type="number"
                                        min="0"
                                        class="ba-input ba-mono"
                                        value={cropX()}
                                        onInput={(e) => setCropX(Number(e.currentTarget.value) || 0)}
                                    />
                                </div>
                                <div class="ba-stack-1">
                                    <label class="ba-label" for="crop-y">開始 Y (px)</label>
                                    <input
                                        id="crop-y"
                                        type="number"
                                        min="0"
                                        class="ba-input ba-mono"
                                        value={cropY()}
                                        onInput={(e) => setCropY(Number(e.currentTarget.value) || 0)}
                                    />
                                </div>
                                <div class="ba-stack-1">
                                    <label class="ba-label" for="crop-w">幅 (px)</label>
                                    <input
                                        id="crop-w"
                                        type="number"
                                        min="1"
                                        class="ba-input ba-mono"
                                        value={cropW()}
                                        onInput={(e) => setCropW(Number(e.currentTarget.value) || 1)}
                                    />
                                </div>
                                <div class="ba-stack-1">
                                    <label class="ba-label" for="crop-h">高さ (px)</label>
                                    <input
                                        id="crop-h"
                                        type="number"
                                        min="1"
                                        class="ba-input ba-mono"
                                        value={cropH()}
                                        onInput={(e) => setCropH(Number(e.currentTarget.value) || 1)}
                                    />
                                </div>
                            </div>
                        </details>
                    </div>
                </section>
            }
        />
    );
}
