import { createMemo, createSignal, onSettled, Show } from "solid-js";
import { SimpleToolLayout, SnsShareIconBar } from "../components/SimpleToolLayout";
import { usePageI18n } from "../i18n/index";
import { trackEvent } from "../utils/analytics";
import { playPageEntrance } from "../utils/animations";
import {
    applyMultiplierToFields,
    buildUpdatedJpegDataUrl,
    EMPTY_EXIF_FIELDS,
    extractFieldsFromExif,
    type ExifEditFields,
} from "../utils/exifEditor";
import { buildSnsShareLinks } from "../utils/snsShare";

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

    const [fileName, setFileName] = createSignal("");
    const [sourceJpegUrl, setSourceJpegUrl] = createSignal("");
    const [previewUrl, setPreviewUrl] = createSignal("");
    const [originalFields, setOriginalFields] = createSignal<ExifEditFields>({ ...EMPTY_EXIF_FIELDS });
    const [baseFields, setBaseFields] = createSignal<ExifEditFields>({ ...EMPTY_EXIF_FIELDS });
    const [teleconverterMode, setTeleconverterMode] = createSignal<"none" | "1.4" | "2.0" | "1.5" | "custom">("none");
    const [customMultiplier, setCustomMultiplier] = createSignal("1.4");
    const [scaleAperture, setScaleAperture] = createSignal(true);
    const [stripGps, setStripGps] = createSignal(false);
    const [statusMsg, setStatusMsg] = createSignal("");
    const [errorMsg, setErrorMsg] = createSignal("");
    const [copied, setCopied] = createSignal(false);
    const [isSaving, setIsSaving] = createSignal(false);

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
        const base = baseFields();
        const mult = activeMultiplier();
        return mult === 1 ? base : applyMultiplierToFields(base, mult, scaleAperture());
    });

    onSettled(() => {
        if (containerRef) playPageEntrance(containerRef);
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
        const url =
            typeof window !== "undefined"
                ? window.location.href
                : "https://tools.blossomsarchive.com/exif-editor/";
        return buildSnsShareLinks(url, `${title()} | BlossomsArchive Tools`);
    });

    const handleFileSelected = async (file: File | null | undefined) => {
        if (!file) return;
        setErrorMsg("");
        setStatusMsg("");
        try {
            const rawUrl = await readFileAsDataUrl(file);
            const { jpegUrl, converted } = await ensureJpegDataUrl(rawUrl, file.type);
            const { default: piexif } = await import("piexifjs");
            let extracted: ExifEditFields = { ...EMPTY_EXIF_FIELDS };
            try {
                const exifObj = piexif.load(jpegUrl);
                extracted = extractFieldsFromExif(exifObj, piexif);
            } catch {
                // EXIF が無い JPEG の場合は空欄から開始
            }
            setFileName(file.name);
            setSourceJpegUrl(jpegUrl);
            setPreviewUrl(jpegUrl);
            setOriginalFields(extracted);
            setBaseFields({ ...extracted });
            setTeleconverterMode("none");
            setStatusMsg(
                converted
                    ? `${file.name} を読み込みました（保存時はJPEGとして書き出します）。`
                    : `${file.name} のExif情報を読み込みました。`,
            );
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
        setBaseFields({ ...originalFields() });
        setStatusMsg("読み込み時のExif値に戻しました。");
    };

    const handleSaveJpeg = async () => {
        const src = sourceJpegUrl();
        if (!src) {
            setErrorMsg("先に画像を読み込んでください。");
            return;
        }
        setIsSaving(true);
        setErrorMsg("");
        try {
            const { default: piexif } = await import("piexifjs");
            const updatedUrl = buildUpdatedJpegDataUrl(src, fields(), piexif, {
                stripGps: stripGps(),
            });
            const base = (fileName() || "photo").replace(/\.[^.]+$/, "");
            const outName = `${base}_exif_edited.jpg`;

            const a = document.createElement("a");
            a.href = updatedUrl;
            a.download = outName;
            document.body.appendChild(a);
            a.click();
            a.remove();

            trackEvent("tool_download", { tool: "exif-editor", format: "jpeg" });
            setStatusMsg(`${outName} を保存しました（画質劣化なしでExifのみ書換）。`);
        } catch (err) {
            setErrorMsg(err instanceof Error ? err.message : "Exifの保存に失敗しました。");
        } finally {
            setIsSaving(false);
        }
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
            setBaseFields({ ...fields() });
            setTeleconverterMode("none");
        }
        const trimmed = raw.trim();
        if (!trimmed) {
            setBaseFields((prev) => ({ ...prev, [key]: null }));
            return;
        }
        const val = Number(trimmed);
        if (!Number.isFinite(val) || val < 0) return;
        setBaseFields((prev) => ({ ...prev, [key]: isInt ? Math.round(val) : val }));
    };

    const previewPane = (
        <div class="ba-card ba-stack-4">
            <div
                class="ba-dropzone ba-stack-2"
                style={{ "text-align": "center", padding: "1.25rem" }}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                    e.preventDefault();
                    void handleFileSelected(e.dataTransfer?.files?.[0]);
                }}
            >
                <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    aria-label="Exifを編集する画像を選択"
                    style={{ display: "none" }}
                    onChange={(e) => void handleFileSelected(e.currentTarget.files?.[0])}
                />
                <Show
                    when={previewUrl()}
                    fallback={
                        <div class="ba-stack-2">
                            <p class="ba-text-sm ba-font-semibold" style={{ margin: 0 }}>
                                JPEG / PNG / WebP 画像をドロップまたは選択
                            </p>
                            <p class="ba-text-xs ba-text-muted" style={{ margin: 0 }}>
                                JPEG は再圧縮なしの無劣化で Exif のみを書き換えて保存します。
                            </p>
                        </div>
                    }
                >
                    <img
                        src={previewUrl()}
                        alt="選択中の写真プレビュー"
                        style={{
                            "max-height": "220px",
                            "max-width": "100%",
                            "object-fit": "contain",
                            margin: "0 auto",
                            "border-radius": "var(--ba-radius-sm)",
                        }}
                    />
                </Show>
                <div>
                    <button
                        type="button"
                        class="ba-btn ba-btn--secondary ba-btn--sm"
                        onClick={() => fileInputRef?.click()}
                    >
                        {previewUrl() ? "別の画像を選ぶ" : "画像ファイルを選択"}
                    </button>
                </div>
            </div>

            <div class="ba-surface-muted ba-stack-2" style={{ padding: "0.75rem", "border-radius": "var(--ba-radius-sm)" }}>
                <div class="ba-text-xs ba-font-bold" style={{ color: "var(--ba-text-muted)" }}>
                    現在のExifプレビュー
                </div>
                <div class="ba-text-sm ba-font-bold" data-testid="exif-summary">
                    {summaryText()}
                </div>
            </div>

            <div class="ba-flex ba-flex-wrap ba-gap-2">
                <button
                    type="button"
                    class="ba-btn ba-btn--primary ba-flex-1"
                    disabled={!sourceJpegUrl() || isSaving()}
                    onClick={() => void handleSaveJpeg()}
                >
                    {isSaving() ? "保存中..." : "変更したExifで保存 (JPEG)"}
                </button>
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
                                const v = e.currentTarget.value;
                                setBaseFields((prev) => ({ ...prev, exposureTimeInput: v }));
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
                                    const v = e.currentTarget.value;
                                    setBaseFields((prev) => ({ ...prev, make: v }));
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
                                    const v = e.currentTarget.value;
                                    setBaseFields((prev) => ({ ...prev, model: v }));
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
                                    const v = e.currentTarget.value;
                                    setBaseFields((prev) => ({ ...prev, lensMake: v }));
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
                                    const v = e.currentTarget.value;
                                    setBaseFields((prev) => ({ ...prev, lensModel: v }));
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
                                    const v = e.currentTarget.value;
                                    setBaseFields((prev) => ({ ...prev, dateTimeOriginal: v }));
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
