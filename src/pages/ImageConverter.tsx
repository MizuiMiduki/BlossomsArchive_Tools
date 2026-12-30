import { createMemo, createSignal, For, onSettled, Show } from "solid-js";
import { SimpleToolLayout, SnsShareIconBar } from "../components/SimpleToolLayout";
import { usePageI18n } from "../i18n/index";
import { trackEvent } from "../utils/analytics";
import { playPageEntrance } from "../utils/animations";
import { buildStoreZip } from "../utils/imageCompressor";
import {
    buildConvertedFilename,
    clampQualityPercent,
    convertCanvasToBlob,
    OUTPUT_FORMAT_OPTIONS,
    type ImageOutputFormat,
} from "../utils/imageConverter";
import { createSafeObjectUrl } from "../utils/snsCardCanvas";
import { buildSnsShareLinks } from "../utils/snsShare";

interface LoadedImageItem {
    id: string;
    file: File;
    previewUrl: string;
    width: number;
    height: number;
}

function loadImageElement(url: string): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = () => reject(new Error("画像の読み込みに失敗しました"));
        img.src = url;
    });
}

export default function ImageConverter() {
    let containerRef: HTMLDivElement | undefined;
    let fileInputRef: HTMLInputElement | undefined;

    const { title, description } = usePageI18n("/image-converter", {
        defaultTitle: "画像フォーマット一括変換 (WebP/PNG/JPEG)",
        defaultDescription:
            "WebP・PNG・JPEG・GIF・SVG・BMP画像をブラウザ完結で相互に一括変換し、個別保存またはZIPでまとめてダウンロードできる無料ツールです。",
    });

    const [items, setItems] = createSignal<LoadedImageItem[]>([]);
    const [outputFormat, setOutputFormat] = createSignal<ImageOutputFormat>("image/png");
    const [quality, setQuality] = createSignal(90);
    const [jpegBgColor, setJpegBgColor] = createSignal("#ffffff");
    const [isConverting, setIsConverting] = createSignal(false);
    const [statusMsg, setStatusMsg] = createSignal("");
    const [errorMsg, setErrorMsg] = createSignal("");

    const shareLinks = createMemo(() =>
        buildSnsShareLinks(`${title()} | BlossomsArchive Tools`, "/image-converter/"),
    );

    const revokeAll = (list: LoadedImageItem[]) => {
        for (const it of list) {
            URL.revokeObjectURL(it.previewUrl);
        }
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
            setErrorMsg("画像ファイル（WebP / PNG / JPEG / GIF / SVG 等）を選択してください。");
            return;
        }
        setErrorMsg("");
        setStatusMsg("");
        try {
            const loaded: LoadedImageItem[] = [];
            for (let i = 0; i < files.length; i++) {
                const file = files[i];
                const url = createSafeObjectUrl(file);
                try {
                    const img = await loadImageElement(url);
                    loaded.push({
                        id: `${file.name}-${file.size}-${i}-${Date.now()}`,
                        file,
                        previewUrl: url,
                        width: img.naturalWidth || 0,
                        height: img.naturalHeight || 0,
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
            setStatusMsg(`${loaded.length}枚の画像を読み込みました。変換形式を選んで保存してください。`);
        } catch (err) {
            setErrorMsg(err instanceof Error ? err.message : "画像の読み込みに失敗しました。");
        }
    };

    const handleConvertAndDownload = async () => {
        const list = items();
        if (list.length === 0) return;
        setIsConverting(true);
        setErrorMsg("");
        try {
            const fmt = outputFormat();
            const q = quality();
            const bg = jpegBgColor();

            if (list.length === 1) {
                const item = list[0];
                const img = await loadImageElement(item.previewUrl);
                const blob = await convertCanvasToBlob(img, fmt, q, bg);
                const outName = buildConvertedFilename(item.file.name, fmt);
                const outUrl = createSafeObjectUrl(blob);
                const a = document.createElement("a");
                a.href = outUrl;
                a.download = outName;
                document.body.appendChild(a);
                a.click();
                a.remove();
                window.setTimeout(() => URL.revokeObjectURL(outUrl), 1000);
                trackEvent("tool_download", { tool: "image-converter", format: fmt, count: 1 });
                setStatusMsg(`${outName} を保存しました。`);
                return;
            }

            const usedNames = new Set<string>();
            const entries: Array<{ name: string; data: Uint8Array }> = [];
            for (const item of list) {
                const img = await loadImageElement(item.previewUrl);
                const blob = await convertCanvasToBlob(img, fmt, q, bg);
                const buf = await blob.arrayBuffer();
                entries.push({
                    name: buildConvertedFilename(item.file.name, fmt, usedNames),
                    data: new Uint8Array(buf),
                });
            }
            const zipBlob = buildStoreZip(entries);
            const zipUrl = createSafeObjectUrl(zipBlob);
            const a = document.createElement("a");
            a.href = zipUrl;
            a.download = "converted_images.zip";
            document.body.appendChild(a);
            a.click();
            a.remove();
            window.setTimeout(() => URL.revokeObjectURL(zipUrl), 1000);
            trackEvent("tool_download", { tool: "image-converter", format: "zip", count: list.length });
            setStatusMsg(`${list.length}枚を一括変換し converted_images.zip を保存しました。`);
        } catch (err) {
            setErrorMsg(err instanceof Error ? err.message : "変換に失敗しました。");
        } finally {
            setIsConverting(false);
        }
    };

    return (
        <SimpleToolLayout
            containerRef={(el) => {
                containerRef = el;
            }}
            toolPath="/image-converter"
            nextActions={[
                { label: "画像圧縮 (KB/MB)", href: "/image-compressor/" },
                { label: "透過画像・背景追加", href: "/transparent-bg/" },
                { label: "Exifエディター", href: "/exif-editor/" },
            ]}
            title={title()}
            description={description()}
            preview={
                <section class="ba-card" aria-label="画像プレビューと保存">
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
                                aria-label="変換する画像を選択（複数枚可）"
                                style={{ display: "none" }}
                                onChange={(e) => void handleFilesSelected(e.currentTarget.files)}
                            />
                            <p class="ba-text-sm ba-font-semibold" style={{ margin: 0 }}>
                                WebP / PNG / JPEG / GIF / SVG 画像をドロップまたは選択（複数枚可）
                            </p>
                            <p class="ba-text-xs ba-text-muted" style={{ margin: 0 }}>
                                サーバーへ送信せず、お使いのブラウザ内で安全に変換します。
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
                            <div role="list" aria-label="選択中の画像一覧" class="ba-stack-1" style={{ "max-height": "220px", overflow: "auto" }}>
                                <For each={items()}>
                                    {(item) => (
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
                                                        {item.width}×{item.height} → {buildConvertedFilename(item.file.name, outputFormat())}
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
                                    )}
                                </For>
                            </div>
                        </Show>

                        <button
                            type="button"
                            class="ba-btn ba-btn--primary ba-w-full"
                            disabled={items().length === 0 || isConverting()}
                            onClick={() => void handleConvertAndDownload()}
                        >
                            {isConverting()
                                ? "変換中..."
                                : items().length > 1
                                  ? `一括変換してZIP保存 (${items().length}枚)`
                                  : "変換して保存"}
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
                <section class="ba-card" aria-label="変換設定">
                    <div class="ba-card-body ba-stack-4">
                        <div class="ba-stack-2">
                            <h2 class="ba-text-sm ba-font-semibold" style={{ margin: 0 }}>
                                変換後のフォーマット
                            </h2>
                            <div class="ba-flex ba-flex-wrap ba-gap-2" role="group" aria-label="出力フォーマット">
                                <For each={OUTPUT_FORMAT_OPTIONS}>
                                    {(opt) => (
                                        <button
                                            type="button"
                                            class={`ba-btn ba-btn--sm ${outputFormat() === opt.mime ? "ba-btn--primary" : "ba-btn--outline"}`}
                                            aria-pressed={outputFormat() === opt.mime ? "true" : "false"}
                                            onClick={() => setOutputFormat(opt.mime)}
                                        >
                                            {opt.label}
                                        </button>
                                    )}
                                </For>
                            </div>
                        </div>

                        <Show when={outputFormat() !== "image/png"}>
                            <div class="ba-stack-2">
                                <label for="img-conv-quality" class="ba-text-xs ba-font-semibold">
                                    画質: <span class="ba-mono">{quality()}%</span>
                                </label>
                                <input
                                    id="img-conv-quality"
                                    type="range"
                                    min={10}
                                    max={100}
                                    step={5}
                                    value={quality()}
                                    onInput={(e) => {
                                        const v = Number(e.currentTarget.value);
                                        if (Number.isFinite(v)) setQuality(clampQualityPercent(v));
                                    }}
                                />
                            </div>
                        </Show>

                        <Show when={outputFormat() === "image/jpeg"}>
                            <details class="ba-details">
                                <summary class="ba-text-xs ba-font-bold">詳細設定（透過時の背景色）</summary>
                                <div class="ba-flex ba-items-center ba-gap-2" style={{ "margin-top": "0.6rem" }}>
                                    <label for="img-conv-bg" class="ba-text-xs">
                                        JPEG変換時の背景色:
                                    </label>
                                    <input
                                        id="img-conv-bg"
                                        type="color"
                                        value={jpegBgColor()}
                                        onInput={(e) => setJpegBgColor(e.currentTarget.value)}
                                    />
                                </div>
                            </details>
                        </Show>
                    </div>
                </section>
            }
        />
    );
}
