import { createMemo, createSignal, For, onSettled } from "solid-js";
import { SimpleToolLayout, SnsShareIconBar } from "../components/SimpleToolLayout";
import { usePageI18n } from "../i18n/index";
import { trackEvent } from "../utils/analytics";
import { playPageEntrance } from "../utils/animations";
import {
    hexToRgb,
    normalizeHex,
    rgbToCmyk,
    rgbToHex,
    rgbToHsl,
} from "../utils/colorConverter";
import { buildSnsShareLinks } from "../utils/snsShare";

export default function ColorConverter() {
    let containerRef: HTMLDivElement | undefined;

    const { title, description } = usePageI18n("/color-converter", {
        defaultTitle: "カラーコード変換 (HEX/RGB/HSL/CMYK)",
        defaultDescription:
            "HEX・RGB・HSL・CMYKカラーコードをリアルタイムで相互変換し、CSSグラデーション生成とワンタップコピーができるWeb制作・デザイン向け無料ツールです。",
    });

    const [hex, setHex] = createSignal("#4f46e5");
    const [gradEndHex, setGradEndHex] = createSignal("#ec4899");
    const [gradAngle, setGradAngle] = createSignal(135);
    const [copiedKey, setCopiedKey] = createSignal("");

    onSettled(() => {
        if (containerRef) playPageEntrance(containerRef);
    });

    const rgb = createMemo(() => hexToRgb(hex()) ?? { r: 79, g: 70, b: 229 });
    const hsl = createMemo(() => rgbToHsl(rgb().r, rgb().g, rgb().b));
    const cmyk = createMemo(() => rgbToCmyk(rgb().r, rgb().g, rgb().b));

    const hexText = createMemo(() => normalizeHex(hex()) ?? "#4f46e5");
    const rgbText = createMemo(() => `rgb(${rgb().r}, ${rgb().g}, ${rgb().b})`);
    const hslText = createMemo(() => `hsl(${hsl().h}, ${hsl().s}%, ${hsl().l}%)`);
    const cmykText = createMemo(() => `cmyk(${cmyk().c}%, ${cmyk().m}%, ${cmyk().y}%, ${cmyk().k}%)`);
    const gradientCss = createMemo(
        () => `linear-gradient(${gradAngle()}deg, ${hexText()}, ${normalizeHex(gradEndHex()) ?? "#ec4899"})`,
    );

    const shareLinks = createMemo(() =>
        buildSnsShareLinks(`${title()} | BlossomsArchive Tools`, "/color-converter/"),
    );

    const copyValue = async (key: string, val: string) => {
        try {
            await navigator.clipboard.writeText(val);
            setCopiedKey(key);
            trackEvent("tool_copy", { tool: "color-converter", format: key });
            window.setTimeout(() => setCopiedKey(""), 1800);
        } catch {
            // ignore clipboard errors
        }
    };

    return (
        <SimpleToolLayout
            containerRef={(el) => {
                containerRef = el;
            }}
            toolPath="/color-converter"
            nextActions={[
                { label: "コントラストチェッカー", href: "/contrast-checker/" },
                { label: "カラーパレット抽出", href: "/color-palette/" },
                { label: "透過画像・背景追加", href: "/transparent-bg/" },
            ]}
            title={title()}
            description={description()}
            preview={
                <section class="ba-card" aria-label="カラー変換結果とプレビュー">
                    <div class="ba-card-body ba-stack-4">
                        <div
                            role="img"
                            style={{
                                height: "90px",
                                "border-radius": "var(--ba-radius-sm)",
                                "background-color": hexText(),
                                border: "1px solid var(--ba-border)",
                            }}
                            aria-label="選択中の単色プレビュー"
                        />

                        <div class="ba-stack-2">
                            <For
                                each={[
                                    { key: "hex", label: "HEX", value: hexText() },
                                    { key: "rgb", label: "RGB", value: rgbText() },
                                    { key: "hsl", label: "HSL", value: hslText() },
                                    { key: "cmyk", label: "CMYK", value: cmykText() },
                                ]}
                            >
                                {(row) => (
                                    <div
                                        class="ba-surface-muted ba-flex ba-items-center ba-justify-between ba-gap-2"
                                        style={{ padding: "0.55rem 0.75rem", "border-radius": "var(--ba-radius-sm)" }}
                                    >
                                        <div>
                                            <span class="ba-text-xs ba-text-muted" style={{ "margin-right": "0.5rem" }}>
                                                {row.label}
                                            </span>
                                            <span class="ba-mono ba-text-xs ba-font-bold" data-testid={`color-${row.key}`}>
                                                {row.value}
                                            </span>
                                        </div>
                                        <button
                                            type="button"
                                            class="ba-btn ba-btn--xs ba-btn--outline"
                                            onClick={() => void copyValue(row.key, row.value)}
                                        >
                                            {copiedKey() === row.key ? "コピー済み" : `${row.label}コピー`}
                                        </button>
                                    </div>
                                )}
                            </For>
                        </div>

                        <div class="ba-stack-2">
                            <div class="ba-text-xs ba-font-bold ba-text-muted">CSS グラデーションプレビュー</div>
                            <div
                                style={{
                                    height: "56px",
                                    "border-radius": "var(--ba-radius-sm)",
                                    background: gradientCss(),
                                    border: "1px solid var(--ba-border)",
                                }}
                            />
                            <button
                                type="button"
                                class="ba-btn ba-btn--primary ba-btn--sm ba-w-full"
                                onClick={() => void copyValue("gradient", `background: ${gradientCss()};`)}
                            >
                                {copiedKey() === "gradient" ? "CSSをコピーしました" : "CSSグラデーションをコピー"}
                            </button>
                        </div>

                        <SnsShareIconBar links={shareLinks()} />
                    </div>
                </section>
            }
            controls={
                <section class="ba-card" aria-label="カラー入力設定">
                    <div class="ba-card-body ba-stack-4">
                        <div class="ba-stack-2">
                            <label for="cc-hex-input" class="ba-text-xs ba-font-semibold">
                                カラーピッカー / HEX入力
                            </label>
                            <div class="ba-flex ba-items-center ba-gap-2">
                                <input
                                    type="color"
                                    aria-label="カラーピッカー"
                                    value={hexText()}
                                    onInput={(e) => setHex(e.currentTarget.value)}
                                />
                                <input
                                    id="cc-hex-input"
                                    type="text"
                                    class="ba-input ba-input--sm ba-mono ba-flex-1"
                                    value={hex()}
                                    onInput={(e) => setHex(e.currentTarget.value)}
                                />
                            </div>
                        </div>

                        <div class="ba-grid-3 ba-gap-2">
                            <div class="ba-stack-1">
                                <label for="cc-r" class="ba-text-xs ba-font-semibold">R (0-255)</label>
                                <input
                                    id="cc-r"
                                    type="number"
                                    min={0}
                                    max={255}
                                    class="ba-input ba-input--sm"
                                    value={rgb().r}
                                    onInput={(e) => setHex(rgbToHex(Number(e.currentTarget.value), rgb().g, rgb().b))}
                                />
                            </div>
                            <div class="ba-stack-1">
                                <label for="cc-g" class="ba-text-xs ba-font-semibold">G (0-255)</label>
                                <input
                                    id="cc-g"
                                    type="number"
                                    min={0}
                                    max={255}
                                    class="ba-input ba-input--sm"
                                    value={rgb().g}
                                    onInput={(e) => setHex(rgbToHex(rgb().r, Number(e.currentTarget.value), rgb().b))}
                                />
                            </div>
                            <div class="ba-stack-1">
                                <label for="cc-b" class="ba-text-xs ba-font-semibold">B (0-255)</label>
                                <input
                                    id="cc-b"
                                    type="number"
                                    min={0}
                                    max={255}
                                    class="ba-input ba-input--sm"
                                    value={rgb().b}
                                    onInput={(e) => setHex(rgbToHex(rgb().r, rgb().g, Number(e.currentTarget.value)))}
                                />
                            </div>
                        </div>

                        <div class="ba-stack-2">
                            <label for="cc-grad-end" class="ba-text-xs ba-font-semibold">
                                グラデーション終点色 &amp; 角度 ({gradAngle()}°)
                            </label>
                            <div class="ba-flex ba-items-center ba-gap-2">
                                <input
                                    id="cc-grad-end"
                                    type="color"
                                    value={normalizeHex(gradEndHex()) ?? "#ec4899"}
                                    onInput={(e) => setGradEndHex(e.currentTarget.value)}
                                />
                                <input
                                    type="range"
                                    aria-label="グラデーション角度"
                                    min={0}
                                    max={360}
                                    step={15}
                                    value={gradAngle()}
                                    class="ba-flex-1"
                                    onInput={(e) => {
                                        const v = Number(e.currentTarget.value);
                                        if (Number.isFinite(v)) setGradAngle(Math.min(360, Math.max(0, Math.round(v))));
                                    }}
                                />
                            </div>
                        </div>
                    </div>
                </section>
            }
        />
    );
}
