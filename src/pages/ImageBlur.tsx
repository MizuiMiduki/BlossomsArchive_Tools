import { createEffect, createMemo, createSignal, For, onSettled, Show } from "solid-js";
import { SimpleToolLayout, SnsShareIconBar } from "../components/SimpleToolLayout";
import { usePageI18n } from "../i18n/index";
import { trackEvent } from "../utils/analytics";
import { playPageEntrance } from "../utils/animations";
import {
    buildBlurredFilename,
    clampBlurStrength,
    normalizeRect,
    renderMaskedImageToCanvas,
    type BlurMaskMode,
    type NormalizedMaskRect,
} from "../utils/imageBlur";
import { createSafeObjectUrl } from "../utils/snsCardCanvas";
import { buildSnsShareLinks } from "../utils/snsShare";

export default function ImageBlur() {
    let containerRef: HTMLDivElement | undefined;
    let fileInputRef: HTMLInputElement | undefined;
    let canvasRef: HTMLCanvasElement | undefined;

    const { title, description } = usePageI18n("/image-blur", {
        defaultTitle: "写真モザイク・ぼかし加工",
        defaultDescription:
            "画像の顔や個人情報・ナンバープレート部分をドラッグで囲んで、モザイク・ぼかし・黒塗りをブラウザ完結で安全にかけられる無料プライバシー保護ツールです。",
    });

    const [sourceName, setSourceName] = createSignal("");
    const [sourceUrl, setSourceUrl] = createSignal("");
    const [loadedImg, setLoadedImg] = createSignal<HTMLImageElement | null>(null);
    const [regions, setRegions] = createSignal<NormalizedMaskRect[]>([]);
    const [mode, setMode] = createSignal<BlurMaskMode>("mosaic");
    const [strength, setStrength] = createSignal(20);
    const [outputExt, setOutputExt] = createSignal<"png" | "jpg" | "webp">("png");
    const [dragStart, setDragStart] = createSignal<{ x: number; y: number } | null>(null);
    const [dragCurrent, setDragCurrent] = createSignal<{ x: number; y: number } | null>(null);
    const [statusMsg, setStatusMsg] = createSignal("");
    const [errorMsg, setErrorMsg] = createSignal("");

    const shareLinks = createMemo(() =>
        buildSnsShareLinks(`${title()} | BlossomsArchive Tools`, "/image-blur/"),
    );

    const loadImageFile = (file: File | null | undefined) => {
        if (!file) return;
        if (!file.type.startsWith("image/")) {
            setErrorMsg("画像ファイル（PNG / JPEG / WebP 等）を選択してください。");
            return;
        }
        setErrorMsg("");
        const prevUrl = sourceUrl();
        if (prevUrl) URL.revokeObjectURL(prevUrl);
        const url = createSafeObjectUrl(file);
        const img = new Image();
        img.onload = () => {
            setSourceName(file.name);
            setSourceUrl(url);
            setLoadedImg(img);
            setRegions([]);
            setStatusMsg(`${file.name} を読み込みました。画像上をドラッグしてモザイク範囲を追加してください。`);
        };
        img.onerror = () => {
            URL.revokeObjectURL(url);
            setErrorMsg("画像の読み込みに失敗しました。");
        };
        img.src = url;
    };

    onSettled(() => {
        if (containerRef) playPageEntrance(containerRef);
        const handlePaste = (e: ClipboardEvent) => {
            const items = e.clipboardData?.items;
            if (!items) return;
            for (const item of items) {
                if (item.type.startsWith("image/")) {
                    const f = item.getAsFile();
                    if (f) {
                        loadImageFile(f);
                        break;
                    }
                }
            }
        };
        window.addEventListener("paste", handlePaste);
        return () => {
            window.removeEventListener("paste", handlePaste);
            const u = sourceUrl();
            if (u) URL.revokeObjectURL(u);
        };
    });

    createEffect(
        () => ({ img: loadedImg(), regs: regions(), ds: dragStart(), dc: dragCurrent(), m: mode(), s: strength() }),
        ({ img, regs, ds, dc, m, s }) => {
            if (!canvasRef || !img) return;
            const list = [...regs];
            if (ds && dc) {
                const box = normalizeRect(ds.x, ds.y, dc.x, dc.y);
                if (box.w > 0.01 && box.h > 0.01) {
                    list.push({ id: "draft", ...box, mode: m, strength: s });
                }
            }
            renderMaskedImageToCanvas(canvasRef, img, list);
        },
    );

    const getNormCoords = (e: PointerEvent & { currentTarget: HTMLCanvasElement }) => {
        const rect = e.currentTarget.getBoundingClientRect();
        if (!rect.width || !rect.height) return { x: 0, y: 0 };
        return {
            x: (e.clientX - rect.left) / rect.width,
            y: (e.clientY - rect.top) / rect.height,
        };
    };

    const addCenterSampleRegion = () => {
        if (!loadedImg()) return;
        setRegions((prev) => [
            ...prev,
            {
                id: `reg-${Date.now()}-${prev.length}`,
                x: 0.35,
                y: 0.35,
                w: 0.3,
                h: 0.3,
                mode: mode(),
                strength: strength(),
            },
        ]);
    };

    const handleDownload = () => {
        if (!canvasRef || !loadedImg()) return;
        const ext = outputExt();
        const mime = ext === "jpg" ? "image/jpeg" : ext === "webp" ? "image/webp" : "image/png";
        canvasRef.toBlob(
            (blob) => {
                if (!blob) {
                    setErrorMsg("画像の書き出しに失敗しました。");
                    return;
                }
                const outUrl = createSafeObjectUrl(blob);
                const outName = buildBlurredFilename(sourceName(), ext);
                const a = document.createElement("a");
                a.href = outUrl;
                a.download = outName;
                document.body.appendChild(a);
                a.click();
                a.remove();
                window.setTimeout(() => URL.revokeObjectURL(outUrl), 1000);
                trackEvent("tool_download", { tool: "image-blur", format: ext });
                setStatusMsg(`${outName} を保存しました。`);
            },
            mime,
            mime === "image/png" ? undefined : 0.92,
        );
    };

    return (
        <SimpleToolLayout
            containerRef={(el) => {
                containerRef = el;
            }}
            toolPath="/image-blur"
            nextActions={[
                { label: "Exifエディター", href: "/exif-editor/" },
                { label: "透過画像・背景追加", href: "/transparent-bg/" },
                { label: "画像圧縮 (KB/MB)", href: "/image-compressor/" },
            ]}
            title={title()}
            description={description()}
            preview={
                <section class="ba-card" aria-label="モザイク加工プレビュー">
                    <div class="ba-card-body ba-stack-4">
                        <input
                            ref={fileInputRef}
                            type="file"
                            accept="image/*"
                            aria-label="モザイク加工する画像を選択"
                            style={{ display: "none" }}
                            onChange={(e) => loadImageFile(e.currentTarget.files?.[0])}
                        />
                        <Show
                            when={loadedImg()}
                            fallback={
                                <div
                                    class="ba-dropzone ba-stack-2"
                                    style={{ "text-align": "center", padding: "2rem 1rem", cursor: "pointer" }}
                                    onDragOver={(e) => e.preventDefault()}
                                    onDrop={(e) => {
                                        e.preventDefault();
                                        loadImageFile(e.dataTransfer?.files?.[0]);
                                    }}
                                    onClick={() => fileInputRef?.click()}
                                >
                                    <p class="ba-text-sm ba-font-semibold" style={{ margin: 0 }}>
                                        画像をドロップ / 選択 / Ctrl+V で貼り付け
                                    </p>
                                    <p class="ba-text-xs ba-text-muted" style={{ margin: 0 }}>
                                        読み込んだ画像は外部に送信されず、ブラウザ内のみで加工します。
                                    </p>
                                </div>
                            }
                        >
                            <div class="ba-stack-2">
                                <canvas
                                    ref={canvasRef}
                                    aria-label="加工プレビューキャンバス"
                                    style={{
                                        width: "100%",
                                        height: "auto",
                                        "max-height": "420px",
                                        "object-fit": "contain",
                                        "border-radius": "var(--ba-radius-sm)",
                                        border: "1px solid var(--ba-border)",
                                        cursor: "crosshair",
                                        "touch-action": "none",
                                    }}
                                    onPointerDown={(e) => {
                                        const pt = getNormCoords(e);
                                        setDragStart(pt);
                                        setDragCurrent(pt);
                                    }}
                                    onPointerMove={(e) => {
                                        if (!dragStart()) return;
                                        setDragCurrent(getNormCoords(e));
                                    }}
                                    onPointerUp={(e) => {
                                        const ds = dragStart();
                                        if (!ds) return;
                                        const dc = getNormCoords(e);
                                        const box = normalizeRect(ds.x, ds.y, dc.x, dc.y);
                                        setDragStart(null);
                                        setDragCurrent(null);
                                        if (box.w > 0.015 && box.h > 0.015) {
                                            setRegions((prev) => [
                                                ...prev,
                                                {
                                                    id: `reg-${Date.now()}-${prev.length}`,
                                                    ...box,
                                                    mode: mode(),
                                                    strength: strength(),
                                                },
                                            ]);
                                        }
                                    }}
                                />
                                <div class="ba-flex ba-flex-wrap ba-justify-between ba-gap-2">
                                    <button
                                        type="button"
                                        class="ba-btn ba-btn--secondary ba-btn--xs"
                                        onClick={() => fileInputRef?.click()}
                                    >
                                        別の画像を選ぶ
                                    </button>
                                    <span class="ba-text-xs ba-text-muted">
                                        適用範囲: {regions().length}箇所
                                    </span>
                                </div>
                            </div>
                        </Show>

                        <button
                            type="button"
                            class="ba-btn ba-btn--primary ba-w-full"
                            disabled={!loadedImg()}
                            onClick={handleDownload}
                        >
                            加工済み画像を保存 ({outputExt().toUpperCase()})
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
                <section class="ba-card" aria-label="モザイク・ぼかし設定">
                    <div class="ba-card-body ba-stack-4">
                        <div class="ba-stack-2">
                            <h2 class="ba-text-sm ba-font-semibold" style={{ margin: 0 }}>
                                加工の種類
                            </h2>
                            <div class="ba-flex ba-flex-wrap ba-gap-2" role="group" aria-label="加工の種類">
                                <For
                                    each={[
                                        { id: "mosaic", label: "モザイク" },
                                        { id: "blur", label: "ぼかし" },
                                        { id: "solid", label: "黒塗り" },
                                    ] as const}
                                >
                                    {(m) => (
                                        <button
                                            type="button"
                                            class={`ba-btn ba-btn--sm ${mode() === m.id ? "ba-btn--primary" : "ba-btn--outline"}`}
                                            aria-pressed={mode() === m.id ? "true" : "false"}
                                            onClick={() => setMode(m.id)}
                                        >
                                            {m.label}
                                        </button>
                                    )}
                                </For>
                            </div>
                        </div>

                        <Show when={mode() !== "solid"}>
                            <div class="ba-stack-2">
                                <label for="blur-strength-range" class="ba-text-xs ba-font-semibold">
                                    強さ: <span class="ba-mono">{strength()}</span>
                                </label>
                                <input
                                    id="blur-strength-range"
                                    type="range"
                                    min={4}
                                    max={48}
                                    step={2}
                                    value={strength()}
                                    onInput={(e) => {
                                        const v = Number(e.currentTarget.value);
                                        if (Number.isFinite(v)) setStrength(clampBlurStrength(v));
                                    }}
                                />
                            </div>
                        </Show>

                        <div class="ba-flex ba-flex-wrap ba-gap-2">
                            <button
                                type="button"
                                class="ba-btn ba-btn--outline ba-btn--xs"
                                disabled={!loadedImg()}
                                onClick={addCenterSampleRegion}
                            >
                                中央に追加
                            </button>
                            <button
                                type="button"
                                class="ba-btn ba-btn--outline ba-btn--xs"
                                disabled={regions().length === 0}
                                onClick={() => setRegions((prev) => prev.slice(0, -1))}
                            >
                                1つ戻す
                            </button>
                            <button
                                type="button"
                                class="ba-btn ba-btn--ghost ba-btn--xs"
                                disabled={regions().length === 0}
                                onClick={() => setRegions([])}
                            >
                                すべて消去
                            </button>
                        </div>

                        <Show when={regions().length > 0}>
                            <div class="ba-stack-1" role="list" aria-label="追加済みモザイク範囲一覧" style={{ "max-height": "140px", overflow: "auto" }}>
                                <For each={regions()}>
                                    {(reg, idx) => (
                                        <div
                                            role="listitem"
                                            class="ba-surface-muted ba-flex ba-items-center ba-justify-between"
                                            style={{ padding: "0.35rem 0.6rem", "border-radius": "var(--ba-radius-sm)" }}
                                        >
                                            <span class="ba-text-xs">
                                                #{idx() + 1} ({reg.mode === "mosaic" ? "モザイク" : reg.mode === "blur" ? "ぼかし" : "黒塗り"})
                                            </span>
                                            <button
                                                type="button"
                                                class="ba-btn ba-btn--ghost ba-btn--xs"
                                                aria-label={`範囲 ${idx() + 1} を削除`}
                                                onClick={() => setRegions((prev) => prev.filter((r) => r.id !== reg.id))}
                                            >
                                                削除
                                            </button>
                                        </div>
                                    )}
                                </For>
                            </div>
                        </Show>

                        <details class="ba-details">
                            <summary class="ba-text-xs ba-font-bold">保存形式 ({outputExt().toUpperCase()})</summary>
                            <div class="ba-flex ba-gap-2" style={{ "margin-top": "0.6rem" }}>
                                <For each={["png", "jpg", "webp"] as const}>
                                    {(ext) => (
                                        <button
                                            type="button"
                                            class={`ba-btn ba-btn--xs ${outputExt() === ext ? "ba-btn--primary" : "ba-btn--outline"}`}
                                            onClick={() => setOutputExt(ext)}
                                        >
                                            {ext.toUpperCase()}
                                        </button>
                                    )}
                                </For>
                            </div>
                        </details>
                    </div>
                </section>
            }
        />
    );
}
