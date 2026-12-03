import { createSignal, createMemo, createEffect, onSettled, For, Show } from "solid-js";
import AdSense from "../components/AdSense";
import BudouX from "../components/BudouX";
import ToolIcon from "../components/ToolIcon";
import { playPageEntrance } from "../utils/animations";
import { usePageI18n } from "../i18n/index";
import {
    type AspectRatioId,
    type ColorPalette,
    ASPECT_RATIO_OPTIONS,
    COLOR_PALETTE_PRESETS,
    clampFinite,
    derivePaletteFromCustom,
    createSafeObjectUrl,
    exportCanvasToPngBlob,
} from "../utils/snsCardCanvas";
import {
    type AnnouncementPurposeId,
    type AnnouncementDesignId,
    type AnnouncementTemplateData,
    ANNOUNCEMENT_PURPOSES,
    ANNOUNCEMENT_DESIGNS,
    getAnnouncementPurposeDefinition,
    cloneAnnouncementTemplateData,
    getDefaultPaletteForAnnouncementPurpose,
    renderAnnouncementCardToCanvas,
} from "../utils/snsAnnouncementMaker";
import {
    type SnsPlatformId,
    importSnsPostOrProfile,
    fetchCorsImageAsElement,
} from "../utils/snsImportApi";
import { buildSnsShareLinks, shareOrCopyPngBlob } from "../utils/snsShare";

export default function SnsAnnouncementMaker() {
    const { title: pageTitle, description } = usePageI18n("/sns-announcement-maker", {
        defaultTitle: "SNS告知画像メーカー",
        defaultDescription:
            "イベントお品書き・配信告知・新作リリース・募集案内などの用途別テンプレートとデザイン・カラーを選び、画像や文字を差し替えてPNG保存できる無料ツールです。",
    });

    let containerRef: HTMLDivElement | undefined;
    let previewCanvasRef: HTMLCanvasElement | undefined;
    let fileInputRef: HTMLInputElement | undefined;
    let itemCounter = 100;

    const initialPurpose: AnnouncementPurposeId = "event-menu";
    const [purpose, setPurpose] = createSignal<AnnouncementPurposeId>(initialPurpose);
    const [design, setDesign] = createSignal<AnnouncementDesignId>("flyer-split");
    const [aspectRatio, setAspectRatio] = createSignal<AspectRatioId>("16:9");
    const [paletteId, setPaletteId] = createSignal<string>(
        getDefaultPaletteForAnnouncementPurpose(initialPurpose).id,
    );
    const [customAccent, setCustomAccent] = createSignal<string>(
        getDefaultPaletteForAnnouncementPurpose(initialPurpose).accent,
    );
    const [customBg, setCustomBg] = createSignal<string>(
        getDefaultPaletteForAnnouncementPurpose(initialPurpose).background,
    );
    const [customText, setCustomText] = createSignal<string>(
        getDefaultPaletteForAnnouncementPurpose(initialPurpose).text,
    );

    const [announcementData, setAnnouncementData] = createSignal<AnnouncementTemplateData>(
        cloneAnnouncementTemplateData(
            getAnnouncementPurposeDefinition(initialPurpose).defaultData,
        ),
    );

    const [coverImage, setCoverImage] = createSignal<HTMLImageElement | null>(null);
    const [coverFileName, setCoverFileName] = createSignal<string>("");
    const [imageZoom, setImageZoom] = createSignal<number>(1);
    const [imageOffsetX, setImageOffsetX] = createSignal<number>(0);
    const [imageOffsetY, setImageOffsetY] = createSignal<number>(0);
    const [showWatermark, setShowWatermark] = createSignal<boolean>(true);
    const [statusMessage, setStatusMessage] = createSignal<string>("");
    const [isExporting, setIsExporting] = createSignal<boolean>(false);
    const [snsPlatform, setSnsPlatform] = createSignal<SnsPlatformId>("auto");
    const [snsImportInput, setSnsImportInput] = createSignal<string>("");
    const [isFetchingSns, setIsFetchingSns] = createSignal<boolean>(false);
    const [snsImportStatus, setSnsImportStatus] = createSignal<string>("");

    let objectUrlToRevoke: string | null = null;
    let statusTimer: number | null = null;
    let previewRafId: number | null = null;

    const showStatus = (msg: string) => {
        if (statusTimer !== null) clearTimeout(statusTimer);
        setStatusMessage(msg);
        statusTimer = window.setTimeout(() => setStatusMessage(""), 3500);
    };

    const activePalette = createMemo<ColorPalette>(() => {
        if (paletteId() === "custom") {
            return derivePaletteFromCustom(customAccent(), customBg(), customText());
        }
        return (
            COLOR_PALETTE_PRESETS.find((p) => p.id === paletteId()) ||
            COLOR_PALETTE_PRESETS[0]
        );
    });

    const handleSelectPurpose = (nextPurpose: AnnouncementPurposeId) => {
        setPurpose(nextPurpose);
        const def = getAnnouncementPurposeDefinition(nextPurpose);
        setAnnouncementData(cloneAnnouncementTemplateData(def.defaultData));
        const defPalette = getDefaultPaletteForAnnouncementPurpose(nextPurpose);
        setPaletteId(defPalette.id);
        setCustomAccent(defPalette.accent);
        setCustomBg(defPalette.background);
        setCustomText(defPalette.text);
    };

    const handleSelectPresetPalette = (preset: ColorPalette) => {
        setPaletteId(preset.id);
        setCustomAccent(preset.accent);
        setCustomBg(preset.background);
        setCustomText(preset.text);
    };

    const handleCustomColorChange = (field: "accent" | "bg" | "text", value: string) => {
        setPaletteId("custom");
        if (field === "accent") setCustomAccent(value);
        if (field === "bg") setCustomBg(value);
        if (field === "text") setCustomText(value);
    };

    const updateField = <K extends keyof AnnouncementTemplateData>(
        key: K,
        value: AnnouncementTemplateData[K],
    ) => {
        setAnnouncementData((prev) => ({ ...prev, [key]: value }));
    };

    const updateItem = (
        id: string,
        field: "name" | "price" | "note",
        value: string,
    ) => {
        setAnnouncementData((prev) => ({
            ...prev,
            items: prev.items.map((item) =>
                item.id === id ? { ...item, [field]: value } : item,
            ),
        }));
    };

    const addItem = () => {
        itemCounter += 1;
        setAnnouncementData((prev) => ({
            ...prev,
            items: [
                ...prev.items,
                {
                    id: `ann-item-${itemCounter}`,
                    name: "新しい項目",
                    price: "¥1,000",
                    note: "補足・仕様",
                },
            ],
        }));
    };

    const removeItem = (id: string) => {
        setAnnouncementData((prev) => ({
            ...prev,
            items: prev.items.filter((item) => item.id !== id),
        }));
    };

    const handleImageUpload = (e: Event) => {
        const input = e.currentTarget as HTMLInputElement;
        const file = input.files?.[0];
        if (!file) return;

        if (objectUrlToRevoke) {
            URL.revokeObjectURL(objectUrlToRevoke);
            objectUrlToRevoke = null;
        }

        const url = createSafeObjectUrl(file);
        objectUrlToRevoke = url;
        const img = new Image();
        img.onload = () => {
            setCoverImage(img);
            setCoverFileName(file.name);
            setImageZoom(1);
            setImageOffsetX(0);
            setImageOffsetY(0);
        };
        img.onerror = () => {
            showStatus("画像の読み込みに失敗しました。別の画像をお試しください。");
        };
        img.src = url;
    };

    const clearCoverImage = () => {
        setCoverImage(null);
        setCoverFileName("");
        if (fileInputRef) fileInputRef.value = "";
        if (objectUrlToRevoke) {
            URL.revokeObjectURL(objectUrlToRevoke);
            objectUrlToRevoke = null;
        }
    };

    const handleImportSns = async () => {
        setIsFetchingSns(true);
        setSnsImportStatus("SNSからデータを取得中...");
        try {
            const imported = await importSnsPostOrProfile(snsImportInput(), snsPlatform());
            setAnnouncementData((prev) => ({
                ...prev,
                title: imported.title || prev.title,
                subtitle: imported.subtitle || prev.subtitle,
                dateTime: imported.dateTime || prev.dateTime,
                location: imported.location || prev.location,
                footer: imported.footer || prev.footer,
            }));

            if (imported.notice) {
                setSnsImportStatus(imported.notice);
                return;
            }

            if (imported.imageUrl) {
                try {
                    const loaded = await fetchCorsImageAsElement(imported.imageUrl);
                    if (objectUrlToRevoke) URL.revokeObjectURL(objectUrlToRevoke);
                    objectUrlToRevoke = loaded.objectUrl;
                    setCoverImage(loaded.img);
                    setCoverFileName(`${imported.platform} (${imported.footer})`);
                    setImageZoom(1);
                    setImageOffsetX(0);
                    setImageOffsetY(0);
                    setSnsImportStatus(`${imported.platform} の本文と画像を取り込みました。`);
                } catch {
                    setSnsImportStatus(
                        `${imported.platform} のテキストを取り込みました（画像はCORS制限のため手動アップロードをご利用ください）。`,
                    );
                }
            } else {
                setSnsImportStatus(`${imported.platform} のデータを取り込みました。`);
            }
        } catch (err) {
            const msg = err instanceof Error ? err.message : "取得に失敗しました。";
            setSnsImportStatus(`取得エラー: ${msg}`);
        } finally {
            setIsFetchingSns(false);
        }
    };

    let isInitialPreview = true;
    let previewDelayTimer: number | null = null;
    createEffect(
        () => ({
            purpose: purpose(),
            design: design(),
            aspectRatio: aspectRatio(),
            palette: activePalette(),
            data: announcementData(),
            coverImage: coverImage(),
            imageZoom: imageZoom(),
            imageOffsetX: imageOffsetX(),
            imageOffsetY: imageOffsetY(),
            showWatermark: showWatermark(),
        }),
        (opts) => {
            if (!previewCanvasRef) return;
            if (previewRafId !== null) cancelAnimationFrame(previewRafId);
            if (previewDelayTimer !== null) clearTimeout(previewDelayTimer);

            const draw = () => {
                previewRafId = requestAnimationFrame(() => {
                    previewRafId = null;
                    if (previewCanvasRef) {
                        renderAnnouncementCardToCanvas(previewCanvasRef, { ...opts, scale: 0.4 });
                    }
                });
            };

            if (isInitialPreview) {
                isInitialPreview = false;
                previewDelayTimer = window.setTimeout(() => {
                    previewDelayTimer = null;
                    draw();
                }, 120);
            } else {
                draw();
            }
        },
    );

    onSettled(() => {
        if (containerRef) playPageEntrance(containerRef, ".ba-card");
        return () => {
            if (previewDelayTimer !== null) clearTimeout(previewDelayTimer);
            if (previewRafId !== null) cancelAnimationFrame(previewRafId);
            if (objectUrlToRevoke) URL.revokeObjectURL(objectUrlToRevoke);
            if (statusTimer !== null) clearTimeout(statusTimer);
        };
    });

    const handleDownloadPng = async () => {
        if (isExporting()) return;
        setIsExporting(true);
        try {
            const exportCanvas = document.createElement("canvas");
            renderAnnouncementCardToCanvas(exportCanvas, {
                purpose: purpose(),
                design: design(),
                aspectRatio: aspectRatio(),
                palette: activePalette(),
                data: announcementData(),
                coverImage: coverImage(),
                imageZoom: imageZoom(),
                imageOffsetX: imageOffsetX(),
                imageOffsetY: imageOffsetY(),
                showWatermark: showWatermark(),
                scale: 1,
            });
            const blob = await exportCanvasToPngBlob(exportCanvas);
            if (!blob) {
                showStatus("PNGの生成に失敗しました。");
                return;
            }
            const url = createSafeObjectUrl(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = `sns-announcement-${purpose()}-${design()}.png`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            window.setTimeout(() => URL.revokeObjectURL(url), 1000);
            showStatus("PNG画像をダウンロードしました。");
        } finally {
            setIsExporting(false);
        }
    };

    const shareTextRaw =
        "BlossomsArchive ToolsでSNS告知・お品書き画像を作成しました！ #BlossomsArchiveTools";
    const shareLinks = buildSnsShareLinks(shareTextRaw, "/sns-announcement-maker");

    const handleShareOrCopyImage = async () => {
        if (isExporting()) return;
        setIsExporting(true);
        try {
            const exportCanvas = document.createElement("canvas");
            renderAnnouncementCardToCanvas(exportCanvas, {
                purpose: purpose(),
                design: design(),
                aspectRatio: aspectRatio(),
                palette: activePalette(),
                data: announcementData(),
                coverImage: coverImage(),
                imageZoom: imageZoom(),
                imageOffsetX: imageOffsetX(),
                imageOffsetY: imageOffsetY(),
                showWatermark: showWatermark(),
                scale: 1,
            });
            const blob = await exportCanvasToPngBlob(exportCanvas);
            if (!blob) {
                showStatus("PNG画像の生成に失敗しました。");
                return;
            }
            const result = await shareOrCopyPngBlob(
                blob,
                `sns-announcement-${purpose()}-${design()}.png`,
                "SNS告知画像",
                shareTextRaw,
            );
            if (result === "shared") {
                showStatus("画像を共有しました。");
            } else if (result === "copied") {
                showStatus("PNG画像をクリップボードにコピーしました。各SNSの投稿欄に貼り付けできます。");
            } else {
                showStatus("お使いのブラウザは直接共有/コピーに非対応です。PNGをダウンロードしてご投稿ください。");
            }
        } catch {
            showStatus("共有またはコピーがキャンセルされました。");
        } finally {
            setIsExporting(false);
        }
    };

    return (
        <div ref={containerRef} class="ba-container ba-stack-6">
            <header class="ba-card ba-stack-2">
                <div class="ba-flex ba-items-center ba-gap-3">
                    <div class="ba-icon-box ba-icon-box--primary">
                        <ToolIcon name="frame" class="ba-icon-md" />
                    </div>
                    <div>
                        <h1 class="ba-title-xl">{pageTitle()}</h1>
                        <p class="ba-text-muted ba-text-sm">
                            <BudouX text={description()} />
                        </p>
                    </div>
                </div>
            </header>

            <div class="ba-grid ba-grid--cols-1 ba-grid--lg-12 ba-gap-6">
                {/* 左側：設定・編集パネル */}
                <div class="ba-lg-col-span-6 ba-stack-5">
                    {/* SNS連携（Misskey / Mastodon / Bluesky / Threads） */}
                    <section class="ba-card ba-stack-3">
                        <div class="ba-flex ba-items-center ba-justify-between">
                            <h2 class="ba-title-md">SNSからデータを取り込む（任意）</h2>
                            <span class="ba-badge ba-badge--neutral">SNS連携</span>
                        </div>
                        <p class="ba-text-xs ba-text-muted">
                            Misskey・Mastodon・Bluesky・Threads の投稿URLやアカウントを入力すると、本文・日時・画像等を自動反映できます（ThreadsはIDのみ自動入力）。
                        </p>
                        <div class="ba-flex ba-flex-wrap ba-gap-2">
                            <select
                                class="ba-select ba-select--sm"
                                style={{ "max-width": "135px" }}
                                value={snsPlatform()}
                                onChange={(e) =>
                                    setSnsPlatform(e.currentTarget.value as SnsPlatformId)
                                }
                                aria-label="連携SNSを選択"
                            >
                                <option value="auto">自動判定</option>
                                <option value="misskey">Misskey</option>
                                <option value="mastodon">Mastodon</option>
                                <option value="bluesky">Bluesky</option>
                                <option value="threads">Threads</option>
                            </select>
                            <input
                                type="text"
                                class="ba-input ba-input--sm"
                                style={{ flex: "1 1 200px" }}
                                placeholder="例: MisskeyノートURL / Mastodon投稿URL / Bluesky投稿URL"
                                value={snsImportInput()}
                                onInput={(e) => setSnsImportInput(e.currentTarget.value)}
                                aria-label="SNS投稿URLまたはアカウント"
                            />
                            <button
                                type="button"
                                class="ba-btn ba-btn--sm ba-btn--secondary"
                                onClick={handleImportSns}
                                disabled={isFetchingSns()}
                            >
                                {isFetchingSns() ? "取得中..." : "SNSから取得"}
                            </button>
                        </div>
                        <Show when={snsImportStatus()}>
                            <p class="ba-text-xs ba-font-semibold" role="status">
                                {snsImportStatus()}
                            </p>
                        </Show>
                    </section>

                    {/* 1. 用途別テンプレート */}
                    <section class="ba-card ba-stack-3">
                        <h2 class="ba-title-md">1. 用途別テンプレートを選ぶ</h2>
                        <div class="ba-grid ba-grid--cols-1 ba-grid--sm-2 ba-gap-2">
                            <For each={ANNOUNCEMENT_PURPOSES}>
                                {(item) => (
                                    <button
                                        type="button"
                                        class={`ba-btn ba-btn--block ba-justify-start ba-text-left ${
                                            purpose() === item.id
                                                ? "ba-btn--primary"
                                                : "ba-btn--outline"
                                        }`}
                                        onClick={() => handleSelectPurpose(item.id)}
                                        aria-pressed={purpose() === item.id ? "true" : "false"}
                                    >
                                        <span class="ba-font-semibold">{item.name}</span>
                                    </button>
                                )}
                            </For>
                        </div>
                        <p class="ba-text-xs ba-text-muted">
                            {getAnnouncementPurposeDefinition(purpose()).description}
                        </p>
                    </section>

                    {/* 2. デザインパターン & サイズ */}
                    <section class="ba-card ba-stack-4">
                        <h2 class="ba-title-md">2. デザインパターン・サイズを選ぶ</h2>
                        <div class="ba-stack-2">
                            <span class="ba-label">デザインレイアウト</span>
                            <div class="ba-grid ba-grid--cols-1 ba-grid--sm-3 ba-gap-2">
                                <For each={ANNOUNCEMENT_DESIGNS}>
                                    {(d) => (
                                        <button
                                            type="button"
                                            class={`ba-btn ba-btn--sm ba-btn--block ${
                                                design() === d.id
                                                    ? "ba-btn--primary"
                                                    : "ba-btn--outline"
                                            }`}
                                            onClick={() => setDesign(d.id)}
                                            aria-pressed={design() === d.id ? "true" : "false"}
                                        >
                                            {d.name}
                                        </button>
                                    )}
                                </For>
                            </div>
                        </div>

                        <div class="ba-stack-2">
                            <span class="ba-label">画像サイズ（アスペクト比）</span>
                            <div class="ba-grid ba-grid--cols-1 ba-grid--sm-3 ba-gap-2">
                                <For each={ASPECT_RATIO_OPTIONS}>
                                    {(opt) => (
                                        <button
                                            type="button"
                                            class={`ba-btn ba-btn--sm ba-btn--block ${
                                                aspectRatio() === opt.id
                                                    ? "ba-btn--secondary"
                                                    : "ba-btn--outline"
                                            }`}
                                            onClick={() => setAspectRatio(opt.id)}
                                            aria-pressed={aspectRatio() === opt.id ? "true" : "false"}
                                        >
                                            {opt.label}
                                        </button>
                                    )}
                                </For>
                            </div>
                        </div>
                    </section>

                    {/* 3. カラーカスタマイズ */}
                    <section class="ba-card ba-stack-4">
                        <h2 class="ba-title-md">3. カラーを変える</h2>
                        <div class="ba-stack-2">
                            <span class="ba-label">テーマカラープリセット</span>
                            <div class="ba-flex ba-flex-wrap ba-gap-2">
                                <For each={COLOR_PALETTE_PRESETS}>
                                    {(preset) => (
                                        <button
                                            type="button"
                                            class={`ba-btn ba-btn--sm ${
                                                paletteId() === preset.id
                                                    ? "ba-btn--primary"
                                                    : "ba-btn--outline"
                                            }`}
                                            onClick={() => handleSelectPresetPalette(preset)}
                                            aria-pressed={paletteId() === preset.id ? "true" : "false"}
                                        >
                                            <span
                                                style={{
                                                    display: "inline-block",
                                                    width: "12px",
                                                    height: "12px",
                                                    "border-radius": "9999px",
                                                    "background-color": preset.accent,
                                                    border: "1px solid rgba(0,0,0,0.2)",
                                                }}
                                                aria-hidden="true"
                                            />
                                            {preset.name}
                                        </button>
                                    )}
                                </For>
                            </div>
                        </div>

                        <div class="ba-grid ba-grid--cols-3 ba-gap-3">
                            <label class="ba-field">
                                <span class="ba-label">アクセント色</span>
                                <input
                                    type="color"
                                    class="ba-input"
                                    style={{ height: "2.5rem", padding: "0.2rem" }}
                                    value={customAccent()}
                                    onInput={(e) =>
                                        handleCustomColorChange("accent", e.currentTarget.value)
                                    }
                                    aria-label="アクセント色"
                                />
                            </label>
                            <label class="ba-field">
                                <span class="ba-label">背景色</span>
                                <input
                                    type="color"
                                    class="ba-input"
                                    style={{ height: "2.5rem", padding: "0.2rem" }}
                                    value={customBg()}
                                    onInput={(e) =>
                                        handleCustomColorChange("bg", e.currentTarget.value)
                                    }
                                    aria-label="背景色"
                                />
                            </label>
                            <label class="ba-field">
                                <span class="ba-label">文字色</span>
                                <input
                                    type="color"
                                    class="ba-input"
                                    style={{ height: "2.5rem", padding: "0.2rem" }}
                                    value={customText()}
                                    onInput={(e) =>
                                        handleCustomColorChange("text", e.currentTarget.value)
                                    }
                                    aria-label="文字色"
                                />
                            </label>
                        </div>
                    </section>

                    {/* 4. キービジュアル・告知内容の編集 */}
                    <section class="ba-card ba-stack-4">
                        <h2 class="ba-title-md">4. 画像・告知内容を差し替える</h2>

                        <div class="ba-stack-2">
                            <label class="ba-label" for="announcement-cover-input">
                                メインビジュアル / サンプル画像
                            </label>
                            <div class="ba-flex ba-flex-wrap ba-items-center ba-gap-2">
                                <input
                                    id="announcement-cover-input"
                                    ref={fileInputRef}
                                    type="file"
                                    accept="image/*"
                                    class="ba-input ba-input--sm"
                                    onChange={handleImageUpload}
                                />
                                <Show when={coverImage()}>
                                    <button
                                        type="button"
                                        class="ba-btn ba-btn--sm ba-btn--outline"
                                        onClick={clearCoverImage}
                                    >
                                        画像をクリア
                                    </button>
                                </Show>
                            </div>
                            <Show when={coverFileName()}>
                                <p class="ba-text-xs ba-text-muted">選択中: {coverFileName()}</p>
                            </Show>
                        </div>

                        <Show when={coverImage()}>
                            <div class="ba-grid ba-grid--cols-1 ba-grid--sm-3 ba-gap-3">
                                <label class="ba-field">
                                    <span class="ba-label">拡大率 ({imageZoom().toFixed(2)}x)</span>
                                    <input
                                        type="range"
                                        min="0.8"
                                        max="2.5"
                                        step="0.05"
                                        class="ba-range"
                                        value={imageZoom()}
                                        onInput={(e) =>
                                            setImageZoom(
                                                clampFinite(
                                                    Number.parseFloat(e.currentTarget.value),
                                                    0.8,
                                                    2.5,
                                                    1,
                                                ),
                                            )
                                        }
                                        aria-label="拡大率"
                                    />
                                </label>
                                <label class="ba-field">
                                    <span class="ba-label">横位置 ({imageOffsetX()}%)</span>
                                    <input
                                        type="range"
                                        min="-40"
                                        max="40"
                                        step="1"
                                        class="ba-range"
                                        value={imageOffsetX()}
                                        onInput={(e) =>
                                            setImageOffsetX(
                                                clampFinite(
                                                    Number.parseFloat(e.currentTarget.value),
                                                    -40,
                                                    40,
                                                    0,
                                                ),
                                            )
                                        }
                                        aria-label="横位置"
                                    />
                                </label>
                                <label class="ba-field">
                                    <span class="ba-label">縦位置 ({imageOffsetY()}%)</span>
                                    <input
                                        type="range"
                                        min="-40"
                                        max="40"
                                        step="1"
                                        class="ba-range"
                                        value={imageOffsetY()}
                                        onInput={(e) =>
                                            setImageOffsetY(
                                                clampFinite(
                                                    Number.parseFloat(e.currentTarget.value),
                                                    -40,
                                                    40,
                                                    0,
                                                ),
                                            )
                                        }
                                        aria-label="縦位置"
                                    />
                                </label>
                            </div>
                        </Show>

                        <div class="ba-grid ba-grid--cols-1 ba-grid--sm-2 ba-gap-3">
                            <label class="ba-field">
                                <span class="ba-label">バッジ（例: お品書き / NEW）</span>
                                <input
                                    type="text"
                                    class="ba-input ba-input--sm"
                                    value={announcementData().badge}
                                    onInput={(e) => updateField("badge", e.currentTarget.value)}
                                    aria-label="バッジ"
                                />
                            </label>
                            <label class="ba-field">
                                <span class="ba-label">日時・期間</span>
                                <input
                                    type="text"
                                    class="ba-input ba-input--sm"
                                    value={announcementData().dateTime}
                                    onInput={(e) => updateField("dateTime", e.currentTarget.value)}
                                    aria-label="日時・期間"
                                />
                            </label>
                        </div>

                        <label class="ba-field">
                            <span class="ba-label">メインタイトル</span>
                            <input
                                type="text"
                                class="ba-input ba-input--sm"
                                value={announcementData().title}
                                onInput={(e) => updateField("title", e.currentTarget.value)}
                                aria-label="メインタイトル"
                            />
                        </label>

                        <label class="ba-field">
                            <span class="ba-label">サブタイトル・説明</span>
                            <textarea
                                class="ba-textarea"
                                rows={2}
                                value={announcementData().subtitle}
                                onInput={(e) => updateField("subtitle", e.currentTarget.value)}
                                aria-label="サブタイトル"
                            />
                        </label>

                        <label class="ba-field">
                            <span class="ba-label">場所・スペース番号・配信先</span>
                            <input
                                type="text"
                                class="ba-input ba-input--sm"
                                value={announcementData().location}
                                onInput={(e) => updateField("location", e.currentTarget.value)}
                                aria-label="場所・スペース番号"
                            />
                        </label>

                        <div class="ba-stack-2">
                            <div class="ba-flex ba-items-center ba-justify-between">
                                <h3 class="ba-title-sm">お品書き・スケジュール項目</h3>
                                <button
                                    type="button"
                                    class="ba-btn ba-btn--xs ba-btn--outline"
                                    onClick={addItem}
                                >
                                    + 項目を追加
                                </button>
                            </div>
                            <div class="ba-stack-2">
                                <For each={announcementData().items}>
                                    {(item, index) => (
                                        <div class="ba-card ba-card--compact ba-stack-2" style={{ padding: "0.65rem" }}>
                                            <div class="ba-flex ba-items-center ba-gap-2">
                                                <input
                                                    type="text"
                                                    class="ba-input ba-input--sm"
                                                    value={item.name}
                                                    onInput={(e) =>
                                                        updateItem(item.id, "name", e.currentTarget.value)
                                                    }
                                                    aria-label={`項目名 ${index() + 1}`}
                                                />
                                                <input
                                                    type="text"
                                                    class="ba-input ba-input--sm"
                                                    style={{ "max-width": "120px" }}
                                                    value={item.price}
                                                    onInput={(e) =>
                                                        updateItem(item.id, "price", e.currentTarget.value)
                                                    }
                                                    aria-label={`価格・時間 ${index() + 1}`}
                                                />
                                                <button
                                                    type="button"
                                                    class="ba-btn ba-btn--xs ba-btn--ghost"
                                                    onClick={() => removeItem(item.id)}
                                                    aria-label={`項目 ${index() + 1} を削除`}
                                                >
                                                    ×
                                                </button>
                                            </div>
                                            <input
                                                type="text"
                                                class="ba-input ba-input--sm"
                                                value={item.note}
                                                onInput={(e) =>
                                                    updateItem(item.id, "note", e.currentTarget.value)
                                                }
                                                aria-label={`補足説明 ${index() + 1}`}
                                            />
                                        </div>
                                    )}
                                </For>
                            </div>
                        </div>

                        <label class="ba-field">
                            <span class="ba-label">フッター注記・SNSアカウント</span>
                            <input
                                type="text"
                                class="ba-input ba-input--sm"
                                value={announcementData().footer}
                                onInput={(e) => updateField("footer", e.currentTarget.value)}
                                aria-label="フッター注記"
                            />
                        </label>

                        <label class="ba-flex ba-items-center ba-gap-2">
                            <input
                                type="checkbox"
                                class="ba-toggle ba-toggle--sm"
                                checked={showWatermark()}
                                onChange={(e) => setShowWatermark(e.currentTarget.checked)}
                            />
                            <span class="ba-text-sm">右下にサイト名クレジットを表示する</span>
                        </label>
                    </section>
                </div>

                {/* 右側：プレビュー & 出力 */}
                <div class="ba-lg-col-span-6 ba-stack-4">
                    <section class="ba-card ba-stack-4" style={{ position: "sticky", top: "1rem" }}>
                        <div class="ba-flex ba-items-center ba-justify-between">
                            <h2 class="ba-title-md">リアルタイムプレビュー</h2>
                            <span class="ba-badge ba-badge--neutral">
                                {aspectRatio()} PNG
                            </span>
                        </div>

                        <div
                            style={{
                                "background-color": "var(--ba-surface-2)",
                                "border-radius": "0.75rem",
                                padding: "0.75rem",
                                display: "flex",
                                "justify-content": "center",
                                "align-items": "center",
                            }}
                        >
                            <canvas
                                ref={previewCanvasRef}
                                width={640}
                                height={360}
                                style={{
                                    "max-width": "100%",
                                    "max-height": "540px",
                                    height: "auto",
                                    "border-radius": "0.5rem",
                                    "box-shadow": "0 8px 24px rgba(0, 0, 0, 0.12)",
                                }}
                                aria-label="SNS告知画像プレビュー"
                            />
                        </div>

                        <div class="ba-flex ba-flex-wrap ba-gap-3">
                            <button
                                type="button"
                                class="ba-btn ba-btn--primary ba-btn--lg"
                                style={{ flex: "1 1 200px" }}
                                onClick={handleDownloadPng}
                                disabled={isExporting()}
                            >
                                <ToolIcon name="download" class="ba-icon-sm" />
                                {isExporting() ? "生成中..." : "PNG画像をダウンロード"}
                            </button>
                            <button
                                type="button"
                                class="ba-btn ba-btn--secondary ba-btn--lg"
                                onClick={handleShareOrCopyImage}
                                disabled={isExporting()}
                            >
                                画像を共有 / コピー
                            </button>
                        </div>

                        <div class="ba-stack-2">
                            <span class="ba-label">各SNSでシェア</span>
                            <div class="ba-flex ba-flex-wrap ba-gap-2">
                                <For each={shareLinks}>
                                    {(link) => (
                                        <a
                                            href={link.href}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            class="ba-btn ba-btn--sm ba-btn--outline"
                                        >
                                            {link.label}
                                        </a>
                                    )}
                                </For>
                            </div>
                        </div>

                        <Show when={statusMessage()}>
                            <p class="ba-text-sm ba-font-semibold" role="status">
                                {statusMessage()}
                            </p>
                        </Show>
                    </section>
                </div>
            </div>

            <AdSense />
        </div>
    );
}
