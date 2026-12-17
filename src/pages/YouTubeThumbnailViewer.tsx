import { For, Show, createEffect, createMemo, createSignal, onSettled } from "solid-js";
import AdSense from "../components/AdSense";
import BudouX from "../components/BudouX";
import { usePageI18n } from "../i18n/index";
import { playPageEntrance } from "../utils/animations";
import {
    buildYouTubeThumbnailUrl,
    buildYouTubeWatchUrl,
    computeNextZoomFromWheel,
    computePinchZoom,
    extractYouTubeVideoId,
    getFallbackThumbnailQuality,
    YOUTUBE_THUMBNAIL_QUALITIES,
    type YouTubeThumbnailQuality,
} from "../utils/youtubeThumbnail";

type PreviewTheme = "dark" | "light" | "checker";

export default function YouTubeThumbnailViewer() {
    const { title, description } = usePageI18n("/youtube-thumbnail", {
        defaultTitle: "YouTubeサムネイル大画面確認",
        defaultDescription:
            "指定したYouTube動画のURLやIDからサムネイル画像を大画面・全画面で鮮明に確認できる無料ビューア。再生時間バッジ被りや縮小時の視認性チェックにも対応しています。",
    });

    let containerRef: HTMLDivElement | undefined;
    let previewCanvasRef: HTMLCanvasElement | undefined;
    let pcFeedCanvasRef: HTMLCanvasElement | undefined;
    let mobileFeedCanvasRef: HTMLCanvasElement | undefined;
    let lightboxCanvasRef: HTMLCanvasElement | undefined;
    let thumbnailLoadSeq = 0;
    let pinchStartDist: number | null = null;
    let pinchStartZoom = 1;
    let panDragStart: { x: number; y: number; origPanX: number; origPanY: number; moved: boolean } | null = null;
    let suppressNextBackdropClick = false;

    const [urlInput, setUrlInput] = createSignal("");
    const [activeVideoId, setActiveVideoId] = createSignal<string | null>(null);
    const [quality, setQuality] = createSignal<YouTubeThumbnailQuality>("maxresdefault");
    const [previewTheme, setPreviewTheme] = createSignal<PreviewTheme>("dark");
    const [showTimestampBadge, setShowTimestampBadge] = createSignal(false);
    const [showRuleOfThirds, setShowRuleOfThirds] = createSignal(false);
    const [naturalSize, setNaturalSize] = createSignal<{ width: number; height: number } | null>(null);
    const [statusMessage, setStatusMessage] = createSignal("");
    const [errorMessage, setErrorMessage] = createSignal("");
    const [isLightboxOpen, setIsLightboxOpen] = createSignal(false);
    const [lightboxZoom, setLightboxZoom] = createSignal(1);
    const [panX, setPanX] = createSignal(0);
    const [panY, setPanY] = createSignal(0);
    const [isPanning, setIsPanning] = createSignal(false);
    const [loadedImage, setLoadedImage] = createSignal<HTMLImageElement | null>(null);

    const thumbnailUrl = createMemo(() => {
        const id = activeVideoId();
        if (!id) return "";
        return buildYouTubeThumbnailUrl(id, quality());
    });

    const watchUrl = createMemo(() => {
        const id = activeVideoId();
        return id ? buildYouTubeWatchUrl(id) : "https://www.youtube.com/";
    });

    onSettled(() => {
        if (containerRef) {
            playPageEntrance(containerRef, ".ba-card");
        }
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape" && isLightboxOpen()) {
                setIsLightboxOpen(false);
            }
        };
        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    });

    const loadVideoFromInput = (raw: string) => {
        const id = extractYouTubeVideoId(raw);
        if (!id) {
            setErrorMessage("有効な YouTube 動画の URL または 11文字の動画 ID を入力してください。");
            setStatusMessage("");
            return;
        }
        setErrorMessage("");
        setNaturalSize(null);
        setQuality("maxresdefault");
        setActiveVideoId(id);
        setStatusMessage(`動画 ID「${id}」のサムネイルを読み込みました。`);
    };

    const handleSubmit = (e: SubmitEvent) => {
        e.preventDefault();
        loadVideoFromInput(urlInput());
    };

    const drawThumbnailToCanvas = (canvas: HTMLCanvasElement | undefined, img: HTMLImageElement | null) => {
        if (!canvas || !img) return;
        const w = img.naturalWidth || 1280;
        const h = img.naturalHeight || 720;
        if (w <= 0 || h <= 0) return;
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        ctx.clearRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
    };

    createEffect(
        () => thumbnailUrl(),
        (url) => {
            const seq = ++thumbnailLoadSeq;
            setLoadedImage(null);
            if (!url) return;
            const img = new Image();
            img.decoding = "async";
            img.referrerPolicy = "no-referrer";
            img.onload = () => {
                if (seq !== thumbnailLoadSeq) return;
                const w = img.naturalWidth || 0;
                const h = img.naturalHeight || 0;
                // YouTube returns a 120x90 placeholder when maxresdefault/sddefault does not exist
                if (w <= 120 && h <= 90) {
                    const next = getFallbackThumbnailQuality(quality());
                    if (next) {
                        setQuality(next);
                        setStatusMessage(`最高画質が未登録の動画のため、${next} に自動切り替えしました。`);
                        return;
                    }
                }
                setNaturalSize({ width: w, height: h });
                setLoadedImage(img);
            };
            img.onerror = () => {
                if (seq !== thumbnailLoadSeq) return;
                const next = getFallbackThumbnailQuality(quality());
                if (next) {
                    setQuality(next);
                    setStatusMessage(`指定解像度が利用できないため、${next} に自動切り替えしました。`);
                    return;
                }
                setErrorMessage("サムネイル画像の読み込みに失敗しました。動画が公開されているかご確認ください。");
            };
            img.src = url;
        }
    );

    createEffect(
        () => [loadedImage(), isLightboxOpen()] as const,
        ([img]) => {
            if (!img) return;
            drawThumbnailToCanvas(previewCanvasRef, img);
            drawThumbnailToCanvas(pcFeedCanvasRef, img);
            drawThumbnailToCanvas(mobileFeedCanvasRef, img);
            drawThumbnailToCanvas(lightboxCanvasRef, img);
        }
    );

    const preventContextMenu = (e: MouseEvent) => {
        e.preventDefault();
    };

    const previewBgStyle = createMemo(() => {
        if (previewTheme() === "light") {
            return { background: "#f8fafc", color: "#0f172a" };
        }
        if (previewTheme() === "checker") {
            return {
                background:
                    "repeating-conic-gradient(#cbd5e1 0% 25%, #f1f5f9 0% 50%) 50% / 20px 20px",
                color: "#0f172a",
            };
        }
        return { background: "#09090b", color: "#f8fafc" };
    });

    const openLightbox = () => {
        if (!activeVideoId()) return;
        setLightboxZoom(1);
        setPanX(0);
        setPanY(0);
        setIsLightboxOpen(true);
    };

    const closeLightbox = () => {
        setIsLightboxOpen(false);
        pinchStartDist = null;
        panDragStart = null;
        setIsPanning(false);
    };

    const handleLightboxWheel = (e: WheelEvent) => {
        e.preventDefault();
        setLightboxZoom((cur) => {
            const next = computeNextZoomFromWheel(cur, e.deltaY);
            if (next === 1) {
                setPanX(0);
                setPanY(0);
            }
            return next;
        });
    };

    const handleLightboxPointerDown = (e: PointerEvent) => {
        if (pinchStartDist !== null || e.button !== 0) return;
        panDragStart = {
            x: e.clientX,
            y: e.clientY,
            origPanX: panX(),
            origPanY: panY(),
            moved: false,
        };
        setIsPanning(true);
        try {
            (e.currentTarget as HTMLElement)?.setPointerCapture?.(e.pointerId);
        } catch {
            // ignore synthetic pointer events without active pointerId
        }
    };

    const handleLightboxPointerMove = (e: PointerEvent) => {
        if (!panDragStart || pinchStartDist !== null) return;
        const dx = e.clientX - panDragStart.x;
        const dy = e.clientY - panDragStart.y;
        if (Math.abs(dx) > 3 || Math.abs(dy) > 3) {
            panDragStart.moved = true;
        }
        setPanX(panDragStart.origPanX + dx);
        setPanY(panDragStart.origPanY + dy);
    };

    const handleLightboxPointerUp = () => {
        if (panDragStart?.moved) {
            suppressNextBackdropClick = true;
        }
        panDragStart = null;
        setIsPanning(false);
    };

    const handleLightboxTouchStart = (e: TouchEvent) => {
        if (e.touches.length === 2) {
            panDragStart = null;
            setIsPanning(false);
            const dx = e.touches[0].clientX - e.touches[1].clientX;
            const dy = e.touches[0].clientY - e.touches[1].clientY;
            pinchStartDist = Math.hypot(dx, dy);
            pinchStartZoom = lightboxZoom();
        }
    };

    const handleLightboxTouchMove = (e: TouchEvent) => {
        if (e.touches.length === 2 && pinchStartDist && pinchStartDist > 0) {
            e.preventDefault();
            const dx = e.touches[0].clientX - e.touches[1].clientX;
            const dy = e.touches[0].clientY - e.touches[1].clientY;
            const dist = Math.hypot(dx, dy);
            const next = computePinchZoom(pinchStartZoom, pinchStartDist, dist);
            setLightboxZoom(next);
            if (next === 1) {
                setPanX(0);
                setPanY(0);
            }
        }
    };

    const handleLightboxTouchEnd = (e: TouchEvent) => {
        if (e.touches.length < 2) {
            pinchStartDist = null;
        }
    };

    return (
        <div ref={containerRef} class="ba-page ba-stack-6" style={{ "max-width": "76rem" }}>
            <header class="ba-page-header">
                <h1 class="ba-page-title">
                    <BudouX text={title()} />
                </h1>
                <p class="ba-page-desc">
                    <BudouX text={description()} />
                </p>
            </header>

            <section class="ba-card ba-stack-4" style={{ padding: "1.25rem" }}>
                <form
                    onSubmit={handleSubmit}
                    class="ba-stack-3"
                    {...({
                        toolname: "inspect_youtube_thumbnail",
                        tooldescription: "指定したYouTube動画URLまたはIDのサムネイルを大画面で表示・確認します",
                    } as Record<string, string>)}
                >
                    <label for="yt-url-input" class="ba-text-sm ba-font-bold">
                        YouTube 動画 URL または動画 ID
                    </label>
                    <div class="ba-flex ba-flex-wrap ba-items-center ba-gap-2">
                        <input
                            id="yt-url-input"
                            type="text"
                            class="ba-input ba-flex-1"
                            style={{ "min-width": "14rem" }}
                            placeholder="https://www.youtube.com/watch?v=... または 11桁ID"
                            value={urlInput()}
                            onInput={(e) => setUrlInput(e.currentTarget.value)}
                            aria-label="YouTube動画URLまたは動画ID"
                        />
                        <button type="submit" class="ba-btn ba-btn--primary">
                            サムネイルを表示
                        </button>
                    </div>
                </form>

                <Show when={errorMessage()}>
                    <p class="ba-text-sm ba-font-semibold ba-text-danger" role="alert" style={{ margin: 0 }}>
                        {errorMessage()}
                    </p>
                </Show>

                <Show when={statusMessage()}>
                    <p class="ba-text-xs ba-font-semibold ba-text-primary" role="status" style={{ margin: 0 }}>
                        {statusMessage()}
                    </p>
                </Show>

                <Show when={activeVideoId()}>
                    {(videoId) => (
                        <div class="ba-stack-4">
                            <div class="ba-flex ba-flex-wrap ba-items-center ba-justify-between ba-gap-2">
                                <div class="ba-flex ba-flex-wrap ba-items-center ba-gap-2">
                                    <span class="ba-text-xs ba-font-bold ba-text-muted">解像度:</span>
                                    <For each={YOUTUBE_THUMBNAIL_QUALITIES}>
                                        {(opt) => (
                                            <button
                                                type="button"
                                                class={`ba-btn ba-btn--xs ${quality() === opt.id ? "ba-btn--primary" : "ba-btn--outline"}`}
                                                onClick={() => {
                                                    setErrorMessage("");
                                                    setQuality(opt.id);
                                                }}
                                            >
                                                {opt.shortLabel}
                                            </button>
                                        )}
                                    </For>
                                </div>

                                <div class="ba-flex ba-flex-wrap ba-items-center ba-gap-2">
                                    <a
                                        href={watchUrl()}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        class="ba-btn ba-btn--outline ba-btn--sm"
                                    >
                                        YouTube で動画を開く
                                    </a>
                                </div>
                            </div>

                            <div class="ba-flex ba-flex-wrap ba-items-center ba-gap-3 ba-text-xs">
                                <div class="ba-flex ba-items-center ba-gap-1">
                                    <span class="ba-font-bold ba-text-muted">背景:</span>
                                    {(
                                        [
                                            { id: "dark", label: "ダーク" },
                                            { id: "light", label: "ライト" },
                                            { id: "checker", label: "透過チェック" },
                                        ] as const
                                    ).map((theme) => (
                                        <button
                                            type="button"
                                            class={`ba-btn ba-btn--xs ${previewTheme() === theme.id ? "ba-btn--primary" : "ba-btn--outline"}`}
                                            onClick={() => setPreviewTheme(theme.id)}
                                        >
                                            {theme.label}
                                        </button>
                                    ))}
                                </div>
                                <label class="ba-flex ba-items-center ba-gap-1.5 ba-cursor-pointer">
                                    <input
                                        type="checkbox"
                                        class="ba-checkbox ba-checkbox-xs"
                                        checked={showTimestampBadge()}
                                        onChange={(e) => setShowTimestampBadge(e.currentTarget.checked)}
                                    />
                                    <span>再生時間バッジ位置 (12:34)</span>
                                </label>
                                <label class="ba-flex ba-items-center ba-gap-1.5 ba-cursor-pointer">
                                    <input
                                        type="checkbox"
                                        class="ba-checkbox ba-checkbox-xs"
                                        checked={showRuleOfThirds()}
                                        onChange={(e) => setShowRuleOfThirds(e.currentTarget.checked)}
                                    />
                                    <span>三分割グリッド</span>
                                </label>
                                <Show when={naturalSize()}>
                                    {(sz) => (
                                        <span class="ba-badge ba-badge--neutral ba-mono">
                                            実測: {sz().width}×{sz().height}px
                                        </span>
                                    )}
                                </Show>
                            </div>

                            {/* 大画面プレビュー */}
                            <section
                                aria-label="サムネイル大画面プレビュー"
                                class="ba-flex ba-items-center ba-justify-center"
                                style={{
                                    ...previewBgStyle(),
                                    padding: "1rem",
                                    "border-radius": "var(--ba-radius-lg)",
                                    border: "1px solid var(--ba-border)",
                                    "min-height": "48vh",
                                }}
                            >
                                <div style={{ position: "relative", display: "inline-block", "max-width": "100%" }}>
                                    <canvas
                                        ref={previewCanvasRef}
                                        role="img"
                                        aria-label={`YouTube動画 ${videoId()} のサムネイルプレビュー`}
                                        onClick={openLightbox}
                                        onContextMenu={preventContextMenu}
                                        style={{
                                            display: "block",
                                            width: "100%",
                                            "max-width": "100%",
                                            "max-height": "72vh",
                                            "aspect-ratio": "16 / 9",
                                            "object-fit": "contain",
                                            "border-radius": "0.5rem",
                                            "box-shadow": "0 12px 36px rgba(0, 0, 0, 0.35)",
                                            cursor: "zoom-in",
                                            "-webkit-touch-callout": "none",
                                            "-webkit-user-select": "none",
                                            "user-select": "none",
                                        }}
                                    />
                                    <Show when={showRuleOfThirds()}>
                                        <div
                                            aria-hidden="true"
                                            style={{
                                                position: "absolute",
                                                inset: 0,
                                                "pointer-events": "none",
                                                display: "grid",
                                                "grid-template-columns": "1fr 1fr 1fr",
                                                "grid-template-rows": "1fr 1fr 1fr",
                                            }}
                                        >
                                            <For each={Array.from({ length: 9 })}>
                                                {() => (
                                                    <div
                                                        style={{
                                                            border: "1px dashed rgba(255, 255, 255, 0.65)",
                                                        }}
                                                    />
                                                )}
                                            </For>
                                        </div>
                                    </Show>
                                    <Show when={showTimestampBadge()}>
                                        <span
                                            aria-hidden="true"
                                            style={{
                                                position: "absolute",
                                                right: "0.75rem",
                                                bottom: "0.75rem",
                                                padding: "0.2rem 0.45rem",
                                                "border-radius": "0.25rem",
                                                background: "rgba(0, 0, 0, 0.84)",
                                                color: "#ffffff",
                                                "font-size": "0.875rem",
                                                "font-weight": "700",
                                                "pointer-events": "none",
                                            }}
                                        >
                                            12:34
                                        </span>
                                    </Show>
                                </div>
                            </section>

                            {/* 縮小時の視認性比較 */}
                            <section class="ba-stack-2" aria-label="一覧表示サイズの視認性比較">
                                <h2 class="ba-text-sm ba-font-bold" style={{ margin: 0 }}>
                                    一覧表示サイズでの見え方比較
                                </h2>
                                <div class="ba-flex ba-flex-wrap ba-items-end ba-gap-4">
                                    <div class="ba-stack-1">
                                        <span class="ba-text-xs ba-text-muted">PCフィード相当 (320px)</span>
                                        <canvas
                                            ref={pcFeedCanvasRef}
                                            role="img"
                                            aria-label={`YouTube動画 ${videoId()} PCフィードサイズ比較`}
                                            onContextMenu={preventContextMenu}
                                            style={{
                                                width: "320px",
                                                "max-width": "100%",
                                                "aspect-ratio": "16 / 9",
                                                "object-fit": "cover",
                                                "border-radius": "0.5rem",
                                                border: "1px solid var(--ba-border)",
                                                "-webkit-touch-callout": "none",
                                                "-webkit-user-select": "none",
                                                "user-select": "none",
                                            }}
                                        />
                                    </div>
                                    <div class="ba-stack-1">
                                        <span class="ba-text-xs ba-text-muted">スマホ関連動画相当 (168px)</span>
                                        <canvas
                                            ref={mobileFeedCanvasRef}
                                            role="img"
                                            aria-label={`YouTube動画 ${videoId()} スマホ一覧サイズ比較`}
                                            onContextMenu={preventContextMenu}
                                            style={{
                                                width: "168px",
                                                "aspect-ratio": "16 / 9",
                                                "object-fit": "cover",
                                                "border-radius": "0.375rem",
                                                border: "1px solid var(--ba-border)",
                                                "-webkit-touch-callout": "none",
                                                "-webkit-user-select": "none",
                                                "user-select": "none",
                                            }}
                                        />
                                    </div>
                                </div>
                            </section>
                        </div>
                    )}
                </Show>
            </section>

            <section class="ba-card ba-stack-2" style={{ padding: "1rem 1.25rem" }}>
                <h2 class="ba-text-sm ba-font-bold" style={{ margin: 0 }}>
                    ご利用上の注意・著作権について
                </h2>
                <p class="ba-text-xs ba-text-muted" style={{ margin: 0 }}>
                    本ツールは YouTube の公開サムネイルを表示確認・視認性チェックするための専用ビューアです。YouTube 利用規約および著作権保護の観点から、サムネイル画像のダウンロード・保存機能は提供していません。
                </p>
                <p class="ba-text-xs ba-text-muted" style={{ margin: 0 }}>
                    表示されるサムネイル画像の著作権は各動画の投稿者・権利者に帰属します。無断転載・再アップロード・商用利用はお控えください。
                </p>
            </section>

            <Show when={isLightboxOpen() && thumbnailUrl()}>
                {(url) => (
                    <div
                        role="dialog"
                        aria-modal="true"
                        aria-label="YouTubeサムネイル拡大ライトボックス"
                        onClick={(e) => {
                            if (e.target === e.currentTarget) {
                                closeLightbox();
                            }
                        }}
                        style={{
                            position: "fixed",
                            inset: "0",
                            "z-index": "10010",
                            background: "rgba(10, 15, 28, 0.94)",
                            display: "flex",
                            "flex-direction": "column",
                            padding: "1rem",
                            gap: "0.75rem",
                        }}
                    >
                        <div
                            style={{
                                display: "flex",
                                "align-items": "center",
                                "justify-content": "space-between",
                                "flex-wrap": "wrap",
                                gap: "0.5rem",
                                color: "#f8fafc",
                            }}
                        >
                            <div class="ba-flex ba-flex-wrap ba-items-center ba-gap-2">
                                <span class="ba-text-xs ba-font-bold">
                                    拡大ズーム ({Math.round(lightboxZoom() * 100)}%)
                                </span>
                                <span class="ba-text-xs" style={{ color: "#cbd5e1" }}>
                                    ホイール / ピンチで拡大縮小・ドラッグで移動
                                </span>
                            </div>
                            <button
                                type="button"
                                class="ba-btn ba-btn--secondary ba-btn--xs"
                                onClick={closeLightbox}
                            >
                                閉じる
                            </button>
                        </div>

                        <div
                            aria-label="ライトボックス画像表示領域"
                            onWheel={handleLightboxWheel}
                            onPointerDown={handleLightboxPointerDown}
                            onPointerMove={handleLightboxPointerMove}
                            onPointerUp={handleLightboxPointerUp}
                            onPointerCancel={handleLightboxPointerUp}
                            onTouchStart={handleLightboxTouchStart}
                            onTouchMove={handleLightboxTouchMove}
                            onTouchEnd={handleLightboxTouchEnd}
                            onClick={(e) => {
                                if (suppressNextBackdropClick) {
                                    suppressNextBackdropClick = false;
                                    return;
                                }
                                if (e.target === e.currentTarget) {
                                    closeLightbox();
                                }
                            }}
                            style={{
                                flex: "1 1 0%",
                                overflow: "hidden",
                                display: "flex",
                                "align-items": "center",
                                "justify-content": "center",
                                "touch-action": "none",
                                "user-select": "none",
                                cursor: isPanning() ? "grabbing" : "grab",
                            }}
                        >
                            <canvas
                                ref={lightboxCanvasRef}
                                role="img"
                                aria-label={`YouTube動画 ${activeVideoId() ?? ""} のライトボックス拡大サムネイル`}
                                onContextMenu={preventContextMenu}
                                style={{
                                    "max-width": "100%",
                                    "max-height": "100%",
                                    "object-fit": "contain",
                                    "border-radius": "6px",
                                    transform: `translate(${panX()}px, ${panY()}px) scale(${lightboxZoom()})`,
                                    "transform-origin": "center center",
                                    "pointer-events": "none",
                                    "-webkit-touch-callout": "none",
                                    "-webkit-user-select": "none",
                                    "user-select": "none",
                                }}
                            />
                        </div>
                    </div>
                )}
            </Show>

            <AdSense />
        </div>
    );
}
