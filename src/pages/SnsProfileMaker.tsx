import { createSignal, createMemo, createEffect, onSettled, For, Show } from "solid-js";
import AdSense from "../components/AdSense";
import BudouX from "../components/BudouX";
import ToolIcon from "../components/ToolIcon";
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
    type ProfilePurposeId,
    type ProfileDesignId,
    type ProfileTemplateData,
    PROFILE_PURPOSES,
    PROFILE_DESIGNS,
    getProfilePurposeDefinition,
    cloneProfileTemplateData,
    getDefaultPaletteForPurpose,
    renderProfileCardToCanvas,
} from "../utils/snsProfileMaker";
import {
    type SnsPlatformId,
    importSnsProfile,
    fetchCorsImageAsElement,
} from "../utils/snsImportApi";
import { buildSnsShareLinks, downloadBlobAsFile, shareOrCopyPngBlob } from "../utils/snsShare";
import { trackEvent } from "../utils/analytics";

export default function SnsProfileMaker() {
    const { title: pageTitle, description } = usePageI18n("/sns-profile-maker", {
        defaultTitle: "SNSプロフィール画像メーカー",
        defaultDescription:
            "推し活・カメラ機材紹介・クリエイター・ゲーマーなど用途別テンプレートとデザイン・カラーを自由に選んで、文字や写真を差し替えてPNG出力できる無料ツールです。",
    });

    let containerRef: HTMLDivElement | undefined;
    let previewCanvasRef: HTMLCanvasElement | undefined;
    let fileInputRef: HTMLInputElement | undefined;
    let itemCounter = 100;

    const initialPurpose: ProfilePurposeId = "oshikatsu";
    const [purpose, setPurpose] = createSignal<ProfilePurposeId>(initialPurpose);
    const [design, setDesign] = createSignal<ProfileDesignId>("classic-card");
    const [aspectRatio, setAspectRatio] = createSignal<AspectRatioId>("16:9");
    const [paletteId, setPaletteId] = createSignal<string>(
        getDefaultPaletteForPurpose(initialPurpose).id,
    );
    const [customAccent, setCustomAccent] = createSignal<string>("#e11d74");
    const [customBg, setCustomBg] = createSignal<string>("#fff5f8");
    const [customText, setCustomText] = createSignal<string>("#2a1520");

    const [profileData, setProfileData] = createSignal<ProfileTemplateData>(
        cloneProfileTemplateData(getProfilePurposeDefinition(initialPurpose).defaultData),
    );
    const [tagsInput, setTagsInput] = createSignal<string>(
        getProfilePurposeDefinition(initialPurpose).defaultData.tags.join(", "),
    );

    const [avatarImage, setAvatarImage] = createSignal<HTMLImageElement | null>(null);
    const [avatarFileName, setAvatarFileName] = createSignal<string>("");
    const [avatarZoom, setAvatarZoom] = createSignal<number>(1);
    const [avatarOffsetX, setAvatarOffsetX] = createSignal<number>(0);
    const [avatarOffsetY, setAvatarOffsetY] = createSignal<number>(0);
    const [showWatermark, setShowWatermark] = createSignal<boolean>(true);
    const [qrUrl, setQrUrl] = createSignal<string>("");
    const [qrCanvas, setQrCanvas] = createSignal<HTMLCanvasElement | null>(null);
    const [statusMessage, setStatusMessage] = createSignal<string>("");
    const [isExporting, setIsExporting] = createSignal<boolean>(false);
    const [snsPlatform, setSnsPlatform] = createSignal<SnsPlatformId>("auto");
    const [snsImportInput, setSnsImportInput] = createSignal<string>("");
    const [isFetchingSns, setIsFetchingSns] = createSignal<boolean>(false);
    const [snsImportStatus, setSnsImportStatus] = createSignal<string>("");

    let objectUrlToRevoke: string | null = null;
    let statusTimer: number | null = null;
    let previewRafId: number | null = null;
    let previewDelayTimer: number | null = null;
    let isInitialPreview = true;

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

    const handleSelectPurpose = (nextPurpose: ProfilePurposeId) => {
        setPurpose(nextPurpose);
        const def = getProfilePurposeDefinition(nextPurpose);
        const cloned = cloneProfileTemplateData(def.defaultData);
        setProfileData(cloned);
        setTagsInput(cloned.tags.join(", "));
        const defPalette = getDefaultPaletteForPurpose(nextPurpose);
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

    const updateField = <K extends keyof ProfileTemplateData>(
        key: K,
        value: ProfileTemplateData[K],
    ) => {
        setProfileData((prev) => ({ ...prev, [key]: value }));
    };

    const handleTagsChange = (raw: string) => {
        setTagsInput(raw);
        const parsed = raw
            .split(/[,、\n]/)
            .map((t) => t.trim())
            .filter(Boolean);
        updateField("tags", parsed);
    };

    const updateItem = (id: string, field: "label" | "value", value: string) => {
        setProfileData((prev) => ({
            ...prev,
            items: prev.items.map((item) =>
                item.id === id ? { ...item, [field]: value } : item,
            ),
        }));
    };

    const addItem = () => {
        itemCounter += 1;
        setProfileData((prev) => ({
            ...prev,
            items: [
                ...prev.items,
                { id: `item-${itemCounter}`, label: "項目名", value: "内容を入力" },
            ],
        }));
    };

    const removeItem = (id: string) => {
        setProfileData((prev) => ({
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
            setAvatarImage(img);
            setAvatarFileName(file.name);
            setAvatarZoom(1);
            setAvatarOffsetX(0);
            setAvatarOffsetY(0);
        };
        img.onerror = () => {
            showStatus("画像の読み込みに失敗しました。別の画像をお試しください。");
        };
        img.src = url;
    };

    const clearAvatarImage = () => {
        setAvatarImage(null);
        setAvatarFileName("");
        if (fileInputRef) fileInputRef.value = "";
        if (objectUrlToRevoke) {
            URL.revokeObjectURL(objectUrlToRevoke);
            objectUrlToRevoke = null;
        }
    };

    const handleImportSns = async () => {
        setIsFetchingSns(true);
        setSnsImportStatus("SNSからプロフィールを取得中...");
        try {
            const profile = await importSnsProfile(snsImportInput(), snsPlatform());
            const mappedItems = profile.fields.slice(0, 6).map((f, idx) => ({
                id: `sns-${idx + 1}`,
                label: f.name || `項目 ${idx + 1}`,
                value: f.value || "-",
            }));

            setProfileData((prev) => ({
                ...prev,
                name: profile.name || prev.name,
                handle: profile.handle || prev.handle,
                bio: profile.bio || prev.bio,
                items: mappedItems.length > 0 ? mappedItems : prev.items,
                tags: profile.tags.length > 0 ? profile.tags : prev.tags,
            }));
            if (profile.tags.length > 0) {
                setTagsInput(profile.tags.join(", "));
            }

            if (profile.notice) {
                setSnsImportStatus(profile.notice);
                return;
            }

            if (profile.avatarUrl) {
                try {
                    const loaded = await fetchCorsImageAsElement(profile.avatarUrl);
                    if (objectUrlToRevoke) URL.revokeObjectURL(objectUrlToRevoke);
                    objectUrlToRevoke = loaded.objectUrl;
                    setAvatarImage(loaded.img);
                    setAvatarFileName(`${profile.platform} (${profile.handle})`);
                    setAvatarZoom(1);
                    setAvatarOffsetX(0);
                    setAvatarOffsetY(0);
                    setSnsImportStatus(`${profile.handle} の情報とアイコンを取り込みました。`);
                } catch {
                    setSnsImportStatus(
                        `${profile.handle} のテキストを取り込みました（アイコン画像はCORS制限のため手動アップロードをご利用ください）。`,
                    );
                }
            } else {
                setSnsImportStatus(`${profile.handle} の情報を取り込みました。`);
            }
        } catch (err) {
            const msg = err instanceof Error ? err.message : "取得に失敗しました。";
            setSnsImportStatus(`取得エラー: ${msg}`);
        } finally {
            setIsFetchingSns(false);
        }
    };

    createEffect(
        () => qrUrl(),
        (rawUrl) => {
            const trimmed = rawUrl.trim();
            if (!trimmed) {
                setQrCanvas(null);
                return;
            }
            const canvas = document.createElement("canvas");
            import("qrcode")
                .then((mod) => mod.default.toCanvas(canvas, trimmed, { width: 220, margin: 1 }))
                .then(() => setQrCanvas(canvas))
                .catch(() => setQrCanvas(null));
        },
    );

    createEffect(
        () => ({
            purpose: purpose(),
            design: design(),
            aspectRatio: aspectRatio(),
            palette: activePalette(),
            data: profileData(),
            avatarImage: avatarImage(),
            avatarZoom: avatarZoom(),
            avatarOffsetX: avatarOffsetX(),
            avatarOffsetY: avatarOffsetY(),
            qrImage: qrCanvas(),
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
                        renderProfileCardToCanvas(previewCanvasRef, { ...opts, scale: 0.4 });
                    }
                });
            };

            if (isInitialPreview) {
                isInitialPreview = false;
                previewDelayTimer = window.setTimeout(() => {
                    previewDelayTimer = null;
                    draw();
                }, 600);
            } else {
                draw();
            }
        },
    );

    onSettled(() => {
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
            renderProfileCardToCanvas(exportCanvas, {
                purpose: purpose(),
                design: design(),
                aspectRatio: aspectRatio(),
                palette: activePalette(),
                data: profileData(),
                avatarImage: avatarImage(),
                avatarZoom: avatarZoom(),
                avatarOffsetX: avatarOffsetX(),
                avatarOffsetY: avatarOffsetY(),
                qrImage: qrCanvas(),
                showWatermark: showWatermark(),
                scale: 1,
            });
            const blob = await exportCanvasToPngBlob(exportCanvas);
            if (!blob) {
                showStatus("PNGの生成に失敗しました。");
                return;
            }
            downloadBlobAsFile(blob, `sns-profile-${purpose()}-${design()}.png`);
            trackEvent("tool_download", { tool: "/sns-profile-maker", format: "png", purpose: purpose() });
            showStatus("PNG画像をダウンロードしました。");
        } finally {
            setIsExporting(false);
        }
    };

    const shareTextRaw =
        "BlossomsArchive ToolsでSNSプロフィール画像を作成しました！ #BlossomsArchiveTools";
    const shareLinks = buildSnsShareLinks(shareTextRaw, "/sns-profile-maker");

    const handleShareOrCopyImage = async () => {
        if (isExporting()) return;
        setIsExporting(true);
        try {
            const exportCanvas = document.createElement("canvas");
            renderProfileCardToCanvas(exportCanvas, {
                purpose: purpose(),
                design: design(),
                aspectRatio: aspectRatio(),
                palette: activePalette(),
                data: profileData(),
                avatarImage: avatarImage(),
                avatarZoom: avatarZoom(),
                avatarOffsetX: avatarOffsetX(),
                avatarOffsetY: avatarOffsetY(),
                qrImage: qrCanvas(),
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
                `sns-profile-${purpose()}-${design()}.png`,
                "SNSプロフィール画像",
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
                        <ToolIcon name="layout" class="ba-icon-md" />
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
                            <h2 class="ba-title-md">SNSからプロフィールを取り込む（任意）</h2>
                            <span class="ba-badge ba-badge--neutral">SNS連携</span>
                        </div>
                        <p class="ba-text-xs ba-text-muted">
                            Misskey・Mastodon・Bluesky・Threads のアカウントやURLを入力すると、名前・ID・自己紹介・アイコン等を自動反映できます（ThreadsはIDのみ自動入力）。
                        </p>
                        <div class="ba-flex ba-flex-wrap ba-gap-2">
                            <select id="spm-field-1" name="spm-field-1"
                                class="ba-select ba-select--sm"
                                style={{ width: "125px", "flex-shrink": "0" }}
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
                            <input id="spm-field-2" name="spm-field-2"
                                type="text"
                                class="ba-input ba-input--sm"
                                style={{ flex: "1 1 150px" }}
                                placeholder="例: @user@misskey.io / user.bsky.social"
                                value={snsImportInput()}
                                onInput={(e) => setSnsImportInput(e.currentTarget.value)}
                                aria-label="SNSアカウントまたはURL"
                            />
                            <button
                                type="button"
                                class="ba-btn ba-btn--sm ba-btn--secondary ba-shrink-0"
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
                            <For each={PROFILE_PURPOSES}>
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
                                        <span class="ba-flex-col ba-items-start">
                                            <span class="ba-font-semibold">{item.name}</span>
                                        </span>
                                    </button>
                                )}
                            </For>
                        </div>
                        <p class="ba-text-xs ba-text-muted">
                            {getProfilePurposeDefinition(purpose()).description}
                        </p>
                    </section>

                    {/* 2. デザインパターン & サイズ */}
                    <section class="ba-card ba-stack-4">
                        <h2 class="ba-title-md">2. デザインパターン・サイズを選ぶ</h2>
                        <div class="ba-stack-2">
                            <span class="ba-label">デザインレイアウト</span>
                            <div class="ba-grid ba-grid--cols-1 ba-grid--sm-3 ba-gap-2">
                                <For each={PROFILE_DESIGNS}>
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
                                <input id="spm-field-3" name="spm-field-3"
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
                                <input id="spm-field-4" name="spm-field-4"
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
                                <input id="spm-field-5" name="spm-field-5"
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

                    {/* 4. 画像とテキストの編集 */}
                    <section class="ba-card ba-stack-4">
                        <h2 class="ba-title-md">4. 写真・テキストを差し替える</h2>

                        <div class="ba-stack-2">
                            <label class="ba-label" for="profile-avatar-input">
                                アイコン・プロフィール画像
                            </label>
                            <div class="ba-flex ba-flex-wrap ba-items-center ba-gap-2">
                                <input
                                    id="profile-avatar-input"
                                    ref={fileInputRef}
                                    type="file"
                                    accept="image/*"
                                    class="ba-input ba-input--sm"
                                    onChange={handleImageUpload}
                                />
                                <Show when={avatarImage()}>
                                    <button
                                        type="button"
                                        class="ba-btn ba-btn--sm ba-btn--outline"
                                        onClick={clearAvatarImage}
                                    >
                                        画像をクリア
                                    </button>
                                </Show>
                            </div>
                            <Show when={avatarFileName()}>
                                <p class="ba-text-xs ba-text-muted">選択中: {avatarFileName()}</p>
                            </Show>
                        </div>

                        <Show when={avatarImage()}>
                            <div class="ba-grid ba-grid--cols-1 ba-grid--sm-3 ba-gap-3">
                                <label class="ba-field">
                                    <span class="ba-label">拡大率 ({avatarZoom().toFixed(2)}x)</span>
                                    <input id="spm-field-6" name="spm-field-6"
                                        type="range"
                                        min="0.8"
                                        max="2.5"
                                        step="0.05"
                                        class="ba-range"
                                        value={avatarZoom()}
                                        onInput={(e) =>
                                            setAvatarZoom(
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
                                    <span class="ba-label">横位置 ({avatarOffsetX()}%)</span>
                                    <input id="spm-field-7" name="spm-field-7"
                                        type="range"
                                        min="-40"
                                        max="40"
                                        step="1"
                                        class="ba-range"
                                        value={avatarOffsetX()}
                                        onInput={(e) =>
                                            setAvatarOffsetX(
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
                                    <span class="ba-label">縦位置 ({avatarOffsetY()}%)</span>
                                    <input id="spm-field-8" name="spm-field-8"
                                        type="range"
                                        min="-40"
                                        max="40"
                                        step="1"
                                        class="ba-range"
                                        value={avatarOffsetY()}
                                        onInput={(e) =>
                                            setAvatarOffsetY(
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
                                <span class="ba-label">カード見出し</span>
                                <input id="spm-field-9" name="spm-field-9"
                                    type="text"
                                    class="ba-input ba-input--sm"
                                    value={profileData().headerTitle}
                                    onInput={(e) => updateField("headerTitle", e.currentTarget.value)}
                                    aria-label="カード見出し"
                                />
                            </label>
                            <label class="ba-field">
                                <span class="ba-label">バッジ・ステータス</span>
                                <input id="spm-field-10" name="spm-field-10"
                                    type="text"
                                    class="ba-input ba-input--sm"
                                    value={profileData().badge}
                                    onInput={(e) => updateField("badge", e.currentTarget.value)}
                                    aria-label="バッジ・ステータス"
                                />
                            </label>
                            <label class="ba-field">
                                <span class="ba-label">名前 / ニックネーム</span>
                                <input id="spm-field-11" name="spm-field-11"
                                    type="text"
                                    class="ba-input ba-input--sm"
                                    value={profileData().name}
                                    onInput={(e) => updateField("name", e.currentTarget.value)}
                                    aria-label="名前"
                                />
                            </label>
                            <label class="ba-field">
                                <span class="ba-label">SNS ID / ハンドル名</span>
                                <input id="spm-field-12" name="spm-field-12"
                                    type="text"
                                    class="ba-input ba-input--sm"
                                    value={profileData().handle}
                                    onInput={(e) => updateField("handle", e.currentTarget.value)}
                                    aria-label="SNS ID"
                                />
                            </label>
                        </div>

                        <label class="ba-field">
                            <span class="ba-label">自己紹介文</span>
                            <textarea id="spm-field-13" name="spm-field-13"
                                class="ba-textarea"
                                rows={3}
                                value={profileData().bio}
                                onInput={(e) => updateField("bio", e.currentTarget.value)}
                                aria-label="自己紹介文"
                            />
                        </label>

                        <div class="ba-stack-2">
                            <div class="ba-flex ba-items-center ba-justify-between">
                                <h3 class="ba-title-sm">プロフィール項目（最大6件表示）</h3>
                                <button
                                    type="button"
                                    class="ba-btn ba-btn--xs ba-btn--outline"
                                    onClick={addItem}
                                >
                                    + 項目を追加
                                </button>
                            </div>
                            <div class="ba-stack-2">
                                <For each={profileData().items}>
                                    {(item, index) => (
                                        <div class="ba-flex ba-items-center ba-gap-2">
                                            <input id={`spm-item-label-${index()}`} name={`spm-item-label-${index()}`}
                                                type="text"
                                                class="ba-input ba-input--sm"
                                                style={{ "max-width": "150px" }}
                                                value={item.label}
                                                onInput={(e) =>
                                                    updateItem(item.id, "label", e.currentTarget.value)
                                                }
                                                aria-label={`項目名 ${index() + 1}`}
                                            />
                                            <input id={`spm-item-value-${index()}`} name={`spm-item-value-${index()}`}
                                                type="text"
                                                class="ba-input ba-input--sm"
                                                value={item.value}
                                                onInput={(e) =>
                                                    updateItem(item.id, "value", e.currentTarget.value)
                                                }
                                                aria-label={`項目内容 ${index() + 1}`}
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
                                    )}
                                </For>
                            </div>
                        </div>

                        <label class="ba-field">
                            <span class="ba-label">タグ（カンマ区切り）</span>
                            <input id="spm-field-16" name="spm-field-16"
                                type="text"
                                class="ba-input ba-input--sm"
                                value={tagsInput()}
                                onInput={(e) => handleTagsChange(e.currentTarget.value)}
                                aria-label="タグ"
                            />
                        </label>

                        <label class="ba-field">
                            <span class="ba-label">QRコード埋め込み URL（任意・カード右下に配置）</span>
                            <input id="spm-field-17" name="spm-field-17"
                                type="url"
                                class="ba-input ba-input--sm"
                                placeholder="https://example.com"
                                value={qrUrl()}
                                onInput={(e) => setQrUrl(e.currentTarget.value)}
                                aria-label="QRコード埋め込みURL"
                            />
                        </label>

                        <label class="ba-flex ba-items-center ba-gap-2">
                            <input id="spm-field-18" name="spm-field-18"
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
                                aria-label="SNSプロフィール画像プレビュー"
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
