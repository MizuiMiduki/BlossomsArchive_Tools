import { createMemo, createSignal, For, onSettled, Show } from "solid-js";
import { SimpleToolLayout, SnsShareIconBar } from "../components/SimpleToolLayout";
import { usePageI18n } from "../i18n/index";
import { trackEvent } from "../utils/analytics";
import { playPageEntrance } from "../utils/animations";
import {
    buildBatchOutputFilename,
    buildUpdatedJpegDataUrl,
    computeBatchItemFields,
    dataUrlToUint8Array,
    EMPTY_EXIF_FIELDS,
    extractFieldsFromExif,
    type ExifEditFields,
} from "../utils/exifEditor";
import { buildStoreZip } from "../utils/imageCompressor";
import { createSafeObjectUrl } from "../utils/snsCardCanvas";
import { buildSnsShareLinks } from "../utils/snsShare";

interface BatchExifItem {
    id: string;
    fileName: string;
    sourceJpegUrl: string;
    originalFields: ExifEditFields;
}

function readFileAsDataUrl(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ""));
        reader.onerror = () => reject(new Error("ファイルの読み込みに失敗しました"));
        reader.readAsDataURL(file);
    });
}

async function ensureJpegDataUrl(dataUrl: string, mimeType: string): Promise<{ jpegUrl: string; converted: boolean }> {
    if (mimeType === "image/jpeg" || dataUrl.startsWith("data:image/jpeg")) {
        return { jpegUrl: dataUrl, converted: false };
    }
    const img = new Image();
    await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error("画像のデコードに失敗しました"));
        img.src = dataUrl;
    });
    const canvas = document.createElement("canvas");
    canvas.width = img.naturalWidth || 1;
    canvas.height = img.naturalHeight || 1;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas の初期化に失敗しました");
    ctx.drawImage(img, 0, 0);
    return { jpegUrl: canvas.toDataURL("image/jpeg", 0.95), converted: true };
}

export default function ExifEditor() {
    let containerRef: HTMLDivElement | undefined;
    let fileInputRef: HTMLInputElement | undefined;
    const { title, description } = usePageI18n("/exif-editor", {
        defaultTitle: "Exifエディター",
        defaultDescription:
            "写真のExif情報（焦点距離・35mm換算・F値・シャッター速度・ISO・カメラ/レンズ名）をテレコン×1.4 / ×2.0ワンタップや任意数値で書き換えてJPEG保存できる無料ツールです。",
    });

    const [items, setItems] = createSignal<BatchExifItem[]>([]);
    const [activeIndex, setActiveIndex] = createSignal(0);
    const [manualBaseFields, setManualBaseFields] = createSignal<ExifEditFields>({ ...EMPTY_EXIF_FIELDS });
    const [dirtyOverrides, setDirtyOverrides] = createSignal<Partial<ExifEditFields>>({});
    const [teleconverterMode, setTeleconverterMode] = createSignal<"none" | "1.4" | "2.0" | "1.5" | "custom">("none");
    const [customMultiplier, setCustomMultiplier] = createSignal("1.4");
    const [scaleAperture, setScaleAperture] = createSignal(true);
    const [stripGps, setStripGps] = createSignal(false);
    const [statusMsg, setStatusMsg] = createSignal("");
    const [errorMsg, setErrorMsg] = createSignal("");
    const [copied, setCopied] = createSignal(false);
    const [isSaving, setIsSaving] = createSignal(false);

    const activeItem = createMemo(() => items()[activeIndex()] ?? null);

    const activeMultiplier = createMemo(() => {
        const mode = teleconverterMode();
        if (mode === "none") return 1;
        if (mode === "1.4") return 1.4;
        if (mode === "2.0") return 2.0;
        if (mode === "1.5") return 1.5;
        const parsed = Number(customMultiplier());
        return Number.isFinite(parsed) && parsed > 0 ? Math.min(20, Math.max(0.1, parsed)) : 1;
    });

    const fields = createMemo(() => {
        const base = activeItem()?.originalFields ?? manualBaseFields();
        return computeBatchItemFields(base, dirtyOverrides(), activeMultiplier(), scaleAperture());
    });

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
        return () => window.removeEventListener("paste", handlePaste);
    });

    const summaryText = createMemo(() => {
        const f = fields();
        const parts: string[] = [];
        if (f.focalLength !== null) parts.push(`${f.focalLength}mm`);
        if (f.focalLength35mm !== null) parts.push(`(35mm換算 ${f.focalLength35mm}mm)`);
        if (f.fNumber !== null) parts.push(`F${f.fNumber}`);
        if (f.exposureTimeInput) parts.push(`${f.exposureTimeInput}s`);
        if (f.iso !== null) parts.push(`ISO ${f.iso}`);
        if (f.lensModel) parts.push(f.lensModel);
        return parts.length > 0 ? parts.join(" / ") : "Exif情報未設定";
    });

    const shareLinks = createMemo(() => {
        return buildSnsShareLinks(`${title()} | BlossomsArchive Tools`, "/exif-editor/");
    });

    const handleFilesSelected = async (fileList: FileList | File[] | null | undefined) => {
        if (!fileList || fileList.length === 0) return;
        const files = Array.from(fileList).filter(
            (f) => f.type.startsWith("image/") || /\.(jpe?g|png|webp)$/i.test(f.name),
        );
        if (files.length === 0) {
            setErrorMsg("JPEG / PNG / WebP 画像ファイルを選択してください。");
            return;
        }
        setErrorMsg("");
        setStatusMsg("");
        try {
            const { default: piexif } = await import("piexifjs");
            const loaded: BatchExifItem[] = [];
            let convertedCount = 0;

            for (let i = 0; i < files.length; i++) {
                const file = files[i];
                const rawUrl = await readFileAsDataUrl(file);
                const { jpegUrl, converted } = await ensureJpegDataUrl(rawUrl, file.type);
                if (converted) convertedCount += 1;

                let extracted: ExifEditFields = { ...EMPTY_EXIF_FIELDS };
                try {
                    const exifObj = piexif.load(jpegUrl);
                    extracted = extractFieldsFromExif(exifObj, piexif);
                } catch {
                    // EXIF が無い JPEG の場合は空欄から開始
                }
                loaded.push({
                    id: `${file.name}-${file.size}-${i}-${Date.now()}`,
                    fileName: file.name,
                    sourceJpegUrl: jpegUrl,
                    originalFields: extracted,
                });
            }

            setItems(loaded);
            setActiveIndex(0);
            setDirtyOverrides({});
            setTeleconverterMode("none");

            if (loaded.length === 1) {
                setStatusMsg(
                    convertedCount > 0
                        ? `${loaded[0].fileName} を読み込みました（保存時はJPEGとして書き出します）。`
                        : `${loaded[0].fileName} のExif情報を読み込みました。`,
                );
            } else {
                setStatusMsg(
                    convertedCount > 0
                        ? `${loaded.length}枚の画像を読み込みました（一部は保存時にJPEG変換してZIP出力します）。`
                        : `${loaded.length}枚の画像を読み込みました。テレコン倍率や変更を一括適用できます。`,
                );
            }
        } catch (err) {
            setErrorMsg(err instanceof Error ? err.message : "画像の読み込みに失敗しました。");
        }
    };

    const selectTeleconverter = (
        mode: "none" | "1.4" | "2.0" | "1.5" | "custom",
        label: string,
    ) => {
        if (mode === "custom") {
            const mult = Number(customMultiplier());
            if (!Number.isFinite(mult) || mult <= 0) {
                setErrorMsg("倍率は 0 より大きい数値を指定してください。");
                return;
            }
        }
        setErrorMsg("");
        setTeleconverterMode(mode);
        setStatusMsg(mode === "none" ? "テレコンなし（元の倍率 ×1.0）を選択しました。" : `${label}を選択しました。`);
    };

    const handleReset = () => {
        setErrorMsg("");
        setTeleconverterMode("none");
        setDirtyOverrides({});
        setManualBaseFields({ ...EMPTY_EXIF_FIELDS });
        setStatusMsg(items().length > 0 ? "読み込み時のExif値に戻しました。" : "入力値をリセットしました。");
    };

    const handleSaveSingleJpeg = async () => {
        const item = activeItem();
        if (!item) {
            setErrorMsg("先に画像を読み込んでください。");
            return;
        }
        setIsSaving(true);
        setErrorMsg("");
        try {
            const { default: piexif } = await import("piexifjs");
            const updatedUrl = buildUpdatedJpegDataUrl(item.sourceJpegUrl, fields(), piexif, {
                stripGps: stripGps(),
            });
            const base = (item.fileName || "photo").replace(/\.[^.]+$/, "");
            const outName = `${base}_exif_edited.jpg`;

            const a = document.createElement("a");
            a.href = updatedUrl;
            a.download = outName;
            document.body.appendChild(a);
            a.click();
            a.remove();

            trackEvent("tool_download", { tool: "exif-editor", format: "jpeg", count: 1 });
            setStatusMsg(`${outName} を保存しました（画質劣化なしでExifのみ書換）。`);
        } catch (err) {
            setErrorMsg(err instanceof Error ? err.message : "Exifの保存に失敗しました。");
        } finally {
            setIsSaving(false);
        }
    };

    const handleSaveBatchZip = async () => {
        const list = items();
        if (list.length === 0) {
            setErrorMsg("先に画像を読み込んでください。");
            return;
        }
        setIsSaving(true);
        setErrorMsg("");
        try {
            const { default: piexif } = await import("piexifjs");
            const usedNames = new Set<string>();
            const entries: Array<{ name: string; data: Uint8Array }> = [];
            const mult = activeMultiplier();
            const overrides = dirtyOverrides();
            const applyAperture = scaleAperture();
            const removeGps = stripGps();

            for (const item of list) {
                const itemFields = computeBatchItemFields(
                    item.originalFields,
                    overrides,
                    mult,
                    applyAperture,
                );
                const updatedUrl = buildUpdatedJpegDataUrl(item.sourceJpegUrl, itemFields, piexif, {
                    stripGps: removeGps,
                });
                entries.push({
                    name: buildBatchOutputFilename(item.fileName, usedNames),
                    data: dataUrlToUint8Array(updatedUrl),
                });
            }

            const zipBlob = buildStoreZip(entries);
            const zipUrl = createSafeObjectUrl(zipBlob);
            const a = document.createElement("a");
            a.href = zipUrl;
            a.download = "exif_edited_batch.zip";
            document.body.appendChild(a);
            a.click();
            a.remove();
            window.setTimeout(() => URL.revokeObjectURL(zipUrl), 1000);

            trackEvent("tool_download", { tool: "exif-editor", format: "zip", count: list.length });
            setStatusMsg(`${list.length}枚のExifを一括書き換えして exif_edited_batch.zip を保存しました。`);
        } catch (err) {
            setErrorMsg(err instanceof Error ? err.message : "一括ZIP保存に失敗しました。");
        } finally {
            setIsSaving(false);
        }
    };

    const setFieldOverride = <K extends keyof ExifEditFields>(key: K, value: ExifEditFields[K]) => {
        setManualBaseFields((prev) => ({ ...prev, [key]: value }));
        setDirtyOverrides((prev) => ({ ...prev, [key]: value }));
    };

    const removeBatchItem = (idx: number) => {
        setItems((prev) => {
            const next = prev.filter((_, i) => i !== idx);
            if (activeIndex() >= next.length) {
                setActiveIndex(Math.max(0, next.length - 1));
            }
            return next;
        });
    };

    const handleCopySummary = async () => {
        try {
            await navigator.clipboard.writeText(summaryText());
            setCopied(true);
            trackEvent("tool_copy", { tool: "exif-editor" });
            window.setTimeout(() => setCopied(false), 2000);
        } catch {
            // ignore clipboard errors
        }
    };

    const updateNumField = (
        key: "focalLength" | "focalLength35mm" | "fNumber" | "iso",
        raw: string,
        isInt = false,
    ) => {
        if (key !== "iso" && teleconverterMode() !== "none") {
            const current = fields();
            setManualBaseFields({ ...current });
            setDirtyOverrides((prev) => ({
                ...prev,
                focalLength: current.focalLength,
                focalLength35mm: current.focalLength35mm,
                fNumber: current.fNumber,
            }));
            setTeleconverterMode("none");
        }
        const trimmed = raw.trim();
        if (!trimmed) {
            setFieldOverride(key, null);
            return;
        }
        const val = Number(trimmed);
        if (!Number.isFinite(val) || val < 0) return;
        setFieldOverride(key, isInt ? Math.round(val) : val);
    };

    const previewPane = (
        <div class="ba-card ba-stack-4">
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
                    accept="image/jpeg,image/png,image/webp"
                    aria-label="Exifを編集する画像を選択（複数枚可）"
                    style={{ display: "none" }}
                    onChange={(e) => void handleFilesSelected(e.currentTarget.files)}
                />
                <Show
                    when={activeItem()}
                    fallback={
                        <div class="ba-stack-2">
                            <p class="ba-text-sm ba-font-semibold" style={{ margin: 0 }}>
                                JPEG / PNG / WebP 画像をドロップまたは選択（複数枚一括対応）
                            </p>
                            <p class="ba-text-xs ba-text-muted" style={{ margin: 0 }}>
                                複数枚選択時は各写真の元Exifにテレコン倍率を一括適用してZIP保存できます。
                            </p>
                        </div>
                    }
                >
                    {(item) => (
                        <img
                            src={item().sourceJpegUrl}
                            alt={`${item().fileName} のプレビュー`}
                            style={{
                                "max-height": "220px",
                                "max-width": "100%",
                                "object-fit": "contain",
                                margin: "0 auto",
                                "border-radius": "var(--ba-radius-sm)",
                            }}
                        />
                    )}
                </Show>
                <div class="ba-flex ba-flex-wrap ba-justify-center ba-gap-2">
                    <button
                        type="button"
                        class="ba-btn ba-btn--secondary ba-btn--sm"
                        onClick={() => fileInputRef?.click()}
                    >
                        {items().length > 0 ? "別の画像を選ぶ（複数可）" : "画像ファイルを選択（複数可）"}
                    </button>
                    <Show when={items().length > 0}>
                        <button
                            type="button"
                            class="ba-btn ba-btn--ghost ba-btn--sm"
                            onClick={() => {
                                setItems([]);
                                setActiveIndex(0);
                                setDirtyOverrides({});
                                setStatusMsg("");
                            }}
                        >
                            クリア
                        </button>
                    </Show>
                </div>
            </div>

            <Show when={items().length > 1}>
                <div class="ba-stack-2">
                    <div class="ba-text-xs ba-font-bold" style={{ color: "var(--ba-text-muted)" }}>
                        一括対象ファイル ({items().length}枚) — クリックでプレビュー切替
                    </div>
                    <div
                        role="list"
                        aria-label="読み込み済み画像一覧"
                        class="ba-stack-1"
                        style={{ "max-height": "170px", overflow: "auto" }}
                    >
                        <For each={items()}>
                            {(item, idx) => {
                                const computed = () =>
                                    computeBatchItemFields(
                                        item.originalFields,
                                        dirtyOverrides(),
                                        activeMultiplier(),
                                        scaleAperture(),
                                    );
                                return (
                                    <div
                                        role="listitem"
                                        class="ba-flex ba-items-center ba-justify-between ba-gap-2"
                                        style={{
                                            padding: "0.4rem 0.6rem",
                                            "border-radius": "var(--ba-radius-sm)",
                                            border:
                                                activeIndex() === idx()
                                                    ? "1px solid var(--ba-primary)"
                                                    : "1px solid var(--ba-border)",
                                            background:
                                                activeIndex() === idx()
                                                    ? "var(--ba-surface-muted)"
                                                    : "transparent",
                                        }}
                                    >
                                        <button
                                            type="button"
                                            class="ba-text-xs ba-text-left ba-flex-1"
                                            style={{
                                                background: "none",
                                                border: "none",
                                                padding: 0,
                                                cursor: "pointer",
                                                color: "var(--ba-text)",
                                            }}
                                            onClick={() => setActiveIndex(idx())}
                                        >
                                            <span class="ba-font-semibold">{item.fileName}</span>
                                            <span class="ba-text-muted" style={{ "margin-left": "0.5rem" }}>
                                                {computed().focalLength !== null ? `${computed().focalLength}mm` : "-"}
                                                {computed().fNumber !== null ? ` F${computed().fNumber}` : ""}
                                            </span>
                                        </button>
                                        <button
                                            type="button"
                                            class="ba-btn ba-btn--ghost ba-btn--xs"
                                            aria-label={`${item.fileName} を一覧から削除`}
                                            onClick={() => removeBatchItem(idx())}
                                        >
                                            削除
                                        </button>
                                    </div>
                                );
                            }}
                        </For>
                    </div>
                </div>
            </Show>

            <div class="ba-surface-muted ba-stack-2" style={{ padding: "0.75rem", "border-radius": "var(--ba-radius-sm)" }}>
                <div class="ba-text-xs ba-font-bold" style={{ color: "var(--ba-text-muted)" }}>
                    {items().length > 1 && activeItem()
                        ? `選択中のExifプレビュー（${activeItem()!.fileName}）`
                        : "現在のExifプレビュー"}
                </div>
                <div class="ba-text-sm ba-font-bold" data-testid="exif-summary">
                    {summaryText()}
                </div>
            </div>

            <div class="ba-flex ba-flex-wrap ba-gap-2">
                <Show
                    when={items().length > 1}
                    fallback={
                        <button
                            type="button"
                            class="ba-btn ba-btn--primary ba-flex-1"
                            disabled={!activeItem() || isSaving()}
                            onClick={() => void handleSaveSingleJpeg()}
                        >
                            {isSaving() ? "保存中..." : "変更したExifで保存 (JPEG)"}
                        </button>
                    }
                >
                    <button
                        type="button"
                        class="ba-btn ba-btn--primary ba-flex-1"
                        disabled={isSaving()}
                        onClick={() => void handleSaveBatchZip()}
                    >
                        {isSaving() ? "ZIP作成中..." : `一括でZIP保存 (${items().length}枚)`}
                    </button>
                    <button
                        type="button"
                        class="ba-btn ba-btn--outline ba-btn--sm"
                        disabled={!activeItem() || isSaving()}
                        onClick={() => void handleSaveSingleJpeg()}
                    >
                        選択中のみ保存
                    </button>
                </Show>
                <button
                    type="button"
                    class="ba-btn ba-btn--outline ba-btn--sm"
                    onClick={() => void handleCopySummary()}
                >
                    {copied() ? "コピーしました" : "Exifコピー"}
                </button>
            </div>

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
    );

    const controlsPane = (
        <div class="ba-card ba-stack-4">
            <div class="ba-stack-2">
                <div class="ba-text-xs ba-font-bold" style={{ color: "var(--ba-text-muted)" }}>
                    テレコン・倍率選択（重複掛けなし・1つだけ選択）
                </div>
                <div class="ba-flex ba-flex-wrap ba-gap-2" role="group" aria-label="テレコン倍率選択">
                    <button
                        type="button"
                        class={`ba-btn ba-btn--sm ${teleconverterMode() === "none" ? "ba-btn--primary" : "ba-btn--secondary"}`}
                        aria-pressed={teleconverterMode() === "none" ? "true" : "false"}
                        onClick={() => selectTeleconverter("none", "テレコンなし")}
                    >
                        なし (×1.0)
                    </button>
                    <button
                        type="button"
                        class={`ba-btn ba-btn--sm ${teleconverterMode() === "1.4" ? "ba-btn--primary" : "ba-btn--secondary"}`}
                        aria-pressed={teleconverterMode() === "1.4" ? "true" : "false"}
                        onClick={() => selectTeleconverter("1.4", "×1.4 テレコン")}
                    >
                        ×1.4 テレコン
                    </button>
                    <button
                        type="button"
                        class={`ba-btn ba-btn--sm ${teleconverterMode() === "2.0" ? "ba-btn--primary" : "ba-btn--secondary"}`}
                        aria-pressed={teleconverterMode() === "2.0" ? "true" : "false"}
                        onClick={() => selectTeleconverter("2.0", "×2.0 テレコン")}
                    >
                        ×2.0 テレコン
                    </button>
                    <button
                        type="button"
                        class={`ba-btn ba-btn--sm ${teleconverterMode() === "1.5" ? "ba-btn--primary" : "ba-btn--secondary"}`}
                        aria-pressed={teleconverterMode() === "1.5" ? "true" : "false"}
                        onClick={() => selectTeleconverter("1.5", "×1.5 APS-C")}
                    >
                        ×1.5 APS-C
                    </button>
                    <button
                        type="button"
                        class="ba-btn ba-btn--ghost ba-btn--sm"
                        onClick={handleReset}
                    >
                        元に戻す
                    </button>
                </div>
                <div class="ba-flex ba-items-center ba-gap-2" style={{ "margin-top": "0.25rem" }}>
                    <label for="exif-custom-mult" class="ba-text-xs ba-shrink-0">
                        任意倍率:
                    </label>
                    <input
                        id="exif-custom-mult"
                        type="number"
                        step="0.05"
                        min="0.1"
                        max="20"
                        class="ba-input ba-input--sm"
                        style={{ width: "6rem" }}
                        value={customMultiplier()}
                        onInput={(e) => setCustomMultiplier(e.currentTarget.value)}
                    />
                    <button
                        type="button"
                        class={`ba-btn ba-btn--sm ${teleconverterMode() === "custom" ? "ba-btn--primary" : "ba-btn--outline"}`}
                        aria-pressed={teleconverterMode() === "custom" ? "true" : "false"}
                        onClick={() => selectTeleconverter("custom", `任意倍率 (×${customMultiplier()})`)}
                    >
                        任意倍率を選択
                    </button>
                </div>
            </div>

            <div class="ba-grid-2 ba-gap-3">
                <div class="ba-stack-1">
                    <label for="exif-focal" class="ba-text-xs ba-font-semibold">
                        焦点距離 (mm)
                    </label>
                    <input
                        id="exif-focal"
                        type="number"
                        step="0.1"
                        min="0"
                        class="ba-input ba-input--sm"
                        placeholder="例: 200"
                        value={fields().focalLength ?? ""}
                        onInput={(e) => updateNumField("focalLength", e.currentTarget.value)}
                    />
                </div>
                <div class="ba-stack-1">
                    <label for="exif-focal35" class="ba-text-xs ba-font-semibold">
                        35mm換算 (mm)
                    </label>
                    <input
                        id="exif-focal35"
                        type="number"
                        step="1"
                        min="0"
                        class="ba-input ba-input--sm"
                        placeholder="例: 280"
                        value={fields().focalLength35mm ?? ""}
                        onInput={(e) => updateNumField("focalLength35mm", e.currentTarget.value, true)}
                    />
                </div>
                <div class="ba-stack-1">
                    <label for="exif-fnumber" class="ba-text-xs ba-font-semibold">
                        F値 (絞り)
                    </label>
                    <input
                        id="exif-fnumber"
                        type="number"
                        step="0.1"
                        min="0"
                        class="ba-input ba-input--sm"
                        placeholder="例: 4.0"
                        value={fields().fNumber ?? ""}
                        onInput={(e) => updateNumField("fNumber", e.currentTarget.value)}
                    />
                </div>
                <div class="ba-stack-1">
                    <label for="exif-shutter" class="ba-text-xs ba-font-semibold">
                        シャッター速度 (秒)
                    </label>
                    <input
                        id="exif-shutter"
                        type="text"
                        class="ba-input ba-input--sm"
                        placeholder="例: 1/250 または 2"
                        value={fields().exposureTimeInput}
                            onInput={(e) => {
                                setFieldOverride("exposureTimeInput", e.currentTarget.value);
                            }}
                    />
                </div>
                <div class="ba-stack-1">
                    <label for="exif-iso" class="ba-text-xs ba-font-semibold">
                        ISO感度
                    </label>
                    <input
                        id="exif-iso"
                        type="number"
                        step="1"
                        min="0"
                        class="ba-input ba-input--sm"
                        placeholder="例: 400"
                        value={fields().iso ?? ""}
                        onInput={(e) => updateNumField("iso", e.currentTarget.value, true)}
                    />
                </div>
            </div>

            <details class="ba-details">
                <summary>詳細設定（カメラ名・レンズ名・倍率連動・GPS削除）</summary>
                <div class="ba-stack-3" style={{ "margin-top": "0.75rem" }}>
                    <label class="ba-flex ba-items-center ba-gap-2 ba-text-xs">
                        <input
                            type="checkbox"
                            checked={scaleAperture()}
                            onChange={(e) => setScaleAperture(e.currentTarget.checked)}
                        />
                        <span>倍率変更時にF値も連動して掛ける（テレコン用）</span>
                    </label>
                    <label class="ba-flex ba-items-center ba-gap-2 ba-text-xs">
                        <input
                            type="checkbox"
                            checked={stripGps()}
                            onChange={(e) => setStripGps(e.currentTarget.checked)}
                        />
                        <span>GPS位置情報を削除して保存する</span>
                    </label>

                    <div class="ba-grid-2 ba-gap-3">
                        <div class="ba-stack-1">
                            <label for="exif-make" class="ba-text-xs ba-font-semibold">
                                カメラメーカー (Make)
                            </label>
                            <input
                                id="exif-make"
                                type="text"
                                class="ba-input ba-input--sm"
                                placeholder="例: SONY"
                                value={fields().make}
                                onInput={(e) => {
                                    setFieldOverride("make", e.currentTarget.value);
                                }}
                            />
                        </div>
                        <div class="ba-stack-1">
                            <label for="exif-model" class="ba-text-xs ba-font-semibold">
                                カメラ機種 (Model)
                            </label>
                            <input
                                id="exif-model"
                                type="text"
                                class="ba-input ba-input--sm"
                                placeholder="例: ILCE-7M4"
                                value={fields().model}
                                onInput={(e) => {
                                    setFieldOverride("model", e.currentTarget.value);
                                }}
                            />
                        </div>
                        <div class="ba-stack-1">
                            <label for="exif-lens-make" class="ba-text-xs ba-font-semibold">
                                レンズメーカー
                            </label>
                            <input
                                id="exif-lens-make"
                                type="text"
                                class="ba-input ba-input--sm"
                                placeholder="例: SIGMA"
                                value={fields().lensMake}
                                onInput={(e) => {
                                    setFieldOverride("lensMake", e.currentTarget.value);
                                }}
                            />
                        </div>
                        <div class="ba-stack-1">
                            <label for="exif-lens-model" class="ba-text-xs ba-font-semibold">
                                レンズ名 (LensModel)
                            </label>
                            <input
                                id="exif-lens-model"
                                type="text"
                                class="ba-input ba-input--sm"
                                placeholder="例: FE 70-200mm F2.8 + 1.4x"
                                value={fields().lensModel}
                                onInput={(e) => {
                                    setFieldOverride("lensModel", e.currentTarget.value);
                                }}
                            />
                        </div>
                        <div class="ba-stack-1">
                            <label for="exif-datetime" class="ba-text-xs ba-font-semibold">
                                撮影日時 (YYYY:MM:DD HH:MM:SS)
                            </label>
                            <input
                                id="exif-datetime"
                                type="text"
                                class="ba-input ba-input--sm"
                                placeholder="例: 2026:12:28 08:30:00"
                                value={fields().dateTimeOriginal}
                                onInput={(e) => {
                                    setFieldOverride("dateTimeOriginal", e.currentTarget.value);
                                }}
                            />
                        </div>
                    </div>
                </div>
            </details>
        </div>
    );

    return (
        <SimpleToolLayout
            containerRef={(el) => {
                containerRef = el;
            }}
            toolPath="/exif-editor"
            title={title()}
            description={description()}
            preview={previewPane}
            controls={controlsPane}
            nextActions={[
                { label: "EXIFフレーム生成", href: "/exif-frame/" },
                { label: "画像圧縮 (KB/MB)", href: "/image-compressor/" },
            ]}
        />
    );
}
