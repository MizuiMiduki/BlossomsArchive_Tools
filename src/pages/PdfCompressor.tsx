import { createSignal, createMemo, onSettled, Show, For } from "solid-js";
import { SimpleToolLayout, SnsShareIconBar } from "../components/SimpleToolLayout";
import ToolIcon from "../components/ToolIcon";
import { animatePop } from "../utils/animations";
import { usePageI18n } from "../i18n/index";
import { buildSnsShareLinks, downloadBlobAsFile } from "../utils/snsShare";
import { loadToolPref, saveToolPref } from "../utils/toolPrefs";
import { trackEvent } from "../utils/analytics";
import { resolvePdfPresetFromSearch } from "../utils/toolPresets";
import { formatByteSize, computeReductionPercent } from "../utils/imageCompressor";
import {
    PDF_COMPRESSION_PRESETS,
    clampPdfDpi,
    clampPdfQuality,
    buildCompressedPdfFileName,
    compressPdfBytes,
    type PdfCompressionPresetId,
} from "../utils/pdfCompressor";

export default function PdfCompressor() {
    const { title, description } = usePageI18n("/pdf-compressor", {
        defaultTitle: "PDF圧縮・軽量化ツール",
        defaultDescription:
            "PDFファイルの容量をブラウザ内で安全に圧縮・軽量化できる無料ツールです。解像度(DPI)や画質プリセット、モノクロ化に対応し、サーバー送信なしでWeb提出・メール添付用にサイズを削減できます。",
    });

    let containerRef: HTMLDivElement | undefined;
    let fileInputRef: HTMLInputElement | undefined;

    const savedPref = loadToolPref("pdf_compressor", {
        presetId: "balanced" as PdfCompressionPresetId,
        dpi: 120,
        qualityPct: 72,
        grayscale: false,
    });

    const urlPresetId =
        typeof window !== "undefined"
            ? resolvePdfPresetFromSearch(window.location.search)
            : null;
    const urlPreset = urlPresetId
        ? PDF_COMPRESSION_PRESETS.find((p) => p.id === urlPresetId)
        : undefined;
    const [selectedFile, setSelectedFile] = createSignal<File | null>(null);
    const [presetId, setPresetId] = createSignal<PdfCompressionPresetId>(
        urlPreset?.id ?? savedPref.presetId,
    );
    const [dpi, setDpi] = createSignal<number>(urlPreset?.dpi ?? savedPref.dpi);
    const [qualityPct, setQualityPct] = createSignal<number>(
        urlPreset ? Math.round(urlPreset.jpegQuality * 100) : savedPref.qualityPct,
    );
    const [grayscale, setGrayscale] = createSignal<boolean>(savedPref.grayscale);

    const [isCompressing, setIsCompressing] = createSignal<boolean>(false);
    const [copiedPresetUrl, setCopiedPresetUrl] = createSignal<boolean>(false);
    let presetCopyTimer: ReturnType<typeof setTimeout> | undefined;
    const [compressedBlob, setCompressedBlob] = createSignal<Blob | null>(null);
    const [pageCount, setPageCount] = createSignal<number>(0);
    const [originalBytes, setOriginalBytes] = createSignal<number>(0);
    const [compressedBytes, setCompressedBytes] = createSignal<number>(0);
    const [statusMessage, setStatusMessage] = createSignal<string>(
        "PDFファイルを選択して「PDFを圧縮する」を押してください。",
    );

    const shareLinks = createMemo(() =>
        buildSnsShareLinks(`${title()} | BlossomsArchive Tools`, "/pdf-compressor/"),
    );

    onSettled(() => {
        return () => {
            if (presetCopyTimer) clearTimeout(presetCopyTimer);
        };
    });

    const copyPresetUrl = async () => {
        const url = `https://tools.blossomsarchive.com/pdf-compressor/?preset=${presetId()}`;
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

    const applyPreset = (id: PdfCompressionPresetId) => {
        const preset = PDF_COMPRESSION_PRESETS.find((p) => p.id === id);
        if (!preset) return;
        setPresetId(id);
        setDpi(preset.dpi);
        setQualityPct(Math.round(preset.jpegQuality * 100));
        saveToolPref("pdf_compressor", {
            presetId: id,
            dpi: preset.dpi,
            qualityPct: Math.round(preset.jpegQuality * 100),
            grayscale: grayscale(),
        });
    };

    const handleFileSelected = (file: File | undefined) => {
        if (!file) return;
        setSelectedFile(file);
        setCompressedBlob(null);
        setOriginalBytes(file.size);
        setCompressedBytes(0);
        setPageCount(0);
        setStatusMessage(
            `${file.name}（${formatByteSize(file.size)}）を読み込みました。`,
        );
    };

    const handleCompress = async (e?: Event) => {
        e?.preventDefault();
        const file = selectedFile();
        if (!file || isCompressing()) return;

        setIsCompressing(true);
        setCompressedBlob(null);
        setStatusMessage("PDFを解析して圧縮しています...");

        try {
            const buf = new Uint8Array(await file.arrayBuffer());
            const result = await compressPdfBytes(buf, {
                dpi: clampPdfDpi(dpi()),
                jpegQuality: clampPdfQuality(qualityPct() / 100),
                grayscale: grayscale(),
                onProgress: (cur, total) => {
                    setStatusMessage(`ページ圧縮中 (${cur} / ${total})...`);
                },
            });

            const outBlob = new Blob([result.bytes.slice().buffer as ArrayBuffer], {
                type: "application/pdf",
            });
            setCompressedBlob(outBlob);
            setPageCount(result.pageCount);
            setOriginalBytes(result.originalBytes);
            setCompressedBytes(result.compressedBytes);

            const pct = computeReductionPercent(
                result.originalBytes,
                result.compressedBytes,
            );
            setStatusMessage(
                `圧縮完了（${result.pageCount}ページ / ${formatByteSize(result.originalBytes)} → ${formatByteSize(result.compressedBytes)} / ${pct}%削減）`,
            );
        } catch {
            setStatusMessage(
                "PDFの圧縮に失敗しました。パスワード付きPDFや破損PDFは処理できません。",
            );
        } finally {
            setIsCompressing(false);
        }
    };

    const handleDownload = (e: MouseEvent) => {
        const blob = compressedBlob();
        const file = selectedFile();
        if (!blob || !file) return;
        animatePop(e.currentTarget as HTMLElement);
        trackEvent("tool_download", { tool: "pdf-compressor", preset: presetId() });
        downloadBlobAsFile(blob, buildCompressedPdfFileName(file.name));
    };

    return (
        <SimpleToolLayout
            mobileOrder="controls-first"
            containerRef={(el) => {
                containerRef = el;
            }}
            title={title()}
            description={description()}
            toolPath="/pdf-compressor"
            nextActions={[
                { label: "PDF結合・分割・画像化する", href: "/pdf-studio/" },
            ]}
            preview={
                <div class="ba-card">
                    <div class="ba-card-body ba-stack-4">
                        <div
                            onDragOver={(e) => e.preventDefault()}
                            onDrop={(e) => {
                                e.preventDefault();
                                handleFileSelected(e.dataTransfer?.files?.[0]);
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
                                type="file"
                                accept="application/pdf,.pdf"
                                aria-label="圧縮するPDFを選択"
                                onChange={(e) =>
                                    handleFileSelected(e.currentTarget.files?.[0])
                                }
                                style={{ display: "none" }}
                            />
                            <button
                                type="button"
                                class="ba-btn ba-btn--primary"
                                onClick={() => fileInputRef?.click()}
                            >
                                <ToolIcon name="file-text" class="ba-icon-sm" />
                                PDFファイルを選択
                            </button>
                            <p
                                class="ba-text-xs"
                                style={{ "margin-top": "0.5rem", color: "var(--ba-text-muted)" }}
                            >
                                ドラッグ＆ドロップ対応・外部アップロードなしで安全処理
                            </p>
                        </div>

                        <Show when={compressedBlob()}>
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
                                        {formatByteSize(originalBytes())}
                                    </div>
                                </div>
                                <div>
                                    <div class="ba-text-xs" style={{ color: "var(--ba-text-muted)" }}>
                                        圧縮後 ({pageCount()}P)
                                    </div>
                                    <div
                                        class="ba-text-sm ba-font-semibold"
                                        style={{ color: "var(--ba-primary)" }}
                                    >
                                        {formatByteSize(compressedBytes())}
                                    </div>
                                </div>
                                <div>
                                    <div class="ba-text-xs" style={{ color: "var(--ba-text-muted)" }}>
                                        削減率
                                    </div>
                                    <div class="ba-text-sm ba-font-semibold">
                                        {computeReductionPercent(originalBytes(), compressedBytes())}%
                                    </div>
                                </div>
                            </div>
                        </Show>

                        <div style={{ display: "flex", "flex-wrap": "wrap", gap: "0.5rem" }}>
                            <button
                                type="button"
                                class="ba-btn ba-btn--primary"
                                style={{ flex: "1 1 160px" }}
                                disabled={!selectedFile() || isCompressing()}
                                onClick={() => void handleCompress()}
                            >
                                {isCompressing() ? "圧縮中..." : "PDFを圧縮する"}
                            </button>
                            <Show when={compressedBlob()}>
                                <button
                                    type="button"
                                    class="ba-btn ba-btn--outline"
                                    style={{ flex: "1 1 160px" }}
                                    onClick={handleDownload}
                                >
                                    <ToolIcon name="download" class="ba-icon-sm" />
                                    圧縮PDFを保存
                                </button>
                            </Show>
                        </div>

                        <div
                            role="status"
                            aria-live="polite"
                            class="ba-text-xs"
                            style={{ color: "var(--ba-text-muted)" }}
                        >
                            {statusMessage()}
                        </div>

                        <div style={{ display: "flex", "justify-content": "flex-end" }}>
                            <SnsShareIconBar links={shareLinks()} />
                        </div>
                    </div>
                </div>
            }
            controls={
                <form
                    {...({
                        toolname: "compress_pdf_file",
                        tooldescription: "PDFファイルをブラウザ内で指定DPI・画質へ圧縮軽量化する",
                    } as Record<string, string>)}
                    onSubmit={(e) => void handleCompress(e)}
                    class="ba-card"
                >
                    <div class="ba-card-body ba-stack-4">
                        <div class="ba-stack-2">
                            <div class="ba-flex ba-items-center ba-justify-between" style={{ gap: "0.5rem" }}>
                                <h2 class="ba-text-sm ba-font-semibold" style={{ margin: 0 }}>
                                    1. 圧縮プリセット（ワンタップ）
                                </h2>
                                <button
                                    type="button"
                                    class="ba-btn ba-btn--ghost ba-btn--xs"
                                    onClick={() => void copyPresetUrl()}
                                    aria-label="この圧縮プリセットのURLをコピー"
                                >
                                    {copiedPresetUrl() ? "コピー済" : "URLコピー"}
                                </button>
                            </div>
                            <div style={{ display: "flex", "flex-wrap": "wrap", gap: "0.4rem" }}>
                                <For each={PDF_COMPRESSION_PRESETS}>
                                    {(preset) => (
                                        <button
                                            type="button"
                                            class={`ba-btn ba-btn--sm ${presetId() === preset.id ? "ba-btn--primary" : "ba-btn--outline"}`}
                                            onClick={() => applyPreset(preset.id)}
                                        >
                                            {preset.label}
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
                                checked={grayscale()}
                                onChange={(e) => setGrayscale(e.currentTarget.checked)}
                            />
                            <span class="ba-text-xs">
                                モノクロ（グレースケール）化してさらに容量を削減する
                            </span>
                        </label>

                        <details class="ba-details">
                            <summary class="ba-text-sm ba-font-semibold">
                                詳細設定（DPI・JPEG画質）
                            </summary>
                            <div class="ba-stack-3" style={{ "margin-top": "0.75rem" }}>
                                <div>
                                    <label for="pdf-dpi-range" class="ba-text-xs">
                                        解像度: {dpi()} DPI
                                    </label>
                                    <input
                                        id="pdf-dpi-range"
                                        type="range"
                                        min={50}
                                        max={220}
                                        step={10}
                                        value={dpi()}
                                        onInput={(e) => {
                                            const v = Number(e.currentTarget.value);
                                            if (Number.isFinite(v)) {
                                                setDpi(clampPdfDpi(v));
                                            }
                                        }}
                                        style={{ width: "100%" }}
                                    />
                                </div>
                                <div>
                                    <label for="pdf-quality-range" class="ba-text-xs">
                                        JPEG画質: {qualityPct()}%
                                    </label>
                                    <input
                                        id="pdf-quality-range"
                                        type="range"
                                        min={20}
                                        max={95}
                                        step={1}
                                        value={qualityPct()}
                                        onInput={(e) => {
                                            const v = Number(e.currentTarget.value);
                                            if (Number.isFinite(v)) {
                                                setQualityPct(Math.max(20, Math.min(95, Math.round(v))));
                                            }
                                        }}
                                        style={{ width: "100%" }}
                                    />
                                </div>
                            </div>
                        </details>
                    </div>
                </form>
            }
        />
    );
}
