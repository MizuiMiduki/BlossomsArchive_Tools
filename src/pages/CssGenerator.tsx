import { createMemo, createSignal, For, onSettled, Show } from "solid-js";
import { SimpleToolLayout, SnsShareIconBar } from "../components/SimpleToolLayout";
import { usePageI18n } from "../i18n/index";
import { trackEvent } from "../utils/analytics";
import { playPageEntrance } from "../utils/animations";
import {
    buildBoxShadowCss,
    buildLinearGradientCss,
    clampRange,
    type CssGenMode,
} from "../utils/cssGenerator";
import { buildSnsShareLinks } from "../utils/snsShare";

export default function CssGenerator() {
    let containerRef: HTMLDivElement | undefined;

    const { title, description } = usePageI18n("/css-generator", {
        defaultTitle: "CSS グラデーション・Box-Shadow 生成",
        defaultDescription:
            "Web制作でよく使う美しいCSS linear-gradientとbox-shadowをリアルタイムプレビューしながら調整し、そのまま使えるCSSコードをワンタップコピーできる無料ツールです。",
    });

    const [mode, setMode] = createSignal<CssGenMode>("gradient");
    // Gradient state
    const [angle, setAngle] = createSignal(135);
    const [color1, setColor1] = createSignal("#6366f1");
    const [color2, setColor2] = createSignal("#ec4899");
    // Shadow state
    const [offsetX, setOffsetX] = createSignal(0);
    const [offsetY, setOffsetY] = createSignal(14);
    const [blur, setBlur] = createSignal(30);
    const [spread, setSpread] = createSignal(-4);
    const [shadowColor, setShadowColor] = createSignal("#0f172a");
    const [opacity, setOpacity] = createSignal(20);
    const [inset, setInset] = createSignal(false);

    const [copied, setCopied] = createSignal(false);

    onSettled(() => {
        if (containerRef) playPageEntrance(containerRef);
    });

    const cssCode = createMemo(() =>
        mode() === "gradient"
            ? buildLinearGradientCss(angle(), color1(), color2())
            : buildBoxShadowCss(
                  offsetX(),
                  offsetY(),
                  blur(),
                  spread(),
                  shadowColor(),
                  opacity(),
                  inset(),
              ),
    );

    const previewStyle = createMemo(() => {
        if (mode() === "gradient") {
            return {
                width: "100%",
                height: "180px",
                "border-radius": "var(--ba-radius)",
                background: `linear-gradient(${angle()}deg, ${color1()}, ${color2()})`,
            };
        }
        const rawShadow = cssCode().replace(/^box-shadow:\s*/, "").replace(/;$/, "");
        return {
            width: "160px",
            height: "110px",
            margin: "1.5rem auto",
            "border-radius": "var(--ba-radius)",
            "background-color": "var(--ba-surface)",
            "box-shadow": rawShadow,
        };
    });

    const shareLinks = createMemo(() =>
        buildSnsShareLinks(`${title()} | BlossomsArchive Tools`, "/css-generator/"),
    );

    const handleCopy = async () => {
        try {
            await navigator.clipboard.writeText(cssCode());
            setCopied(true);
            trackEvent("tool_copy", { tool: "css-generator", mode: mode() });
            window.setTimeout(() => setCopied(false), 1800);
        } catch {
            // ignore clipboard errors
        }
    };

    return (
        <SimpleToolLayout
            containerRef={(el) => {
                containerRef = el;
            }}
            toolPath="/css-generator"
            nextActions={[
                { label: "カラーパレット生成", href: "/color-palette/" },
                { label: "カラーコード変換", href: "/color-converter/" },
                { label: "コントラスト比チェッカー", href: "/contrast-checker/" },
            ]}
            title={title()}
            description={description()}
            preview={
                <section class="ba-card" aria-label="CSSプレビューとコード">
                    <div class="ba-card-body ba-stack-4">
                        <div class="ba-surface-muted" style={{ padding: "1.25rem", "border-radius": "var(--ba-radius-sm)" }}>
                            <div style={previewStyle()} data-testid="css-preview-box" />
                        </div>

                        <div class="ba-stack-1">
                            <label class="ba-label" for="css-gen-code">生成された CSS</label>
                            <textarea
                                id="css-gen-code"
                                rows={3}
                                readonly
                                class="ba-textarea ba-mono ba-text-xs"
                                data-testid="css-output"
                                value={cssCode()}
                            />
                        </div>

                        <div class="ba-flex ba-flex-wrap ba-gap-2 ba-items-center">
                            <button
                                type="button"
                                class="ba-btn ba-btn--primary ba-btn--sm"
                                onClick={handleCopy}
                            >
                                {copied() ? "コピーしました" : "CSSをコピー"}
                            </button>
                            <SnsShareIconBar links={shareLinks()} />
                        </div>
                    </div>
                </section>
            }
            controls={
                <section class="ba-card" aria-label="CSSパラメータ設定">
                    <div class="ba-card-body ba-stack-4">
                        <div class="ba-stack-1">
                            <span class="ba-label">生成モード</span>
                            <div class="ba-grid-2 ba-gap-2">
                                <button
                                    type="button"
                                    class={`ba-btn ba-btn--sm ${mode() === "gradient" ? "ba-btn--primary" : "ba-btn--outline"}`}
                                    onClick={() => setMode("gradient")}
                                >
                                    グラデーション
                                </button>
                                <button
                                    type="button"
                                    class={`ba-btn ba-btn--sm ${mode() === "shadow" ? "ba-btn--primary" : "ba-btn--outline"}`}
                                    onClick={() => setMode("shadow")}
                                >
                                    Box-Shadow
                                </button>
                            </div>
                        </div>

                        <Show
                            when={mode() === "gradient"}
                            fallback={
                                <div class="ba-stack-3">
                                    <div class="ba-grid-2 ba-gap-2">
                                        <label class="ba-stack-1 ba-text-xs">
                                            <span>横位置 X ({offsetX()}px)</span>
                                            <input type="range" class="ba-range" min="-50" max="50" value={offsetX()} onInput={(e) => setOffsetX(clampRange(Number(e.currentTarget.value), -100, 100, 0))} />
                                        </label>
                                        <label class="ba-stack-1 ba-text-xs">
                                            <span>縦位置 Y ({offsetY()}px)</span>
                                            <input type="range" class="ba-range" min="-50" max="50" value={offsetY()} onInput={(e) => setOffsetY(clampRange(Number(e.currentTarget.value), -100, 100, 14))} />
                                        </label>
                                        <label class="ba-stack-1 ba-text-xs">
                                            <span>ぼかし Blur ({blur()}px)</span>
                                            <input type="range" class="ba-range" min="0" max="100" value={blur()} onInput={(e) => setBlur(clampRange(Number(e.currentTarget.value), 0, 150, 30))} />
                                        </label>
                                        <label class="ba-stack-1 ba-text-xs">
                                            <span>不透明度 ({opacity()}%)</span>
                                            <input type="range" class="ba-range" min="0" max="100" value={opacity()} onInput={(e) => setOpacity(clampRange(Number(e.currentTarget.value), 0, 100, 20))} />
                                        </label>
                                    </div>
                                    <div class="ba-flex ba-items-center ba-gap-3">
                                        <label class="ba-flex ba-items-center ba-gap-2 ba-text-xs">
                                            <span>影の色</span>
                                            <input type="color" aria-label="影の色" value={shadowColor()} onInput={(e) => setShadowColor(e.currentTarget.value)} />
                                        </label>
                                        <button
                                            type="button"
                                            class={`ba-btn ba-btn--xs ${inset() ? "ba-btn--primary" : "ba-btn--outline"}`}
                                            onClick={() => setInset((v) => !v)}
                                        >
                                            内側影 (inset)
                                        </button>
                                    </div>
                                </div>
                            }
                        >
                            <div class="ba-stack-3">
                                <label class="ba-stack-1 ba-text-xs">
                                    <span>角度 ({angle()}deg)</span>
                                    <input
                                        type="range"
                                        aria-label="グラデーション角度"
                                        class="ba-range"
                                        min="0"
                                        max="360"
                                        value={angle()}
                                        onInput={(e) => setAngle(clampRange(Number(e.currentTarget.value), 0, 360, 135))}
                                    />
                                </label>
                                <div class="ba-flex ba-flex-wrap ba-gap-1">
                                    <For each={[45, 90, 135, 180]}>
                                        {(deg) => (
                                            <button
                                                type="button"
                                                class={`ba-btn ba-btn--xs ${angle() === deg ? "ba-btn--primary" : "ba-btn--outline"}`}
                                                onClick={() => setAngle(deg)}
                                            >
                                                {deg}deg
                                            </button>
                                        )}
                                    </For>
                                </div>
                                <div class="ba-flex ba-items-center ba-gap-4">
                                    <label class="ba-flex ba-items-center ba-gap-2 ba-text-xs">
                                        <span>開始色</span>
                                        <input type="color" aria-label="開始色" value={color1()} onInput={(e) => setColor1(e.currentTarget.value)} />
                                    </label>
                                    <label class="ba-flex ba-items-center ba-gap-2 ba-text-xs">
                                        <span>終了色</span>
                                        <input type="color" aria-label="終了色" value={color2()} onInput={(e) => setColor2(e.currentTarget.value)} />
                                    </label>
                                </div>
                            </div>
                        </Show>
                    </div>
                </section>
            }
        />
    );
}
