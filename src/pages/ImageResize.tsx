import { createMemo, createSignal, For, onSettled, Show } from "solid-js";
import { SimpleToolLayout, SnsShareIconBar } from "../components/SimpleToolLayout";
import { usePageI18n } from "../i18n/index";
import { trackEvent } from "../utils/analytics";
import { playPageEntrance } from "../utils/animations";
import { buildStoreZip } from "../utils/imageCompressor";
import {
    buildResizedFilename,
    calcTargetDimensions,
    clampPixelDimension,
    RESIZE_PRESETS,
    resizeImageToBlob,
} from "../utils/imageResize";
import { createSafeObjectUrl } from "../utils/snsCardCanvas";
import { buildSnsShareLinks } from "../utils/snsShare";

interface ResizeImageItem {
    id: string;
    file: File;
    previewUrl: string;
    width: number;
    height: number;
}

function loadImage(url: string): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = () => reject(new Error("画像の読み込みに失敗しました"));
        img.src = url;
    });
}

export default function ImageResize() {
    let containerRef: HTMLDivElement | undefined;
    let fileInputRef: HTMLInputElement | undefined;

    const { title, description } = usePageI18n("/image-resize", {
        defaultTitle: "画像リサイズ・一括サイズ変更",
        defaultDescription:
            "PNG・JPEG・WebP画像の横幅・高さをpx指定やSNS向けプリセットで複数枚まとめてリサイズし、個別保存やZIPダウンロードできる無料ツールです。",
    });

    const [items, setItems] = createSignal<ResizeImageItem[]>([]);
    const [targetWidth, setTargetWidth] = createSignal(1200);
    const [targetHeight, setTargetHeight] = createSignal<number>(800);
    const [keepAspect, setKeepAspect] = createSignal(true);
    const [outputExt, setOutputExt] = createSignal<"png" | "jpg" | "webp">("png");
    const [isProcessing, setIsProcessing] = createSignal(false);
    const [statusMsg, setStatusMsg] = createSignal("");
    const [errorMsg, setErrorMsg] = createSignal("");

    const shareLinks = createMemo(() =>
        buildSnsShareLinks(`${title()} | BlossomsArchive Tools`, "/image-resize/"),
    );

    const revokeAll = (list: ResizeImageItem[]) => {
        for (const it of list) URL.revokeObjectURL(it.previewUrl);
    };

    onSettled(() => {
        if (containerRef) playPageEntrance(containerRef);
        const handlePaste = (e: ClipboardEvent) => {
            const clipItems = e.clipboardData?.items;
            if (!clipItems) return;
            const pasted: File[] = [];
            for (const it of clipItems) {
                if (it.type.startsWith("image/")) {
                    const f = it.getAsFile();
                    if (f) pasted.push(f);
                }
            }
            if (pasted.length > 0) void handleFilesSelected(pasted);
        };
        window.addEventListener("paste", handlePaste);
        return () => {
            window.removeEventListener("paste", handlePaste);
            revokeAll(items());
        };
    });

    const removeItem = (id: string) => {
        setItems((prev) => {
            const target = prev.find((it) => it.id === id);
            if (target) URL.revokeObjectURL(target.previewUrl);
            return prev.filter((it) => it.id !== id);
        });
    };

    const handleFilesSelected = async (fileList: FileList | File[] | null | undefined) => {
        if (!fileList || fileList.length === 0) return;
        const files = Array.from(fileList).filter((f) => f.type.startsWith("image/"));
        if (files.length === 0) {
            setErrorMsg("画像ファイル（PNG / JPEG / WebP 等）を選択してください。");
            return;
        }
        setErrorMsg("");
        setStatusMsg("");
        const loaded: ResizeImageItem[] = [];
        for (let i = 0; i < files.length; i++) {
            const file = files[i];
            const url = createSafeObjectUrl(file);
            try {
                const img = await loadImage(url);
                loaded.push({
                    id: `${file.name}-${file.size}-${i}-${Date.now()}`,
                    file,
                    previewUrl: url,
                    width: img.naturalWidth || 1,
                    height: img.naturalHeight || 1,
                });
            } catch {
                URL.revokeObjectURL(url);
            }
        }
        if (loaded.length === 0) {
            setErrorMsg("読み込める画像がありませんでした。");
            return;
        }
        revokeAll(items());
        setItems(loaded);
        setStatusMsg(`${loaded.length}枚の画像を読み込みました。`);
    };

    const applyPreset = (w: number, h: number | null) => {
        setTargetWidth(w);
        if (h === null) {
            setKeepAspect(true);
        } else {
            setKeepAspect(false);
            setTargetHeight(h);
        }
    };

    const handleResizeAndDownload = async () => {
        const list = items();
        if (list.length === 0) return;
        setIsProcessing(true);
        setErrorMsg("");
        try {
            const ext = outputExt();
            const tw = targetWidth();
            const th = keepAspect() ? null : targetHeight();

            if (list.length === 1) {
                const item = list[0];
                const dims = calcTargetDimensions(item.width, item.height, tw, th, keepAspect());
                const img = await loadImage(item.previewUrl);
                const blob = await resizeImageToBlob(img, dims.width, dims.height, ext);
                const outName = buildResizedFilename(item.file.name, dims.width, dims.height, ext);
                const outUrl = createSafeObjectUrl(blob);
                const a = document.createElement("a");
                a.href = outUrl;
                a.download = outName;
                document.body.appendChild(a);
                a.click();
                a.remove();
                window.setTimeout(() => URL.revokeObjectURL(outUrl), 1000);
                trackEvent("tool_download", { tool: "image-resize", format: ext, count: 1 });
                setStatusMsg(`${outName} を保存しました。`);
                return;
            }

            const usedNames = new Set<string>();
            const entries: Array<{ name: string; data: Uint8Array }> = [];
            for (const item of list) {
                const dims = calcTargetDimensions(item.width, item.height, tw, th, keepAspect());
                const img = await loadImage(item.previewUrl);
                const blob = await resizeImageToBlob(img, dims.width, dims.height, ext);
                const buf = await blob.arrayBuffer();
                entries.push({
                    name: buildResizedFilename(item.file.name, dims.width, dims.height, ext, usedNames),
                    data: new Uint8Array(buf),
                });
            }
            const zipBlob = buildStoreZip(entries);
            const zipUrl = createSafeObjectUrl(zipBlob);
            const a = document.createElement("a");
            a.href = zipUrl;
            a.download = "resized_images.zip";
            document.body.appendChild(a);
            a.click();
            a.remove();
            window.setTimeout(() => URL.revokeObjectURL(zipUrl), 1000);
            trackEvent("tool_download", { tool: "image-resize", format: "zip", count: list.length });
            setStatusMsg(`${list.length}枚を一括リサイズし resized_images.zip を保存しました。`);
        } catch (err) {
            setErrorMsg(err instanceof Error ? err.message : "リサイズ処理に失敗しました。");
        } finally {
            setIsProcessing(false);
        }
    };

    return (
        <SimpleToolLayout
            containerRef={(el) => {
                containerRef = el;
            }}
            toolPath="/image-resize"
            nextActions={[
                { label: "画像圧縮 (KB/MB)", href: "/image-compressor/" },
                { label: "画像フォーマット一括変換", href: "/image-converter/" },
                { label: "SNS用余白追加", href: "/image-padding/" },
            ]}
            title={title()}
            description={description()}
            preview={
                <section class="ba-card" aria-label="リサイズプレビューと保存">
                    <div class="ba-card-body ba-stack-4">
                        <div
                            class="ba-dropzone ba-stack-2"
                            style={{ "text-align": "center", padding: "1.25rem" }}
                            onDragOver={(e) => e.preventDefault()}
                            onDrop={(e) => {
                                e.preventDefault();
                                void handleFilesSelected(e.dataTransfer?.files);
                            }}
                        >
                            <input
                                ref={fileInputRef}
                                type="file"
                                multiple
                                accept="image/*"
                                aria-label="リサイズする画像を選択（複数枚可）"
                                style={{ display: "none" }}
                                onChange={(e) => void handleFilesSelected(e.currentTarget.files)}
                            />
                            <p class="ba-text-sm ba-font-semibold" style={{ margin: 0 }}>
                                PNG / JPEG / WebP 画像をドロップまたは選択（複数枚可）
                            </p>
                            <p class="ba-text-xs ba-text-muted" style={{ margin: 0 }}>
                                ブラウザ完結でローカル処理するため、画像は外部に送信されません。
                            </p>
                            <div class="ba-flex ba-flex-wrap ba-justify-center ba-gap-2">
                                <button
                                    type="button"
                                    class="ba-btn ba-btn--secondary ba-btn--sm"
                                    onClick={() => fileInputRef?.click()}
                                >
                                    {items().length > 0 ? "別の画像を選ぶ" : "画像ファイルを選択"}
                                </button>
                                <Show when={items().length > 0}>
                                    <button
                                        type="button"
                                        class="ba-btn ba-btn--ghost ba-btn--sm"
                                        onClick={() => {
                                            revokeAll(items());
                                            setItems([]);
                                            setStatusMsg("");
                                        }}
                                    >
                                        クリア
                                    </button>
                                </Show>
                            </div>
                        </div>

                        <Show when={items().length > 0}>
                            <div role="list" aria-label="リサイズ対象ファイル一覧" class="ba-stack-1" style={{ "max-height": "220px", overflow: "auto" }}>
                                <For each={items()}>
                                    {(item) => {
                                        const dims = () =>
                                            calcTargetDimensions(
                                                item.width,
                                                item.height,
                                                targetWidth(),
                                                keepAspect() ? null : targetHeight(),
                                                keepAspect(),
                                            );
                                        return (
                                            <div
                                                role="listitem"
                                                class="ba-surface-muted ba-flex ba-items-center ba-justify-between ba-gap-2"
                                                style={{ padding: "0.45rem 0.65rem", "border-radius": "var(--ba-radius-sm)" }}
                                            >
                                                <div class="ba-flex ba-items-center ba-gap-2 ba-min-w-0">
                                                    <img
                                                        src={item.previewUrl}
                                                        alt={item.file.name}
                                                        width={36}
                                                        height={36}
                                                        style={{ width: "36px", height: "36px", "object-fit": "cover", "border-radius": "4px", "flex-shrink": 0 }}
                                                    />
                                                    <div class="ba-min-w-0">
                                                        <div class="ba-text-xs ba-font-semibold">{item.file.name}</div>
                                                        <div class="ba-text-xs ba-text-muted ba-mono">
                                                            {item.width}×{item.height} → {dims().width}×{dims().height}px
                                                        </div>
                                                    </div>
                                                </div>
                                                <button
                                                    type="button"
                                                    class="ba-btn ba-btn--ghost ba-btn--xs"
                                                    aria-label={`${item.file.name} を削除`}
                                                    onClick={() => removeItem(item.id)}
                                                >
                                                    削除
                                                </button>
                                            </div>
                                        );
                                    }}
                                </For>
                            </div>
                        </Show>

                        <button
                            type="button"
                            class="ba-btn ba-btn--primary ba-w-full"
                            disabled={items().length === 0 || isProcessing()}
                            onClick={() => void handleResizeAndDownload()}
                        >
                            {isProcessing()
                                ? "処理中..."
                                : items().length > 1
                                  ? `一括リサイズしてZIP保存 (${items().length}枚)`
                                  : "リサイズして保存"}
                        </button>

                        <Show when={errorMsg()}>
                            <p class="ba-text-xs" role="alert" style={{ color: "var(--ba-danger, #dc2626)", margin: 0 }}>
                                {errorMsg()}
                            </p>
                        </Show>
                        <Show when={statusMsg()}>
                            <p class="ba-text-xs" aria-live="polite" style={{ color: "var(--ba-text-muted)", margin: 0 }}>
                                {statusMsg()}
                            </p>
                        </Show>
                        <SnsShareIconBar links={shareLinks()} />
                    </div>
                </section>
            }
            controls={
                <section class="ba-card" aria-label="サイズ設定">
                    <div class="ba-card-body ba-stack-4">
                        <div class="ba-stack-2">
                            <h2 class="ba-text-sm ba-font-semibold" style={{ margin: 0 }}>
                                ワンタップサイズプリセット
                            </h2>
                            <div class="ba-flex ba-flex-wrap ba-gap-1.5">
                                <For each={RESIZE_PRESETS}>
                                    {(preset) => (
                                        <button
                                            type="button"
                                            class="ba-btn ba-btn--xs ba-btn--outline"
                                            onClick={() => applyPreset(preset.width, preset.height)}
                                        >
                                            {preset.label}
                                        </button>
                                    )}
                                </For>
                            </div>
                        </div>

                        <div class="ba-grid-2 ba-gap-3">
                            <div class="ba-stack-1">
                                <label for="resize-width" class="ba-text-xs ba-font-semibold">
                                    横幅 (px)
                                </label>
                                <input
                                    id="resize-width"
                                    type="number"
                                    min={16}
                                    max={8000}
                                    value={targetWidth()}
                                    class="ba-input ba-input--sm"
                                    onInput={(e) => {
                                        const v = Number(e.currentTarget.value);
                                        if (Number.isFinite(v) && v >= 16) setTargetWidth(clampPixelDimension(v));
                                    }}
                                />
                            </div>
                            <div class="ba-stack-1">
                                <label for="resize-height" class="ba-text-xs ba-font-semibold">
                                    高さ (px)
                                </label>
                                <input
                                    id="resize-height"
                                    type="number"
                                    min={16}
                                    max={8000}
                                    disabled={keepAspect()}
                                    value={targetHeight()}
                                    class="ba-input ba-input--sm"
                                    onInput={(e) => {
                                        const v = Number(e.currentTarget.value);
                                        if (Number.isFinite(v) && v >= 16) setTargetHeight(clampPixelDimension(v));
                                    }}
                                />
                            </div>
                        </div>

                        <label class="ba-flex ba-items-center ba-gap-2 ba-text-xs">
                            <input
                                type="checkbox"
                                checked={keepAspect()}
                                onChange={(e) => setKeepAspect(e.currentTarget.checked)}
                            />
                            <span>縦横比を維持する（横幅基準）</span>
                        </label>

                        <details class="ba-details">
                            <summary class="ba-text-xs ba-font-bold">出力形式 ({outputExt().toUpperCase()})</summary>
                            <div class="ba-flex ba-gap-2" style={{ "margin-top": "0.6rem" }}>
                                <For each={["png", "jpg", "webp"] as const}>
                                    {(ext) => (
                                        <button
                                            type="button"
                                            class={`ba-btn ba-btn--xs ${outputExt() === ext ? "ba-btn--primary" : "ba-btn--outline"}`}
                                            onClick={() => setOutputExt(ext)}
                                        >
                                            {ext.toUpperCase()}
                                        </button>
                                    )}
                                </For>
                            </div>
                        </details>
                    </div>
                </section>
            }
        />
    );
}
