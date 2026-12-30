import { createMemo, createSignal, For, onSettled, Show } from "solid-js";
import { SimpleToolLayout, SnsShareIconBar } from "../components/SimpleToolLayout";
import { usePageI18n } from "../i18n/index";
import { trackEvent } from "../utils/analytics";
import { playPageEntrance } from "../utils/animations";
import { createSafeObjectUrl } from "../utils/snsCardCanvas";
import { buildSnsShareLinks } from "../utils/snsShare";
import {
    buildSvgOutputFilename,
    clampSvgScale,
    extractSvgBaseDimensions,
    sanitizeSvgForRaster,
} from "../utils/svgConverter";

const SAMPLE_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" width="240" height="240">
  <rect width="240" height="240" rx="48" fill="#4f46e5"/>
  <circle cx="120" cy="120" r="64" fill="#ffffff" fill-opacity="0.9"/>
</svg>`;

export default function SvgConverter() {
    let containerRef: HTMLDivElement | undefined;
    let fileInputRef: HTMLInputElement | undefined;

    const { title, description } = usePageI18n("/svg-converter", {
        defaultTitle: "SVG → PNG / WebP 高解像度変換",
        defaultDescription:
            "SVGベクター画像やSVGコードをブラウザ完結で1x〜8xの高解像度PNG・WebPへ綺麗に変換してダウンロードできる無料ツールです。",
    });

    const [svgCode, setSvgCode] = createSignal(SAMPLE_SVG);
    const [fileName, setFileName] = createSignal("sample.svg");
    const [scale, setScale] = createSignal(2);
    const [outputExt, setOutputExt] = createSignal<"png" | "webp">("png");
    const [transparentBg, setTransparentBg] = createSignal(true);
    const [bgColor, setBgColor] = createSignal("#ffffff");
    const [statusMsg, setStatusMsg] = createSignal("");
    const [errorMsg, setErrorMsg] = createSignal("");

    onSettled(() => {
        if (containerRef) playPageEntrance(containerRef);
    });

    const baseDims = createMemo(() => extractSvgBaseDimensions(svgCode()));
    const outputWidth = createMemo(() => Math.round(baseDims().width * scale()));
    const outputHeight = createMemo(() => Math.round(baseDims().height * scale()));

    const previewSvgUrl = createMemo(() => {
        try {
            const safe = sanitizeSvgForRaster(svgCode());
            const blob = new Blob([safe], { type: "image/svg+xml;charset=utf-8" });
            return createSafeObjectUrl(blob);
        } catch {
            return "";
        }
    });

    const shareLinks = createMemo(() =>
        buildSnsShareLinks(`${title()} | BlossomsArchive Tools`, "/svg-converter/"),
    );

    const handleFileSelected = async (file: File | null | undefined) => {
        if (!file) return;
        setErrorMsg("");
        try {
            const text = await file.text();
            sanitizeSvgForRaster(text);
            setFileName(file.name);
            setSvgCode(text);
            setStatusMsg(`${file.name} を読み込みました。`);
        } catch (err) {
            setErrorMsg(err instanceof Error ? err.message : "SVGの読み込みに失敗しました。");
        }
    };

    const handleExport = () => {
        setErrorMsg("");
        try {
            const safe = sanitizeSvgForRaster(svgCode());
            const svgBlob = new Blob([safe], { type: "image/svg+xml;charset=utf-8" });
            const svgUrl = createSafeObjectUrl(svgBlob);
            const img = new Image();
            img.onload = () => {
                const w = Math.max(1, outputWidth());
                const h = Math.max(1, outputHeight());
                const canvas = document.createElement("canvas");
                canvas.width = w;
                canvas.height = h;
                const ctx = canvas.getContext("2d");
                if (!ctx) {
                    URL.revokeObjectURL(svgUrl);
                    setErrorMsg("Canvas の初期化に失敗しました。");
                    return;
                }
                if (!transparentBg()) {
                    ctx.fillStyle = bgColor();
                    ctx.fillRect(0, 0, w, h);
                }
                ctx.drawImage(img, 0, 0, w, h);
                URL.revokeObjectURL(svgUrl);

                const ext = outputExt();
                const mime = ext === "webp" ? "image/webp" : "image/png";
                canvas.toBlob(
                    (outBlob) => {
                        if (!outBlob) {
                            setErrorMsg("変換に失敗しました。");
                            return;
                        }
                        const outName = buildSvgOutputFilename(fileName(), ext);
                        const outUrl = createSafeObjectUrl(outBlob);
                        const a = document.createElement("a");
                        a.href = outUrl;
                        a.download = outName;
                        document.body.appendChild(a);
                        a.click();
                        a.remove();
                        window.setTimeout(() => URL.revokeObjectURL(outUrl), 1000);
                        trackEvent("tool_download", { tool: "svg-converter", format: ext });
                        setStatusMsg(`${outName} (${w}×${h}px) を保存しました。`);
                    },
                    mime,
                    ext === "webp" ? 0.94 : undefined,
                );
            };
            img.onerror = () => {
                URL.revokeObjectURL(svgUrl);
                setErrorMsg("SVGの描画に失敗しました。");
            };
            img.src = svgUrl;
        } catch (err) {
            setErrorMsg(err instanceof Error ? err.message : "有効なSVGを入力してください。");
        }
    };

    return (
        <SimpleToolLayout
            containerRef={(el) => {
                containerRef = el;
            }}
            toolPath="/svg-converter"
            nextActions={[
                { label: "ファビコン一括生成", href: "/favicon-generator/" },
                { label: "透過画像・背景追加", href: "/transparent-bg/" },
                { label: "画像フォーマット一括変換", href: "/image-converter/" },
            ]}
            title={title()}
            description={description()}
            preview={
                <section class="ba-card" aria-label="SVGプレビューと保存">
                    <div class="ba-card-body ba-stack-4">
                        <input
                            ref={fileInputRef}
                            type="file"
                            accept=".svg,image/svg+xml"
                            aria-label="SVGファイルを選択"
                            style={{ display: "none" }}
                            onChange={(e) => void handleFileSelected(e.currentTarget.files?.[0])}
                        />
                        <div
                            class="ba-dropzone ba-stack-3"
                            style={{ "text-align": "center", padding: "1.25rem" }}
                            onDragOver={(e) => e.preventDefault()}
                            onDrop={(e) => {
                                e.preventDefault();
                                void handleFileSelected(e.dataTransfer?.files?.[0]);
                            }}
                        >
                            <div
                                style={{
                                    height: "220px",
                                    display: "flex",
                                    "align-items": "center",
                                    "justify-content": "center",
                                }}
                            >
                                <Show
                                    when={previewSvgUrl()}
                                    fallback={
                                        <p class="ba-text-xs ba-text-muted" style={{ margin: 0 }}>
                                            有効なSVGコードを入力またはファイルをドロップしてください
                                        </p>
                                    }
                                >
                                    {(url) => (
                                        <img
                                            src={url()}
                                            alt="SVG変換プレビュー"
                                            width={baseDims().width}
                                            height={baseDims().height}
                                            style={{
                                                "max-height": "220px",
                                                "max-width": "100%",
                                                width: "auto",
                                                height: "auto",
                                                margin: "0 auto",
                                                background: transparentBg() ? "transparent" : bgColor(),
                                                "border-radius": "var(--ba-radius-sm)",
                                            }}
                                        />
                                    )}
                                </Show>
                            </div>
                            <div class="ba-text-xs ba-text-muted ba-mono">
                                出力サイズ: {outputWidth()} × {outputHeight()} px ({scale()}x)
                            </div>
                            <button
                                type="button"
                                class="ba-btn ba-btn--secondary ba-btn--sm"
                                onClick={() => fileInputRef?.click()}
                            >
                                SVGファイルを選択
                            </button>
                        </div>

                        <button
                            type="button"
                            class="ba-btn ba-btn--primary ba-w-full"
                            disabled={!previewSvgUrl()}
                            onClick={handleExport}
                        >
                            {outputExt().toUpperCase()} として保存 ({outputWidth()}×{outputHeight()})
                        </button>

                        <Show when={errorMsg()}>
                            <p class="ba-text-xs" role="alert" style={{ color: "var(--ba-danger, #dc2626)", margin: 0 }}>
                                {errorMsg()}
                            </p>
                        </Show>
                        <Show when={statusMsg()}>
                            <p class="ba-text-xs" aria-live="polite" style={{ color: "var(--ba-text-muted)", margin: 0 }}>
                                {statusMsg()}
                            </p>
                        </Show>
                        <SnsShareIconBar links={shareLinks()} />
                    </div>
                </section>
            }
            controls={
                <section class="ba-card" aria-label="SVG変換設定">
                    <div class="ba-card-body ba-stack-4">
                        <div class="ba-stack-2">
                            <h2 class="ba-text-sm ba-font-semibold" style={{ margin: 0 }}>
                                解像度倍率
                            </h2>
                            <div class="ba-flex ba-flex-wrap ba-gap-1.5" role="group" aria-label="解像度倍率">
                                <For each={[1, 2, 4, 8]}>
                                    {(s) => (
                                        <button
                                            type="button"
                                            class={`ba-btn ba-btn--sm ${scale() === s ? "ba-btn--primary" : "ba-btn--outline"}`}
                                            onClick={() => setScale(clampSvgScale(s))}
                                        >
                                            {s}x
                                        </button>
                                    )}
                                </For>
                            </div>
                        </div>

                        <div class="ba-stack-2">
                            <div class="ba-text-xs ba-font-semibold">出力フォーマット</div>
                            <div class="ba-flex ba-gap-2">
                                <For each={["png", "webp"] as const}>
                                    {(ext) => (
                                        <button
                                            type="button"
                                            class={`ba-btn ba-btn--sm ${outputExt() === ext ? "ba-btn--primary" : "ba-btn--outline"}`}
                                            onClick={() => setOutputExt(ext)}
                                        >
                                            {ext.toUpperCase()}
                                        </button>
                                    )}
                                </For>
                            </div>
                        </div>

                        <label class="ba-flex ba-items-center ba-gap-2 ba-text-xs">
                            <input
                                type="checkbox"
                                checked={transparentBg()}
                                onChange={(e) => setTransparentBg(e.currentTarget.checked)}
                            />
                            <span>背景を透過のまま書き出す</span>
                        </label>

                        <Show when={!transparentBg()}>
                            <div class="ba-flex ba-items-center ba-gap-2">
                                <label for="svg-bg-color" class="ba-text-xs">
                                    背景色:
                                </label>
                                <input
                                    id="svg-bg-color"
                                    type="color"
                                    value={bgColor()}
                                    onInput={(e) => setBgColor(e.currentTarget.value)}
                                />
                            </div>
                        </Show>

                        <details class="ba-details">
                            <summary class="ba-text-xs ba-font-bold">SVGコードを直接編集・貼り付け</summary>
                            <textarea
                                aria-label="SVGコード"
                                rows={6}
                                class="ba-input ba-mono ba-text-xs"
                                style={{ width: "100%", "margin-top": "0.5rem" }}
                                value={svgCode()}
                                onInput={(e) => setSvgCode(e.currentTarget.value)}
                            />
                        </details>
                    </div>
                </section>
            }
        />
    );
}
