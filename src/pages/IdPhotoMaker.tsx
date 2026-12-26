import { createSignal, createMemo, createEffect, onSettled, Show, For } from "solid-js";
import { SimpleToolLayout, SnsShareIconBar } from "../components/SimpleToolLayout";
import ToolIcon from "../components/ToolIcon";
import { animatePop } from "../utils/animations";
import { usePageI18n } from "../i18n/index";
import { buildSnsShareLinks, downloadBlobAsFile } from "../utils/snsShare";
import { attachImagePasteListener } from "../utils/pasteImage";
import { loadToolPref, saveToolPref } from "../utils/toolPrefs";
import { resolveIdPhotoPresetFromSearch } from "../utils/toolPresets";
import { trackEvent } from "../utils/analytics";
import {
    ID_PHOTO_PRESETS,
    ID_PHOTO_BG_COLORS,
    renderIdPhotoCanvas,
    renderLPrintSheetCanvas,
    type IdPhotoPreset,
} from "../utils/idPhotoMaker";

function loadImageFromFile(file: File): Promise<HTMLImageElement | null> {
    return new Promise((resolve) => {
        const url = URL.createObjectURL(file);
        const img = new Image();
        img.onload = () => {
            URL.revokeObjectURL(url);
            resolve(img);
        };
        img.onerror = () => {
            URL.revokeObjectURL(url);
            resolve(null);
        };
        img.src = url;
    });
}

export default function IdPhotoMaker() {
    const { title, description } = usePageI18n("/id-photo-maker", {
        defaultTitle: "証明写真・履歴書用写真メーカー",
        defaultDescription:
            "スマホやPCの写真から履歴書(30×40mm)・マイナンバー/パスポート(35×45mm)・免許証サイズを自動作成し、コンビニL判プリント用の4枚/6枚レイアウト画像もサーバー送信なしで出力できる無料ツールです。",
    });

    let containerRef: HTMLDivElement | undefined;
    let fileInputRef: HTMLInputElement | undefined;

    const savedPref = loadToolPref("id_photo_maker", {
        presetId: "resume",
        bgColorId: "none",
        printCopies: 4 as 4 | 6,
    });

    const urlPresetId =
        typeof window !== "undefined"
            ? resolveIdPhotoPresetFromSearch(window.location.search)
            : null;
    const [sourceImg, setSourceImg] = createSignal<HTMLImageElement | null>(null);
    const [presetId, setPresetId] = createSignal<string>(urlPresetId ?? savedPref.presetId);
    const [bgColorId, setBgColorId] = createSignal<string>(savedPref.bgColorId);
    const [zoom, setZoom] = createSignal<number>(1);
    const [offsetX, setOffsetX] = createSignal<number>(0);
    const [offsetY, setOffsetY] = createSignal<number>(0);
    const [brightness, setBrightness] = createSignal<number>(100);
    const [contrast, setContrast] = createSignal<number>(100);
    const [printCopies, setPrintCopies] = createSignal<4 | 6>(savedPref.printCopies);
    const [previewMode, setPreviewMode] = createSignal<"single" | "sheet">("single");
    const [showGuide, setShowGuide] = createSignal<boolean>(true);
    const [previewDataUrl, setPreviewDataUrl] = createSignal<string>("");
    const [copiedPresetUrl, setCopiedPresetUrl] = createSignal<boolean>(false);
    let presetCopyTimer: ReturnType<typeof setTimeout> | undefined;
    const [statusMessage, setStatusMessage] = createSignal<string>(
        "顔写真を選択すると、指定サイズ・L判プリント用レイアウトをリアルタイムで生成します。",
    );

    const activePreset = createMemo<IdPhotoPreset>(
        () => ID_PHOTO_PRESETS.find((p) => p.id === presetId()) ?? ID_PHOTO_PRESETS[0],
    );
    const activeBgColor = createMemo(
        () => ID_PHOTO_BG_COLORS.find((b) => b.id === bgColorId())?.color ?? null,
    );

    const shareLinks = createMemo(() =>
        buildSnsShareLinks(`${title()} | BlossomsArchive Tools`, "/id-photo-maker/"),
    );

    onSettled(() => {
        const detachPaste = attachImagePasteListener((files) => {
            if (files[0]) void handleFileSelected(files[0]);
        });
        return () => {
            detachPaste();
            if (presetCopyTimer) clearTimeout(presetCopyTimer);
        };
    });

    const copyPresetUrl = async () => {
        const url = `https://tools.blossomsarchive.com/id-photo-maker/?preset=${presetId()}`;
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

    const renderPreview = (params: {
        img: HTMLImageElement | null;
        preset: IdPhotoPreset;
        bg: string | null;
        z: number;
        ox: number;
        oy: number;
        br: number;
        ct: number;
        copies: 4 | 6;
        mode: "single" | "sheet";
    }) => {
        if (!params.img) return;
        const single = renderIdPhotoCanvas(
            params.img,
            params.img.naturalWidth || params.img.width,
            params.img.naturalHeight || params.img.height,
            params.preset,
            {
                zoom: params.z,
                offsetX: params.ox,
                offsetY: params.oy,
                brightness: params.br,
                contrast: params.ct,
                bgColor: params.bg,
            },
        );
        const target =
            params.mode === "sheet"
                ? renderLPrintSheetCanvas(single, params.preset, params.copies)
                : single;
        setPreviewDataUrl(target.toDataURL("image/jpeg", 0.95));
    };

    createEffect(
        () => ({
            img: sourceImg(),
            preset: activePreset(),
            bg: activeBgColor(),
            z: zoom(),
            ox: offsetX(),
            oy: offsetY(),
            br: brightness(),
            ct: contrast(),
            copies: printCopies(),
            mode: previewMode(),
        }),
        (deps) => {
            saveToolPref("id_photo_maker", {
                presetId: deps.preset.id,
                bgColorId: bgColorId(),
                printCopies: deps.copies,
            });
            renderPreview(deps);
        },
    );

    const handleFileSelected = async (file: File | undefined) => {
        if (!file) return;
        const img = await loadImageFromFile(file);
        if (!img) {
            setStatusMessage("画像の読み込みに失敗しました。");
            return;
        }
        setSourceImg(img);
        setStatusMessage(
            `${activePreset().label} で生成しました。単体データ・L判シートの両方を保存できます。`,
        );
    };

    const exportCanvasBlob = (
        type: "single" | "sheet",
        format: "image/jpeg" | "image/png",
        e: MouseEvent,
    ) => {
        const img = sourceImg();
        if (!img) return;
        animatePop(e.currentTarget as HTMLElement);
        const preset = activePreset();
        const single = renderIdPhotoCanvas(
            img,
            img.naturalWidth || img.width,
            img.naturalHeight || img.height,
            preset,
            {
                zoom: zoom(),
                offsetX: offsetX(),
                offsetY: offsetY(),
                brightness: brightness(),
                contrast: contrast(),
                bgColor: activeBgColor(),
            },
        );
        const target =
            type === "sheet"
                ? renderLPrintSheetCanvas(single, preset, printCopies())
                : single;
        const ext = format === "image/png" ? "png" : "jpg";
        const fileName =
            type === "sheet"
                ? `id-photo-L-print-${printCopies()}up.${ext}`
                : `id-photo-${preset.id}.${ext}`;
        target.toBlob(
            (blob) => {
                if (blob) {
                    downloadBlobAsFile(blob, fileName);
                    trackEvent("tool_download", {
                        tool: "/id-photo-maker",
                        format: ext,
                        variant: type,
                    });
                    setStatusMessage(`${fileName} を保存しました。`);
                }
            },
            format,
            0.95,
        );
    };

    return (
        <SimpleToolLayout
            mobileOrder="controls-first"
            containerRef={(el) => {
                containerRef = el;
            }}
            title={title()}
            description={description()}
            toolPath="/id-photo-maker"
            nextActions={[
                { label: "提出用に100KB以下へ圧縮する", href: "/image-compressor/" },
                { label: "余白を追加する", href: "/image-padding/" },
            ]}
            preview={
                <div class="ba-card">
                    <div class="ba-card-body ba-stack-4">
                        <div
                            onDragOver={(e) => e.preventDefault()}
                            onDrop={(e) => {
                                e.preventDefault();
                                void handleFileSelected(e.dataTransfer?.files?.[0]);
                            }}
                            style={{
                                border: "2px dashed var(--ba-border-strong)",
                                "border-radius": "var(--ba-radius-md)",
                                padding: "1.1rem",
                                "text-align": "center",
                                "background-color": "var(--ba-surface-2)",
                            }}
                        >
                            <input
                                ref={fileInputRef}
                                type="file"
                                accept="image/*"
                                aria-label="証明写真にする画像を選択"
                                onChange={(e) =>
                                    void handleFileSelected(e.currentTarget.files?.[0])
                                }
                                style={{ display: "none" }}
                            />
                            <button
                                type="button"
                                class="ba-btn ba-btn--primary"
                                onClick={() => fileInputRef?.click()}
                            >
                                <ToolIcon name="camera" class="ba-icon-sm" />
                                顔写真を選択
                            </button>
                            <p
                                class="ba-text-xs"
                                style={{ "margin-top": "0.5rem", color: "var(--ba-text-muted)" }}
                            >
                                サーバー送信なし・ブラウザ完結で安全に作成
                            </p>
                        </div>

                        <Show when={sourceImg() && previewDataUrl()}>
                            <div class="ba-stack-3">
                                <div style={{ display: "flex", gap: "0.4rem", "justify-content": "center" }}>
                                    <button
                                        type="button"
                                        class={`ba-btn ba-btn--xs ${previewMode() === "single" ? "ba-btn--primary" : "ba-btn--outline"}`}
                                        onClick={() => setPreviewMode("single")}
                                    >
                                        単体プレビュー ({activePreset().widthMm}×{activePreset().heightMm}mm)
                                    </button>
                                    <button
                                        type="button"
                                        class={`ba-btn ba-btn--xs ${previewMode() === "sheet" ? "ba-btn--primary" : "ba-btn--outline"}`}
                                        onClick={() => setPreviewMode("sheet")}
                                    >
                                        L判プリント ({printCopies()}枚配置)
                                    </button>
                                    <Show when={previewMode() === "single"}>
                                        <button
                                            type="button"
                                            class={`ba-btn ba-btn--xs ${showGuide() ? "ba-btn--primary" : "ba-btn--outline"}`}
                                            onClick={() => setShowGuide((v) => !v)}
                                        >
                                            ガイド線: {showGuide() ? "ON" : "OFF"}
                                        </button>
                                    </Show>
                                </div>

                                <div
                                    style={{
                                        position: "relative",
                                        display: "flex",
                                        "justify-content": "center",
                                        "align-items": "center",
                                        "background-color": "var(--ba-surface-2)",
                                        border: "1px solid var(--ba-border)",
                                        "border-radius": "var(--ba-radius-sm)",
                                        padding: "0.75rem",
                                    }}
                                >
                                    <div style={{ position: "relative", display: "inline-block" }}>
                                        <img
                                            src={previewDataUrl()}
                                            alt="証明写真プレビュー"
                                            style={{
                                                "max-width": "100%",
                                                "max-height": "280px",
                                                "object-fit": "contain",
                                                display: "block",
                                            }}
                                        />
                                        <Show when={previewMode() === "single" && showGuide()}>
                                            <svg
                                                viewBox="0 0 100 133"
                                                aria-hidden="true"
                                                style={{
                                                    position: "absolute",
                                                    inset: 0,
                                                    width: "100%",
                                                    height: "100%",
                                                    "pointer-events": "none",
                                                }}
                                            >
                                                <line x1="0" y1="14" x2="100" y2="14" stroke="#ef4444" stroke-width="0.8" stroke-dasharray="3 2" />
                                                <line x1="50" y1="0" x2="50" y2="133" stroke="#3b82f6" stroke-width="0.6" stroke-dasharray="3 3" opacity="0.65" />
                                                <ellipse cx="50" cy="52" rx="22" ry="29" fill="none" stroke="#2563eb" stroke-width="0.9" stroke-dasharray="3 2" opacity="0.8" />
                                                <line x1="0" y1="88" x2="100" y2="88" stroke="#ef4444" stroke-width="0.8" stroke-dasharray="3 2" />
                                            </svg>
                                        </Show>
                                    </div>
                                </div>

                                <div style={{ display: "flex", "flex-wrap": "wrap", gap: "0.5rem" }}>
                                    <button
                                        type="button"
                                        class="ba-btn ba-btn--primary"
                                        style={{ flex: "1 1 150px" }}
                                        onClick={(e) => exportCanvasBlob("single", "image/jpeg", e)}
                                    >
                                        <ToolIcon name="download" class="ba-icon-sm" />
                                        単体JPEGを保存
                                    </button>
                                    <button
                                        type="button"
                                        class="ba-btn ba-btn--outline"
                                        style={{ flex: "1 1 150px" }}
                                        onClick={(e) => exportCanvasBlob("sheet", "image/jpeg", e)}
                                    >
                                        L判({printCopies()}枚)を保存
                                    </button>
                                </div>
                            </div>
                        </Show>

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
                        toolname: "create_id_photo",
                        tooldescription: "証明写真サイズへの切り抜きとコンビニL判プリント用レイアウトを作成",
                    } as Record<string, string>)}
                    onSubmit={(e) => e.preventDefault()}
                    class="ba-card"
                >
                    <div class="ba-card-body ba-stack-4">
                        <div class="ba-stack-2">
                            <div class="ba-flex ba-items-center ba-justify-between" style={{ gap: "0.5rem" }}>
                                <h2 class="ba-text-sm ba-font-semibold" style={{ margin: 0 }}>
                                    1. 用途・サイズを選択（300dpi準拠）
                                </h2>
                                <button
                                    type="button"
                                    class="ba-btn ba-btn--ghost ba-btn--xs"
                                    onClick={() => void copyPresetUrl()}
                                    aria-label="この証明写真サイズのURLをコピー"
                                >
                                    {copiedPresetUrl() ? "コピー済" : "URLコピー"}
                                </button>
                            </div>
                            <div style={{ display: "flex", "flex-wrap": "wrap", gap: "0.4rem" }}>
                                <For each={ID_PHOTO_PRESETS}>
                                    {(preset) => (
                                        <button
                                            type="button"
                                            class={`ba-btn ba-btn--sm ${presetId() === preset.id ? "ba-btn--primary" : "ba-btn--outline"}`}
                                            onClick={() => setPresetId(preset.id)}
                                        >
                                            {preset.label}
                                        </button>
                                    )}
                                </For>
                            </div>
                        </div>

                        <div class="ba-stack-2">
                            <h2 class="ba-text-sm ba-font-semibold">
                                2. コンビニL判プリント配置枚数
                            </h2>
                            <div style={{ display: "flex", gap: "0.4rem" }}>
                                <button
                                    type="button"
                                    class={`ba-btn ba-btn--sm ${printCopies() === 4 ? "ba-btn--primary" : "ba-btn--outline"}`}
                                    onClick={() => setPrintCopies(4)}
                                >
                                    4枚配置 (2×2)
                                </button>
                                <button
                                    type="button"
                                    class={`ba-btn ba-btn--sm ${printCopies() === 6 ? "ba-btn--primary" : "ba-btn--outline"}`}
                                    onClick={() => setPrintCopies(6)}
                                >
                                    6枚配置 (3×2)
                                </button>
                            </div>
                        </div>

                        <div class="ba-stack-2">
                            <h2 class="ba-text-sm ba-font-semibold">
                                3. 余白背景カラー（透過PNG向け）
                            </h2>
                            <div style={{ display: "flex", "flex-wrap": "wrap", gap: "0.4rem" }}>
                                <For each={ID_PHOTO_BG_COLORS}>
                                    {(bg) => (
                                        <button
                                            type="button"
                                            class={`ba-btn ba-btn--xs ${bgColorId() === bg.id ? "ba-btn--primary" : "ba-btn--outline"}`}
                                            onClick={() => setBgColorId(bg.id)}
                                        >
                                            {bg.label}
                                        </button>
                                    )}
                                </For>
                            </div>
                        </div>

                        <details class="ba-details" open>
                            <summary class="ba-text-sm ba-font-semibold">
                                位置・拡大・明るさ微調整
                            </summary>
                            <div class="ba-stack-3" style={{ "margin-top": "0.75rem" }}>
                                <div>
                                    <label for="id-photo-zoom" class="ba-text-xs">
                                        拡大率: {Math.round(zoom() * 100)}%
                                    </label>
                                    <input
                                        id="id-photo-zoom"
                                        type="range"
                                        min={0.5}
                                        max={2.5}
                                        step={0.05}
                                        value={zoom()}
                                        onInput={(e) => {
                                            const v = Number(e.currentTarget.value);
                                            if (Number.isFinite(v)) {
                                                setZoom(Math.max(0.5, Math.min(2.5, v)));
                                            }
                                        }}
                                        style={{ width: "100%" }}
                                    />
                                </div>
                                <div>
                                    <label for="id-photo-y" class="ba-text-xs">
                                        上下位置: {offsetY()}%
                                    </label>
                                    <input
                                        id="id-photo-y"
                                        type="range"
                                        min={-50}
                                        max={50}
                                        step={1}
                                        value={offsetY()}
                                        onInput={(e) => {
                                            const v = Number(e.currentTarget.value);
                                            if (Number.isFinite(v)) {
                                                setOffsetY(Math.max(-50, Math.min(50, v)));
                                            }
                                        }}
                                        style={{ width: "100%" }}
                                    />
                                </div>
                                <div>
                                    <label for="id-photo-x" class="ba-text-xs">
                                        左右位置: {offsetX()}%
                                    </label>
                                    <input
                                        id="id-photo-x"
                                        type="range"
                                        min={-50}
                                        max={50}
                                        step={1}
                                        value={offsetX()}
                                        onInput={(e) => {
                                            const v = Number(e.currentTarget.value);
                                            if (Number.isFinite(v)) {
                                                setOffsetX(Math.max(-50, Math.min(50, v)));
                                            }
                                        }}
                                        style={{ width: "100%" }}
                                    />
                                </div>
                                <div>
                                    <label for="id-photo-brightness" class="ba-text-xs">
                                        明るさ: {brightness()}%
                                    </label>
                                    <input
                                        id="id-photo-brightness"
                                        type="range"
                                        min={70}
                                        max={140}
                                        step={1}
                                        value={brightness()}
                                        onInput={(e) => {
                                            const v = Number(e.currentTarget.value);
                                            if (Number.isFinite(v)) {
                                                setBrightness(Math.max(70, Math.min(140, v)));
                                            }
                                        }}
                                        style={{ width: "100%" }}
                                    />
                                </div>
                                <div>
                                    <label for="id-photo-contrast" class="ba-text-xs">
                                        コントラスト: {contrast()}%
                                    </label>
                                    <input
                                        id="id-photo-contrast"
                                        type="range"
                                        min={70}
                                        max={140}
                                        step={1}
                                        value={contrast()}
                                        onInput={(e) => {
                                            const v = Number(e.currentTarget.value);
                                            if (Number.isFinite(v)) {
                                                setContrast(Math.max(70, Math.min(140, v)));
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
