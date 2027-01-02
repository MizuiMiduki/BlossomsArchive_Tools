import { createSignal, For, onSettled, Show } from "solid-js";
import { SimpleToolLayout, SnsShareIconBar } from "../components/SimpleToolLayout";
import { usePageI18n } from "../i18n/index";
import { trackEvent } from "../utils/analytics";
import { playPageEntrance } from "../utils/animations";
import { buildSnsShareLinks, downloadBlobAsFile } from "../utils/snsShare";
import {
    clampWatermarkAngle,
    clampWatermarkOpacity,
    clampWatermarkScale,
    renderWatermarkToCanvas,
    WATERMARK_PRESET_TEXTS,
    type WatermarkLayout,
} from "../utils/watermarkMaker";

interface LoadedImageItem {
    name: string;
    img: HTMLImageElement;
    width: number;
    height: number;
}

export default function WatermarkMaker() {
    let containerRef: HTMLDivElement | undefined;
    let previewCanvasRef: HTMLCanvasElement | undefined;
    let fileInputRef: HTMLInputElement | undefined;

    const { title, description } = usePageI18n("/watermark-maker", {
        defaultTitle: "画像透かし（ウォーターマーク）一括入れ",
        defaultDescription:
            "画像に「無断転載禁止」「SAMPLE」「提出専用」などの透かし文字を斜めタイルや角配置でブラウザ完結で追加し、PNG/JPEGまたはZIPで一括保存できる無料ツールです。",
    });

    const [items, setItems] = createSignal<LoadedImageItem[]>([]);
    const [activeIdx, setActiveIdx] = createSignal(0);
    const [wmText, setWmText] = createSignal("無断転載禁止");
    const [layout, setLayout] = createSignal<WatermarkLayout>("tile");
    const [opacity, setOpacity] = createSignal(0.32);
    const [scale, setScale] = createSignal(4);
    const [angleDeg, setAngleDeg] = createSignal(-30);
    const [color, setColor] = createSignal("#ffffff");
    const [outputFormat, setOutputFormat] = createSignal<"image/png" | "image/jpeg">("image/png");
    const [statusMessage, setStatusMessage] = createSignal("");
    const [isExporting, setIsExporting] = createSignal(false);

    onSettled(() => {
        if (containerRef) playPageEntrance(containerRef);
    });

    const drawPreview = (item: LoadedImageItem | undefined) => {
        if (!item || !previewCanvasRef) return;
        const maxSide = 960;
        const ratio = Math.min(1, maxSide / Math.max(item.width, item.height));
        const w = Math.max(1, Math.round(item.width * ratio));
        const h = Math.max(1, Math.round(item.height * ratio));
        previewCanvasRef.width = w;
        previewCanvasRef.height = h;
        const ctx = previewCanvasRef.getContext("2d");
        if (!ctx) return;
        renderWatermarkToCanvas(ctx, w, h, item.img, {
            text: wmText(),
            layout: layout(),
            opacity: opacity(),
            fontSizeScale: scale(),
            angleDeg: angleDeg(),
            color: color(),
        });
    };

    const refreshPreview = () => {
        const list = items();
        const cur = list[activeIdx()] ?? list[0];
        if (cur) {
            queueMicrotask(() => drawPreview(cur));
        }
    };

    const handleFiles = async (fileList: FileList | null) => {
        if (!fileList || fileList.length === 0) return;
        const loaded: LoadedImageItem[] = [];
        for (const file of Array.from(fileList).slice(0, 30)) {
            if (!file.type.startsWith("image/")) continue;
            const url = URL.createObjectURL(file);
            try {
                const img = await new Promise<HTMLImageElement>((resolve, reject) => {
                    const el = new Image();
                    el.onload = () => resolve(el);
                    el.onerror = () => reject(new Error("failed"));
                    el.src = url;
                });
                loaded.push({
                    name: file.name,
                    img,
                    width: img.naturalWidth || 800,
                    height: img.naturalHeight || 600,
                });
            } catch {
                // ignore unreadable files
            } finally {
                URL.revokeObjectURL(url);
            }
        }
        if (loaded.length === 0) {
            setStatusMessage("読み込める画像が見つかりませんでした。");
            return;
        }
        setItems(loaded);
        setActiveIdx(0);
        setStatusMessage(`${loaded.length} 枚の画像を読み込みました。`);
        queueMicrotask(() => drawPreview(loaded[0]));
    };

    const renderFullBlob = (item: LoadedImageItem): Promise<Blob | null> => {
        const canvas = document.createElement("canvas");
        canvas.width = item.width;
        canvas.height = item.height;
        const ctx = canvas.getContext("2d");
        if (!ctx) return Promise.resolve(null);
        renderWatermarkToCanvas(ctx, item.width, item.height, item.img, {
            text: wmText(),
            layout: layout(),
            opacity: opacity(),
            fontSizeScale: scale(),
            angleDeg: angleDeg(),
            color: color(),
        });
        const mime = outputFormat();
        return new Promise((resolve) =>
            canvas.toBlob((b) => resolve(b), mime, mime === "image/jpeg" ? 0.92 : undefined),
        );
    };

    const handleDownload = async () => {
        const list = items();
        if (list.length === 0 || isExporting()) return;
        setIsExporting(true);
        try {
            const ext = outputFormat() === "image/png" ? "png" : "jpg";
            if (list.length === 1) {
                const blob = await renderFullBlob(list[0]);
                if (!blob) return;
                const baseName = list[0].name.replace(/\.[^.]+$/, "") || "watermarked";
                downloadBlobAsFile(blob, `${baseName}_wm.${ext}`);
                trackEvent("tool_download", { tool: "watermark-maker", count: 1 });
                setStatusMessage("透かし入り画像を保存しました。");
                return;
            }
            const { buildStoreZip } = await import("../utils/imageCompressor");
            const entries: Array<{ name: string; data: Uint8Array }> = [];
            for (let i = 0; i < list.length; i++) {
                const blob = await renderFullBlob(list[i]);
                if (!blob) continue;
                const baseName = list[i].name.replace(/\.[^.]+$/, "") || `image-${i + 1}`;
                const buf = new Uint8Array(await blob.arrayBuffer());
                entries.push({ name: `${baseName}_wm.${ext}`, data: buf });
            }
            const zipBlob = buildStoreZip(entries);
            downloadBlobAsFile(zipBlob, "watermarked-images.zip");
            trackEvent("tool_download", { tool: "watermark-maker", count: list.length });
            setStatusMessage(`${list.length}枚をZIPで保存しました。`);
        } finally {
            setIsExporting(false);
        }
    };

    const shareLinks = () =>
        buildSnsShareLinks(`${title()} | BlossomsArchive Tools`, "/watermark-maker/");

    return (
        <SimpleToolLayout
            containerRef={(el) => {
                containerRef = el;
            }}
            toolPath="/watermark-maker"
            title={title()}
            description={description()}
            mobileOrder="controls-first"
            nextActions={[
                { label: "画像圧縮・容量指定", href: "/image-compressor/" },
                { label: "画像ぼかし・個人情報隠し", href: "/image-blur/" },
                { label: "Exif位置情報削除", href: "/exif-remover/" },
            ]}
            preview={
                <section class="ba-card" aria-label="透かしプレビューと保存">
                    <div class="ba-card-body ba-stack-4">
                        <Show
                            when={items().length > 0}
                            fallback={
                                <button
                                    type="button"
                                    class="ba-surface-muted ba-flex-col ba-items-center ba-justify-center ba-text-center ba-w-full"
                                    style={{
                                        "min-height": "220px",
                                        "background-color": "var(--ba-surface-2)",
                                        color: "var(--ba-text)",
                                        border: "2px dashed var(--ba-border-strong)",
                                        "border-radius": "var(--ba-radius)",
                                        padding: "1.5rem",
                                        cursor: "pointer",
                                    }}
                                    onClick={() => fileInputRef?.click()}
                                >
                                    <span class="ba-font-bold ba-text-sm">画像を選択（複数枚まとめて可）</span>
                                    <span class="ba-text-xs ba-text-muted" style={{ "margin-top": "0.25rem" }}>
                                        PNG / JPEG / WebP 対応・サーバー送信なし
                                    </span>
                                </button>
                            }
                        >
                            <div
                                class="ba-surface-muted ba-flex ba-items-center ba-justify-center"
                                style={{ padding: "0.75rem", "border-radius": "var(--ba-radius-sm)", overflow: "hidden" }}
                            >
                                <canvas
                                    ref={previewCanvasRef}
                                    style={{ "max-width": "100%", "max-height": "360px", height: "auto" }}
                                    aria-label="透かしプレビュー"
                                />
                            </div>
                        </Show>

                        <Show when={items().length > 1}>
                            <div class="ba-flex ba-flex-wrap ba-gap-1">
                                <For each={items()}>
                                    {(it, idx) => (
                                        <button
                                            type="button"
                                            class={`ba-btn ba-btn--xs ${activeIdx() === idx() ? "ba-btn--primary" : "ba-btn--outline"}`}
                                            onClick={() => {
                                                setActiveIdx(idx());
                                                drawPreview(it);
                                            }}
                                        >
                                            {idx() + 1}枚目
                                        </button>
                                    )}
                                </For>
                            </div>
                        </Show>

                        <div class="ba-flex ba-flex-wrap ba-items-center ba-gap-2">
                            <button
                                type="button"
                                class="ba-btn ba-btn--primary ba-btn--sm"
                                disabled={items().length === 0 || isExporting()}
                                onClick={() => void handleDownload()}
                            >
                                {isExporting()
                                    ? "書き出し中..."
                                    : items().length > 1
                                      ? `${items().length}枚をZIP保存`
                                      : "透かし画像を保存"}
                            </button>
                            <button
                                type="button"
                                class="ba-btn ba-btn--outline ba-btn--sm"
                                onClick={() => fileInputRef?.click()}
                            >
                                画像を選ぶ
                            </button>
                            <SnsShareIconBar links={shareLinks()} />
                        </div>

                        <Show when={statusMessage()}>
                            <p class="ba-text-xs ba-font-semibold" role="status" style={{ margin: 0 }}>
                                {statusMessage()}
                            </p>
                        </Show>
                    </div>
                </section>
            }
            controls={
                <section class="ba-card" aria-label="透かし設定">
                    <div class="ba-card-body ba-stack-4">
                        <input
                            ref={fileInputRef}
                            type="file"
                            accept="image/*"
                            multiple
                            style={{ display: "none" }}
                            aria-label="透かしを入れる画像ファイルを選択"
                            onChange={(e) => void handleFiles(e.currentTarget.files)}
                        />

                        <div class="ba-stack-2">
                            <label class="ba-label" for="wm-text-input">透かし文字</label>
                            <input
                                id="wm-text-input"
                                type="text"
                                class="ba-input"
                                value={wmText()}
                                onInput={(e) => {
                                    setWmText(e.currentTarget.value);
                                    refreshPreview();
                                }}
                                placeholder="無断転載禁止"
                            />
                            <div class="ba-flex ba-flex-wrap ba-gap-1">
                                <For each={WATERMARK_PRESET_TEXTS}>
                                    {(preset) => (
                                        <button
                                            type="button"
                                            class={`ba-btn ba-btn--xs ${wmText() === preset ? "ba-btn--primary" : "ba-btn--outline"}`}
                                            onClick={() => {
                                                setWmText(preset);
                                                refreshPreview();
                                            }}
                                        >
                                            {preset}
                                        </button>
                                    )}
                                </For>
                            </div>
                        </div>

                        <div class="ba-stack-2">
                            <span class="ba-label">配置パターン</span>
                            <div class="ba-grid-3 ba-gap-2">
                                <For each={[
                                    { id: "tile" as const, label: "全面タイル" },
                                    { id: "center" as const, label: "中央大きく" },
                                    { id: "bottom-right" as const, label: "右下隅" },
                                ]}>
                                    {(opt) => (
                                        <button
                                            type="button"
                                            class={`ba-btn ba-btn--sm ${layout() === opt.id ? "ba-btn--primary" : "ba-btn--outline"}`}
                                            onClick={() => {
                                                setLayout(opt.id);
                                                refreshPreview();
                                            }}
                                        >
                                            {opt.label}
                                        </button>
                                    )}
                                </For>
                            </div>
                        </div>

                        <div class="ba-stack-2">
                            <span class="ba-label">文字色</span>
                            <div class="ba-flex ba-flex-wrap ba-gap-2">
                                <For each={[
                                    { hex: "#ffffff", label: "白" },
                                    { hex: "#111827", label: "黒" },
                                    { hex: "#e11d48", label: "赤" },
                                    { hex: "#2563eb", label: "青" },
                                ]}>
                                    {(c) => (
                                        <button
                                            type="button"
                                            class={`ba-btn ba-btn--xs ${color() === c.hex ? "ba-btn--primary" : "ba-btn--outline"}`}
                                            onClick={() => {
                                                setColor(c.hex);
                                                refreshPreview();
                                            }}
                                        >
                                            {c.label}
                                        </button>
                                    )}
                                </For>
                            </div>
                        </div>

                        <details class="ba-details">
                            <summary>詳細設定（濃さ・サイズ・角度・保存形式）</summary>
                            <div class="ba-stack-3" style={{ "margin-top": "0.75rem" }}>
                                <label class="ba-field">
                                    <span class="ba-label">不透明度: {Math.round(opacity() * 100)}%</span>
                                    <input
                                        type="range"
                                        min="0.05"
                                        max="0.9"
                                        step="0.05"
                                        class="ba-range"
                                        value={opacity()}
                                        onInput={(e) => {
                                            setOpacity(clampWatermarkOpacity(Number(e.currentTarget.value)));
                                            refreshPreview();
                                        }}
                                        aria-label="透かしの不透明度"
                                    />
                                </label>
                                <label class="ba-field">
                                    <span class="ba-label">文字サイズ倍率: {scale()}</span>
                                    <input
                                        type="range"
                                        min="1"
                                        max="10"
                                        step="0.5"
                                        class="ba-range"
                                        value={scale()}
                                        onInput={(e) => {
                                            setScale(clampWatermarkScale(Number(e.currentTarget.value)));
                                            refreshPreview();
                                        }}
                                        aria-label="文字サイズ倍率"
                                    />
                                </label>
                                <label class="ba-field">
                                    <span class="ba-label">傾き角度: {angleDeg()}°</span>
                                    <input
                                        type="range"
                                        min="-60"
                                        max="60"
                                        step="5"
                                        class="ba-range"
                                        value={angleDeg()}
                                        onInput={(e) => {
                                            setAngleDeg(clampWatermarkAngle(Number(e.currentTarget.value)));
                                            refreshPreview();
                                        }}
                                        aria-label="傾き角度"
                                    />
                                </label>
                                <div class="ba-flex ba-gap-2">
                                    <button
                                        type="button"
                                        class={`ba-btn ba-btn--xs ${outputFormat() === "image/png" ? "ba-btn--primary" : "ba-btn--outline"}`}
                                        onClick={() => setOutputFormat("image/png")}
                                    >
                                        PNG保存
                                    </button>
                                    <button
                                        type="button"
                                        class={`ba-btn ba-btn--xs ${outputFormat() === "image/jpeg" ? "ba-btn--primary" : "ba-btn--outline"}`}
                                        onClick={() => setOutputFormat("image/jpeg")}
                                    >
                                        JPEG保存
                                    </button>
                                </div>
                            </div>
                        </details>
                    </div>
                </section>
            }
        />
    );
}
