import { createMemo, createSignal, For, onSettled, Show } from "solid-js";
import { SimpleToolLayout, SnsShareIconBar } from "../components/SimpleToolLayout";
import ToolIcon from "../components/ToolIcon";
import { usePageI18n } from "../i18n/index";
import { trackEvent } from "../utils/analytics";
import { playPageEntrance } from "../utils/animations";
import { stripMetadataFromJpegBytes } from "../utils/exifRemover";
import { buildStoreZip } from "../utils/imageCompressor";
import { buildSnsShareLinks, downloadBlobAsFile } from "../utils/snsShare";

interface CleanedImageItem {
    name: string;
    originalSize: number;
    cleanedSize: number;
    removedSegments: number;
    blob: Blob;
    bytes: Uint8Array;
}

export default function ExifRemover() {
    let containerRef: HTMLDivElement | undefined;
    let fileInputRef: HTMLInputElement | undefined;

    const { title, description } = usePageI18n("/exif-remover", {
        defaultTitle: "写真 EXIF・位置情報一括削除ツール",
        defaultDescription:
            "SNS投稿前に写真(JPEG/PNG/WebP)に含まれるGPS位置情報・撮影日時・カメラ機材などのExifメタデータをブラウザ完結で一括削除し、個別またはZIPで保存できる無料ツールです。",
    });

    const [items, setItems] = createSignal<CleanedImageItem[]>([]);
    const [isProcessing, setIsProcessing] = createSignal(false);
    const [statusMessage, setStatusMessage] = createSignal("");
    const [errorMessage, setErrorMessage] = createSignal("");

    onSettled(() => {
        if (containerRef) playPageEntrance(containerRef);
    });

    const shareLinks = createMemo(() =>
        buildSnsShareLinks(`${title()} | BlossomsArchive Tools`, "/exif-remover/"),
    );

    const processFiles = async (fileList: FileList | null) => {
        if (!fileList || fileList.length === 0) return;
        setIsProcessing(true);
        setErrorMessage("");
        setStatusMessage("");
        try {
            const next: CleanedImageItem[] = [];
            for (const file of Array.from(fileList)) {
                const rawBytes = new Uint8Array(await file.arrayBuffer());
                const stripped = stripMetadataFromJpegBytes(rawBytes);
                if (stripped.isJpeg) {
                    const buf = new ArrayBuffer(stripped.cleanedBytes.byteLength);
                    new Uint8Array(buf).set(stripped.cleanedBytes);
                    const blob = new Blob([buf], { type: "image/jpeg" });
                    next.push({
                        name: file.name,
                        originalSize: file.size,
                        cleanedSize: blob.size,
                        removedSegments: stripped.removedSegments,
                        blob,
                        bytes: stripped.cleanedBytes,
                    });
                } else {
                    // Non-JPEG: strip chunks by re-encoding via canvas
                    const imgUrl = URL.createObjectURL(file);
                    try {
                        const img = await new Promise<HTMLImageElement>((resolve, reject) => {
                            const el = new Image();
                            el.onload = () => resolve(el);
                            el.onerror = () => reject(new Error("画像の読み込みに失敗しました。"));
                            el.src = imgUrl;
                        });
                        const canvas = document.createElement("canvas");
                        canvas.width = img.naturalWidth || 1;
                        canvas.height = img.naturalHeight || 1;
                        const ctx = canvas.getContext("2d");
                        ctx?.drawImage(img, 0, 0);
                        const mime = file.type === "image/webp" ? "image/webp" : "image/png";
                        const blob = await new Promise<Blob>((resolve, reject) => {
                            canvas.toBlob(
                                (b) => (b ? resolve(b) : reject(new Error("書き出し失敗"))),
                                mime,
                                0.95,
                            );
                        });
                        const bytes = new Uint8Array(await blob.arrayBuffer());
                        next.push({
                            name: file.name,
                            originalSize: file.size,
                            cleanedSize: blob.size,
                            removedSegments: 1,
                            blob,
                            bytes,
                        });
                    } finally {
                        URL.revokeObjectURL(imgUrl);
                    }
                }
            }
            setItems(next);
            setStatusMessage(`${next.length}枚のメタデータを削除しました。`);
        } catch (err) {
            setErrorMessage(err instanceof Error ? err.message : "処理に失敗しました。");
        } finally {
            setIsProcessing(false);
        }
    };

    const handleDownloadAllZip = () => {
        const list = items();
        if (list.length === 0) return;
        const zipBlob = buildStoreZip(
            list.map((it) => ({ name: `clean_${it.name}`, data: it.bytes })),
        );
        downloadBlobAsFile(zipBlob, "exif-removed-images.zip");
        trackEvent("tool_download", { tool: "exif-remover", format: "zip", count: list.length });
    };

    return (
        <SimpleToolLayout
            containerRef={(el) => {
                containerRef = el;
            }}
            toolPath="/exif-remover"
            nextActions={[
                { label: "Exifエディター", href: "/exif-editor/" },
                { label: "画像圧縮", href: "/image-compressor/" },
                { label: "画像切り抜き・クロップ", href: "/image-cropper/" },
            ]}
            title={title()}
            description={description()}
            preview={
                <section class="ba-card" aria-label="EXIF削除結果">
                    <div class="ba-card-body ba-stack-4">
                        <Show
                            when={items().length > 0}
                            fallback={
                                <div class="ba-surface-muted ba-stack-2" style={{ padding: "2rem", "text-align": "center", "border-radius": "var(--ba-radius-sm)" }}>
                                    <p class="ba-text-sm ba-text-muted">写真を選択すると位置情報・Exif情報を削除して保存できます</p>
                                    <button
                                        type="button"
                                        class="ba-btn ba-btn--primary ba-btn--sm"
                                        onClick={() => fileInputRef?.click()}
                                    >
                                        写真を選択（複数可）
                                    </button>
                                </div>
                            }
                        >
                            <Show when={errorMessage()}>
                                <div role="alert" class="ba-alert ba-alert--error">{errorMessage()}</div>
                            </Show>
                            <Show when={statusMessage()}>
                                <div role="status" class="ba-alert ba-alert--info">{statusMessage()}</div>
                            </Show>

                            <div class="ba-stack-2">
                                <For each={items()}>
                                    {(item) => (
                                        <div class="ba-panel ba-flex ba-justify-between ba-items-center ba-gap-2" style={{ padding: "0.65rem 0.85rem" }}>
                                            <div class="ba-stack-0.5" style={{ "min-width": "0" }}>
                                                <div class="ba-text-xs ba-font-bold ba-truncate">{item.name}</div>
                                                <div class="ba-text-xs ba-text-muted ba-mono">
                                                    除去セグメント: {item.removedSegments} / {(item.originalSize / 1024).toFixed(1)}KB → {(item.cleanedSize / 1024).toFixed(1)}KB
                                                </div>
                                            </div>
                                            <button
                                                type="button"
                                                class="ba-btn ba-btn--xs ba-btn--outline ba-shrink-0"
                                                onClick={() => {
                                                    downloadBlobAsFile(item.blob, `clean_${item.name}`);
                                                    trackEvent("tool_download", { tool: "exif-remover", format: "single" });
                                                }}
                                            >
                                                保存
                                            </button>
                                        </div>
                                    )}
                                </For>
                            </div>

                            <div class="ba-flex ba-flex-wrap ba-gap-2 ba-items-center">
                                <button
                                    type="button"
                                    class="ba-btn ba-btn--primary ba-btn--sm"
                                    onClick={handleDownloadAllZip}
                                >
                                    <ToolIcon name="download" class="w-4 h-4" />
                                    すべてZIPで一括保存 ({items().length}枚)
                                </button>
                                <SnsShareIconBar links={shareLinks()} />
                            </div>
                        </Show>
                    </div>
                </section>
            }
            controls={
                <section class="ba-card" aria-label="写真選択">
                    <div class="ba-card-body ba-stack-4">
                        <input
                            ref={fileInputRef}
                            type="file"
                            accept="image/*"
                            multiple
                            aria-label="EXIFを削除する写真を選択"
                            style={{ display: "none" }}
                            onChange={(e) => void processFiles(e.currentTarget.files)}
                        />
                        <button
                            type="button"
                            class="ba-btn ba-btn--primary ba-btn--md ba-w-full"
                            disabled={isProcessing()}
                            onClick={() => fileInputRef?.click()}
                        >
                            {isProcessing() ? "処理中..." : "写真を選択（複数枚まとめてOK）"}
                        </button>
                        <p class="ba-text-xs ba-text-muted">
                            JPEG画像は再圧縮による画質劣化なしで、GPS位置情報・カメラ機種・撮影日時・サムネイル（APP1〜APP15 / COM）をバイナリから安全に除去します。
                        </p>
                    </div>
                </section>
            }
        />
    );
}
