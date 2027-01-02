import { createEffect, createMemo, createSignal, For, onSettled, Show } from "solid-js";
import { SimpleToolLayout, SnsShareIconBar } from "../components/SimpleToolLayout";
import { usePageI18n } from "../i18n/index";
import { trackEvent } from "../utils/analytics";
import { playPageEntrance } from "../utils/animations";
import { attachImagePasteListener } from "../utils/pasteImage";
import { buildSnsShareLinks, downloadBlobAsFile } from "../utils/snsShare";
import {
    buildBgOutputFilename,
    clampPaddingPercent,
    GRADIENT_BG_PRESETS,
    renderTransparentWithBackground,
    SOLID_BG_PRESETS,
    type BgMode,
    type GradientDirection,
    type OutputFormat,
} from "../utils/transparentBg";

function loadImgFromFile(file: File): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
        const url = URL.createObjectURL(file);
        const img = new Image();
        img.onload = () => {
            URL.revokeObjectURL(url);
            resolve(img);
        };
        img.onerror = () => {
            URL.revokeObjectURL(url);
            reject(new Error(`${file.name} の読み込みに失敗しました。`));
        };
        img.src = url;
    });
}

export default function TransparentBg() {
    let containerRef: HTMLDivElement | undefined;
    let fgInputRef: HTMLInputElement | undefined;
    let bgInputRef: HTMLInputElement | undefined;
    let previewCanvasRef: HTMLCanvasElement | undefined;
    let fgImgEl: HTMLImageElement | null = null;
    let bgImgEl: HTMLImageElement | null = null;

    const { title, description } = usePageI18n("/transparent-bg", {
        defaultTitle: "透過画像・背景追加",
        defaultDescription:
            "透過PNGやWebP画像に単色・グラデーション・お好みの背景画像をワンタップで付けて、PNG・JPEG・WebPとしてブラウザ完結で保存できる無料ツールです。",
    });

    const [fgFileName, setFgFileName] = createSignal("");
    const [fgVersion, setFgVersion] = createSignal(0);
    const [bgFileName, setBgFileName] = createSignal("");
    const [bgVersion, setBgVersion] = createSignal(0);

    const [bgMode, setBgMode] = createSignal<BgMode>("solid");
    const [solidColor, setSolidColor] = createSignal("#ffffff");
    const [gradStart, setGradStart] = createSignal("#fbcfe8");
    const [gradEnd, setGradEnd] = createSignal("#e0e7ff");
    const [gradDirection, setGradDirection] = createSignal<GradientDirection>("diagonal");
    const [paddingPercent, setPaddingPercent] = createSignal(0);
    const [bgBlurPx, setBgBlurPx] = createSignal(0);
    const [outputFormat, setOutputFormat] = createSignal<OutputFormat>("image/png");
    const [statusMsg, setStatusMsg] = createSignal("");
    const [errorMsg, setErrorMsg] = createSignal("");
    const [isSaving, setIsSaving] = createSignal(false);

    const handleSelectForeground = async (file: File | null | undefined) => {
        if (!file) return;
        setErrorMsg("");
        try {
            const img = await loadImgFromFile(file);
            fgImgEl = img;
            setFgFileName(file.name);
            setFgVersion((v) => v + 1);
            setStatusMsg(`${file.name}（${img.naturalWidth}×${img.naturalHeight}）を読み込みました。`);
        } catch (err) {
            setErrorMsg(err instanceof Error ? err.message : "画像の読み込みに失敗しました。");
        }
    };

    const handleSelectBackground = async (file: File | null | undefined) => {
        if (!file) return;
        setErrorMsg("");
        try {
            const img = await loadImgFromFile(file);
            bgImgEl = img;
            setBgFileName(file.name);
            setBgVersion((v) => v + 1);
            setBgMode("image");
            setStatusMsg(`背景画像 ${file.name} を設定しました。`);
        } catch (err) {
            setErrorMsg(err instanceof Error ? err.message : "背景画像の読み込みに失敗しました。");
        }
    };

    onSettled(() => {
        if (containerRef) playPageEntrance(containerRef);
        const detachPaste = attachImagePasteListener((files) => {
            if (files[0]) void handleSelectForeground(files[0]);
        });
        return () => detachPaste();
    });

    createEffect(
        () => ({
            fgV: fgVersion(),
            bgV: bgVersion(),
            mode: bgMode(),
            solid: solidColor(),
            gs: gradStart(),
            ge: gradEnd(),
            gd: gradDirection(),
            pad: paddingPercent(),
            blur: bgBlurPx(),
        }),
        (deps) => {
            if (deps.fgV === 0 || !fgImgEl || !previewCanvasRef) return;
            const natW = fgImgEl.naturalWidth || 512;
            const natH = fgImgEl.naturalHeight || 512;
            const maxPreview = 640;
            const scale = Math.min(1, maxPreview / Math.max(natW, natH));
            const pw = Math.max(1, Math.round(natW * scale));
            const ph = Math.max(1, Math.round(natH * scale));
            previewCanvasRef.width = pw;
            previewCanvasRef.height = ph;
            const ctx = previewCanvasRef.getContext("2d");
            if (!ctx) return;
            renderTransparentWithBackground(ctx, pw, ph, fgImgEl, {
                mode: deps.mode,
                solidColor: deps.solid,
                gradStart: deps.gs,
                gradEnd: deps.ge,
                gradDirection: deps.gd,
                paddingPercent: deps.pad,
                bgBlurPx: deps.blur,
                bgImage: bgImgEl,
            });
        },
    );

    const handleDownload = async () => {
        if (!fgImgEl || isSaving()) {
            setErrorMsg("先に透過画像を選択してください。");
            return;
        }
        setIsSaving(true);
        setErrorMsg("");
        try {
            const w = fgImgEl.naturalWidth || 512;
            const h = fgImgEl.naturalHeight || 512;
            const outCanvas = document.createElement("canvas");
            outCanvas.width = w;
            outCanvas.height = h;
            const ctx = outCanvas.getContext("2d");
            if (!ctx) throw new Error("Canvas 2D コンテキストが利用できません。");
            renderTransparentWithBackground(ctx, w, h, fgImgEl, {
                mode: bgMode(),
                solidColor: solidColor(),
                gradStart: gradStart(),
                gradEnd: gradEnd(),
                gradDirection: gradDirection(),
                paddingPercent: paddingPercent(),
                bgBlurPx: bgBlurPx(),
                bgImage: bgImgEl,
            });

            const fmt = outputFormat();
            const blob = await new Promise<Blob>((resolve, reject) => {
                outCanvas.toBlob(
                    (b) => (b ? resolve(b) : reject(new Error("画像の書き出しに失敗しました。"))),
                    fmt,
                    0.95,
                );
            });
            const outName = buildBgOutputFilename(fgFileName(), fmt);
            downloadBlobAsFile(blob, outName);
            trackEvent("tool_download", {
                tool: "/transparent-bg",
                format: fmt === "image/jpeg" ? "jpg" : fmt === "image/webp" ? "webp" : "png",
            });
            setStatusMsg(`${outName}（${w}×${h} / ${(blob.size / 1024).toFixed(1)} KB）を保存しました！`);
        } catch (err) {
            setErrorMsg(err instanceof Error ? err.message : "保存中にエラーが発生しました。");
        } finally {
            setIsSaving(false);
        }
    };

    const shareLinks = createMemo(() => {
        const url =
            typeof window !== "undefined"
                ? window.location.href
                : "https://tools.blossomsarchive.com/transparent-bg/";
        return buildSnsShareLinks(url, `${title()} | BlossomsArchive Tools`);
    });

    return (
        <SimpleToolLayout
            containerRef={(el) => {
                containerRef = el;
            }}
            toolPath="/transparent-bg"
            title={title()}
            description={description()}
            preview={
                <div class="ba-card ba-stack-4">
                    <div
                        class="ba-dropzone ba-stack-2"
                        style={{ "text-align": "center", padding: "1.25rem" }}
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={(e) => {
                            e.preventDefault();
                            void handleSelectForeground(e.dataTransfer?.files?.[0]);
                        }}
                    >
                        <input
                            ref={fgInputRef}
                            type="file"
                            accept="image/png,image/webp,image/gif,image/jpeg"
                            aria-label="背景を付ける透過画像を選択"
                            style={{ display: "none" }}
                            onChange={(e) => {
                                void handleSelectForeground(e.currentTarget.files?.[0]);
                                e.currentTarget.value = "";
                            }}
                        />
                        <Show
                            when={fgVersion() > 0}
                            fallback={
                                <div class="ba-stack-2">
                                    <p class="ba-text-sm ba-font-semibold" style={{ margin: 0 }}>
                                        透過PNG・WebP画像をドロップ / 貼り付け / 選択
                                    </p>
                                    <p class="ba-text-xs ba-text-muted" style={{ margin: 0 }}>
                                        元解像度のまま、単色・グラデーション・画像背景を付けて保存できます。
                                    </p>
                                </div>
                            }
                        >
                            <canvas
                                ref={previewCanvasRef}
                                aria-label="背景付き画像プレビュー"
                                style={{
                                    "max-width": "100%",
                                    "max-height": "300px",
                                    margin: "0 auto",
                                    "border-radius": "var(--ba-radius-sm)",
                                    border: "1px solid var(--ba-border)",
                                }}
                            />
                        </Show>
                        <div>
                            <button
                                type="button"
                                class="ba-btn ba-btn--secondary ba-btn--sm"
                                onClick={() => fgInputRef?.click()}
                            >
                                {fgVersion() > 0 ? "別の透過画像を選ぶ" : "透過画像を選択"}
                            </button>
                        </div>
                    </div>

                    <button
                        type="button"
                        class="ba-btn ba-btn--primary ba-btn--lg ba-w-full"
                        disabled={fgVersion() === 0 || isSaving()}
                        onClick={() => void handleDownload()}
                    >
                        {isSaving() ? "書き出し中..." : "背景付き画像を保存"}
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
            }
            controls={
                <div class="ba-card ba-stack-4">
                    <div class="ba-tabs ba-w-full" role="group" aria-label="背景の種類">
                        <button
                            type="button"
                            class={`ba-tab flex-1 ${bgMode() === "solid" ? "is-active" : ""}`}
                            onClick={() => setBgMode("solid")}
                        >
                            単色
                        </button>
                        <button
                            type="button"
                            class={`ba-tab flex-1 ${bgMode() === "gradient" ? "is-active" : ""}`}
                            onClick={() => setBgMode("gradient")}
                        >
                            グラデーション
                        </button>
                        <button
                            type="button"
                            class={`ba-tab flex-1 ${bgMode() === "image" ? "is-active" : ""}`}
                            onClick={() => setBgMode("image")}
                        >
                            背景画像
                        </button>
                    </div>

                    <Show when={bgMode() === "solid"}>
                        <div class="ba-stack-2">
                            <span class="ba-text-xs ba-font-semibold">背景色プリセット</span>
                            <div class="ba-flex ba-flex-wrap ba-gap-2">
                                <For each={SOLID_BG_PRESETS}>
                                    {(p) => (
                                        <button
                                            type="button"
                                            class={`ba-btn ba-btn--xs ${solidColor() === p.color ? "ba-btn--primary" : "ba-btn--outline"}`}
                                            onClick={() => setSolidColor(p.color)}
                                        >
                                            <span
                                                aria-hidden="true"
                                                style={{
                                                    display: "inline-block",
                                                    width: "0.75rem",
                                                    height: "0.75rem",
                                                    "border-radius": "9999px",
                                                    "background-color": p.color,
                                                    border: "1px solid var(--ba-border-strong)",
                                                }}
                                            />
                                            {p.label}
                                        </button>
                                    )}
                                </For>
                            </div>
                            <div class="ba-flex ba-items-center ba-gap-2" style={{ "margin-top": "0.25rem" }}>
                                <label for="tbg-solid-color" class="ba-text-xs ba-font-semibold">
                                    任意の色:
                                </label>
                                <input
                                    id="tbg-solid-color"
                                    type="color"
                                    value={solidColor()}
                                    onInput={(e) => setSolidColor(e.currentTarget.value)}
                                />
                                <span class="ba-text-xs ba-mono">{solidColor()}</span>
                            </div>
                        </div>
                    </Show>

                    <Show when={bgMode() === "gradient"}>
                        <div class="ba-stack-2">
                            <span class="ba-text-xs ba-font-semibold">グラデーションプリセット</span>
                            <div class="ba-flex ba-flex-wrap ba-gap-2">
                                <For each={GRADIENT_BG_PRESETS}>
                                    {(g) => (
                                        <button
                                            type="button"
                                            class={`ba-btn ba-btn--xs ${gradStart() === g.startColor && gradEnd() === g.endColor ? "ba-btn--primary" : "ba-btn--outline"}`}
                                            onClick={() => {
                                                setGradStart(g.startColor);
                                                setGradEnd(g.endColor);
                                                setGradDirection(g.direction);
                                            }}
                                        >
                                            {g.label}
                                        </button>
                                    )}
                                </For>
                            </div>
                            <div class="ba-flex ba-flex-wrap ba-items-center ba-gap-3" style={{ "margin-top": "0.25rem" }}>
                                <label class="ba-flex ba-items-center ba-gap-1 ba-text-xs">
                                    <span>開始色</span>
                                    <input
                                        type="color"
                                        aria-label="グラデーション開始色"
                                        value={gradStart()}
                                        onInput={(e) => setGradStart(e.currentTarget.value)}
                                    />
                                </label>
                                <label class="ba-flex ba-items-center ba-gap-1 ba-text-xs">
                                    <span>終了色</span>
                                    <input
                                        type="color"
                                        aria-label="グラデーション終了色"
                                        value={gradEnd()}
                                        onInput={(e) => setGradEnd(e.currentTarget.value)}
                                    />
                                </label>
                                <div class="ba-flex ba-gap-1">
                                    {(
                                        [
                                            { id: "vertical", label: "縦" },
                                            { id: "horizontal", label: "横" },
                                            { id: "diagonal", label: "斜め" },
                                        ] as const
                                    ).map((dir) => (
                                        <button
                                            type="button"
                                            class={`ba-btn ba-btn--xs ${gradDirection() === dir.id ? "ba-btn--primary" : "ba-btn--outline"}`}
                                            onClick={() => setGradDirection(dir.id)}
                                        >
                                            {dir.label}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </Show>

                    <Show when={bgMode() === "image"}>
                        <div class="ba-stack-2">
                            <input
                                ref={bgInputRef}
                                type="file"
                                accept="image/*"
                                aria-label="背景にする画像を選択"
                                style={{ display: "none" }}
                                onChange={(e) => {
                                    void handleSelectBackground(e.currentTarget.files?.[0]);
                                    e.currentTarget.value = "";
                                }}
                            />
                            <button
                                type="button"
                                class="ba-btn ba-btn--outline ba-w-full"
                                onClick={() => bgInputRef?.click()}
                            >
                                {bgFileName() ? `背景画像: ${bgFileName()}（変更）` : "背景にする画像を選択"}
                            </button>
                            <div class="ba-stack-1">
                                <span class="ba-text-xs ba-font-semibold">背景ぼかし</span>
                                <div class="ba-flex ba-flex-wrap ba-gap-2">
                                    {[0, 4, 12, 24].map((px) => (
                                        <button
                                            type="button"
                                            class={`ba-btn ba-btn--xs ${bgBlurPx() === px ? "ba-btn--primary" : "ba-btn--outline"}`}
                                            onClick={() => setBgBlurPx(px)}
                                        >
                                            {px === 0 ? "なし" : `${px}px`}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </Show>

                    <div class="ba-stack-2">
                        <span class="ba-text-xs ba-font-semibold">余白（サイズ内パディング）</span>
                        <div class="ba-flex ba-flex-wrap ba-gap-2">
                            {[0, 5, 10, 20].map((pct) => (
                                <button
                                    type="button"
                                    class={`ba-btn ba-btn--xs ${paddingPercent() === pct ? "ba-btn--primary" : "ba-btn--outline"}`}
                                    onClick={() => setPaddingPercent(clampPaddingPercent(pct))}
                                >
                                    {pct === 0 ? "0% (そのまま)" : `${pct}%`}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div class="ba-stack-2">
                        <span class="ba-text-xs ba-font-semibold">保存形式</span>
                        <div class="ba-flex ba-flex-wrap ba-gap-2">
                            {(
                                [
                                    { fmt: "image/png", label: "PNG" },
                                    { fmt: "image/jpeg", label: "JPEG" },
                                    { fmt: "image/webp", label: "WebP" },
                                ] as const
                            ).map((item) => (
                                <button
                                    type="button"
                                    class={`ba-btn ba-btn--xs ${outputFormat() === item.fmt ? "ba-btn--primary" : "ba-btn--outline"}`}
                                    onClick={() => setOutputFormat(item.fmt)}
                                >
                                    {item.label}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>
            }
            nextActions={[
                { label: "立ち絵サムネイル作成", href: "/thumbnail-maker/" },
                { label: "画像圧縮 (KB/MB)", href: "/image-compressor/" },
                { label: "EXIFフレーム生成", href: "/exif-frame/" },
            ]}
        />
    );
}
