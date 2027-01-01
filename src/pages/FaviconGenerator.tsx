import { For, Show, createEffect, createMemo, createSignal, onSettled } from "solid-js";
import { SimpleToolLayout } from "../components/SimpleToolLayout";
import ToolIcon from "../components/ToolIcon";
import { usePageI18n } from "../i18n/index";
import { playPageEntrance } from "../utils/animations";
import { downloadBlobAsFile } from "../utils/snsShare";
import { trackEvent } from "../utils/analytics";
import {
    FAVICON_SIZES,
    ICO_GENERAL_SIZES,
    ICO_SIZES,
    buildFaviconHtmlSnippet,
    buildIcoBlob,
    buildWebManifestJson,
    clampFaviconNumber,
    renderFaviconCanvas,
    sanitizeIcoBaseName,
    type FaviconBgMode,
    type IcoSizePreset,
} from "../utils/faviconGenerator";
import { buildStoreZip } from "../utils/imageCompressor";

async function canvasToPngBlob(canvas: HTMLCanvasElement): Promise<Blob> {
    return new Promise((resolve, reject) => {
        canvas.toBlob(
            (blob) => (blob ? resolve(blob) : reject(new Error("PNG生成に失敗しました。"))),
            "image/png",
        );
    });
}

export default function FaviconGenerator() {
    const { title, description } = usePageI18n("/favicon-generator", {
        defaultTitle: "ファビコン・アイコン一括生成",
        defaultDescription:
            "1枚の画像からfavicon.ico(16/32/48pxマルチサイズ)・Apple Touch Icon(180px)・PWA用アイコン(192/512px)とHTML/manifestコードをブラウザ完結で生成できる無料ツールです。",
    });

    let containerRef: HTMLDivElement | undefined;
    let fileInputRef: HTMLInputElement | undefined;
    let previewCanvasRef: HTMLCanvasElement | undefined;
    let loadedImg: HTMLImageElement | null = null;
    let activeUrl = "";

    const [imageVersion, setImageVersion] = createSignal(0);
    const [fileName, setFileName] = createSignal("");
    const [bgMode, setBgMode] = createSignal<FaviconBgMode>("transparent");
    const [backgroundColor, setBackgroundColor] = createSignal("#ffffff");
    const [cornerRadiusPercent, setCornerRadiusPercent] = createSignal(18);
    const [paddingPercent, setPaddingPercent] = createSignal(0);
    const [appName, setAppName] = createSignal("My Web App");
    const [icoPreset, setIcoPreset] = createSignal<IcoSizePreset>("web");
    const [icoFileName, setIcoFileName] = createSignal("favicon");
    const [isDragging, setIsDragging] = createSignal(false);
    const [isExporting, setIsExporting] = createSignal(false);
    const [statusMessage, setStatusMessage] = createSignal("");
    const [errorMessage, setErrorMessage] = createSignal("");

    const htmlSnippet = createMemo(() => buildFaviconHtmlSnippet());
    const manifestJson = createMemo(() =>
        buildWebManifestJson(appName(), backgroundColor(), backgroundColor()),
    );

    const loadImage = (file: File) => {
        if (!file.type.startsWith("image/")) {
            setErrorMessage("画像ファイル（PNG / JPEG / WebP / SVG）を選択してください。");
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
            setImageVersion((v) => v + 1);
        };
        img.onerror = () => {
            setErrorMessage("画像の読み込みに失敗しました。");
        };
        img.src = url;
    };

    onSettled(() => {
        if (containerRef) playPageEntrance(containerRef, ".ba-card");
        return () => {
            if (activeUrl.startsWith("blob:")) URL.revokeObjectURL(activeUrl);
        };
    });

    createEffect(
        () => ({
            ver: imageVersion(),
            bg: bgMode(),
            color: backgroundColor(),
            rad: cornerRadiusPercent(),
            pad: paddingPercent(),
        }),
        ({ ver, bg, color, rad, pad }) => {
            if (ver === 0 || !loadedImg || !previewCanvasRef) return;
            renderFaviconCanvas(
                previewCanvasRef,
                loadedImg,
                loadedImg.naturalWidth || 256,
                loadedImg.naturalHeight || 256,
                {
                    size: 180,
                    bgMode: bg,
                    backgroundColor: color,
                    cornerRadiusPercent: rad,
                    paddingPercent: pad,
                },
            );
        },
    );

    const activeIcoSizes = createMemo(() =>
        icoPreset() === "general" ? ICO_GENERAL_SIZES : ICO_SIZES,
    );

    const buildCurrentIcoBlob = async () => {
        if (!loadedImg) throw new Error("画像が読み込まれていません。");
        const entries = [];
        for (const sz of activeIcoSizes()) {
            const canvas = document.createElement("canvas");
            renderFaviconCanvas(
                canvas,
                loadedImg,
                loadedImg.naturalWidth || 256,
                loadedImg.naturalHeight || 256,
                {
                    size: sz,
                    bgMode: bgMode(),
                    backgroundColor: backgroundColor(),
                    cornerRadiusPercent: cornerRadiusPercent(),
                    paddingPercent: paddingPercent(),
                },
            );
            const blob = await canvasToPngBlob(canvas);
            const bytes = new Uint8Array(await blob.arrayBuffer());
            entries.push({ size: sz, pngBytes: bytes });
        }
        return buildIcoBlob(entries);
    };

    const handleDownloadIco = async () => {
        if (!loadedImg || isExporting()) return;
        setIsExporting(true);
        setErrorMessage("");
        try {
            const icoBlob = await buildCurrentIcoBlob();
            const outName = `${sanitizeIcoBaseName(icoFileName())}.ico`;
            downloadBlobAsFile(icoBlob, outName);
            trackEvent("tool_download", { tool: "/favicon-generator", format: "ico" });
            setStatusMessage(
                `${outName}（${activeIcoSizes().join("/")}px マルチサイズ）を保存しました。`,
            );
        } catch (err) {
            setErrorMessage(err instanceof Error ? err.message : "ICO生成に失敗しました。");
        } finally {
            setIsExporting(false);
        }
    };

    const handleDownloadAllZip = async () => {
        if (!loadedImg || isExporting()) return;
        setIsExporting(true);
        setErrorMessage("");
        try {
            const zipEntries: { name: string; data: Uint8Array }[] = [];
            const icoBlob = await buildCurrentIcoBlob();
            const icoName = `${sanitizeIcoBaseName(icoFileName())}.ico`;
            zipEntries.push({
                name: icoName,
                data: new Uint8Array(await icoBlob.arrayBuffer()),
            });

            for (const sz of FAVICON_SIZES) {
                const canvas = document.createElement("canvas");
                renderFaviconCanvas(
                    canvas,
                    loadedImg,
                    loadedImg.naturalWidth || 256,
                    loadedImg.naturalHeight || 256,
                    {
                        size: sz,
                        bgMode: bgMode(),
                        backgroundColor: backgroundColor(),
                        cornerRadiusPercent: cornerRadiusPercent(),
                        paddingPercent: paddingPercent(),
                    },
                );
                const blob = await canvasToPngBlob(canvas);
                const fileName = sz === 180 ? "apple-touch-icon.png" : `icon-${sz}.png`;
                zipEntries.push({
                    name: fileName,
                    data: new Uint8Array(await blob.arrayBuffer()),
                });
            }

            const encoder = new TextEncoder();
            zipEntries.push({
                name: "site.webmanifest",
                data: encoder.encode(manifestJson()),
            });
            zipEntries.push({
                name: "favicon-head.html",
                data: encoder.encode(htmlSnippet()),
            });

            const zipBlob = buildStoreZip(zipEntries);
            downloadBlobAsFile(zipBlob, "favicon-bundle.zip");
            trackEvent("tool_download", { tool: "/favicon-generator", format: "zip" });
            setStatusMessage(
                `favicon一式（${icoName}・全PNGサイズ・webmanifest・HTMLスニペット）をZIP保存しました。`,
            );
        } catch (err) {
            setErrorMessage(err instanceof Error ? err.message : "ZIP生成に失敗しました。");
        } finally {
            setIsExporting(false);
        }
    };

    const handleDownloadPngSize = async (size: number) => {
        if (!loadedImg || isExporting()) return;
        setIsExporting(true);
        setErrorMessage("");
        try {
            const canvas = document.createElement("canvas");
            renderFaviconCanvas(
                canvas,
                loadedImg,
                loadedImg.naturalWidth || 256,
                loadedImg.naturalHeight || 256,
                {
                    size,
                    bgMode: bgMode(),
                    backgroundColor: backgroundColor(),
                    cornerRadiusPercent: cornerRadiusPercent(),
                    paddingPercent: paddingPercent(),
                },
            );
            const blob = await canvasToPngBlob(canvas);
            const name = size === 180 ? "apple-touch-icon.png" : `icon-${size}.png`;
            downloadBlobAsFile(blob, name);
            trackEvent("tool_download", { tool: "/favicon-generator", format: "png", size });
            setStatusMessage(`${name}（${size}×${size}px）を保存しました。`);
        } catch (err) {
            setErrorMessage(err instanceof Error ? err.message : "PNG生成に失敗しました。");
        } finally {
            setIsExporting(false);
        }
    };

    const handleDownloadManifest = () => {
        const blob = new Blob([manifestJson()], { type: "application/manifest+json;charset=utf-8" });
        downloadBlobAsFile(blob, "site.webmanifest");
        trackEvent("tool_download", { tool: "/favicon-generator", format: "webmanifest" });
        setStatusMessage("site.webmanifest を保存しました。");
    };

    const handleCopySnippet = async () => {
        try {
            await navigator.clipboard.writeText(htmlSnippet());
            setStatusMessage("HTMLタグをコピーしました。");
        } catch {
            setStatusMessage("HTMLタグのコピーに失敗しました。");
        }
    };

    return (
        <SimpleToolLayout
            mobileOrder="controls-first"
            containerRef={(el) => {
                containerRef = el;
            }}
            toolPath="/favicon-generator"
            nextActions={[
                { label: "透過画像・背景追加", href: "/transparent-bg/" },
                { label: "絵文字・スタンプ生成", href: "/emoji-generator/" },
                { label: "OGPチェッカー", href: "/ogp-checker/" },
            ]}
            title={title()}
            description={description()}
            preview={
                <section class="ba-card" aria-label="アイコンプレビューと保存">
                    <div class="ba-card-body" style={{ display: "flex", "flex-direction": "column", gap: "0.9rem" }}>
                        <h2 class="ba-text-base ba-font-semibold">アイコンプレビュー</h2>

                        <Show
                            when={imageVersion() > 0}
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
                                    <ToolIcon name="globe" />
                                    <p class="ba-text-sm" style={{ color: "var(--ba-text-muted)" }}>
                                        元画像を選択すると各種アイコンを生成できます
                                    </p>
                                    <button
                                        type="button"
                                        class="ba-btn ba-btn--primary ba-btn--sm"
                                        onClick={() => fileInputRef?.click()}
                                    >
                                        元画像を選択
                                    </button>
                                </div>
                            }
                        >
                            <div
                                style={{
                                    display: "flex",
                                    "justify-content": "center",
                                    padding: "1.25rem",
                                    "border-radius": "var(--ba-radius)",
                                    "background-color": "var(--ba-surface-2)",
                                    border: "1px solid var(--ba-border)",
                                }}
                            >
                                <canvas
                                    ref={previewCanvasRef}
                                    width={180}
                                    height={180}
                                    aria-label="ファビコンプレビュー"
                                    style={{ width: "140px", height: "140px", display: "block" }}
                                />
                            </div>

                            <Show when={errorMessage()}>
                                <div role="alert" class="ba-alert ba-alert--error">{errorMessage()}</div>
                            </Show>
                            <Show when={statusMessage()}>
                                <div role="status" class="ba-alert ba-alert--info">{statusMessage()}</div>
                            </Show>

                            <div class="ba-stack-2">
                                <button
                                    type="button"
                                    class="ba-btn ba-btn--primary ba-btn--lg ba-w-full"
                                    disabled={isExporting()}
                                    onClick={() => void handleDownloadAllZip()}
                                >
                                    <ToolIcon name="download" class="w-4 h-4" />
                                    必要な全サイズを一括ZIPダウンロード
                                </button>
                                <button
                                    type="button"
                                    class="ba-btn ba-btn--outline ba-btn--md ba-w-full"
                                    disabled={isExporting()}
                                    onClick={() => void handleDownloadIco()}
                                >
                                    <ToolIcon name="download" class="w-4 h-4" />
                                    {sanitizeIcoBaseName(icoFileName())}.ico のみ保存（{icoPreset() === "general" ? "16〜256px" : "16/32/48px"}）
                                </button>
                            </div>

                            <div class="ba-stack-1.5">
                                <div class="ba-text-xs ba-font-bold">個別 PNG / Manifest 保存</div>
                                <div class="ba-flex ba-flex-wrap ba-gap-1.5">
                                    <For each={FAVICON_SIZES}>
                                        {(sz) => (
                                            <button
                                                type="button"
                                                class="ba-btn ba-btn--xs ba-btn--outline"
                                                disabled={isExporting()}
                                                onClick={() => void handleDownloadPngSize(sz)}
                                            >
                                                {sz === 180 ? "apple-touch (180)" : `${sz}px`}
                                            </button>
                                        )}
                                    </For>
                                    <button
                                        type="button"
                                        class="ba-btn ba-btn--xs ba-btn--outline"
                                        onClick={handleDownloadManifest}
                                    >
                                        site.webmanifest
                                    </button>
                                </div>
                            </div>
                        </Show>
                    </div>
                </section>
            }
            controls={
                <section class="ba-card" aria-label="ファビコン設定">
                    <div class="ba-card-body" style={{ display: "flex", "flex-direction": "column", gap: "1.1rem" }}>
                        <input
                            ref={fileInputRef}
                            type="file"
                            accept="image/*"
                            aria-label="ファビコンの元画像を選択"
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
                                {fileName() ? `選択中: ${fileName()}` : "タップまたはドロップで正方形ロゴ・画像を選択"}
                            </span>
                        </div>

                        <div class="ba-stack-2">
                            <div class="ba-text-xs ba-font-bold">角丸プリセット</div>
                            <div class="ba-grid-3 ba-gap-2" role="group" aria-label="角丸プリセット">
                                {[
                                    { label: "四角", val: 0 },
                                    { label: "角丸", val: 18 },
                                    { label: "丸型", val: 50 },
                                ].map((r) => (
                                    <button
                                        type="button"
                                        class={`ba-btn ba-btn--sm ${
                                            cornerRadiusPercent() === r.val ? "ba-btn--primary" : "ba-btn--outline"
                                        }`}
                                        onClick={() => setCornerRadiusPercent(r.val)}
                                    >
                                        {r.label}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div class="ba-stack-2">
                            <div class="ba-text-xs ba-font-bold">背景</div>
                            <div class="ba-flex ba-flex-wrap ba-items-center ba-gap-2">
                                <button
                                    type="button"
                                    class={`ba-btn ba-btn--sm ${bgMode() === "transparent" ? "ba-btn--primary" : "ba-btn--outline"}`}
                                    onClick={() => setBgMode("transparent")}
                                >
                                    透明
                                </button>
                                <button
                                    type="button"
                                    class={`ba-btn ba-btn--sm ${bgMode() === "solid" ? "ba-btn--primary" : "ba-btn--outline"}`}
                                    onClick={() => setBgMode("solid")}
                                >
                                    背景色あり
                                </button>
                                <Show when={bgMode() === "solid"}>
                                    <input
                                        type="color"
                                        aria-label="ファビコン背景色"
                                        value={backgroundColor()}
                                        onInput={(e) => setBackgroundColor(e.currentTarget.value)}
                                    />
                                </Show>
                            </div>
                        </div>

                        <div class="ba-stack-1.5">
                            <div class="ba-text-xs ba-font-bold">ICOサイズ構成</div>
                            <div class="ba-flex ba-flex-wrap ba-gap-1.5" role="group" aria-label="ICOサイズ構成">
                                <button
                                    type="button"
                                    class={`ba-btn ba-btn--sm ${icoPreset() === "web" ? "ba-btn--primary" : "ba-btn--outline"}`}
                                    onClick={() => setIcoPreset("web")}
                                >
                                    Web標準 (16/32/48px)
                                </button>
                                <button
                                    type="button"
                                    class={`ba-btn ba-btn--sm ${icoPreset() === "general" ? "ba-btn--primary" : "ba-btn--outline"}`}
                                    onClick={() => setIcoPreset("general")}
                                >
                                    汎用・Windows用 (16〜256px)
                                </button>
                            </div>
                        </div>

                        <details class="ba-details">
                            <summary class="ba-details-summary ba-text-xs ba-font-bold ba-cursor-pointer">
                                詳細設定（ICOファイル名・余白・アプリ名・HTMLタグ）
                            </summary>
                            <div class="ba-pt-3" style={{ display: "flex", "flex-direction": "column", gap: "0.85rem" }}>
                                <div class="ba-field">
                                    <label class="ba-label" for="favicon-ico-name">
                                        <span>出力ICOファイル名（拡張子不要）</span>
                                    </label>
                                    <input
                                        id="favicon-ico-name"
                                        type="text"
                                        class="ba-input"
                                        value={icoFileName()}
                                        placeholder="favicon"
                                        onInput={(e) => setIcoFileName(e.currentTarget.value)}
                                    />
                                </div>
                                <label class="ba-flex ba-flex-col ba-gap-1 ba-text-xs">
                                    <span>内側余白 ({paddingPercent()}%)</span>
                                    <input
                                        type="range"
                                        aria-label="内側余白の割合"
                                        class="ba-range"
                                        min="0"
                                        max="25"
                                        step="1"
                                        value={paddingPercent()}
                                        onInput={(e) =>
                                            setPaddingPercent(clampFaviconNumber(Number(e.currentTarget.value), 0, 25, 0))
                                        }
                                    />
                                </label>

                                <div class="ba-field">
                                    <label class="ba-label" for="favicon-app-name">
                                        <span>Webアプリ名（manifest用）</span>
                                    </label>
                                    <input
                                        id="favicon-app-name"
                                        type="text"
                                        class="ba-input"
                                        value={appName()}
                                        onInput={(e) => setAppName(e.currentTarget.value)}
                                    />
                                </div>

                                <div class="ba-field">
                                    <div class="ba-label">
                                        <span>HTML &lt;head&gt; スニペット</span>
                                        <button type="button" class="ba-btn ba-btn--xs ba-btn--outline" onClick={() => void handleCopySnippet()}>
                                            コピー
                                        </button>
                                    </div>
                                    <textarea
                                        aria-label="HTML headスニペット"
                                        rows={4}
                                        readonly
                                        class="ba-textarea ba-mono ba-text-xs"
                                        value={htmlSnippet()}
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
