import { createSignal, For, onSettled, Show } from "solid-js";
import { SimpleToolLayout, SnsShareIconBar } from "../components/SimpleToolLayout";
import { usePageI18n } from "../i18n/index";
import { trackEvent } from "../utils/analytics";
import { playPageEntrance } from "../utils/animations";
import {
    buildPickedColorInfo,
    extractDominantColorsFromRgba,
    type PickedColorInfo,
} from "../utils/colorPicker";
import { buildSnsShareLinks } from "../utils/snsShare";

export default function ColorPicker() {
    let containerRef: HTMLDivElement | undefined;
    let canvasRef: HTMLCanvasElement | undefined;
    let fileInputRef: HTMLInputElement | undefined;

    const { title, description } = usePageI18n("/color-picker", {
        defaultTitle: "画像スポイト・配色抽出ツール",
        defaultDescription:
            "手元の画像をクリックしてHEX・RGB・HSLカラーコードを瞬時に取得し、画像内の主要カラーパレットも自動抽出できる無料スポイトツールです。",
    });

    const [hasImage, setHasImage] = createSignal(false);
    const [picked, setPicked] = createSignal<PickedColorInfo>(
        buildPickedColorInfo(67, 56, 202),
    );
    const [palette, setPalette] = createSignal<PickedColorInfo[]>([]);
    const [copiedValue, setCopiedValue] = createSignal("");

    onSettled(() => {
        if (containerRef) playPageEntrance(containerRef);
    });

    const handleFile = async (file: File | undefined) => {
        if (!file || !file.type.startsWith("image/")) return;
        const url = URL.createObjectURL(file);
        try {
            const img = await new Promise<HTMLImageElement>((resolve, reject) => {
                const el = new Image();
                el.onload = () => resolve(el);
                el.onerror = () => reject(new Error("failed"));
                el.src = url;
            });
            setHasImage(true);
            queueMicrotask(() => {
                if (!canvasRef) return;
                const maxW = 900;
                const ratio = Math.min(1, maxW / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
                const w = Math.max(1, Math.round((img.naturalWidth || 800) * ratio));
                const h = Math.max(1, Math.round((img.naturalHeight || 600) * ratio));
                canvasRef.width = w;
                canvasRef.height = h;
                const ctx = canvasRef.getContext("2d", { willReadFrequently: true });
                if (!ctx) return;
                ctx.clearRect(0, 0, w, h);
                ctx.drawImage(img, 0, 0, w, h);
                const imgData = ctx.getImageData(0, 0, w, h);
                const extracted = extractDominantColorsFromRgba(imgData.data, 6);
                setPalette(extracted);
                if (extracted.length > 0) setPicked(extracted[0]);
            });
        } finally {
            URL.revokeObjectURL(url);
        }
    };

    const handleCanvasClick = (e: MouseEvent) => {
        if (!canvasRef || !hasImage()) return;
        const rect = canvasRef.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) return;
        const x = Math.min(
            canvasRef.width - 1,
            Math.max(0, Math.floor(((e.clientX - rect.left) / rect.width) * canvasRef.width)),
        );
        const y = Math.min(
            canvasRef.height - 1,
            Math.max(0, Math.floor(((e.clientY - rect.top) / rect.height) * canvasRef.height)),
        );
        const ctx = canvasRef.getContext("2d", { willReadFrequently: true });
        if (!ctx) return;
        const pixel = ctx.getImageData(x, y, 1, 1).data;
        setPicked(buildPickedColorInfo(pixel[0], pixel[1], pixel[2]));
    };

    const copyText = async (val: string) => {
        try {
            await navigator.clipboard.writeText(val);
            setCopiedValue(val);
            trackEvent("tool_copy", { tool: "color-picker" });
            window.setTimeout(() => setCopiedValue(""), 1600);
        } catch {
            // ignore
        }
    };

    const shareLinks = () =>
        buildSnsShareLinks(`${title()} | BlossomsArchive Tools`, "/color-picker/");

    return (
        <SimpleToolLayout
            containerRef={(el) => {
                containerRef = el;
            }}
            toolPath="/color-picker"
            title={title()}
            description={description()}
            mobileOrder="controls-first"
            nextActions={[
                { label: "色見本・カラーパレット作成", href: "/color-palette/" },
                { label: "コントラスト比チェッカー", href: "/contrast-checker/" },
                { label: "カラーコード変換 (HEX/RGB/HSL)", href: "/color-converter/" },
            ]}
            preview={
                <section class="ba-card" aria-label="抽出カラー情報">
                    <div class="ba-card-body ba-stack-4">
                        <div
                            class="ba-flex ba-items-center ba-justify-between"
                            style={{
                                "background-color": picked().hex,
                                color: picked().textColor,
                                padding: "1.25rem",
                                "border-radius": "var(--ba-radius)",
                                border: "1px solid var(--ba-border)",
                            }}
                        >
                            <div>
                                <div class="ba-text-xs" style={{ opacity: 0.85 }}>選択中のカラー</div>
                                <div class="ba-mono ba-font-black" style={{ "font-size": "1.65rem" }} data-testid="picked-hex">
                                    {picked().hex}
                                </div>
                            </div>
                            <button
                                type="button"
                                class="ba-btn ba-btn--sm ba-btn--outline"
                                style={{ "background-color": "rgba(255,255,255,0.9)", color: "#111827" }}
                                onClick={() => void copyText(picked().hex)}
                            >
                                {copiedValue() === picked().hex ? "コピー済" : "HEXコピー"}
                            </button>
                        </div>

                        <div class="ba-stack-2">
                            <div class="ba-flex ba-items-center ba-justify-between ba-panel" style={{ padding: "0.6rem 0.8rem" }}>
                                <span class="ba-mono ba-text-xs">{picked().rgb}</span>
                                <button
                                    type="button"
                                    class="ba-btn ba-btn--xs ba-btn--outline"
                                    onClick={() => void copyText(picked().rgb)}
                                >
                                    {copiedValue() === picked().rgb ? "済" : "コピー"}
                                </button>
                            </div>
                            <div class="ba-flex ba-items-center ba-justify-between ba-panel" style={{ padding: "0.6rem 0.8rem" }}>
                                <span class="ba-mono ba-text-xs">{picked().hsl}</span>
                                <button
                                    type="button"
                                    class="ba-btn ba-btn--xs ba-btn--outline"
                                    onClick={() => void copyText(picked().hsl)}
                                >
                                    {copiedValue() === picked().hsl ? "済" : "コピー"}
                                </button>
                            </div>
                        </div>

                        <Show when={palette().length > 0}>
                            <div class="ba-stack-2">
                                <span class="ba-label">画像から抽出した主要カラー</span>
                                <div class="ba-flex ba-flex-wrap ba-gap-2">
                                    <For each={palette()}>
                                        {(item) => (
                                            <button
                                                type="button"
                                                class="ba-btn ba-btn--xs ba-btn--outline ba-mono"
                                                onClick={() => setPicked(item)}
                                            >
                                                <span
                                                    style={{
                                                        width: "12px",
                                                        height: "12px",
                                                        "border-radius": "50%",
                                                        "background-color": item.hex,
                                                        border: "1px solid var(--ba-border-strong)",
                                                        display: "inline-block",
                                                    }}
                                                    aria-hidden="true"
                                                />
                                                <span>{item.hex}</span>
                                            </button>
                                        )}
                                    </For>
                                </div>
                            </div>
                        </Show>

                        <SnsShareIconBar links={shareLinks()} />
                    </div>
                </section>
            }
            controls={
                <section class="ba-card" aria-label="画像読み込みとスポイト領域">
                    <div class="ba-card-body ba-stack-4">
                        <input
                            ref={fileInputRef}
                            type="file"
                            accept="image/*"
                            style={{ display: "none" }}
                            aria-label="色を抽出する画像を選択"
                            onChange={(e) => void handleFile(e.currentTarget.files?.[0])}
                        />

                        <Show
                            when={hasImage()}
                            fallback={
                                <button
                                    type="button"
                                    class="ba-surface-muted ba-flex-col ba-items-center ba-justify-center ba-text-center ba-w-full"
                                    style={{
                                        "min-height": "220px",
                                        "background-color": "var(--ba-surface-2)",
                                        color: "var(--ba-text)",
                                        border: "2px dashed var(--ba-border-strong)",
                                        "border-radius": "var(--ba-radius)",
                                        padding: "1.5rem",
                                        cursor: "pointer",
                                    }}
                                    onClick={() => fileInputRef?.click()}
                                >
                                    <span class="ba-font-bold ba-text-sm">画像を選んでクリックで色を取得</span>
                                    <span class="ba-text-xs ba-text-muted" style={{ "margin-top": "0.25rem" }}>
                                        PNG / JPEG / WebP 対応・サーバー送信なし
                                    </span>
                                </button>
                            }
                        >
                            <div class="ba-stack-2">
                                <div class="ba-text-xs ba-text-muted">画像内の任意の位置をクリックすると色を取得します</div>
                                <canvas
                                    ref={canvasRef}
                                    onClick={handleCanvasClick}
                                    style={{
                                        "max-width": "100%",
                                        "max-height": "360px",
                                        height: "auto",
                                        cursor: "crosshair",
                                        "border-radius": "var(--ba-radius-sm)",
                                        border: "1px solid var(--ba-border)",
                                    }}
                                    aria-label="スポイト用画像キャンバス"
                                />
                            </div>
                        </Show>

                        <button
                            type="button"
                            class="ba-btn ba-btn--outline ba-btn--sm"
                            onClick={() => fileInputRef?.click()}
                        >
                            別の画像を選ぶ
                        </button>
                    </div>
                </section>
            }
        />
    );
}
