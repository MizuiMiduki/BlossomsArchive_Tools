import { createEffect, createMemo, createSignal, For, onSettled, Show } from "solid-js";
import { SimpleToolLayout, SnsShareIconBar } from "../components/SimpleToolLayout";
import { usePageI18n } from "../i18n/index";
import { trackEvent } from "../utils/analytics";
import { playPageEntrance } from "../utils/animations";
import { formatCustomFontFamily, sanitizeFontFamilyInput } from "../utils/fontPreview";
import { buildSnsShareLinks, downloadBlobAsFile } from "../utils/snsShare";
import {
    clampThumbnailNumber,
    hitTestThumbnailCharacter,
    renderThumbnailToCanvas,
    THUMBNAIL_BG_PRESETS,
    THUMBNAIL_FONT_PRESETS,
    THUMBNAIL_SIZE_PRESETS,
    THUMBNAIL_TEMPLATES,
    type ThumbnailCharacterLayer,
    type ThumbnailFontPreset,
    type ThumbnailSizeId,
    type ThumbnailTemplatePreset,
    type ThumbnailTextAlign,
    type ThumbnailTextVertical,
} from "../utils/thumbnailMaker";

const THUMB_STORAGE_KEY = "ba_thumbnail_maker_prefs_v1";

function loadThumbPrefs(): Partial<{
    sizeId: ThumbnailSizeId;
    bgPresetId: string;
    selectedFontId: string;
    showSpeedLines: boolean;
}> {
    try {
        const raw = localStorage.getItem(THUMB_STORAGE_KEY);
        return raw ? JSON.parse(raw) : {};
    } catch {
        return {};
    }
}

interface LoadedFontItem extends ThumbnailFontPreset {
    fontFace?: FontFace;
}

export default function ThumbnailMaker() {
    let containerRef: HTMLDivElement | undefined;
    let canvasRef: HTMLCanvasElement | undefined;
    let charInputRef: HTMLInputElement | undefined;
    let bgInputRef: HTMLInputElement | undefined;
    let fontFileInputRef: HTMLInputElement | undefined;
    let nextLayerId = 0;
    let nextFontId = 0;

    const { title, description } = usePageI18n("/thumbnail-maker", {
        defaultTitle: "立ち絵サムネイル作成ツール",
        defaultDescription:
            "透過PNGの立ち絵と背景・任意のフォント・袋文字タイトル・集中線を組み合わせて、YouTube・配信・SNS用のサムネイル画像をブラウザ完結で作成・PNG保存できる無料ツールです。",
    });

    const savedPrefs = loadThumbPrefs();
    const initialBg = THUMBNAIL_BG_PRESETS.find((b) => b.id === savedPrefs.bgPresetId) ?? THUMBNAIL_BG_PRESETS[0];

    const [sizeId, setSizeId] = createSignal<ThumbnailSizeId>(savedPrefs.sizeId ?? "yt-hd");
    const [bgPresetId, setBgPresetId] = createSignal(initialBg.id);
    const [bgColorA, setBgColorA] = createSignal(initialBg.colorA);
    const [bgColorB, setBgColorB] = createSignal(initialBg.colorB);
    const [accentColor, setAccentColor] = createSignal(initialBg.accent);
    const [bgImage, setBgImage] = createSignal<HTMLImageElement | null>(null);
    const [bgBlurPx, setBgBlurPx] = createSignal(0);
    const [bgDimAlpha, setBgDimAlpha] = createSignal(0.15);
    const [vignetteAlpha, setVignetteAlpha] = createSignal(0.2);
    const [showSpeedLines, setShowSpeedLines] = createSignal(savedPrefs.showSpeedLines ?? true);
    const [speedLineAlpha, setSpeedLineAlpha] = createSignal(0.18);

    const [characters, setCharacters] = createSignal<ThumbnailCharacterLayer[]>([]);
    const [selectedCharId, setSelectedCharId] = createSignal<string | null>(null);

    const [customFonts, setCustomFonts] = createSignal<LoadedFontItem[]>([]);
    const [selectedFontId, setSelectedFontId] = createSignal(savedPrefs.selectedFontId ?? THUMBNAIL_FONT_PRESETS[0].id);
    const [customFontInput, setCustomFontInput] = createSignal("");

    const [badgeText, setBadgeText] = createSignal("【初見歓迎】");
    const [badgeBgColor, setBadgeBgColor] = createSignal(THUMBNAIL_BG_PRESETS[0].accent);
    const [badgeTextColor, setBadgeTextColor] = createSignal("#ffffff");
    const [titleText, setTitleText] = createSignal("立ち絵サムネイル\nカンタン作成！");
    const [subtitleText, setSubtitleText] = createSignal("ブラウザ完結・高画質PNG保存");
    const [titleColor, setTitleColor] = createSignal("#ffffff");
    const [titleUseGradient, setTitleUseGradient] = createSignal(false);
    const [titleGradientEnd, setTitleGradientEnd] = createSignal("#fde047");
    const [titleOutlineColor, setTitleOutlineColor] = createSignal("#111827");
    const [titleOuterOutlineColor, setTitleOuterOutlineColor] = createSignal("#ffffff");
    const [titleOuterOutlinePx, setTitleOuterOutlinePx] = createSignal(0);
    const [titleSizeRatio, setTitleSizeRatio] = createSignal(0.11);
    const [titleWeight, setTitleWeight] = createSignal(900);
    const [titleLineHeight, setTitleLineHeight] = createSignal(1.18);
    const [titleSkewDeg, setTitleSkewDeg] = createSignal(0);
    const [textAlign, setTextAlign] = createSignal<ThumbnailTextAlign>("left");
    const [textVertical, setTextVertical] = createSignal<ThumbnailTextVertical>("middle");
    const [textOffsetXPercent, setTextOffsetXPercent] = createSignal(0);
    const [textOffsetYPercent, setTextOffsetYPercent] = createSignal(0);
    const [statusMsg, setStatusMsg] = createSignal("");

    let dragState: { id: string; offsetX: number; offsetY: number } | null = null;
    let previewRafId: number | null = null;
    const objectUrls: string[] = [];

    onSettled(() => {
        if (containerRef) playPageEntrance(containerRef);
        return () => {
            if (previewRafId !== null && typeof cancelAnimationFrame === "function") {
                cancelAnimationFrame(previewRafId);
            }
            for (const url of objectUrls) URL.revokeObjectURL(url);
            for (const item of customFonts()) {
                if (item.fontFace && typeof document !== "undefined" && document.fonts) {
                    document.fonts.delete(item.fontFace);
                }
            }
        };
    });

    const allFonts = createMemo<LoadedFontItem[]>(() => [
        ...customFonts(),
        ...THUMBNAIL_FONT_PRESETS,
    ]);
    const activeFont = createMemo(
        () => allFonts().find((f) => f.id === selectedFontId()) ?? THUMBNAIL_FONT_PRESETS[0],
    );
    const currentSize = createMemo(
        () => THUMBNAIL_SIZE_PRESETS.find((s) => s.id === sizeId()) ?? THUMBNAIL_SIZE_PRESETS[0],
    );
    const previewSize = createMemo(() => {
        const sz = currentSize();
        const scale = sz.width > 640 ? 640 / sz.width : 1;
        return {
            width: Math.round(sz.width * scale),
            height: Math.round(sz.height * scale),
        };
    });
    const selectedChar = createMemo(
        () => characters().find((c) => c.id === selectedCharId()) ?? null,
    );
    const shareLinks = createMemo(() =>
        buildSnsShareLinks(`${title()} | BlossomsArchive Tools`, "/thumbnail-maker/"),
    );

    const applyBgPreset = (presetId: string) => {
        const preset = THUMBNAIL_BG_PRESETS.find((b) => b.id === presetId);
        if (!preset) return;
        setBgPresetId(preset.id);
        setBgColorA(preset.colorA);
        setBgColorB(preset.colorB);
        setAccentColor(preset.accent);
        setBadgeBgColor(preset.accent);
    };

    const applyTemplate = (tpl: ThumbnailTemplatePreset) => {
        applyBgPreset(tpl.bgPresetId);
        setSelectedFontId(tpl.fontId);
        setShowSpeedLines(tpl.showSpeedLines);
        setBadgeText(tpl.badgeText);
        setTitleText(tpl.titleText);
        setSubtitleText(tpl.subtitleText);
        setTitleColor(tpl.titleColor);
        setTitleUseGradient(tpl.titleUseGradient);
        setTitleGradientEnd(tpl.titleGradientEnd);
        setTitleOutlineColor(tpl.titleOutlineColor);
        setTitleSkewDeg(tpl.titleSkewDeg);
        setStatusMsg(`テンプレート「${tpl.label}」を適用しました。`);
    };

    createEffect(
        () => ({
            s: sizeId(),
            b: bgPresetId(),
            f: selectedFontId(),
            sp: showSpeedLines(),
        }),
        (prefs) => {
            try {
                localStorage.setItem(
                    THUMB_STORAGE_KEY,
                    JSON.stringify({
                        sizeId: prefs.s,
                        bgPresetId: prefs.b,
                        selectedFontId: prefs.f,
                        showSpeedLines: prefs.sp,
                    }),
                );
            } catch {
                // ignore storage error
            }
        },
    );

    createEffect(
        () => ({
            sz: currentSize(),
            bgA: bgColorA(),
            bgB: bgColorB(),
            accent: accentColor(),
            bgImg: bgImage(),
            blur: bgBlurPx(),
            dim: bgDimAlpha(),
            vig: vignetteAlpha(),
            speed: showSpeedLines(),
            speedA: speedLineAlpha(),
            chars: characters(),
            font: activeFont().fontFamily,
            badge: badgeText(),
            badgeBg: badgeBgColor(),
            badgeTxt: badgeTextColor(),
            main: titleText(),
            sub: subtitleText(),
            tc: titleColor(),
            tug: titleUseGradient(),
            tge: titleGradientEnd(),
            toc: titleOutlineColor(),
            tooc: titleOuterOutlineColor(),
            toop: titleOuterOutlinePx(),
            tsr: titleSizeRatio(),
            tw: titleWeight(),
            tlh: titleLineHeight(),
            tsk: titleSkewDeg(),
            ta: textAlign(),
            tv: textVertical(),
            tox: textOffsetXPercent(),
            toy: textOffsetYPercent(),
        }),
        (deps) => {
            if (!canvasRef) return;
            const draw = () => {
                if (!canvasRef) return;
                const ctx = canvasRef.getContext("2d");
                if (!ctx) return;
                const pSize = previewSize();
                renderThumbnailToCanvas(ctx, {
                    width: pSize.width,
                    height: pSize.height,
                    bgColorA: deps.bgA,
                    bgColorB: deps.bgB,
                    accentColor: deps.accent,
                    bgImage: deps.bgImg,
                    bgBlurPx: deps.blur,
                    bgDimAlpha: deps.dim,
                    vignetteAlpha: deps.vig,
                    showSpeedLines: deps.speed,
                    speedLineAlpha: deps.speedA,
                    characters: deps.chars,
                    fontFamily: deps.font,
                    badgeText: deps.badge,
                    badgeBgColor: deps.badgeBg,
                    badgeTextColor: deps.badgeTxt,
                    titleText: deps.main,
                    subtitleText: deps.sub,
                    titleColor: deps.tc,
                    titleUseGradient: deps.tug,
                    titleGradientEnd: deps.tge,
                    titleOutlineColor: deps.toc,
                    titleOuterOutlineColor: deps.tooc,
                    titleOuterOutlinePx: deps.toop,
                    titleSizeRatio: deps.tsr,
                    titleWeight: deps.tw,
                    titleLineHeight: deps.tlh,
                    titleSkewDeg: deps.tsk,
                    textAlign: deps.ta,
                    textVertical: deps.tv,
                    textOffsetXPercent: deps.tox,
                    textOffsetYPercent: deps.toy,
                });
            };
            if (typeof requestAnimationFrame === "function") {
                if (previewRafId !== null) cancelAnimationFrame(previewRafId);
                previewRafId = requestAnimationFrame(() => {
                    previewRafId = null;
                    draw();
                });
            } else {
                draw();
            }
        },
    );

    const handleAddCustomFontName = (e: Event) => {
        e.preventDefault();
        const clean = sanitizeFontFamilyInput(customFontInput());
        if (!clean) {
            setStatusMsg("フォント名を入力してください。");
            return;
        }
        nextFontId += 1;
        const id = `custom-font-${nextFontId}`;
        setCustomFonts((prev) => [
            { id, label: clean, fontFamily: formatCustomFontFamily(clean) },
            ...prev,
        ]);
        setSelectedFontId(id);
        setCustomFontInput("");
        setStatusMsg(`フォント「${clean}」を適用しました。`);
    };

    const handleFontFileUpload = async (e: Event) => {
        const input = e.currentTarget as HTMLInputElement;
        const file = input.files?.[0];
        if (!file) return;

        const baseName = file.name.replace(/\.(ttf|otf|woff2?|eot)$/i, "") || "CustomFont";
        nextFontId += 1;
        const id = `file-font-${nextFontId}`;
        const uniqueFamily = `BA_Thumb_Font_${Date.now()}_${nextFontId}`;

        try {
            if (typeof FontFace !== "undefined" && typeof document !== "undefined" && document.fonts) {
                const buffer = await file.arrayBuffer();
                const face = new FontFace(uniqueFamily, buffer);
                const loaded = await face.load();
                document.fonts.add(loaded);
                setCustomFonts((prev) => [
                    { id, label: baseName, fontFamily: `"${uniqueFamily}", sans-serif`, fontFace: loaded },
                    ...prev,
                ]);
            } else {
                setCustomFonts((prev) => [
                    { id, label: baseName, fontFamily: formatCustomFontFamily(baseName) },
                    ...prev,
                ]);
            }
            setSelectedFontId(id);
            setStatusMsg(`フォントファイル「${file.name}」を読み込み適用しました。`);
        } catch {
            setStatusMsg(`「${file.name}」の読み込みに失敗しました。`);
        }
        input.value = "";
    };

    const loadImageFromFile = (file: File): Promise<HTMLImageElement> =>
        new Promise((resolve, reject) => {
            const url = URL.createObjectURL(file);
            objectUrls.push(url);
            const img = new Image();
            img.onload = () => resolve(img);
            img.onerror = () => reject(new Error("Image load failed"));
            img.src = url;
        });

    const handleCharacterUpload = async (e: Event) => {
        const input = e.currentTarget as HTMLInputElement;
        const files = input.files;
        if (!files || files.length === 0) return;

        for (const file of Array.from(files)) {
            try {
                const img = await loadImageFromFile(file);
                nextLayerId += 1;
                const id = `char-${nextLayerId}`;
                const layer: ThumbnailCharacterLayer = {
                    id,
                    name: file.name,
                    imgElement: img,
                    width: img.naturalWidth || 800,
                    height: img.naturalHeight || 1200,
                    normX: 0.75,
                    normY: 0.58,
                    scale: 0.92,
                    rotationDeg: 0,
                    flipX: false,
                    opacity: 1,
                    outlinePx: 6,
                    outlineColor: "#ffffff",
                    shadowAlpha: 0.45,
                };
                setCharacters((prev) => [...prev, layer]);
                setSelectedCharId(id);
                setStatusMsg(`立ち絵「${file.name}」を追加しました（プレビュー上でドラッグ移動できます）。`);
            } catch {
                setStatusMsg(`「${file.name}」の読み込みに失敗しました。`);
            }
        }
        input.value = "";
    };

    const handleBgUpload = async (e: Event) => {
        const input = e.currentTarget as HTMLInputElement;
        const file = input.files?.[0];
        if (!file) return;
        try {
            const img = await loadImageFromFile(file);
            setBgImage(img);
            setStatusMsg(`背景画像「${file.name}」を設定しました。`);
        } catch {
            setStatusMsg("背景画像の読み込みに失敗しました。");
        }
        input.value = "";
    };

    const updateSelectedChar = (patch: Partial<ThumbnailCharacterLayer>) => {
        const id = selectedCharId();
        if (!id) return;
        setCharacters((prev) => prev.map((c) => (c.id === id ? { ...c, ...patch } : c)));
    };

    const moveSelectedChar = (direction: -1 | 1) => {
        const id = selectedCharId();
        if (!id) return;
        setCharacters((prev) => {
            const idx = prev.findIndex((c) => c.id === id);
            if (idx < 0) return prev;
            const targetIdx = idx + direction;
            if (targetIdx < 0 || targetIdx >= prev.length) return prev;
            const copy = [...prev];
            const [item] = copy.splice(idx, 1);
            copy.splice(targetIdx, 0, item);
            return copy;
        });
    };

    const removeSelectedChar = () => {
        const id = selectedCharId();
        if (!id) return;
        setCharacters((prev) => {
            const next = prev.filter((c) => c.id !== id);
            setSelectedCharId(next[next.length - 1]?.id ?? null);
            return next;
        });
    };

    const handlePointerDown = (e: PointerEvent) => {
        if (!canvasRef) return;
        const rect = canvasRef.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) return;
        const px = ((e.clientX - rect.left) / rect.width) * currentSize().width;
        const py = ((e.clientY - rect.top) / rect.height) * currentSize().height;
        const hitId = hitTestThumbnailCharacter(
            characters(),
            currentSize().width,
            currentSize().height,
            px,
            py,
        );
        if (!hitId) return;
        const target = characters().find((c) => c.id === hitId);
        if (!target) return;
        setSelectedCharId(hitId);
        dragState = {
            id: hitId,
            offsetX: px / currentSize().width - target.normX,
            offsetY: py / currentSize().height - target.normY,
        };
        canvasRef.setPointerCapture?.(e.pointerId);
    };

    const handlePointerMove = (e: PointerEvent) => {
        if (!dragState || !canvasRef) return;
        const rect = canvasRef.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) return;
        const nx = clampThumbnailNumber((e.clientX - rect.left) / rect.width - dragState.offsetX, -0.2, 1.2, 0.5);
        const ny = clampThumbnailNumber((e.clientY - rect.top) / rect.height - dragState.offsetY, -0.2, 1.2, 0.5);
        const id = dragState.id;
        setCharacters((prev) => prev.map((c) => (c.id === id ? { ...c, normX: nx, normY: ny } : c)));
    };

    const handlePointerUp = () => {
        dragState = null;
    };

    const handleDownloadPng = () => {
        const sz = currentSize();
        const exportCanvas = document.createElement("canvas");
        exportCanvas.width = sz.width;
        exportCanvas.height = sz.height;
        const ctx = exportCanvas.getContext("2d");
        if (!ctx) return;
        renderThumbnailToCanvas(ctx, {
            width: sz.width,
            height: sz.height,
            bgColorA: bgColorA(),
            bgColorB: bgColorB(),
            accentColor: accentColor(),
            bgImage: bgImage(),
            bgBlurPx: bgBlurPx(),
            bgDimAlpha: bgDimAlpha(),
            vignetteAlpha: vignetteAlpha(),
            showSpeedLines: showSpeedLines(),
            speedLineAlpha: speedLineAlpha(),
            characters: characters(),
            fontFamily: activeFont().fontFamily,
            badgeText: badgeText(),
            badgeBgColor: badgeBgColor(),
            badgeTextColor: badgeTextColor(),
            titleText: titleText(),
            subtitleText: subtitleText(),
            titleColor: titleColor(),
            titleUseGradient: titleUseGradient(),
            titleGradientEnd: titleGradientEnd(),
            titleOutlineColor: titleOutlineColor(),
            titleOuterOutlineColor: titleOuterOutlineColor(),
            titleOuterOutlinePx: titleOuterOutlinePx(),
            titleSizeRatio: titleSizeRatio(),
            titleWeight: titleWeight(),
            titleLineHeight: titleLineHeight(),
            titleSkewDeg: titleSkewDeg(),
            textAlign: textAlign(),
            textVertical: textVertical(),
            textOffsetXPercent: textOffsetXPercent(),
            textOffsetYPercent: textOffsetYPercent(),
        });
        exportCanvas.toBlob((blob) => {
            if (!blob) return;
            downloadBlobAsFile(blob, `thumbnail-${sz.width}x${sz.height}.png`);
            trackEvent("tool_download", { tool: "thumbnail-maker" });
            setStatusMsg("PNG画像を保存しました。");
        }, "image/png");
    };

    return (
        <SimpleToolLayout
            containerRef={(el) => {
                containerRef = el;
            }}
            toolPath="/thumbnail-maker"
            nextActions={[
                { label: "立ち絵・人物 写真合成", href: "/photo-composite/" },
                { label: "透過画像に背景をつける", href: "/transparent-bg/" },
                { label: "フォント見比べ", href: "/font-preview/" },
            ]}
            title={title()}
            description={description()}
            preview={
                <section class="ba-card" aria-label="サムネイルプレビュー">
                    <div class="ba-card-body ba-stack-4">
                        <div
                            style={{
                                "border-radius": "var(--ba-radius-sm)",
                                overflow: "hidden",
                                border: "1px solid var(--ba-border)",
                                "background-color": "var(--ba-surface-2)",
                            }}
                        >
                            <canvas
                                ref={canvasRef}
                                width={previewSize().width}
                                height={previewSize().height}
                                aria-label="サムネイル編集キャンバス"
                                style={{
                                    width: "100%",
                                    height: "auto",
                                    display: "block",
                                    cursor: characters().length > 0 ? "grab" : "default",
                                    "touch-action": "none",
                                }}
                                onPointerDown={handlePointerDown}
                                onPointerMove={handlePointerMove}
                                onPointerUp={handlePointerUp}
                                onPointerCancel={handlePointerUp}
                            />
                        </div>

                        <Show when={statusMsg()}>
                            <p class="ba-text-xs" style={{ margin: 0, color: "var(--ba-text-muted)" }} role="status">
                                {statusMsg()}
                            </p>
                        </Show>

                        <div class="ba-flex ba-flex-wrap ba-items-center ba-justify-between ba-gap-2">
                            <button type="button" class="ba-btn ba-btn--sm ba-btn--primary" onClick={handleDownloadPng}>
                                PNGで保存 ({currentSize().width}×{currentSize().height})
                            </button>
                            <SnsShareIconBar links={shareLinks()} />
                        </div>
                    </div>
                </section>
            }
            controls={
                <section class="ba-card" aria-label="サムネイル設定">
                    <div class="ba-card-body ba-stack-4">
                        <div class="ba-stack-2">
                            <div class="ba-text-xs ba-font-bold">ワンタップ用途別テンプレート</div>
                            <div class="ba-flex ba-flex-wrap ba-gap-1.5" role="group" aria-label="用途別テンプレート">
                                <For each={THUMBNAIL_TEMPLATES}>
                                    {(tpl) => (
                                        <button
                                            type="button"
                                            class="ba-btn ba-btn--xs ba-btn--outline"
                                            onClick={() => applyTemplate(tpl)}
                                        >
                                            {tpl.label}
                                        </button>
                                    )}
                                </For>
                            </div>
                        </div>

                        <div class="ba-stack-2">
                            <div class="ba-text-xs ba-font-bold">立ち絵・背景を追加</div>
                            <div class="ba-flex ba-flex-wrap ba-gap-2">
                                <input
                                    ref={charInputRef}
                                    type="file"
                                    accept="image/*"
                                    multiple
                                    aria-label="立ち絵画像を追加"
                                    style={{ display: "none" }}
                                    onChange={handleCharacterUpload}
                                />
                                <button
                                    type="button"
                                    class="ba-btn ba-btn--sm ba-btn--primary"
                                    onClick={() => charInputRef?.click()}
                                >
                                    ＋ 立ち絵を追加
                                </button>
                                <input
                                    ref={bgInputRef}
                                    type="file"
                                    accept="image/*"
                                    aria-label="背景画像を選択"
                                    style={{ display: "none" }}
                                    onChange={handleBgUpload}
                                />
                                <button
                                    type="button"
                                    class="ba-btn ba-btn--sm ba-btn--outline"
                                    onClick={() => bgInputRef?.click()}
                                >
                                    背景画像を設定
                                </button>
                                <Show when={bgImage()}>
                                    <button
                                        type="button"
                                        class="ba-btn ba-btn--xs ba-btn--outline"
                                        onClick={() => setBgImage(null)}
                                    >
                                        背景画像を解除
                                    </button>
                                </Show>
                            </div>
                        </div>

                        <Show when={selectedChar()}>
                            <div
                                class="ba-stack-2"
                                style={{
                                    padding: "0.75rem",
                                    "border-radius": "var(--ba-radius-sm)",
                                    "background-color": "var(--ba-surface-2)",
                                    border: "1px solid var(--ba-border)",
                                }}
                            >
                                <div class="ba-flex ba-flex-wrap ba-items-center ba-justify-between ba-gap-2">
                                    <span class="ba-text-xs ba-font-bold">
                                        選択中の立ち絵: {selectedChar()?.name}
                                    </span>
                                    <div class="ba-flex ba-flex-wrap ba-gap-1">
                                        <button
                                            type="button"
                                            class="ba-btn ba-btn--xs ba-btn--outline"
                                            onClick={() => moveSelectedChar(1)}
                                        >
                                            前面へ
                                        </button>
                                        <button
                                            type="button"
                                            class="ba-btn ba-btn--xs ba-btn--outline"
                                            onClick={() => moveSelectedChar(-1)}
                                        >
                                            背面へ
                                        </button>
                                        <button
                                            type="button"
                                            class="ba-btn ba-btn--xs ba-btn--outline"
                                            onClick={() => updateSelectedChar({ flipX: !selectedChar()?.flipX })}
                                        >
                                            左右反転
                                        </button>
                                        <button
                                            type="button"
                                            class="ba-btn ba-btn--xs ba-btn--outline"
                                            onClick={removeSelectedChar}
                                        >
                                            削除
                                        </button>
                                    </div>
                                </div>
                                <div class="ba-grid-2">
                                    <label class="ba-flex ba-flex-col ba-gap-1 ba-text-xs">
                                        <span>サイズ ({Math.round((selectedChar()?.scale ?? 0.9) * 100)}%)</span>
                                        <input
                                            type="range"
                                            class="ba-range"
                                            min="0.2"
                                            max="2.0"
                                            step="0.02"
                                            aria-label="立ち絵サイズ"
                                            value={selectedChar()?.scale ?? 0.92}
                                            onInput={(e) =>
                                                updateSelectedChar({
                                                    scale: clampThumbnailNumber(Number(e.currentTarget.value), 0.2, 2.0, 0.92),
                                                })
                                            }
                                        />
                                    </label>
                                    <label class="ba-flex ba-flex-col ba-gap-1 ba-text-xs">
                                        <span>回転 ({selectedChar()?.rotationDeg ?? 0}°)</span>
                                        <input
                                            type="range"
                                            class="ba-range"
                                            min="-45"
                                            max="45"
                                            step="1"
                                            aria-label="立ち絵回転"
                                            value={selectedChar()?.rotationDeg ?? 0}
                                            onInput={(e) =>
                                                updateSelectedChar({
                                                    rotationDeg: clampThumbnailNumber(Number(e.currentTarget.value), -45, 45, 0),
                                                })
                                            }
                                        />
                                    </label>
                                    <label class="ba-flex ba-flex-col ba-gap-1 ba-text-xs">
                                        <span>フチ太さ ({selectedChar()?.outlinePx ?? 0} px)</span>
                                        <input
                                            type="range"
                                            class="ba-range"
                                            min="0"
                                            max="18"
                                            step="1"
                                            aria-label="立ち絵フチ太さ"
                                            value={selectedChar()?.outlinePx ?? 6}
                                            onInput={(e) =>
                                                updateSelectedChar({
                                                    outlinePx: clampThumbnailNumber(Number(e.currentTarget.value), 0, 18, 6),
                                                })
                                            }
                                        />
                                    </label>
                                    <label class="ba-flex ba-flex-col ba-gap-1 ba-text-xs">
                                        <span>不透明度 ({Math.round((selectedChar()?.opacity ?? 1) * 100)}%)</span>
                                        <input
                                            type="range"
                                            class="ba-range"
                                            min="0.1"
                                            max="1"
                                            step="0.05"
                                            aria-label="立ち絵不透明度"
                                            value={selectedChar()?.opacity ?? 1}
                                            onInput={(e) =>
                                                updateSelectedChar({
                                                    opacity: clampThumbnailNumber(Number(e.currentTarget.value), 0.1, 1, 1),
                                                })
                                            }
                                        />
                                    </label>
                                </div>
                                <div class="ba-grid-2">
                                    <label class="ba-field">
                                        <span class="ba-label">立ち絵フチ色</span>
                                        <input
                                            type="color"
                                            class="ba-input"
                                            aria-label="立ち絵フチ色"
                                            value={selectedChar()?.outlineColor ?? "#ffffff"}
                                            onInput={(e) => updateSelectedChar({ outlineColor: e.currentTarget.value })}
                                        />
                                    </label>
                                    <label class="ba-flex ba-flex-col ba-gap-1 ba-text-xs">
                                        <span>影の濃さ ({Math.round((selectedChar()?.shadowAlpha ?? 0.45) * 100)}%)</span>
                                        <input
                                            type="range"
                                            class="ba-range"
                                            min="0"
                                            max="1"
                                            step="0.05"
                                            aria-label="立ち絵の影"
                                            value={selectedChar()?.shadowAlpha ?? 0.45}
                                            onInput={(e) =>
                                                updateSelectedChar({
                                                    shadowAlpha: clampThumbnailNumber(Number(e.currentTarget.value), 0, 1, 0.45),
                                                })
                                            }
                                        />
                                    </label>
                                </div>
                            </div>
                        </Show>

                        <div class="ba-stack-2">
                            <div class="ba-text-xs ba-font-bold">フォント（任意指定・ファイル読込対応）</div>
                            <div class="ba-flex ba-flex-wrap ba-gap-1.5" role="group" aria-label="フォント選択">
                                <For each={allFonts()}>
                                    {(f) => (
                                        <button
                                            type="button"
                                            class={`ba-btn ba-btn--xs ${selectedFontId() === f.id ? "ba-btn--primary" : "ba-btn--outline"}`}
                                            onClick={() => setSelectedFontId(f.id)}
                                        >
                                            {f.label}
                                        </button>
                                    )}
                                </For>
                            </div>
                            <form
                                onSubmit={handleAddCustomFontName}
                                class="ba-flex ba-gap-2"
                                {...{
                                    toolname: "set_thumbnail_font",
                                    tooldescription: "サムネイル文字に任意のフォント名を指定します",
                                }}
                            >
                                <input
                                    type="text"
                                    class="ba-input"
                                    aria-label="任意のフォント名"
                                    placeholder="例: Noto Sans JP, Dela Gothic One"
                                    value={customFontInput()}
                                    onInput={(e) => setCustomFontInput(e.currentTarget.value)}
                                />
                                <button type="submit" class="ba-btn ba-btn--xs ba-btn--primary" style={{ "white-space": "nowrap" }}>
                                    適用
                                </button>
                            </form>
                            <div>
                                <input
                                    ref={fontFileInputRef}
                                    type="file"
                                    accept=".ttf,.otf,.woff,.woff2,font/ttf,font/otf,font/woff,font/woff2"
                                    aria-label="フォントファイルを読み込む"
                                    style={{ display: "none" }}
                                    onChange={handleFontFileUpload}
                                />
                                <button
                                    type="button"
                                    class="ba-btn ba-btn--xs ba-btn--outline"
                                    onClick={() => fontFileInputRef?.click()}
                                >
                                    フォントファイル読込 (.ttf / .otf / .woff2)
                                </button>
                            </div>
                        </div>

                        <div class="ba-stack-2">
                            <div class="ba-text-xs ba-font-bold">出力サイズ・背景テーマ</div>
                            <div class="ba-flex ba-flex-wrap ba-gap-1.5" role="group" aria-label="出力サイズ">
                                <For each={THUMBNAIL_SIZE_PRESETS}>
                                    {(preset) => (
                                        <button
                                            type="button"
                                            class={`ba-btn ba-btn--xs ${sizeId() === preset.id ? "ba-btn--primary" : "ba-btn--outline"}`}
                                            onClick={() => setSizeId(preset.id)}
                                        >
                                            {preset.label}
                                        </button>
                                    )}
                                </For>
                            </div>
                            <div class="ba-flex ba-flex-wrap ba-gap-1.5" role="group" aria-label="背景テーマ">
                                <For each={THUMBNAIL_BG_PRESETS}>
                                    {(preset) => (
                                        <button
                                            type="button"
                                            class={`ba-btn ba-btn--xs ${bgPresetId() === preset.id ? "ba-btn--primary" : "ba-btn--outline"}`}
                                            onClick={() => applyBgPreset(preset.id)}
                                        >
                                            {preset.label}
                                        </button>
                                    )}
                                </For>
                                <button
                                    type="button"
                                    class={`ba-btn ba-btn--xs ${showSpeedLines() ? "ba-btn--primary" : "ba-btn--outline"}`}
                                    onClick={() => setShowSpeedLines((v) => !v)}
                                >
                                    集中線 {showSpeedLines() ? "ON" : "OFF"}
                                </button>
                            </div>
                        </div>

                        <label class="ba-field">
                            <span class="ba-label">上部バッジ</span>
                            <input
                                type="text"
                                class="ba-input"
                                aria-label="上部バッジ"
                                value={badgeText()}
                                onInput={(e) => setBadgeText(e.currentTarget.value)}
                            />
                        </label>

                        <label class="ba-field">
                            <span class="ba-label">メインタイトル（改行可）</span>
                            <textarea
                                class="ba-textarea"
                                rows={2}
                                aria-label="メインタイトル"
                                value={titleText()}
                                onInput={(e) => setTitleText(e.currentTarget.value)}
                            />
                        </label>

                        <div class="ba-flex ba-flex-wrap ba-gap-1.5" role="group" aria-label="文字配置">
                            <For each={["left", "center", "right"] as ThumbnailTextAlign[]}>
                                {(al) => (
                                    <button
                                        type="button"
                                        class={`ba-btn ba-btn--xs ${textAlign() === al ? "ba-btn--primary" : "ba-btn--outline"}`}
                                        onClick={() => setTextAlign(al)}
                                    >
                                        {al === "left" ? "左寄せ" : al === "center" ? "中央" : "右寄せ"}
                                    </button>
                                )}
                            </For>
                            <For each={["top", "middle", "bottom"] as ThumbnailTextVertical[]}>
                                {(vt) => (
                                    <button
                                        type="button"
                                        class={`ba-btn ba-btn--xs ${textVertical() === vt ? "ba-btn--primary" : "ba-btn--outline"}`}
                                        onClick={() => setTextVertical(vt)}
                                    >
                                        {vt === "top" ? "上" : vt === "middle" ? "中" : "下"}
                                    </button>
                                )}
                            </For>
                        </div>

                        <details class="ba-details">
                            <summary>詳細設定（文字装飾・位置微調整・背景色・ビネット）</summary>
                            <div class="ba-stack-3" style={{ "margin-top": "0.75rem" }}>
                                <label class="ba-field">
                                    <span class="ba-label">サブタイトル</span>
                                    <input
                                        type="text"
                                        class="ba-input"
                                        aria-label="サブタイトル"
                                        value={subtitleText()}
                                        onInput={(e) => setSubtitleText(e.currentTarget.value)}
                                    />
                                </label>
                                <div class="ba-grid-3">
                                    <label class="ba-field">
                                        <span class="ba-label">文字色</span>
                                        <input
                                            type="color"
                                            class="ba-input"
                                            aria-label="文字色"
                                            value={titleColor()}
                                            onInput={(e) => setTitleColor(e.currentTarget.value)}
                                        />
                                    </label>
                                    <label class="ba-field">
                                        <span class="ba-label">文字フチ色</span>
                                        <input
                                            type="color"
                                            class="ba-input"
                                            aria-label="文字フチ色"
                                            value={titleOutlineColor()}
                                            onInput={(e) => setTitleOutlineColor(e.currentTarget.value)}
                                        />
                                    </label>
                                    <label class="ba-field">
                                        <span class="ba-label">外側フチ色</span>
                                        <input
                                            type="color"
                                            class="ba-input"
                                            aria-label="外側フチ色"
                                            value={titleOuterOutlineColor()}
                                            onInput={(e) => setTitleOuterOutlineColor(e.currentTarget.value)}
                                        />
                                    </label>
                                </div>
                                <div class="ba-flex ba-flex-wrap ba-items-center ba-gap-2">
                                    <button
                                        type="button"
                                        class={`ba-btn ba-btn--xs ${titleUseGradient() ? "ba-btn--primary" : "ba-btn--outline"}`}
                                        onClick={() => setTitleUseGradient((v) => !v)}
                                    >
                                        文字グラデ {titleUseGradient() ? "ON" : "OFF"}
                                    </button>
                                    <Show when={titleUseGradient()}>
                                        <label class="ba-flex ba-items-center ba-gap-1 ba-text-xs">
                                            <span>グラデ終点色</span>
                                            <input
                                                type="color"
                                                aria-label="文字グラデ終点色"
                                                value={titleGradientEnd()}
                                                onInput={(e) => setTitleGradientEnd(e.currentTarget.value)}
                                            />
                                        </label>
                                    </Show>
                                </div>
                                <div class="ba-grid-2">
                                    <label class="ba-flex ba-flex-col ba-gap-1 ba-text-xs">
                                        <span>文字サイズ ({Math.round(titleSizeRatio() * 100)}%)</span>
                                        <input
                                            type="range"
                                            class="ba-range"
                                            min="0.06"
                                            max="0.2"
                                            step="0.01"
                                            aria-label="文字サイズ"
                                            value={titleSizeRatio()}
                                            onInput={(e) =>
                                                setTitleSizeRatio(clampThumbnailNumber(Number(e.currentTarget.value), 0.06, 0.2, 0.11))
                                            }
                                        />
                                    </label>
                                    <label class="ba-flex ba-flex-col ba-gap-1 ba-text-xs">
                                        <span>外側フチ太さ ({titleOuterOutlinePx()} px)</span>
                                        <input
                                            type="range"
                                            class="ba-range"
                                            min="0"
                                            max="14"
                                            step="1"
                                            aria-label="外側フチ太さ"
                                            value={titleOuterOutlinePx()}
                                            onInput={(e) =>
                                                setTitleOuterOutlinePx(clampThumbnailNumber(Number(e.currentTarget.value), 0, 14, 0))
                                            }
                                        />
                                    </label>
                                    <label class="ba-flex ba-flex-col ba-gap-1 ba-text-xs">
                                        <span>文字の傾き ({titleSkewDeg()}°)</span>
                                        <input
                                            type="range"
                                            class="ba-range"
                                            min="-20"
                                            max="20"
                                            step="1"
                                            aria-label="文字の傾き"
                                            value={titleSkewDeg()}
                                            onInput={(e) =>
                                                setTitleSkewDeg(clampThumbnailNumber(Number(e.currentTarget.value), -20, 20, 0))
                                            }
                                        />
                                    </label>
                                    <label class="ba-flex ba-flex-col ba-gap-1 ba-text-xs">
                                        <span>行間 ({titleLineHeight().toFixed(2)})</span>
                                        <input
                                            type="range"
                                            class="ba-range"
                                            min="0.9"
                                            max="1.7"
                                            step="0.02"
                                            aria-label="行間"
                                            value={titleLineHeight()}
                                            onInput={(e) =>
                                                setTitleLineHeight(clampThumbnailNumber(Number(e.currentTarget.value), 0.9, 1.7, 1.18))
                                            }
                                        />
                                    </label>
                                    <label class="ba-flex ba-flex-col ba-gap-1 ba-text-xs">
                                        <span>文字X位置 ({textOffsetXPercent()}%)</span>
                                        <input
                                            type="range"
                                            class="ba-range"
                                            min="-35"
                                            max="35"
                                            step="1"
                                            aria-label="文字X位置"
                                            value={textOffsetXPercent()}
                                            onInput={(e) =>
                                                setTextOffsetXPercent(clampThumbnailNumber(Number(e.currentTarget.value), -35, 35, 0))
                                            }
                                        />
                                    </label>
                                    <label class="ba-flex ba-flex-col ba-gap-1 ba-text-xs">
                                        <span>文字Y位置 ({textOffsetYPercent()}%)</span>
                                        <input
                                            type="range"
                                            class="ba-range"
                                            min="-35"
                                            max="35"
                                            step="1"
                                            aria-label="文字Y位置"
                                            value={textOffsetYPercent()}
                                            onInput={(e) =>
                                                setTextOffsetYPercent(clampThumbnailNumber(Number(e.currentTarget.value), -35, 35, 0))
                                            }
                                        />
                                    </label>
                                </div>
                                <div class="ba-grid-3">
                                    <label class="ba-field">
                                        <span class="ba-label">背景色1</span>
                                        <input
                                            type="color"
                                            class="ba-input"
                                            aria-label="背景色1"
                                            value={bgColorA()}
                                            onInput={(e) => setBgColorA(e.currentTarget.value)}
                                        />
                                    </label>
                                    <label class="ba-field">
                                        <span class="ba-label">背景色2</span>
                                        <input
                                            type="color"
                                            class="ba-input"
                                            aria-label="背景色2"
                                            value={bgColorB()}
                                            onInput={(e) => setBgColorB(e.currentTarget.value)}
                                        />
                                    </label>
                                    <label class="ba-field">
                                        <span class="ba-label">バッジ・集中線色</span>
                                        <input
                                            type="color"
                                            class="ba-input"
                                            aria-label="バッジ・集中線色"
                                            value={accentColor()}
                                            onInput={(e) => {
                                                setAccentColor(e.currentTarget.value);
                                                setBadgeBgColor(e.currentTarget.value);
                                            }}
                                        />
                                    </label>
                                </div>
                                <div class="ba-grid-2">
                                    <label class="ba-flex ba-flex-col ba-gap-1 ba-text-xs">
                                        <span>背景ぼかし ({bgBlurPx()} px)</span>
                                        <input
                                            type="range"
                                            class="ba-range"
                                            min="0"
                                            max="24"
                                            step="1"
                                            aria-label="背景ぼかし"
                                            value={bgBlurPx()}
                                            onInput={(e) =>
                                                setBgBlurPx(clampThumbnailNumber(Number(e.currentTarget.value), 0, 24, 0))
                                            }
                                        />
                                    </label>
                                    <label class="ba-flex ba-flex-col ba-gap-1 ba-text-xs">
                                        <span>背景の暗さ ({Math.round(bgDimAlpha() * 100)}%)</span>
                                        <input
                                            type="range"
                                            class="ba-range"
                                            min="0"
                                            max="0.8"
                                            step="0.05"
                                            aria-label="背景の暗さ"
                                            value={bgDimAlpha()}
                                            onInput={(e) =>
                                                setBgDimAlpha(clampThumbnailNumber(Number(e.currentTarget.value), 0, 0.8, 0.15))
                                            }
                                        />
                                    </label>
                                    <label class="ba-flex ba-flex-col ba-gap-1 ba-text-xs">
                                        <span>周辺減光ビネット ({Math.round(vignetteAlpha() * 100)}%)</span>
                                        <input
                                            type="range"
                                            class="ba-range"
                                            min="0"
                                            max="0.8"
                                            step="0.05"
                                            aria-label="周辺減光ビネット"
                                            value={vignetteAlpha()}
                                            onInput={(e) =>
                                                setVignetteAlpha(clampThumbnailNumber(Number(e.currentTarget.value), 0, 0.8, 0.2))
                                            }
                                        />
                                    </label>
                                    <label class="ba-flex ba-flex-col ba-gap-1 ba-text-xs">
                                        <span>集中線の濃さ ({Math.round(speedLineAlpha() * 100)}%)</span>
                                        <input
                                            type="range"
                                            class="ba-range"
                                            min="0.05"
                                            max="0.6"
                                            step="0.05"
                                            aria-label="集中線の濃さ"
                                            value={speedLineAlpha()}
                                            onInput={(e) =>
                                                setSpeedLineAlpha(clampThumbnailNumber(Number(e.currentTarget.value), 0.05, 0.6, 0.18))
                                            }
                                        />
                                    </label>
                                </div>
                                <div class="ba-flex ba-flex-wrap ba-gap-1.5" role="group" aria-label="文字の太さ">
                                    {[400, 700, 900].map((w) => (
                                        <button
                                            type="button"
                                            class={`ba-btn ba-btn--xs ${titleWeight() === w ? "ba-btn--primary" : "ba-btn--outline"}`}
                                            onClick={() => setTitleWeight(w)}
                                        >
                                            太さ {w}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </details>
                    </div>
                </section>
            }
        />
    );
}
