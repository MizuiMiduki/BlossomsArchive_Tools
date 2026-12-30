import { For, createMemo, createSignal, onSettled } from "solid-js";
import { SimpleToolLayout } from "../components/SimpleToolLayout";
import { usePageI18n } from "../i18n/index";
import { playPageEntrance } from "../utils/animations";
import {
    CONTRAST_PRESETS,
    autoAdjustForegroundForContrast,
    evaluateWcagContrast,
    normalizeHex,
} from "../utils/contrastChecker";

export default function ContrastChecker() {
    const { title, description } = usePageI18n("/contrast-checker", {
        defaultTitle: "コントラスト比・配色アクセシビリティ検証",
        defaultDescription:
            "文字色と背景色のWCAG 2.1コントラスト比（AA/AAA基準）を即座に判定し、基準を満たす色へ1タップで自動補正できる無料Web制作・デザインツールです。",
    });

    let containerRef: HTMLDivElement | undefined;
    const [fgColor, setFgColor] = createSignal("#0f172a");
    const [bgColor, setBgColor] = createSignal("#ffffff");
    const [sampleText, setSampleText] = createSignal("読みやすい文字色と背景色の組み合わせ");

    onSettled(() => {
        if (containerRef) playPageEntrance(containerRef, ".ba-card");
    });

    const evalResult = createMemo(() => evaluateWcagContrast(fgColor(), bgColor()));

    const badge = (ok: boolean) => (ok ? "合格" : "不合格");

    return (
        <SimpleToolLayout
            containerRef={(el) => {
                containerRef = el;
            }}
            toolPath="/contrast-checker"
            nextActions={[
                { label: "フォント比較・プレビュー", href: "/font-preview/" },
                { label: "カラーパレット抽出", href: "/color-palette/" },
                { label: "SEO・構造チェック", href: "/seo-checker/" },
            ]}
            title={title()}
            description={description()}
            preview={
                <section class="ba-card" aria-label="コントラスト比とプレビュー">
                    <div class="ba-card-body" style={{ display: "flex", "flex-direction": "column", gap: "0.9rem" }}>
                        <div class="ba-flex ba-items-center ba-justify-between ba-gap-2">
                            <h2 class="ba-text-base ba-font-semibold">コントラスト判定結果</h2>
                            <span class="ba-text-2xl font-black ba-mono">
                                {evalResult().ratio.toFixed(2)} : 1
                            </span>
                        </div>

                        <div
                            style={{
                                padding: "1.5rem 1.25rem",
                                "border-radius": "var(--ba-radius)",
                                "background-color": normalizeHex(bgColor(), "#ffffff"),
                                color: normalizeHex(fgColor(), "#0f172a"),
                                border: "1px solid var(--ba-border)",
                                display: "flex",
                                "flex-direction": "column",
                                gap: "0.5rem",
                            }}
                        >
                            <div style={{ "font-size": "1.25rem", "font-weight": "700" }}>
                                {sampleText() || "大きな見出しテキスト (18pt / 太字14pt以上)"}
                            </div>
                            <div style={{ "font-size": "0.95rem", "font-weight": "400" }}>
                                本文テキストのサンプル表示です。通常サイズの文字はコントラスト比 4.5:1 以上が推奨されます。
                            </div>
                        </div>

                        <div class="ba-grid-cols-2 ba-gap-2">
                            <div
                                style={{
                                    padding: "0.65rem",
                                    "border-radius": "var(--ba-radius-sm)",
                                    "background-color": "var(--ba-surface-2)",
                                    border: "1px solid var(--ba-border)",
                                }}
                            >
                                <div class="ba-text-xs">通常文字 AA (4.5:1)</div>
                                <div class="ba-text-sm ba-font-bold">{badge(evalResult().aaNormal)}</div>
                            </div>
                            <div
                                style={{
                                    padding: "0.65rem",
                                    "border-radius": "var(--ba-radius-sm)",
                                    "background-color": "var(--ba-surface-2)",
                                    border: "1px solid var(--ba-border)",
                                }}
                            >
                                <div class="ba-text-xs">通常文字 AAA (7.0:1)</div>
                                <div class="ba-text-sm ba-font-bold">{badge(evalResult().aaaNormal)}</div>
                            </div>
                            <div
                                style={{
                                    padding: "0.65rem",
                                    "border-radius": "var(--ba-radius-sm)",
                                    "background-color": "var(--ba-surface-2)",
                                    border: "1px solid var(--ba-border)",
                                }}
                            >
                                <div class="ba-text-xs">大文字 AA (3.0:1)</div>
                                <div class="ba-text-sm ba-font-bold">{badge(evalResult().aaLarge)}</div>
                            </div>
                            <div
                                style={{
                                    padding: "0.65rem",
                                    "border-radius": "var(--ba-radius-sm)",
                                    "background-color": "var(--ba-surface-2)",
                                    border: "1px solid var(--ba-border)",
                                }}
                            >
                                <div class="ba-text-xs">大文字 AAA (4.5:1)</div>
                                <div class="ba-text-sm ba-font-bold">{badge(evalResult().aaaLarge)}</div>
                            </div>
                        </div>

                        <div class="ba-flex ba-flex-wrap ba-gap-2">
                            <button
                                type="button"
                                class="ba-btn ba-btn--primary ba-btn--sm"
                                onClick={() =>
                                    setFgColor(autoAdjustForegroundForContrast(fgColor(), bgColor(), 4.5))
                                }
                            >
                                AA基準 (4.5:1) に文字色を自動補正
                            </button>
                            <button
                                type="button"
                                class="ba-btn ba-btn--outline ba-btn--sm"
                                onClick={() =>
                                    setFgColor(autoAdjustForegroundForContrast(fgColor(), bgColor(), 7.0))
                                }
                            >
                                AAA基準 (7.0:1) に自動補正
                            </button>
                        </div>
                    </div>
                </section>
            }
            controls={
                <section class="ba-card" aria-label="配色設定">
                    <div class="ba-card-body" style={{ display: "flex", "flex-direction": "column", gap: "1rem" }}>
                        <div class="ba-stack-2">
                            <div class="ba-text-xs ba-font-bold">配色プリセット</div>
                            <div class="ba-flex ba-flex-wrap ba-gap-1.5" role="group" aria-label="配色プリセット">
                                <For each={CONTRAST_PRESETS}>
                                    {(preset) => (
                                        <button
                                            type="button"
                                            class="ba-btn ba-btn--xs ba-btn--outline"
                                            onClick={() => {
                                                setFgColor(preset.fg);
                                                setBgColor(preset.bg);
                                            }}
                                        >
                                            {preset.label}
                                        </button>
                                    )}
                                </For>
                            </div>
                        </div>

                        <div class="ba-grid-cols-2 ba-gap-3">
                            <div class="ba-field">
                                <label class="ba-label" for="contrast-fg-hex">
                                    <span>文字色 (HEX)</span>
                                </label>
                                <div class="ba-flex ba-items-center ba-gap-1.5">
                                    <input
                                        type="color"
                                        aria-label="文字色カラーピッカー"
                                        value={normalizeHex(fgColor(), "#0f172a")}
                                        onInput={(e) => setFgColor(e.currentTarget.value)}
                                        style={{ width: "36px", height: "36px", padding: "0" }}
                                    />
                                    <input
                                        id="contrast-fg-hex"
                                        type="text"
                                        class="ba-input ba-mono"
                                        value={fgColor()}
                                        onInput={(e) => setFgColor(e.currentTarget.value)}
                                    />
                                </div>
                            </div>
                            <div class="ba-field">
                                <label class="ba-label" for="contrast-bg-hex">
                                    <span>背景色 (HEX)</span>
                                </label>
                                <div class="ba-flex ba-items-center ba-gap-1.5">
                                    <input
                                        type="color"
                                        aria-label="背景色カラーピッカー"
                                        value={normalizeHex(bgColor(), "#ffffff")}
                                        onInput={(e) => setBgColor(e.currentTarget.value)}
                                        style={{ width: "36px", height: "36px", padding: "0" }}
                                    />
                                    <input
                                        id="contrast-bg-hex"
                                        type="text"
                                        class="ba-input ba-mono"
                                        value={bgColor()}
                                        onInput={(e) => setBgColor(e.currentTarget.value)}
                                    />
                                </div>
                            </div>
                        </div>

                        <div>
                            <button
                                type="button"
                                class="ba-btn ba-btn--sm ba-btn--outline"
                                onClick={() => {
                                    const oldFg = fgColor();
                                    setFgColor(bgColor());
                                    setBgColor(oldFg);
                                }}
                            >
                                文字色と背景色を入れ替え
                            </button>
                        </div>

                        <div class="ba-field">
                            <label class="ba-label" for="contrast-sample-text">
                                <span>プレビュー文言</span>
                            </label>
                            <input
                                id="contrast-sample-text"
                                type="text"
                                class="ba-input"
                                value={sampleText()}
                                onInput={(e) => setSampleText(e.currentTarget.value)}
                            />
                        </div>
                    </div>
                </section>
            }
        />
    );
}
