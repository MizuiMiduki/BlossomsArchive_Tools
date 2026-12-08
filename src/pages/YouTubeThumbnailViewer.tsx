import { For, Show, createMemo, createSignal, onSettled } from "solid-js";
import AdSense from "../components/AdSense";
import BudouX from "../components/BudouX";
import { usePageI18n } from "../i18n/index";
import { playPageEntrance } from "../utils/animations";
import {
    buildYouTubeThumbnailUrl,
    buildYouTubeWatchUrl,
    extractYouTubeVideoId,
    getFallbackThumbnailQuality,
    YOUTUBE_THUMBNAIL_QUALITIES,
    type YouTubeThumbnailQuality,
} from "../utils/youtubeThumbnail";

type PreviewTheme = "dark" | "light" | "checker";

const SAMPLE_VIDEO_ID = "aqz-KE-bpKQ";

export default function YouTubeThumbnailViewer() {
    const { title, description } = usePageI18n("/youtube-thumbnail", {
        defaultTitle: "YouTubeサムネイル大画面確認",
        defaultDescription:
            "指定したYouTube動画のURLやIDからサムネイル画像を大画面・全画面で鮮明に確認できる無料ビューア。再生時間バッジ被りや縮小時の視認性チェックにも対応しています。",
    });

    let containerRef: HTMLDivElement | undefined;
    let fullscreenDialogRef: HTMLDialogElement | undefined;

    const [urlInput, setUrlInput] = createSignal("");
    const [activeVideoId, setActiveVideoId] = createSignal<string | null>(null);
    const [quality, setQuality] = createSignal<YouTubeThumbnailQuality>("maxresdefault");
    const [previewTheme, setPreviewTheme] = createSignal<PreviewTheme>("dark");
    const [showTimestampBadge, setShowTimestampBadge] = createSignal(false);
    const [showRuleOfThirds, setShowRuleOfThirds] = createSignal(false);
    const [naturalSize, setNaturalSize] = createSignal<{ width: number; height: number } | null>(null);
    const [statusMessage, setStatusMessage] = createSignal("");
    const [errorMessage, setErrorMessage] = createSignal("");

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

    const handleLoadSample = () => {
        const sampleUrl = `https://www.youtube.com/watch?v=${SAMPLE_VIDEO_ID}`;
        setUrlInput(sampleUrl);
        loadVideoFromInput(sampleUrl);
    };

    const handleThumbnailLoad = (e: Event) => {
        const img = e.currentTarget as HTMLImageElement;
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
    };

    const handleThumbnailError = () => {
        const next = getFallbackThumbnailQuality(quality());
        if (next) {
            setQuality(next);
            setStatusMessage(`指定解像度が利用できないため、${next} に自動切り替えしました。`);
            return;
        }
        setErrorMessage("サムネイル画像の読み込みに失敗しました。動画が公開されているかご確認ください。");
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

    const openFullscreenModal = () => {
        if (!activeVideoId() || !fullscreenDialogRef) return;
        if (!fullscreenDialogRef.open) {
            fullscreenDialogRef.showModal();
        }
    };

    const closeFullscreenModal = () => {
        if (fullscreenDialogRef?.open) {
            fullscreenDialogRef.close();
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
                        <button
                            type="button"
                            class="ba-btn ba-btn--outline"
                            onClick={handleLoadSample}
                        >
                            サンプルで確認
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
                                    <button
                                        type="button"
                                        class="ba-btn ba-btn--secondary ba-btn--sm"
                                        onClick={openFullscreenModal}
                                    >
                                        全画面で拡大確認
                                    </button>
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
                                    <img
                                        src={thumbnailUrl()}
                                        alt={`YouTube動画 ${videoId()} のサムネイルプレビュー`}
                                        onLoad={handleThumbnailLoad}
                                        onError={handleThumbnailError}
                                        style={{
                                            display: "block",
                                            width: "100%",
                                            "max-width": "100%",
                                            "max-height": "72vh",
                                            "object-fit": "contain",
                                            "border-radius": "0.5rem",
                                            "box-shadow": "0 12px 36px rgba(0, 0, 0, 0.35)",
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
                                        <img
                                            src={thumbnailUrl()}
                                            alt={`YouTube動画 ${videoId()} PCフィードサイズ比較`}
                                            style={{
                                                width: "320px",
                                                "max-width": "100%",
                                                "aspect-ratio": "16 / 9",
                                                "object-fit": "cover",
                                                "border-radius": "0.5rem",
                                                border: "1px solid var(--ba-border)",
                                            }}
                                        />
                                    </div>
                                    <div class="ba-stack-1">
                                        <span class="ba-text-xs ba-text-muted">スマホ関連動画相当 (168px)</span>
                                        <img
                                            src={thumbnailUrl()}
                                            alt={`YouTube動画 ${videoId()} スマホ一覧サイズ比較`}
                                            style={{
                                                width: "168px",
                                                "aspect-ratio": "16 / 9",
                                                "object-fit": "cover",
                                                "border-radius": "0.375rem",
                                                border: "1px solid var(--ba-border)",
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

            <dialog
                ref={fullscreenDialogRef}
                aria-label="YouTubeサムネイル全画面プレビュー"
                style={{
                    width: "96vw",
                    "max-width": "1440px",
                    padding: "1rem",
                    border: "1px solid var(--ba-border)",
                    "border-radius": "var(--ba-radius-lg)",
                    background: "#09090b",
                    color: "#f8fafc",
                }}
            >
                <div class="ba-flex ba-items-center ba-justify-between ba-gap-2" style={{ "margin-bottom": "0.75rem" }}>
                    <span class="ba-text-sm ba-font-bold">
                        全画面プレビュー ({quality()})
                    </span>
                    <button
                        type="button"
                        class="ba-btn ba-btn--secondary ba-btn--sm"
                        onClick={closeFullscreenModal}
                    >
                        閉じる
                    </button>
                </div>
                <Show when={thumbnailUrl()}>
                    <img
                        src={thumbnailUrl()}
                        alt={`YouTube動画 ${activeVideoId() ?? ""} の全画面サムネイル`}
                        style={{
                            display: "block",
                            width: "100%",
                            "max-height": "84vh",
                            "object-fit": "contain",
                            margin: "0 auto",
                        }}
                    />
                </Show>
            </dialog>

            <AdSense />
        </div>
    );
}
