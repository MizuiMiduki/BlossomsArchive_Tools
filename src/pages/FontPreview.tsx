import { For, createSignal, onSettled } from "solid-js";
import { SimpleToolLayout } from "../components/SimpleToolLayout";
import { usePageI18n } from "../i18n/index";
import { playPageEntrance } from "../utils/animations";
import {
    FONT_COMPARE_PRESETS,
    FONT_SAMPLE_TEXTS,
    clampFontNumber,
} from "../utils/fontPreview";

export default function FontPreview() {
    const { title, description } = usePageI18n("/font-preview", {
        defaultTitle: "フォント見比べ・文字サイズ確認",
        defaultDescription:
            "游ゴシック・ヒラギノ・メイリオ・明朝・等幅など主要フォントに任意の文章を入力し、太さ・文字サイズ・行間を並べて見比べられる無料ツールです。",
    });

    let containerRef: HTMLDivElement | undefined;
    const [sampleText, setSampleText] = createSignal(FONT_SAMPLE_TEXTS[0].text);
    const [fontSizePx, setFontSizePx] = createSignal(24);
    const [fontWeight, setFontWeight] = createSignal(500);
    const [letterSpacingEm, setLetterSpacingEm] = createSignal(0);

    onSettled(() => {
        if (containerRef) playPageEntrance(containerRef, ".ba-card");
    });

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
