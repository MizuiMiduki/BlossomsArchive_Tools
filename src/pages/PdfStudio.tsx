import { createSignal, createMemo, onSettled, For, Show } from "solid-js";
import AdSense from "../components/AdSense";
import BudouX from "../components/BudouX";
import ToolIcon from "../components/ToolIcon";
import { playPageEntrance } from "../utils/animations";
import { usePageI18n } from "../i18n/index";
import {
    type PdfImageFormat,
    type PdfSourceFile,
    type PdfPageItem,
    type ConvertedPdfImage,
    isPdfPasswordException,
    triggerBlobDownload,
    parsePageRangeExpression,
    reorderPageItems,
    rotateDegreesCW,
    getPdfPageCount,
    buildPdfFromPageItems,
    splitPdfToSinglePageFiles,
    renderPdfPageThumbnails,
    convertPdfPagesToImages,
} from "../utils/pdfStudio";

interface LockedPdfSource {
    sourceId: string;
    name: string;
}

export default function PdfStudio() {
    const { title: pageTitle, description } = usePageI18n("/pdf-studio", {
        defaultTitle: "PDF結合・分割・並べ替え・画像変換",
        defaultDescription:
            "複数のPDFファイルの結合・ページ分割・ドラッグ並べ替え・回転・PNG/JPEG/WebP画像変換をすべてブラウザ完結で安全に行える無料Webツールです。",
    });

    let containerRef: HTMLDivElement | undefined;
    let fileInputRef: HTMLInputElement | undefined;
    let idCounter = 0;

    const sourcesMap = new Map<string, PdfSourceFile>();
    const [pages, setPages] = createSignal<PdfPageItem[]>([]);
    const [rangeInput, setRangeInput] = createSignal<string>("");
    const [imageFormat, setImageFormat] = createSignal<PdfImageFormat>("image/png");
    const [imageScale, setImageScale] = createSignal<number>(1.5);
    const [convertedImages, setConvertedImages] = createSignal<ConvertedPdfImage[]>([]);
    const [draggedIndex, setDraggedIndex] = createSignal<number | null>(null);
    const [isBusy, setIsBusy] = createSignal<boolean>(false);
    const [statusMessage, setStatusMessage] = createSignal<string>("");
    const [lockedSources, setLockedSources] = createSignal<LockedPdfSource[]>([]);
    const [lockedErrors, setLockedErrors] = createSignal<Record<string, string>>({});
    const [passwordInputs, setPasswordInputs] = createSignal<Record<string, string>>({});

    const selectedPages = createMemo(() => pages().filter((p) => p.selected));
    const targetPagesForAction = createMemo(() => {
        const sel = selectedPages();
        return sel.length > 0 ? sel : pages();
    });

    const revokeConvertedImages = (list: ConvertedPdfImage[]) => {
        for (const item of list) {
            if (item.previewUrl.startsWith("blob:")) {
                URL.revokeObjectURL(item.previewUrl);
            }
        }
    };

    onSettled(() => {
        if (containerRef) playPageEntrance(containerRef, ".ba-card");
        return () => {
            for (const page of pages()) {
                if (page.thumbnailUrl && page.thumbnailUrl.startsWith("blob:")) {
                    URL.revokeObjectURL(page.thumbnailUrl);
                }
            }
            revokeConvertedImages(convertedImages());
        };
    });

    const loadPagesFromSource = async (
        sourceId: string,
        fileName: string,
        bytes: Uint8Array,
        password?: string,
    ): Promise<{ pages: PdfPageItem[]; needsPassword: boolean; incorrectPassword: boolean }> => {
        let pageCount = 0;
        try {
            pageCount = await getPdfPageCount(bytes, password);
        } catch (err) {
            const pwState = isPdfPasswordException(err);
            if (pwState.isPasswordError) {
                sourcesMap.set(sourceId, {
                    id: sourceId,
                    name: fileName,
                    bytes,
                    pageCount: 0,
                    isEncrypted: true,
                });
                return { pages: [], needsPassword: true, incorrectPassword: pwState.incorrect };
            }
            throw err;
        }

        let thumbnails: Array<string | null> = [];
        try {
            thumbnails = await renderPdfPageThumbnails(bytes, pageCount, password);
        } catch (err) {
            const pwState = isPdfPasswordException(err);
            if (pwState.isPasswordError) {
                sourcesMap.set(sourceId, {
                    id: sourceId,
                    name: fileName,
                    bytes,
                    pageCount,
                    isEncrypted: true,
                });
                return { pages: [], needsPassword: true, incorrectPassword: pwState.incorrect };
            }
            thumbnails = new Array(pageCount).fill(null);
        }

        sourcesMap.set(sourceId, {
            id: sourceId,
            name: fileName,
            bytes,
            pageCount,
            isEncrypted: Boolean(password),
            password,
        });

        const builtPages: PdfPageItem[] = [];
        for (let idx = 0; idx < pageCount; idx++) {
            idCounter += 1;
            builtPages.push({
                id: `pdf-page-${idCounter}`,
                sourceId,
                sourceName: fileName,
                sourcePageIndex: idx,
                rotationDeg: 0,
                selected: true,
                thumbnailUrl: thumbnails[idx] ?? null,
            });
        }
        return { pages: builtPages, needsPassword: false, incorrectPassword: false };
    };

    const handlePdfFiles = async (fileList: FileList | null) => {
        if (!fileList || fileList.length === 0) return;
        setIsBusy(true);
        setStatusMessage("PDFを読み込み中...");

        try {
            const addedPages: PdfPageItem[] = [];
            const newlyLocked: LockedPdfSource[] = [];
            for (const file of Array.from(fileList)) {
                const isPdf =
                    file.type === "application/pdf" ||
                    file.name.toLowerCase().endsWith(".pdf");
                if (!isPdf) continue;

                const buf = await file.arrayBuffer();
                const bytes = new Uint8Array(buf);
                idCounter += 1;
                const sourceId = `pdf-src-${idCounter}`;
                const res = await loadPagesFromSource(sourceId, file.name, bytes);
                if (res.needsPassword) {
                    newlyLocked.push({ sourceId, name: file.name });
                } else {
                    addedPages.push(...res.pages);
                }
            }

            if (addedPages.length > 0) {
                setPages((prev) => [...prev, ...addedPages]);
            }
            if (newlyLocked.length > 0) {
                setLockedSources((prev) => [...prev, ...newlyLocked]);
            }

            if (addedPages.length === 0 && newlyLocked.length === 0) {
                setStatusMessage("有効なPDFファイルが見つかりませんでした。");
            } else if (newlyLocked.length > 0) {
                setStatusMessage(
                    addedPages.length > 0
                        ? `${addedPages.length}ページを追加しました。パスワード付きPDF（${newlyLocked.length}件）のパスワードを入力してください。`
                        : "パスワードで保護されたPDFを検出しました。下の入力欄からロックを解除してください。",
                );
            } else {
                setStatusMessage(`${addedPages.length}ページを追加しました。`);
            }
        } catch (err) {
            const msg = err instanceof Error ? err.message : "読み込みに失敗しました。";
            setStatusMessage(`PDF読み込みエラー: ${msg}`);
        } finally {
            setIsBusy(false);
            if (fileInputRef) fileInputRef.value = "";
        }
    };

    const unlockLockedSource = async (sourceId: string) => {
        const src = sourcesMap.get(sourceId);
        if (!src) return;
        const pw = passwordInputs()[sourceId] ?? "";
        if (!pw) {
            setLockedErrors((prev) => ({
                ...prev,
                [sourceId]: "パスワードを入力してください。",
            }));
            return;
        }
        setIsBusy(true);
        try {
            const res = await loadPagesFromSource(sourceId, src.name, src.bytes, pw);
            if (res.needsPassword) {
                setLockedErrors((prev) => ({
                    ...prev,
                    [sourceId]: "パスワードが一致しません。もう一度ご確認ください。",
                }));
                setStatusMessage(`${src.name} のパスワードが一致しませんでした。`);
                return;
            }
            setLockedSources((prev) => prev.filter((item) => item.sourceId !== sourceId));
            setLockedErrors((prev) => {
                const next = { ...prev };
                delete next[sourceId];
                return next;
            });
            setPasswordInputs((prev) => {
                const next = { ...prev };
                delete next[sourceId];
                return next;
            });
            setPages((prev) => [...prev, ...res.pages]);
            setStatusMessage(`${src.name}（${res.pages.length}ページ）のロックを解除しました。`);
        } catch (err) {
            const msg = err instanceof Error ? err.message : "ロック解除に失敗しました。";
            setStatusMessage(`PDFロック解除エラー: ${msg}`);
        } finally {
            setIsBusy(false);
        }
    };

    const handleDropFiles = (e: DragEvent) => {
        e.preventDefault();
        if (e.dataTransfer?.files && e.dataTransfer.files.length > 0) {
            void handlePdfFiles(e.dataTransfer.files);
        }
    };

    const togglePageSelect = (id: string) => {
        setPages((prev) =>
            prev.map((p) => (p.id === id ? { ...p, selected: !p.selected } : p)),
        );
    };

    const rotatePage = (id: string) => {
        setPages((prev) =>
            prev.map((p) =>
                p.id === id ? { ...p, rotationDeg: rotateDegreesCW(p.rotationDeg) } : p,
            ),
        );
    };

    const removePage = (id: string) => {
        setPages((prev) => {
            const target = prev.find((p) => p.id === id);
            if (target?.thumbnailUrl && target.thumbnailUrl.startsWith("blob:")) {
                URL.revokeObjectURL(target.thumbnailUrl);
            }
            return prev.filter((p) => p.id !== id);
        });
    };

    const movePage = (index: number, delta: -1 | 1) => {
        setPages((prev) => reorderPageItems(prev, index, index + delta));
    };

    const selectAll = (selected: boolean) => {
        setPages((prev) => prev.map((p) => ({ ...p, selected })));
    };

    const selectParity = (odd: boolean) => {
        setPages((prev) =>
            prev.map((p, idx) => ({
                ...p,
                selected: odd ? idx % 2 === 0 : idx % 2 === 1,
            })),
        );
    };

    const applyRangeSelection = () => {
        const indices = new Set(parsePageRangeExpression(rangeInput(), pages().length));
        if (indices.size === 0) {
            setStatusMessage("有効なページ範囲（例: 1-3, 5）を入力してください。");
            return;
        }
        setPages((prev) =>
            prev.map((p, idx) => ({ ...p, selected: indices.has(idx) })),
        );
        setStatusMessage(`${indices.size}ページを選択しました。`);
    };

    const clearAllPages = () => {
        for (const p of pages()) {
            if (p.thumbnailUrl && p.thumbnailUrl.startsWith("blob:")) {
                URL.revokeObjectURL(p.thumbnailUrl);
            }
        }
        revokeConvertedImages(convertedImages());
        sourcesMap.clear();
        setPages([]);
        setConvertedImages([]);
        setLockedSources([]);
        setLockedErrors({});
        setPasswordInputs({});
        setStatusMessage("すべてのページをクリアしました。");
    };

    const handleExportMergedPdf = async () => {
        if (pages().length === 0 || isBusy()) return;
        setIsBusy(true);
        setStatusMessage("結合PDFを生成中...");
        try {
            const bytes = await buildPdfFromPageItems(sourcesMap, pages());
            const blob = new Blob([new Uint8Array(bytes)], { type: "application/pdf" });
            triggerBlobDownload(blob, `merged-${Date.now()}.pdf`);
            setStatusMessage(`全${pages().length}ページのPDFをダウンロードしました。`);
        } catch (err) {
            const msg = err instanceof Error ? err.message : "生成に失敗しました。";
            setStatusMessage(`PDF生成エラー: ${msg}`);
        } finally {
            setIsBusy(false);
        }
    };

    const handleExportSelectedPdf = async () => {
        const targets = targetPagesForAction();
        if (targets.length === 0 || isBusy()) return;
        setIsBusy(true);
        setStatusMessage("抽出PDFを生成中...");
        try {
            const bytes = await buildPdfFromPageItems(sourcesMap, targets);
            const blob = new Blob([new Uint8Array(bytes)], { type: "application/pdf" });
            triggerBlobDownload(blob, `extracted-${Date.now()}.pdf`);
            setStatusMessage(`${targets.length}ページを抽出したPDFをダウンロードしました。`);
        } catch (err) {
            const msg = err instanceof Error ? err.message : "抽出に失敗しました。";
            setStatusMessage(`PDF抽出エラー: ${msg}`);
        } finally {
            setIsBusy(false);
        }
    };

    const handleSplitSinglePages = async () => {
        const targets = targetPagesForAction();
        if (targets.length === 0 || isBusy()) return;
        setIsBusy(true);
        setStatusMessage("1ページずつPDF分割中...");
        try {
            const files = await splitPdfToSinglePageFiles(sourcesMap, targets);
            files.forEach((f, idx) => {
                window.setTimeout(() => {
                    const blob = new Blob([new Uint8Array(f.bytes)], {
                        type: "application/pdf",
                    });
                    triggerBlobDownload(blob, f.fileName);
                }, idx * 120);
            });
            setStatusMessage(`${files.length}個の分割PDFをダウンロード開始しました。`);
        } catch (err) {
            const msg = err instanceof Error ? err.message : "分割に失敗しました。";
            setStatusMessage(`PDF分割エラー: ${msg}`);
        } finally {
            setIsBusy(false);
        }
    };

    const handleConvertToImages = async () => {
        const targets = targetPagesForAction();
        if (targets.length === 0 || isBusy()) return;
        setIsBusy(true);
        setStatusMessage("PDFページを画像へ変換中...");
        try {
            const images = await convertPdfPagesToImages(
                sourcesMap,
                targets,
                imageFormat(),
                imageScale(),
            );
            revokeConvertedImages(convertedImages());
            setConvertedImages(images);
            setStatusMessage(
                `${images.length}枚の画像を生成しました。各カードの「ダウンロード」から何度でも保存できます。`,
            );
        } catch (err) {
            const msg = err instanceof Error ? err.message : "変換に失敗しました。";
            setStatusMessage(`画像変換エラー: ${msg}`);
        } finally {
            setIsBusy(false);
        }
    };

    const handleDownloadSingleImage = (item: ConvertedPdfImage) => {
        triggerBlobDownload(item.blob, item.fileName);
        setStatusMessage(`${item.fileName} をダウンロードしました。`);
    };

    const handleDownloadAllImages = () => {
        const list = convertedImages();
        if (list.length === 0) return;
        list.forEach((item, idx) => {
            window.setTimeout(() => {
                triggerBlobDownload(item.blob, item.fileName);
            }, idx * 120);
        });
        setStatusMessage(`${list.length}枚の画像を順次ダウンロードしています。`);
    };

    return (
        <div ref={containerRef} class="ba-container ba-stack-6">
            <header class="ba-card ba-stack-2">
                <div class="ba-flex ba-items-center ba-gap-3">
                    <div class="ba-icon-box ba-icon-box--primary">
                        <ToolIcon name="file-text" class="ba-icon-md" />
                    </div>
                    <div>
                        <h1 class="ba-title-xl">{pageTitle()}</h1>
                        <p class="ba-text-muted ba-text-sm">
                            <BudouX text={description()} />
                        </p>
                    </div>
                </div>
            </header>

            {/* PDFアップロードエリア */}
            <section
                class="ba-card ba-stack-3"
                onDragOver={(e) => e.preventDefault()}
                onDrop={handleDropFiles}
            >
                <div class="ba-flex ba-flex-wrap ba-items-center ba-justify-between ba-gap-3">
                    <div>
                        <h2 class="ba-title-md">1. PDFファイルを追加（複数可・完全ローカル処理）</h2>
                        <p class="ba-text-xs ba-text-muted">
                            ファイルは外部サーバーへ送信されず、ブラウザ内のみで安全に結合・分割・画像変換されます。
                        </p>
                    </div>
                    <Show when={pages().length > 0}>
                        <button
                            type="button"
                            class="ba-btn ba-btn--sm ba-btn--outline"
                            onClick={clearAllPages}
                        >
                            すべてクリア
                        </button>
                    </Show>
                </div>

                <div class="ba-flex ba-flex-wrap ba-items-center ba-gap-3">
                    <input
                        ref={fileInputRef}
                        id="pdf-studio-file-input"
                        type="file"
                        accept="application/pdf,.pdf"
                        multiple
                        class="ba-input ba-input--sm"
                        style={{ flex: "1 1 260px" }}
                        onChange={(e) => void handlePdfFiles(e.currentTarget.files)}
                        aria-label="PDFファイルを選択"
                    />
                    <span class="ba-badge ba-badge--neutral">
                        読込済み: {pages().length} ページ
                    </span>
                </div>

                <Show when={statusMessage()}>
                    <p class="ba-text-sm ba-font-semibold" role="status">
                        {statusMessage()}
                    </p>
                </Show>

                <Show when={lockedSources().length > 0}>
                    <div
                        class="ba-stack-2"
                        style={{
                            padding: "0.75rem",
                            "border-radius": "8px",
                            border: "1px solid var(--ba-border)",
                            background: "var(--ba-surface-2)",
                        }}
                    >
                        <p class="ba-text-sm ba-font-semibold" style={{ margin: 0 }}>
                            パスワード保護されたPDFのロック解除（画像変換対応）
                        </p>
                        <For each={lockedSources()}>
                            {(locked) => (
                                <div class="ba-flex ba-flex-wrap ba-items-center ba-gap-2">
                                    <span class="ba-text-xs ba-font-semibold">{locked.name}</span>
                                    <input
                                        type="password"
                                        class="ba-input ba-input--sm"
                                        style={{ "min-width": "180px", flex: "1 1 180px" }}
                                        placeholder="PDFのパスワードを入力"
                                        aria-label={`${locked.name} のPDFパスワード`}
                                        value={passwordInputs()[locked.sourceId] ?? ""}
                                        onInput={(e) => {
                                            const val = e.currentTarget.value;
                                            setPasswordInputs((prev) => ({
                                                ...prev,
                                                [locked.sourceId]: val,
                                            }));
                                        }}
                                        onKeyDown={(e) => {
                                            if (e.key === "Enter") {
                                                e.preventDefault();
                                                void unlockLockedSource(locked.sourceId);
                                            }
                                        }}
                                    />
                                    <button
                                        type="button"
                                        class="ba-btn ba-btn--sm ba-btn--primary"
                                        disabled={isBusy()}
                                        onClick={() => void unlockLockedSource(locked.sourceId)}
                                    >
                                        ロック解除して読み込む
                                    </button>
                                    <Show when={lockedErrors()[locked.sourceId]}>
                                        <span class="ba-text-xs" role="alert" style={{ color: "#dc2626" }}>
                                            {lockedErrors()[locked.sourceId]}
                                        </span>
                                    </Show>
                                </div>
                            )}
                        </For>
                    </div>
                </Show>
            </section>

            {/* ページ一覧・並べ替え・選択 */}
            <Show when={pages().length > 0}>
                <section class="ba-card ba-stack-4">
                    <div class="ba-flex ba-flex-wrap ba-items-center ba-justify-between ba-gap-2">
                        <h2 class="ba-title-md">
                            2. ページの並べ替え・回転・選択（{selectedPages().length} / {pages().length} 選択中）
                        </h2>
                        <div class="ba-flex ba-flex-wrap ba-gap-2">
                            <button
                                type="button"
                                class="ba-btn ba-btn--xs ba-btn--outline"
                                onClick={() => selectAll(true)}
                            >
                                全選択
                            </button>
                            <button
                                type="button"
                                class="ba-btn ba-btn--xs ba-btn--outline"
                                onClick={() => selectAll(false)}
                            >
                                選択解除
                            </button>
                            <button
                                type="button"
                                class="ba-btn ba-btn--xs ba-btn--outline"
                                onClick={() => selectParity(true)}
                            >
                                奇数ページ
                            </button>
                            <button
                                type="button"
                                class="ba-btn ba-btn--xs ba-btn--outline"
                                onClick={() => selectParity(false)}
                            >
                                偶数ページ
                            </button>
                        </div>
                    </div>

                    <div class="ba-flex ba-flex-wrap ba-items-center ba-gap-2">
                        <input
                            type="text"
                            class="ba-input ba-input--sm"
                            style={{ "max-width": "220px" }}
                            placeholder="例: 1-3, 5, 7-9"
                            value={rangeInput()}
                            onInput={(e) => setRangeInput(e.currentTarget.value)}
                            aria-label="ページ範囲指定"
                        />
                        <button
                            type="button"
                            class="ba-btn ba-btn--sm ba-btn--secondary"
                            onClick={applyRangeSelection}
                        >
                            範囲を選択
                        </button>
                    </div>

                    <div class="ba-grid ba-grid--cols-2 ba-grid--sm-3 ba-grid--lg-4 ba-gap-3">
                        <For each={pages()}>
                            {(page, index) => (
                                <article
                                    draggable="true"
                                    onDragStart={() => setDraggedIndex(index())}
                                    onDragOver={(e) => e.preventDefault()}
                                    onDrop={() => {
                                        const from = draggedIndex();
                                        if (from !== null) {
                                            setPages((prev) =>
                                                reorderPageItems(prev, from, index()),
                                            );
                                            setDraggedIndex(null);
                                        }
                                    }}
                                    class="ba-panel ba-stack-2"
                                    style={{
                                        border: page.selected
                                            ? "2px solid var(--ba-primary)"
                                            : "1px solid var(--ba-border)",
                                    }}
                                >
                                    <div class="ba-flex ba-items-center ba-justify-between">
                                        <label class="ba-flex ba-items-center ba-gap-1">
                                            <input
                                                type="checkbox"
                                                class="ba-checkbox"
                                                checked={page.selected}
                                                onChange={() => togglePageSelect(page.id)}
                                                aria-label={`ページ ${index() + 1} を選択`}
                                            />
                                            <span class="ba-text-xs ba-font-bold">
                                                P.{index() + 1}
                                            </span>
                                        </label>
                                        <button
                                            type="button"
                                            class="ba-btn ba-btn--xs ba-btn--ghost"
                                            onClick={() => removePage(page.id)}
                                            aria-label={`ページ ${index() + 1} を削除`}
                                        >
                                            ×
                                        </button>
                                    </div>

                                    <div
                                        style={{
                                            height: "140px",
                                            display: "flex",
                                            "align-items": "center",
                                            "justify-content": "center",
                                            "background-color": "var(--ba-surface-2)",
                                            "border-radius": "0.5rem",
                                            overflow: "hidden",
                                        }}
                                    >
                                        <Show
                                            when={page.thumbnailUrl}
                                            fallback={
                                                <span class="ba-text-xs ba-text-muted">
                                                    {page.sourceName} ({page.sourcePageIndex + 1})
                                                </span>
                                            }
                                        >
                                            <img
                                                src={page.thumbnailUrl!}
                                                alt={`${page.sourceName} ページ ${page.sourcePageIndex + 1}`}
                                                style={{
                                                    "max-width": "100%",
                                                    "max-height": "100%",
                                                    "object-fit": "contain",
                                                    transform: `rotate(${page.rotationDeg}deg)`,
                                                    transition: "transform 0.15s ease",
                                                }}
                                            />
                                        </Show>
                                    </div>

                                    <p class="ba-text-xs ba-text-muted ba-truncate">
                                        {page.sourceName} (元P.{page.sourcePageIndex + 1})
                                    </p>

                                    <div class="ba-flex ba-items-center ba-justify-between ba-gap-1">
                                        <button
                                            type="button"
                                            class="ba-btn ba-btn--xs ba-btn--outline"
                                            disabled={index() === 0}
                                            onClick={() => movePage(index(), -1)}
                                            aria-label={`ページ ${index() + 1} を前へ移動`}
                                        >
                                            ◀
                                        </button>
                                        <button
                                            type="button"
                                            class="ba-btn ba-btn--xs ba-btn--outline"
                                            onClick={() => rotatePage(page.id)}
                                            aria-label={`ページ ${index() + 1} を90度回転`}
                                        >
                                            回転 {page.rotationDeg}°
                                        </button>
                                        <button
                                            type="button"
                                            class="ba-btn ba-btn--xs ba-btn--outline"
                                            disabled={index() === pages().length - 1}
                                            onClick={() => movePage(index(), 1)}
                                            aria-label={`ページ ${index() + 1} を次へ移動`}
                                        >
                                            ▶
                                        </button>
                                    </div>
                                </article>
                            )}
                        </For>
                    </div>
                </section>

                {/* 操作アクション */}
                <div class="ba-grid ba-grid--cols-1 ba-grid--lg-2 ba-gap-6">
                    <section class="ba-card ba-stack-3">
                        <h2 class="ba-title-md">3. PDFとして出力（結合・分割・抽出）</h2>
                        <div class="ba-stack-2">
                            <button
                                type="button"
                                class="ba-btn ba-btn--primary ba-btn--block"
                                disabled={isBusy()}
                                onClick={() => void handleExportMergedPdf()}
                            >
                                <ToolIcon name="download" class="ba-icon-sm" />
                                全ページを結合してPDF保存
                            </button>
                            <button
                                type="button"
                                class="ba-btn ba-btn--secondary ba-btn--block"
                                disabled={isBusy()}
                                onClick={() => void handleExportSelectedPdf()}
                            >
                                選択ページを1つのPDFに抽出保存
                            </button>
                            <button
                                type="button"
                                class="ba-btn ba-btn--outline ba-btn--block"
                                disabled={isBusy()}
                                onClick={() => void handleSplitSinglePages()}
                            >
                                選択ページを1ページずつ分割保存
                            </button>
                        </div>
                    </section>

                    <section class="ba-card ba-stack-3">
                        <h2 class="ba-title-md">4. PDFを画像に変換（PNG / JPEG / WebP）</h2>
                        <div class="ba-grid ba-grid--cols-2 ba-gap-3">
                            <label class="ba-field">
                                <span class="ba-label">画像形式</span>
                                <select
                                    class="ba-select ba-select--sm"
                                    value={imageFormat()}
                                    onChange={(e) =>
                                        setImageFormat(e.currentTarget.value as PdfImageFormat)
                                    }
                                    aria-label="出力画像形式"
                                >
                                    <option value="image/png">PNG</option>
                                    <option value="image/jpeg">JPEG</option>
                                    <option value="image/webp">WebP</option>
                                </select>
                            </label>
                            <label class="ba-field">
                                <span class="ba-label">解像度倍率</span>
                                <select
                                    class="ba-select ba-select--sm"
                                    value={String(imageScale())}
                                    onChange={(e) =>
                                        setImageScale(Number.parseFloat(e.currentTarget.value))
                                    }
                                    aria-label="解像度倍率"
                                >
                                    <option value="1">1.0x (標準)</option>
                                    <option value="1.5">1.5x (高画質)</option>
                                    <option value="2">2.0x (超高精細)</option>
                                </select>
                            </label>
                        </div>
                        <button
                            type="button"
                            class="ba-btn ba-btn--primary ba-btn--block"
                            disabled={isBusy()}
                            onClick={() => void handleConvertToImages()}
                        >
                            選択ページを画像に変換する
                        </button>
                    </section>
                </div>
            </Show>

            {/* 変換済み画像プレビュー＆繰り返しダウンロード */}
            <Show when={convertedImages().length > 0}>
                <section class="ba-card ba-stack-4">
                    <div class="ba-flex ba-flex-wrap ba-items-center ba-justify-between ba-gap-2">
                        <h2 class="ba-title-md">
                            変換済み画像（{convertedImages().length}枚・何度でもダウンロード可能）
                        </h2>
                        <button
                            type="button"
                            class="ba-btn ba-btn--sm ba-btn--success"
                            onClick={handleDownloadAllImages}
                        >
                            <ToolIcon name="download" class="ba-icon-sm" />
                            すべての画像をダウンロード
                        </button>
                    </div>

                    <div class="ba-grid ba-grid--cols-1 ba-grid--sm-2 ba-grid--lg-3 ba-gap-4">
                        <For each={convertedImages()}>
                            {(imgItem) => (
                                <article class="ba-panel ba-stack-2">
                                    <div class="ba-flex ba-items-center ba-justify-between">
                                        <span class="ba-text-sm ba-font-bold">
                                            {imgItem.fileName}
                                        </span>
                                        <span class="ba-text-xs ba-text-muted">
                                            {imgItem.width}×{imgItem.height}
                                        </span>
                                    </div>
                                    <img
                                        src={imgItem.previewUrl}
                                        alt={imgItem.fileName}
                                        style={{
                                            width: "100%",
                                            "max-height": "220px",
                                            "object-fit": "contain",
                                            "border-radius": "0.5rem",
                                            "background-color": "var(--ba-surface-2)",
                                        }}
                                    />
                                    <button
                                        type="button"
                                        class="ba-btn ba-btn--sm ba-btn--primary ba-btn--block"
                                        onClick={() => handleDownloadSingleImage(imgItem)}
                                    >
                                        <ToolIcon name="download" class="ba-icon-sm" />
                                        ダウンロード
                                    </button>
                                </article>
                            )}
                        </For>
                    </div>
                </section>
            </Show>

            <AdSense />
        </div>
    );
}
