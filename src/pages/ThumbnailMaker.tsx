import { createEffect, createMemo, createSignal, For, onSettled, Show } from "solid-js";
import { SimpleToolLayout, SnsShareIconBar } from "../components/SimpleToolLayout";
import { usePageI18n } from "../i18n/index";
import { trackEvent } from "../utils/analytics";
import { playPageEntrance } from "../utils/animations";
import { formatCustomFontFamily, sanitizeFontFamilyInput } from "../utils/fontPreview";
import { buildSnsShareLinks, downloadBlobAsFile } from "../utils/snsShare";
import {
    buildSubjectForegroundCanvas,
    clampThumbnailNumber,
    renderThumbnailToCanvas,
    THUMBNAIL_FONT_PRESETS,
    THUMBNAIL_SIZE_PRESETS,
    THUMBNAIL_TEMPLATES,
    type DepthMapData,
    type ThumbnailFontPreset,
    type ThumbnailSizeId,
    type ThumbnailTemplatePreset,
    type ThumbnailTextAlign,
    type ThumbnailTextVertical,
} from "../utils/thumbnailMaker";

interface LoadedFontItem extends ThumbnailFontPreset {
    fontFace?: FontFace;
}

const THUMB_STORAGE_KEY = "ba_thumbnail_maker_prefs_v2";

function loadThumbPrefs(): Partial<{
    sizeId: ThumbnailSizeId;
    selectedFontId: string;
    textBehindSubject: boolean;
}> {
    try {
        const raw = localStorage.getItem(THUMB_STORAGE_KEY);
        return raw ? JSON.parse(raw) : {};
    } catch {
        return {};
    }
}

export default function ThumbnailMaker() {
    let containerRef: HTMLDivElement | undefined;
    let canvasRef: HTMLCanvasElement | undefined;
    let photoInputRef: HTMLInputElement | undefined;
    let fontFileInputRef: HTMLInputElement | undefined;
    let nextFontId = 0;

    const { title, description } = usePageI18n("/thumbnail-maker", {
        defaultTitle: "被写体検出サムネイル作成ツール",
        defaultDescription:
            "写真内の人物やモノをブラウザ内AIで自動検出し、文字を被写体の裏面に回り込ませて立体的なYouTube・SNSサムネイルを作成・PNG保存できる無料ツールです。",
    });

    const savedPrefs = loadThumbPrefs();
    const [sizeId, setSizeId] = createSignal<ThumbnailSizeId>(savedPrefs.sizeId ?? "yt-hd");
    const [sourceImage, setSourceImage] = createSignal<HTMLImageElement | null>(null);
    const [depthMap, setDepthMap] = createSignal<DepthMapData | null>(null);
    const [isAnalyzing, setIsAnalyzing] = createSignal(false);
    const [textBehindSubject, setTextBehindSubject] = createSignal(savedPrefs.textBehindSubject ?? true);
    const [depthThreshold, setDepthThreshold] = createSignal(0.55);
    const [depthFeather, setDepthFeather] = createSignal(0.04);

    const [bgDimAlpha, setBgDimAlpha] = createSignal(0.1);
    const [vignetteAlpha, setVignetteAlpha] = createSignal(0.15);

    const [customFonts, setCustomFonts] = createSignal<LoadedFontItem[]>([]);
    const [selectedFontId, setSelectedFontId] = createSignal(savedPrefs.selectedFontId ?? THUMBNAIL_FONT_PRESETS[0].id);
    const [customFontInput, setCustomFontInput] = createSignal("");

    const [badgeText, setBadgeText] = createSignal("SPECIAL");
    const [badgeBgColor, setBadgeBgColor] = createSignal("#e11d48");
    const [badgeTextColor, setBadgeTextColor] = createSignal("#ffffff");
    const [titleText, setTitleText] = createSignal("BEHIND\nSUBJECT");
    const [subtitleText, setSubtitleText] = createSignal("人物・モノの背後に文字を回り込ませる");
    const [titleColor, setTitleColor] = createSignal("#ffffff");
    const [titleUseGradient, setTitleUseGradient] = createSignal(false);
    const [titleGradientEnd, setTitleGradientEnd] = createSignal("#fde047");
    const [titleOutlineColor, setTitleOutlineColor] = createSignal("#0f172a");
    const [titleOuterOutlineColor, setTitleOuterOutlineColor] = createSignal("#ffffff");
    const [titleOuterOutlinePx, setTitleOuterOutlinePx] = createSignal(0);
    const [titleSizeRatio, setTitleSizeRatio] = createSignal(0.16);
    const [titleWeight, setTitleWeight] = createSignal(900);
    const [titleLineHeight, setTitleLineHeight] = createSignal(1.05);
    const [titleSkewDeg, setTitleSkewDeg] = createSignal(0);
    const [textAlign, setTextAlign] = createSignal<ThumbnailTextAlign>("center");
    const [textVertical, setTextVertical] = createSignal<ThumbnailTextVertical>("middle");
    const [textOffsetXPercent, setTextOffsetXPercent] = createSignal(0);
    const [textOffsetYPercent, setTextOffsetYPercent] = createSignal(0);
    const [statusMsg, setStatusMsg] = createSignal("");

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
    const shareLinks = createMemo(() =>
        buildSnsShareLinks(`${title()} | BlossomsArchive Tools`, "/thumbnail-maker/"),
    );

    const previewSubjectCanvas = createMemo(() => {
        const img = sourceImage();
        const dm = depthMap();
        const psz = previewSize();
        if (!img || !dm || !textBehindSubject()) return null;
        return buildSubjectForegroundCanvas(
            img,
            dm,
            depthThreshold(),
            depthFeather(),
            psz.width,
            psz.height,
        );
    });

    createEffect(
        () => ({
            s: sizeId(),
            f: selectedFontId(),
            b: textBehindSubject(),
        }),
        (prefs) => {
            try {
                localStorage.setItem(
                    THUMB_STORAGE_KEY,
                    JSON.stringify({
                        sizeId: prefs.s,
                        selectedFontId: prefs.f,
                        textBehindSubject: prefs.b,
                    }),
                );
            } catch {
                // ignore storage error
            }
        },
    );

    createEffect(
        () => ({
            psz: previewSize(),
            srcImg: sourceImage(),
            subjCanvas: previewSubjectCanvas(),
            behind: textBehindSubject(),
            dim: bgDimAlpha(),
            vig: vignetteAlpha(),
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
                renderThumbnailToCanvas(ctx, {
                    width: deps.psz.width,
                    height: deps.psz.height,
                    sourceImage: deps.srcImg,
                    subjectCanvas: deps.subjCanvas,
                    textBehindSubject: deps.behind,
                    bgDimAlpha: deps.dim,
                    vignetteAlpha: deps.vig,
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

    const runSubjectDepthDetection = async (img: HTMLImageElement) => {
        setIsAnalyzing(true);
        setStatusMsg("ブラウザ内AIで人物・モノの奥行きを検出しています...");
        try {
            const workCanvas = document.createElement("canvas");
            const maxSide = 518;
            const ratio = Math.min(1, maxSide / Math.max(1, img.naturalWidth, img.naturalHeight));
            workCanvas.width = Math.max(16, Math.round(img.naturalWidth * ratio));
            workCanvas.height = Math.max(16, Math.round(img.naturalHeight * ratio));
            const wctx = workCanvas.getContext("2d");
            if (!wctx) throw new Error("Canvas context unavailable");
            wctx.drawImage(img, 0, 0, workCanvas.width, workCanvas.height);

            const { estimateDepthMapFromCanvas } = await import("../utils/arDepthEstimator");
            const estimated = await estimateDepthMapFromCanvas(workCanvas, (msg) => setStatusMsg(msg));
            setDepthMap({
                width: estimated.width,
                height: estimated.height,
                data: estimated.data,
            });
            setTextBehindSubject(true);
            setStatusMsg("被写体を検出しました！「被写体のしきい値」で文字の回り込み範囲を調整できます。");
        } catch {
            setStatusMsg("AI解析の初期化に失敗しました（通常の前面テキストとして利用できます）。");
        } finally {
            setIsAnalyzing(false);
        }
    };

    const handlePhotoUpload = (e: Event) => {
        const input = e.currentTarget as HTMLInputElement;
        const file = input.files?.[0];
        if (!file) return;
        const url = URL.createObjectURL(file);
        objectUrls.push(url);
        const img = new Image();
        img.onload = () => {
            setSourceImage(img);
            setDepthMap(null);
            void runSubjectDepthDetection(img);
        };
        img.onerror = () => {
            setStatusMsg("画像の読み込みに失敗しました。");
        };
        img.src = url;
        input.value = "";
    };

    const applyTemplate = (tpl: ThumbnailTemplatePreset) => {
        setSelectedFontId(tpl.fontId);
        setBadgeText(tpl.badgeText);
        setTitleText(tpl.titleText);
        setSubtitleText(tpl.subtitleText);
        setTitleColor(tpl.titleColor);
        setTitleUseGradient(tpl.titleUseGradient);
        setTitleGradientEnd(tpl.titleGradientEnd);
        setTitleOutlineColor(tpl.titleOutlineColor);
        setTitleSkewDeg(tpl.titleSkewDeg);
        setTextVertical(tpl.textVertical);
        setStatusMsg(`テンプレート「${tpl.label}」を適用しました。`);
    };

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

    const handleDownloadPng = () => {
        const sz = currentSize();
        const exportCanvas = document.createElement("canvas");
        exportCanvas.width = sz.width;
        exportCanvas.height = sz.height;
        const ctx = exportCanvas.getContext("2d");
        if (!ctx) return;

        const img = sourceImage();
        const dm = depthMap();
        const fullSubjectCanvas =
            img && dm && textBehindSubject()
                ? buildSubjectForegroundCanvas(
                      img,
                      dm,
                      depthThreshold(),
                      depthFeather(),
                      sz.width,
                      sz.height,
                  )
                : null;

        renderThumbnailToCanvas(ctx, {
            width: sz.width,
            height: sz.height,
            sourceImage: img,
            subjectCanvas: fullSubjectCanvas,
            textBehindSubject: textBehindSubject(),
            bgDimAlpha: bgDimAlpha(),
            vignetteAlpha: vignetteAlpha(),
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
                { label: "フォント見比べ", href: "/font-preview/" },
                { label: "SNS投稿文字数チェック", href: "/sns-post-checker/" },
                { label: "透過画像に背景をつける", href: "/transparent-bg/" },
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
                                }}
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
                            <div class="ba-text-xs ba-font-bold">1. 写真を選択（人物・モノをAI自動検出）</div>
                            <div class="ba-flex ba-flex-wrap ba-gap-2">
                                <input
                                    ref={photoInputRef}
                                    type="file"
                                    accept="image/*"
                                    aria-label="写真を選択"
                                    style={{ display: "none" }}
                                    onChange={handlePhotoUpload}
                                />
                                <button
                                    type="button"
                                    class="ba-btn ba-btn--sm ba-btn--primary"
                                    disabled={isAnalyzing()}
                                    onClick={() => photoInputRef?.click()}
                                >
                                    {isAnalyzing() ? "AI検出中..." : "写真を選ぶ（人物・モノ）"}
                                </button>
                                <Show when={sourceImage()}>
                                    <button
                                        type="button"
                                        class={`ba-btn ba-btn--sm ${textBehindSubject() ? "ba-btn--primary" : "ba-btn--outline"}`}
                                        onClick={() => setTextBehindSubject((v) => !v)}
                                    >
                                        文字を裏面に回り込ませる: {textBehindSubject() ? "ON" : "OFF"}
                                    </button>
                                </Show>
                            </div>
                        </div>

                        <Show when={depthMap() && textBehindSubject()}>
                            <div
                                class="ba-grid-2"
                                style={{
                                    padding: "0.75rem",
                                    "border-radius": "var(--ba-radius-sm)",
                                    "background-color": "var(--ba-surface-2)",
                                    border: "1px solid var(--ba-border)",
                                }}
                            >
                                <label class="ba-flex ba-flex-col ba-gap-1 ba-text-xs">
                                    <span>被写体のしきい値 ({Math.round(depthThreshold() * 100)}%)</span>
                                    <input
                                        type="range"
                                        class="ba-range"
                                        min="0.1"
                                        max="0.9"
                                        step="0.02"
                                        aria-label="被写体のしきい値"
                                        value={depthThreshold()}
                                        onInput={(e) =>
                                            setDepthThreshold(clampThumbnailNumber(Number(e.currentTarget.value), 0.1, 0.9, 0.55))
                                        }
                                    />
                                </label>
                                <label class="ba-flex ba-flex-col ba-gap-1 ba-text-xs">
                                    <span>境界ぼかし ({Math.round(depthFeather() * 100)}%)</span>
                                    <input
                                        type="range"
                                        class="ba-range"
                                        min="0.01"
                                        max="0.2"
                                        step="0.01"
                                        aria-label="境界ぼかし"
                                        value={depthFeather()}
                                        onInput={(e) =>
                                            setDepthFeather(clampThumbnailNumber(Number(e.currentTarget.value), 0.01, 0.2, 0.04))
                                        }
                                    />
                                </label>
                            </div>
                        </Show>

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
                            <div class="ba-text-xs ba-font-bold">出力サイズ</div>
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
                            <summary>詳細設定（文字装飾・位置微調整・背景暗さ・ビネット）</summary>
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
                                            max="0.26"
                                            step="0.01"
                                            aria-label="文字サイズ"
                                            value={titleSizeRatio()}
                                            onInput={(e) =>
                                                setTitleSizeRatio(clampThumbnailNumber(Number(e.currentTarget.value), 0.06, 0.26, 0.16))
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
                                            min="0.85"
                                            max="1.7"
                                            step="0.02"
                                            aria-label="行間"
                                            value={titleLineHeight()}
                                            onInput={(e) =>
                                                setTitleLineHeight(clampThumbnailNumber(Number(e.currentTarget.value), 0.85, 1.7, 1.05))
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
                                                setBgDimAlpha(clampThumbnailNumber(Number(e.currentTarget.value), 0, 0.8, 0.1))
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
                                                setVignetteAlpha(clampThumbnailNumber(Number(e.currentTarget.value), 0, 0.8, 0.15))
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
