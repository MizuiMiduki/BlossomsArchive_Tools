import { For, Show, createEffect, createSignal, onSettled } from "solid-js";
import { SimpleToolLayout } from "../components/SimpleToolLayout";
import { usePageI18n } from "../i18n/index";
import { playPageEntrance } from "../utils/animations";
import {
    FONT_COMPARE_PRESETS,
    FONT_SAMPLE_TEXTS,
    clampFontNumber,
    formatCustomFontFamily,
    sanitizeFontFamilyInput,
    type FontComparePreset,
} from "../utils/fontPreview";

interface CustomFontItem extends FontComparePreset {
    fontFace?: FontFace;
}

const FONT_PREVIEW_STORAGE_KEY = "ba_font_preview_prefs_v1";

function loadFontPreviewPrefs(): Partial<{
    sampleText: string;
    fontSizePx: number;
    fontWeight: number;
    letterSpacingEm: number;
}> {
    try {
        const raw = localStorage.getItem(FONT_PREVIEW_STORAGE_KEY);
        return raw ? JSON.parse(raw) : {};
    } catch {
        return {};
    }
}

export default function FontPreview() {
    const { title, description } = usePageI18n("/font-preview", {
        defaultTitle: "フォント見比べ・文字サイズ確認",
        defaultDescription:
            "游ゴシック・ヒラギノ・メイリオ・明朝・等幅や任意の指定フォント・フォントファイル（TTF/OTF/WOFF2）に文章を入力し、太さ・文字サイズ・行間を並べて見比べられる無料ツールです。",
    });

    let containerRef: HTMLDivElement | undefined;
    let fileInputRef: HTMLInputElement | undefined;
    let nextCustomId = 0;
    const savedFontPrefs = loadFontPreviewPrefs();
    const [sampleText, setSampleText] = createSignal(savedFontPrefs.sampleText ?? FONT_SAMPLE_TEXTS[0].text);
    const [fontSizePx, setFontSizePx] = createSignal(
        clampFontNumber(Number(savedFontPrefs.fontSizePx ?? 24), 12, 56, 24),
    );
    const [fontWeight, setFontWeight] = createSignal(
        [400, 500, 700, 900].includes(Number(savedFontPrefs.fontWeight)) ? Number(savedFontPrefs.fontWeight) : 500,
    );
    const [letterSpacingEm, setLetterSpacingEm] = createSignal(
        clampFontNumber(Number(savedFontPrefs.letterSpacingEm ?? 0), -0.05, 0.3, 0),
    );
    const [customFontInput, setCustomFontInput] = createSignal("");
    const [customFonts, setCustomFonts] = createSignal<CustomFontItem[]>([]);
    const [fontStatus, setFontStatus] = createSignal("");

    createEffect(
        () => ({
            t: sampleText(),
            s: fontSizePx(),
            w: fontWeight(),
            l: letterSpacingEm(),
        }),
        (prefs) => {
            try {
                localStorage.setItem(
                    FONT_PREVIEW_STORAGE_KEY,
                    JSON.stringify({
                        sampleText: prefs.t,
                        fontSizePx: prefs.s,
                        fontWeight: prefs.w,
                        letterSpacingEm: prefs.l,
                    }),
                );
            } catch {
                // ignore storage error
            }
        },
    );

    onSettled(() => {
        if (containerRef) playPageEntrance(containerRef, ".ba-card");
        return () => {
            for (const item of customFonts()) {
                if (item.fontFace && typeof document !== "undefined" && document.fonts) {
                    document.fonts.delete(item.fontFace);
                }
            }
        };
    });

    const handleAddCustomFontName = (e: Event) => {
        e.preventDefault();
        const clean = sanitizeFontFamilyInput(customFontInput());
        if (!clean) {
            setFontStatus("フォント名を入力してください。");
            return;
        }
        const cssFamily = formatCustomFontFamily(clean);
        nextCustomId += 1;
        const id = `custom-name-${Date.now()}-${nextCustomId}`;
        setCustomFonts((prev) => [
            {
                id,
                label: clean,
                fontFamily: cssFamily,
                category: "指定フォント",
            },
            ...prev,
        ]);
        setCustomFontInput("");
        setFontStatus(`「${clean}」を比較一覧に追加しました。`);
    };

    const handleFontFileUpload = async (e: Event) => {
        const input = e.currentTarget as HTMLInputElement;
        const files = input.files;
        if (!files || files.length === 0) return;

        let addedCount = 0;
        for (const file of Array.from(files)) {
            const baseName = file.name.replace(/\.(ttf|otf|woff2?|eot)$/i, "") || "CustomFont";
            nextCustomId += 1;
            const uniqueFamily = `BA_Custom_${Date.now()}_${nextCustomId}`;
            try {
                if (typeof FontFace !== "undefined" && typeof document !== "undefined" && document.fonts) {
                    const buffer = await file.arrayBuffer();
                    const face = new FontFace(uniqueFamily, buffer);
                    const loaded = await face.load();
                    document.fonts.add(loaded);
                    setCustomFonts((prev) => [
                        {
                            id: uniqueFamily,
                            label: baseName,
                            fontFamily: `"${uniqueFamily}", sans-serif`,
                            category: "ファイル読込",
                            fontFace: loaded,
                        },
                        ...prev,
                    ]);
                    addedCount++;
                } else {
                    setCustomFonts((prev) => [
                        {
                            id: uniqueFamily,
                            label: baseName,
                            fontFamily: formatCustomFontFamily(baseName),
                            category: "ファイル読込",
                        },
                        ...prev,
                    ]);
                    addedCount++;
                }
            } catch {
                setFontStatus(`「${file.name}」の読み込みに失敗しました。対応形式（TTF / OTF / WOFF / WOFF2）をご確認ください。`);
            }
        }
        if (addedCount > 0) {
            setFontStatus(`${addedCount}件のフォントファイルを比較一覧に追加しました。`);
        }
        input.value = "";
    };

    const removeCustomFont = (id: string) => {
        setCustomFonts((prev) => {
            const target = prev.find((item) => item.id === id);
            if (target?.fontFace && typeof document !== "undefined" && document.fonts) {
                document.fonts.delete(target.fontFace);
            }
            return prev.filter((item) => item.id !== id);
        });
    };

    return (
        <SimpleToolLayout
            containerRef={(el) => {
                containerRef = el;
            }}
            toolPath="/font-preview"
            nextActions={[
                { label: "コントラストチェッカー", href: "/contrast-checker/" },
                { label: "カラーパレット抽出", href: "/color-palette/" },
                { label: "SNSプロフィール画像", href: "/sns-profile-maker/" },
            ]}
            title={title()}
            description={description()}
            preview={
                <section class="ba-card" aria-label="フォント比較一覧">
                    <div class="ba-card-body" style={{ display: "flex", "flex-direction": "column", gap: "0.75rem" }}>
                        <h2 class="ba-text-base ba-font-semibold">フォント見比べプレビュー</h2>

                        <For each={customFonts()}>
                            {(preset) => (
                                <div
                                    style={{
                                        padding: "0.85rem 1rem",
                                        "border-radius": "var(--ba-radius-sm)",
                                        "background-color": "var(--ba-surface-2)",
                                        border: "1px solid var(--ba-primary)",
                                        display: "flex",
                                        "flex-direction": "column",
                                        gap: "0.35rem",
                                    }}
                                >
                                    <div class="ba-flex ba-items-center ba-justify-between ba-gap-2">
                                        <span class="ba-text-xs ba-font-bold">{preset.label}</span>
                                        <div class="ba-flex ba-items-center ba-gap-1.5">
                                            <span class="ba-badge ba-badge--primary">{preset.category}</span>
                                            <button
                                                type="button"
                                                class="ba-btn ba-btn--xs ba-btn--outline"
                                                aria-label={`${preset.label} を一覧から削除`}
                                                onClick={() => removeCustomFont(preset.id)}
                                            >
                                                削除
                                            </button>
                                        </div>
                                    </div>
                                    <div
                                        style={{
                                            "font-family": preset.fontFamily,
                                            "font-size": `${fontSizePx()}px`,
                                            "font-weight": fontWeight(),
                                            "letter-spacing": `${letterSpacingEm()}em`,
                                            "line-height": "1.45",
                                            "word-break": "break-word",
                                        }}
                                    >
                                        {sampleText() || "サンプルテキストを入力してください"}
                                    </div>
                                </div>
                            )}
                        </For>

                        <For each={FONT_COMPARE_PRESETS}>
                            {(preset) => (
                                <div
                                    style={{
                                        padding: "0.85rem 1rem",
                                        "border-radius": "var(--ba-radius-sm)",
                                        "background-color": "var(--ba-surface-2)",
                                        border: "1px solid var(--ba-border)",
                                        display: "flex",
                                        "flex-direction": "column",
                                        gap: "0.35rem",
                                    }}
                                >
                                    <div class="ba-flex ba-items-center ba-justify-between ba-gap-2">
                                        <span class="ba-text-xs ba-font-bold">{preset.label}</span>
                                        <span class="ba-badge ba-badge--neutral">{preset.category}</span>
                                    </div>
                                    <div
                                        style={{
                                            "font-family": preset.fontFamily,
                                            "font-size": `${fontSizePx()}px`,
                                            "font-weight": fontWeight(),
                                            "letter-spacing": `${letterSpacingEm()}em`,
                                            "line-height": "1.45",
                                            "word-break": "break-word",
                                        }}
                                    >
                                        {sampleText() || "サンプルテキストを入力してください"}
                                    </div>
                                </div>
                            )}
                        </For>
                    </div>
                </section>
            }
            controls={
                <section class="ba-card" aria-label="表示設定">
                    <div class="ba-card-body" style={{ display: "flex", "flex-direction": "column", gap: "1rem" }}>
                        <div class="ba-field">
                            <label class="ba-label" for="font-preview-text">
                                <span>比較するテキスト</span>
                            </label>
                            <textarea
                                id="font-preview-text"
                                class="ba-textarea"
                                value={sampleText()}
                                onInput={(e) => setSampleText(e.currentTarget.value)}
                            />
                        </div>

                        <div class="ba-flex ba-flex-wrap ba-gap-1.5" role="group" aria-label="サンプル文章">
                            <For each={FONT_SAMPLE_TEXTS}>
                                {(s) => (
                                    <button
                                        type="button"
                                        class="ba-btn ba-btn--xs ba-btn--outline"
                                        onClick={() => setSampleText(s.text)}
                                    >
                                        {s.label}
                                    </button>
                                )}
                            </For>
                        </div>

                        <div class="ba-stack-2">
                            <div class="ba-text-xs ba-font-bold">任意のフォントを追加</div>
                            <form
                                onSubmit={handleAddCustomFontName}
                                class="ba-flex ba-gap-2"
                                {...{
                                    toolname: "add_custom_font",
                                    tooldescription: "任意のフォント名（CSS font-family）を追加して比較一覧に表示します",
                                }}
                            >
                                <input
                                    type="text"
                                    class="ba-input"
                                    aria-label="任意のフォント名"
                                    placeholder="例: Noto Sans JP, BIZ UDPGothic"
                                    value={customFontInput()}
                                    onInput={(e) => setCustomFontInput(e.currentTarget.value)}
                                />
                                <button type="submit" class="ba-btn ba-btn--sm ba-btn--primary" style={{ "white-space": "nowrap" }}>
                                    追加
                                </button>
                            </form>
                            <div class="ba-flex ba-flex-wrap ba-items-center ba-gap-2">
                                <input
                                    ref={fileInputRef}
                                    type="file"
                                    accept=".ttf,.otf,.woff,.woff2,font/ttf,font/otf,font/woff,font/woff2"
                                    multiple
                                    aria-label="フォントファイルを読み込む"
                                    style={{ display: "none" }}
                                    onChange={handleFontFileUpload}
                                />
                                <button
                                    type="button"
                                    class="ba-btn ba-btn--xs ba-btn--outline"
                                    onClick={() => fileInputRef?.click()}
                                >
                                    フォントファイル読込 (.ttf / .otf / .woff2)
                                </button>
                            </div>
                            <Show when={fontStatus()}>
                                <p class="ba-text-xs" style={{ margin: 0, color: "var(--ba-text-muted)" }} role="status">
                                    {fontStatus()}
                                </p>
                            </Show>
                        </div>

                        <label class="ba-flex ba-flex-col ba-gap-1 ba-text-xs">
                            <span class="ba-font-bold">文字サイズ ({fontSizePx()} px)</span>
                            <input
                                type="range"
                                aria-label="文字サイズ"
                                class="ba-range"
                                min="12"
                                max="56"
                                step="1"
                                value={fontSizePx()}
                                onInput={(e) =>
                                    setFontSizePx(clampFontNumber(Number(e.currentTarget.value), 12, 56, 24))
                                }
                            />
                        </label>

                        <div class="ba-stack-2">
                            <div class="ba-text-xs ba-font-bold">太さ (Weight)</div>
                            <div class="ba-flex ba-flex-wrap ba-gap-1.5" role="group" aria-label="文字の太さ">
                                {[400, 500, 700, 900].map((w) => (
                                    <button
                                        type="button"
                                        class={`ba-btn ba-btn--sm ${fontWeight() === w ? "ba-btn--primary" : "ba-btn--outline"}`}
                                        onClick={() => setFontWeight(w)}
                                    >
                                        {w}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <label class="ba-flex ba-flex-col ba-gap-1 ba-text-xs">
                            <span class="ba-font-bold">字間 ({letterSpacingEm().toFixed(2)} em)</span>
                            <input
                                type="range"
                                aria-label="字間"
                                class="ba-range"
                                min="-0.05"
                                max="0.3"
                                step="0.01"
                                value={letterSpacingEm()}
                                onInput={(e) =>
                                    setLetterSpacingEm(clampFontNumber(Number(e.currentTarget.value), -0.05, 0.3, 0))
                                }
                            />
                        </label>
                    </div>
                </section>
            }
        />
    );
}
