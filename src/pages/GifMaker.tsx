import { For, Show, createSignal, onSettled } from "solid-js";
import { SimpleToolLayout } from "../components/SimpleToolLayout";
import ToolIcon from "../components/ToolIcon";
import { usePageI18n } from "../i18n/index";
import { playPageEntrance } from "../utils/animations";
import {
    buildAnimatedGifFromFrames,
    calcFitDimensions,
    clampGifNumber,
    encodeGifFramesToVideo,
    parseGifFrames,
    sampleVideoTimestamps,
    stripFileExtension,
} from "../utils/gifMaker";
import type { GifFrameInput } from "../utils/gifEncoder";
import {
    IMAGE_EFFECT_PRESETS,
    generateAnimatedEffectGif,
    type EffectIntensity,
    type EffectSpeed,
    type ImageEffectId,
} from "../utils/imageAnimationEffects";
import { downloadBlobAsFile } from "../utils/snsShare";
import { trackEvent } from "../utils/analytics";
import { attachImagePasteListener } from "../utils/pasteImage";

type GifToolTab = "create" | "video-to-gif" | "effect" | "split" | "gif-to-video";

interface SplitFrameItem {
    index: number;
    delayMs: number;
    previewUrl: string;
    blob: Blob;
}

export default function GifMaker() {
    const { title, description } = usePageI18n("/gif-maker", {
        defaultTitle: "GIFアニメ作成・コマ抜きツール",
        defaultDescription:
            "複数の画像や動画からアニメーションGIFを作成したり、GIFアニメから全フレームをPNG画像としてコマ抜き・分解保存できる無料ツールです。",
    });

    let containerRef: HTMLDivElement | undefined;
    let imageFilesInputRef: HTMLInputElement | undefined;
    let videoFileInputRef: HTMLInputElement | undefined;
    let effectImageInputRef: HTMLInputElement | undefined;
    let gifFileInputRef: HTMLInputElement | undefined;
    let gifToVideoInputRef: HTMLInputElement | undefined;
    let activeUrls: string[] = [];

    const registerUrl = (url: string): string => {
        activeUrls.push(url);
        return url;
    };

    const revokeAllUrls = () => {
        for (const u of activeUrls) {
            if (u.startsWith("blob:")) URL.revokeObjectURL(u);
        }
        activeUrls = [];
    };

    const [activeTab, setActiveTab] = createSignal<GifToolTab>("create");
    const [sourceImages, setSourceImages] = createSignal<File[]>([]);
    const [effectImage, setEffectImage] = createSignal<File | null>(null);
    const [effectId, setEffectId] = createSignal<ImageEffectId>("sparkle");
    const [effectIntensity, setEffectIntensity] = createSignal<EffectIntensity>("normal");
    const [effectSpeed, setEffectSpeed] = createSignal<EffectSpeed>("normal");
    const [maxSize, setMaxSize] = createSignal(480);
    const [delayMs, setDelayMs] = createSignal(180);
    const [loopInfinite, setLoopInfinite] = createSignal(true);
    const [generatedGifUrl, setGeneratedGifUrl] = createSignal("");
    const [generatedGifBlob, setGeneratedGifBlob] = createSignal<Blob | null>(null);
    const [generatedGifBaseName, setGeneratedGifBaseName] = createSignal("animation");
    const [videoFile, setVideoFile] = createSignal<File | null>(null);
    const [videoFps, setVideoFps] = createSignal(10);
    const [sourceVideoMaxFps, setSourceVideoMaxFps] = createSignal(60);
    const [videoStartSec, setVideoStartSec] = createSignal(0);
    const [videoDurationSec, setVideoDurationSec] = createSignal(5);
    const [gifToVideoFile, setGifToVideoFile] = createSignal<File | null>(null);
    const [videoLoopCount, setVideoLoopCount] = createSignal(2);
    const [videoMaxSize, setVideoMaxSize] = createSignal(720);
    const [generatedVideoUrl, setGeneratedVideoUrl] = createSignal("");
    const [generatedVideoBlob, setGeneratedVideoBlob] = createSignal<Blob | null>(null);
    const [generatedVideoExt, setGeneratedVideoExt] = createSignal<"mp4" | "webm">("mp4");
    const [generatedVideoBaseName, setGeneratedVideoBaseName] = createSignal("gif_video");
    const [splitFrames, setSplitFrames] = createSignal<SplitFrameItem[]>([]);
    const [isProcessing, setIsProcessing] = createSignal(false);
    const [statusMessage, setStatusMessage] = createSignal("");
    const [errorMessage, setErrorMessage] = createSignal("");

    onSettled(() => {
        if (containerRef) playPageEntrance(containerRef, ".ba-card");
        const detachPaste = attachImagePasteListener((files) => {
            if (activeTab() === "effect" && files[0]) {
                setEffectImage(files[0]);
            } else if (activeTab() === "create" && files.length > 0) {
                setSourceImages((prev) => [...prev, ...files]);
            }
        });
        return () => {
            detachPaste();
            revokeAllUrls();
        };
    });

    const loadImageElement = (file: File): Promise<HTMLImageElement> =>
        new Promise((resolve, reject) => {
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

    const handleCreateGif = async () => {
        const files = sourceImages();
        if (files.length === 0 || isProcessing()) return;
        setErrorMessage("");
        setIsProcessing(true);
        setStatusMessage("フレーム画像をGIFにエンコードしています...");

        try {
            const loaded = await Promise.all(files.map(loadImageElement));
            const first = loaded[0];
            const dims = calcFitDimensions(first.naturalWidth || 320, first.naturalHeight || 320, maxSize());

            const canvas = document.createElement("canvas");
            canvas.width = dims.width;
            canvas.height = dims.height;
            const ctx = canvas.getContext("2d");
            if (!ctx) throw new Error("Canvas 2D コンテキストが利用できません。");

            const frames: GifFrameInput[] = [];
            for (const img of loaded) {
                ctx.clearRect(0, 0, dims.width, dims.height);
                const scale = Math.min(
                    dims.width / Math.max(1, img.naturalWidth),
                    dims.height / Math.max(1, img.naturalHeight),
                );
                const dw = img.naturalWidth * scale;
                const dh = img.naturalHeight * scale;
                ctx.drawImage(img, (dims.width - dw) / 2, (dims.height - dh) / 2, dw, dh);
                const imgData = ctx.getImageData(0, 0, dims.width, dims.height);
                frames.push({ rgba: imgData.data, delayMs: delayMs() });
            }

            const blob = buildAnimatedGifFromFrames(
                frames,
                dims.width,
                dims.height,
                delayMs(),
                loopInfinite() ? 0 : 1,
            );
            const url = registerUrl(URL.createObjectURL(blob));
            setGeneratedGifBlob(blob);
            setGeneratedGifUrl(url);
            setStatusMessage(`${frames.length}フレームのGIFを作成しました（${(blob.size / 1024).toFixed(1)} KB）`);
        } catch (err) {
            setErrorMessage(err instanceof Error ? err.message : "GIFの作成に失敗しました。");
            setStatusMessage("");
        } finally {
            setIsProcessing(false);
        }
    };

    const handleCreateEffectGif = async () => {
        const file = effectImage();
        if (!file || isProcessing()) return;
        setErrorMessage("");
        setIsProcessing(true);
        setStatusMessage("静止画にエフェクトアニメーションを合成しています...");

        try {
            const img = await loadImageElement(file);
            const blob = generateAnimatedEffectGif(
                img,
                img.naturalWidth || 320,
                img.naturalHeight || 320,
                {
                    effect: effectId(),
                    maxSize: maxSize(),
                    intensity: effectIntensity(),
                    speed: effectSpeed(),
                    frameCount: 14,
                },
            );
            const url = registerUrl(URL.createObjectURL(blob));
            setGeneratedGifBlob(blob);
            setGeneratedGifUrl(url);
            setStatusMessage(
                `エフェクトGIFを作成しました（${(blob.size / 1024).toFixed(1)} KB）`,
            );
        } catch (err) {
            setErrorMessage(
                err instanceof Error ? err.message : "エフェクトGIF作成中にエラーが発生しました。",
            );
            setStatusMessage("");
        } finally {
            setIsProcessing(false);
        }
    };

    const handleSplitGifFile = async (file: File) => {
        if (isProcessing()) return;
        setErrorMessage("");
        setIsProcessing(true);
        setStatusMessage("GIFフレームを分解しています...");

        try {
            const bytes = new Uint8Array(await file.arrayBuffer());
            const parsed = parseGifFrames(bytes);
            const items: SplitFrameItem[] = [];

            for (const f of parsed) {
                const canvas = document.createElement("canvas");
                canvas.width = f.width;
                canvas.height = f.height;
                const ctx = canvas.getContext("2d");
                if (!ctx) continue;
                const imgData = ctx.createImageData(f.width, f.height);
                imgData.data.set(f.rgba);
                ctx.putImageData(imgData, 0, 0);

                const blob = await new Promise<Blob>((resolve, reject) => {
                    canvas.toBlob(
                        (b) => (b ? resolve(b) : reject(new Error("PNG変換に失敗しました"))),
                        "image/png",
                    );
                });
                items.push({
                    index: f.index,
                    delayMs: f.delayMs,
                    previewUrl: registerUrl(URL.createObjectURL(blob)),
                    blob,
                });
            }

            setSplitFrames(items);
            setStatusMessage(`${items.length}枚のフレームを抽出しました。`);
        } catch (err) {
            setErrorMessage(err instanceof Error ? err.message : "GIFの分解に失敗しました。");
            setStatusMessage("");
        } finally {
            setIsProcessing(false);
        }
    };

    const handleVideoToGif = async () => {
        const file = videoFile();
        if (!file || isProcessing()) return;
        setErrorMessage("");
        setIsProcessing(true);
        setStatusMessage("動画からフレームを抽出してGIFを作成しています...");

        const objUrl = URL.createObjectURL(file);
        try {
            const video = document.createElement("video");
            video.muted = true;
            video.playsInline = true;
            video.preload = "auto";
            video.src = objUrl;

            await new Promise<void>((resolve, reject) => {
                video.onloadedmetadata = () => resolve();
                video.onerror = () => reject(new Error("動画ファイルの読み込みに失敗しました。"));
            });

            const duration = video.duration;
            const maxFps = clampGifNumber(sourceVideoMaxFps(), 1, 60, 60);
            const fps = clampGifNumber(videoFps(), 1, maxFps, 10);
            const times = sampleVideoTimestamps(
                duration,
                videoStartSec(),
                videoDurationSec(),
                fps,
                300,
            );
            if (times.length === 0) {
                throw new Error("動画の長さが有効ではありません。");
            }

            const dims = calcFitDimensions(video.videoWidth || 480, video.videoHeight || 270, maxSize());
            const canvas = document.createElement("canvas");
            canvas.width = dims.width;
            canvas.height = dims.height;
            const ctx = canvas.getContext("2d");
            if (!ctx) throw new Error("Canvas 2D コンテキストが利用できません。");

            const frameDelayMs = Math.round(1000 / fps);
            const frames: GifFrameInput[] = [];
            for (const t of times) {
                await new Promise<void>((resolve) => {
                    const timer = window.setTimeout(resolve, 1500);
                    video.onseeked = () => {
                        window.clearTimeout(timer);
                        resolve();
                    };
                    video.currentTime = t;
                });
                ctx.clearRect(0, 0, dims.width, dims.height);
                ctx.drawImage(video, 0, 0, dims.width, dims.height);
                const imgData = ctx.getImageData(0, 0, dims.width, dims.height);
                frames.push({ rgba: imgData.data, delayMs: frameDelayMs });
            }

            const blob = buildAnimatedGifFromFrames(
                frames,
                dims.width,
                dims.height,
                frameDelayMs,
                loopInfinite() ? 0 : 1,
            );
            setGeneratedGifBlob(blob);
            setGeneratedGifBaseName(stripFileExtension(file.name, "animation"));
            setGeneratedGifUrl(registerUrl(URL.createObjectURL(blob)));
            setStatusMessage(
                `動画からGIFを作成しました（${frames.length}フレーム / ${(blob.size / 1024).toFixed(1)} KB）`,
            );
        } catch (err) {
            setErrorMessage(err instanceof Error ? err.message : "動画のGIF変換に失敗しました。");
            setStatusMessage("");
        } finally {
            URL.revokeObjectURL(objUrl);
            setIsProcessing(false);
        }
    };

    const handleGifToVideo = async () => {
        const file = gifToVideoFile();
        if (!file || isProcessing()) return;
        setErrorMessage("");
        setIsProcessing(true);
        setStatusMessage("GIFを解析して動画（MP4/WebM）にエンコードしています...");

        try {
            const bytes = new Uint8Array(await file.arrayBuffer());
            const parsed = parseGifFrames(bytes);
            const result = await encodeGifFramesToVideo(parsed, {
                maxSize: videoMaxSize(),
                loopCount: videoLoopCount(),
            });
            setGeneratedVideoBlob(result.blob);
            setGeneratedVideoExt(result.extension);
            setGeneratedVideoBaseName(stripFileExtension(file.name, "gif_video"));
            setGeneratedVideoUrl(registerUrl(URL.createObjectURL(result.blob)));
            setStatusMessage(
                `GIFを${result.extension.toUpperCase()}動画に変換しました（${result.width}×${result.height} / ${(result.blob.size / 1024).toFixed(1)} KB）`,
            );
        } catch (err) {
            setErrorMessage(err instanceof Error ? err.message : "GIFの動画変換に失敗しました。");
            setStatusMessage("");
        } finally {
            setIsProcessing(false);
        }
    };

    return (
        <SimpleToolLayout
            mobileOrder="controls-first"
            containerRef={(el) => {
                containerRef = el;
            }}
            toolPath="/gif-maker"
            nextActions={[
                { label: "動画容量圧縮 (MB指定)", href: "/video-compressor/" },
                { label: "動画から音声抽出", href: "/video-to-audio/" },
                { label: "透過画像・背景追加", href: "/transparent-bg/" },
            ]}
            title={title()}
            description={description()}
            preview={
                <section class="ba-card" aria-label="プレビューと保存">
                    <div class="ba-card-body" style={{ display: "flex", "flex-direction": "column", gap: "0.9rem" }}>
                        <h2 class="ba-text-base ba-font-semibold">
                            {activeTab() === "split"
                                ? "抽出されたフレーム"
                                : activeTab() === "gif-to-video"
                                  ? "変換された動画"
                                  : "作成されたGIF"}
                        </h2>

                        <Show when={errorMessage()}>
                            <div role="alert" class="ba-alert ba-alert--error">{errorMessage()}</div>
                        </Show>
                        <Show when={statusMessage()}>
                            <div role="status" class="ba-alert ba-alert--info">{statusMessage()}</div>
                        </Show>

                        <Show when={activeTab() === "gif-to-video"}>
                            <Show
                                when={generatedVideoUrl()}
                                fallback={
                                    <div
                                        style={{
                                            padding: "2.5rem 1rem",
                                            "text-align": "center",
                                            "background-color": "var(--ba-surface-2)",
                                            "border-radius": "var(--ba-radius)",
                                            border: "1px solid var(--ba-border)",
                                            display: "flex",
                                            "flex-direction": "column",
                                            "align-items": "center",
                                            gap: "0.75rem",
                                        }}
                                    >
                                        <ToolIcon name="film" />
                                        <p class="ba-text-sm" style={{ color: "var(--ba-text-muted)" }}>
                                            GIFファイルを選択して「GIFを動画に変換」を押すとここにプレビューが表示されます
                                        </p>
                                    </div>
                                }
                            >
                                <div style={{ "text-align": "center" }}>
                                    <video
                                        src={generatedVideoUrl()}
                                        controls
                                        loop
                                        autoplay
                                        muted
                                        playsinline
                                        style={{
                                            "max-width": "100%",
                                            "max-height": "360px",
                                            margin: "0 auto",
                                            "border-radius": "var(--ba-radius-sm)",
                                            border: "1px solid var(--ba-border)",
                                        }}
                                    />
                                </div>
                                <button
                                    type="button"
                                    class="ba-btn ba-btn--primary ba-btn--lg ba-w-full"
                                    onClick={() => {
                                        const b = generatedVideoBlob();
                                        if (b) {
                                            const ext = generatedVideoExt();
                                            downloadBlobAsFile(b, `${generatedVideoBaseName()}.${ext}`);
                                            trackEvent("tool_download", { tool: "/gif-maker", format: ext });
                                        }
                                    }}
                                >
                                    <ToolIcon name="download" class="w-4 h-4" />
                                    動画をダウンロード ({generatedVideoExt().toUpperCase()})
                                </button>
                            </Show>
                        </Show>

                        <Show when={activeTab() !== "split" && activeTab() !== "gif-to-video"}>
                            <Show
                                when={generatedGifUrl()}
                                fallback={
                                    <div
                                        style={{
                                            padding: "2.5rem 1rem",
                                            "text-align": "center",
                                            "background-color": "var(--ba-surface-2)",
                                            "border-radius": "var(--ba-radius)",
                                            border: "1px solid var(--ba-border)",
                                            display: "flex",
                                            "flex-direction": "column",
                                            "align-items": "center",
                                            gap: "0.75rem",
                                        }}
                                    >
                                        <ToolIcon name="film" />
                                        <p class="ba-text-sm" style={{ color: "var(--ba-text-muted)" }}>
                                            複数枚の画像を選択して「GIFを作成」を押すとここにプレビューが表示されます
                                        </p>
                                    </div>
                                }
                            >
                                <div style={{ "text-align": "center" }}>
                                    <img
                                        src={generatedGifUrl()}
                                        alt="生成されたアニメーションGIFプレビュー"
                                        style={{
                                            "max-width": "100%",
                                            "max-height": "360px",
                                            margin: "0 auto",
                                            "border-radius": "var(--ba-radius-sm)",
                                            border: "1px solid var(--ba-border)",
                                        }}
                                    />
                                </div>
                                <button
                                    type="button"
                                    class="ba-btn ba-btn--primary ba-btn--lg ba-w-full"
                                    onClick={() => {
                                        const b = generatedGifBlob();
                                        if (b) {
                                            downloadBlobAsFile(b, `${generatedGifBaseName()}.gif`);
                                            trackEvent("tool_download", { tool: "/gif-maker", format: "gif" });
                                        }
                                    }}
                                >
                                    <ToolIcon name="download" class="w-4 h-4" />
                                    GIFアニメをダウンロード
                                </button>
                            </Show>
                        </Show>

                        <Show when={activeTab() === "split"}>
                            <Show
                                when={splitFrames().length > 0}
                                fallback={
                                    <div
                                        style={{
                                            padding: "2.5rem 1rem",
                                            "text-align": "center",
                                            "background-color": "var(--ba-surface-2)",
                                            "border-radius": "var(--ba-radius)",
                                            border: "1px solid var(--ba-border)",
                                        }}
                                    >
                                        <p class="ba-text-sm" style={{ color: "var(--ba-text-muted)" }}>
                                            GIFファイルを選択すると全フレームがここに一覧表示されます
                                        </p>
                                    </div>
                                }
                            >
                                <div class="ba-grid-cols-2 sm:grid-cols-3 ba-gap-2">
                                    <For each={splitFrames()}>
                                        {(frame) => (
                                            <div
                                                style={{
                                                    padding: "0.5rem",
                                                    "border-radius": "var(--ba-radius-sm)",
                                                    "background-color": "var(--ba-surface-2)",
                                                    border: "1px solid var(--ba-border)",
                                                    display: "flex",
                                                    "flex-direction": "column",
                                                    gap: "0.4rem",
                                                }}
                                            >
                                                <img
                                                    src={frame.previewUrl}
                                                    alt={`フレーム ${frame.index + 1}`}
                                                    style={{ width: "100%", height: "96px", "object-fit": "contain" }}
                                                />
                                                <button
                                                    type="button"
                                                    class="ba-btn ba-btn--xs ba-btn--outline ba-w-full"
                                                    onClick={() =>
                                                        downloadBlobAsFile(
                                                            frame.blob,
                                                            `frame-${String(frame.index + 1).padStart(3, "0")}.png`,
                                                        )
                                                    }
                                                >
                                                    #{frame.index + 1} PNG保存
                                                </button>
                                            </div>
                                        )}
                                    </For>
                                </div>
                            </Show>
                        </Show>
                    </div>
                </section>
            }
            controls={
                <section class="ba-card" aria-label="GIF設定">
                    <div class="ba-card-body" style={{ display: "flex", "flex-direction": "column", gap: "1.1rem" }}>
                        <div class="ba-tabs ba-w-full ba-flex-wrap" role="group" aria-label="GIF機能モード">
                            <button
                                type="button"
                                class={`ba-tab flex-1 ${activeTab() === "create" ? "is-active" : ""}`}
                                onClick={() => setActiveTab("create")}
                            >
                                画像からGIF作成
                            </button>
                            <button
                                type="button"
                                class={`ba-tab flex-1 ${activeTab() === "video-to-gif" ? "is-active" : ""}`}
                                onClick={() => setActiveTab("video-to-gif")}
                            >
                                動画からGIF作成
                            </button>
                            <button
                                type="button"
                                class={`ba-tab flex-1 ${activeTab() === "effect" ? "is-active" : ""}`}
                                onClick={() => setActiveTab("effect")}
                            >
                                静止画エフェクト
                            </button>
                            <button
                                type="button"
                                class={`ba-tab flex-1 ${activeTab() === "split" ? "is-active" : ""}`}
                                onClick={() => setActiveTab("split")}
                            >
                                GIFコマ抜き分解
                            </button>
                            <button
                                type="button"
                                class={`ba-tab flex-1 ${activeTab() === "gif-to-video" ? "is-active" : ""}`}
                                onClick={() => setActiveTab("gif-to-video")}
                            >
                                GIFから動画変換
                            </button>
                        </div>

                        <Show when={activeTab() === "create"}>
                            <input
                                ref={imageFilesInputRef}
                                type="file"
                                accept="image/*"
                                multiple
                                aria-label="GIFにする複数画像を選択"
                                style={{ display: "none" }}
                                onChange={(e) => {
                                    const list = Array.from(e.currentTarget.files ?? []);
                                    if (list.length > 0) setSourceImages(list);
                                    e.currentTarget.value = "";
                                }}
                            />
                            <button
                                type="button"
                                class="ba-btn ba-btn--outline ba-w-full"
                                onClick={() => imageFilesInputRef?.click()}
                            >
                                {sourceImages().length > 0
                                    ? `${sourceImages().length}枚の画像を選択中（変更）`
                                    : "連番・複数画像を選択（PNG / JPG / WebP）"}
                            </button>

                            <div class="ba-stack-2">
                                <div class="ba-text-xs ba-font-bold">最大サイズ</div>
                                <div class="ba-flex ba-flex-wrap ba-gap-1.5" role="group" aria-label="最大サイズ">
                                    {[240, 360, 480, 640].map((sz) => (
                                        <button
                                            type="button"
                                            class={`ba-btn ba-btn--sm ${maxSize() === sz ? "ba-btn--primary" : "ba-btn--outline"}`}
                                            onClick={() => setMaxSize(sz)}
                                        >
                                            {sz}px
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <label class="ba-flex ba-flex-col ba-gap-1 ba-text-xs">
                                <span class="ba-font-bold">フレーム間隔 ({delayMs()} ms)</span>
                                <input
                                    type="range"
                                    aria-label="フレーム間隔ミリ秒"
                                    class="ba-range"
                                    min="50"
                                    max="1000"
                                    step="10"
                                    value={delayMs()}
                                    onInput={(e) =>
                                        setDelayMs(clampGifNumber(Number(e.currentTarget.value), 50, 1000, 180))
                                    }
                                />
                            </label>

                            <div class="ba-flex ba-gap-2">
                                <button
                                    type="button"
                                    class={`ba-btn ba-btn--sm ${loopInfinite() ? "ba-btn--primary" : "ba-btn--outline"}`}
                                    onClick={() => setLoopInfinite((v) => !v)}
                                >
                                    無限ループ: {loopInfinite() ? "ON" : "1回"}
                                </button>
                            </div>

                            <button
                                type="button"
                                class="ba-btn ba-btn--primary ba-btn--lg ba-w-full"
                                disabled={sourceImages().length === 0 || isProcessing()}
                                onClick={() => void handleCreateGif()}
                            >
                                {isProcessing() ? "GIF作成中..." : "GIFアニメを作成"}
                            </button>
                        </Show>

                        <Show when={activeTab() === "effect"}>
                            <input
                                ref={effectImageInputRef}
                                type="file"
                                accept="image/*"
                                aria-label="エフェクトを付ける静止画を選択"
                                style={{ display: "none" }}
                                onChange={(e) => {
                                    const f = e.currentTarget.files?.[0];
                                    if (f) setEffectImage(f);
                                    e.currentTarget.value = "";
                                }}
                            />
                            <button
                                type="button"
                                class="ba-btn ba-btn--outline ba-w-full"
                                onClick={() => effectImageInputRef?.click()}
                            >
                                {effectImage()
                                    ? `${effectImage()!.name} を選択中（変更）`
                                    : "静止画を1枚選択（PNG / JPG / WebP）"}
                            </button>

                            <div class="ba-stack-2">
                                <div class="ba-text-xs ba-font-bold">アニメーションエフェクト</div>
                                <div class="ba-flex ba-flex-wrap ba-gap-1.5" role="group" aria-label="アニメーションエフェクト">
                                    <For each={IMAGE_EFFECT_PRESETS}>
                                        {(eff) => (
                                            <button
                                                type="button"
                                                class={`ba-btn ba-btn--sm ${effectId() === eff.id ? "ba-btn--primary" : "ba-btn--outline"}`}
                                                onClick={() => setEffectId(eff.id)}
                                            >
                                                {eff.label}
                                            </button>
                                        )}
                                    </For>
                                </div>
                            </div>

                            <div class="ba-stack-2">
                                <div class="ba-text-xs ba-font-bold">演出の強さ・量</div>
                                <div class="ba-flex ba-gap-1.5" role="group" aria-label="演出の強さ">
                                    {([
                                        { id: "subtle", label: "控えめ" },
                                        { id: "normal", label: "標準" },
                                        { id: "rich", label: "華やか" },
                                    ] as const).map((lv) => (
                                        <button
                                            type="button"
                                            class={`ba-btn ba-btn--xs ${effectIntensity() === lv.id ? "ba-btn--primary" : "ba-btn--outline"}`}
                                            onClick={() => setEffectIntensity(lv.id)}
                                        >
                                            {lv.label}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div class="ba-stack-2">
                                <div class="ba-text-xs ba-font-bold">アニメーション速度</div>
                                <div class="ba-flex ba-gap-1.5" role="group" aria-label="アニメーション速度">
                                    {([
                                        { id: "slow", label: "ゆっくり" },
                                        { id: "normal", label: "標準速度" },
                                        { id: "fast", label: "速め" },
                                    ] as const).map((sp) => (
                                        <button
                                            type="button"
                                            class={`ba-btn ba-btn--xs ${effectSpeed() === sp.id ? "ba-btn--primary" : "ba-btn--outline"}`}
                                            onClick={() => setEffectSpeed(sp.id)}
                                        >
                                            {sp.label}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <button
                                type="button"
                                class="ba-btn ba-btn--primary ba-btn--lg ba-w-full"
                                disabled={!effectImage() || isProcessing()}
                                onClick={() => void handleCreateEffectGif()}
                            >
                                {isProcessing() ? "GIF作成中..." : "エフェクトGIFを作成"}
                            </button>
                        </Show>

                        <Show when={activeTab() === "split"}>
                            <input
                                ref={gifFileInputRef}
                                type="file"
                                accept="image/gif"
                                aria-label="分解するGIFファイルを選択"
                                style={{ display: "none" }}
                                onChange={(e) => {
                                    const f = e.currentTarget.files?.[0];
                                    if (f) void handleSplitGifFile(f);
                                    e.currentTarget.value = "";
                                }}
                            />
                            <button
                                type="button"
                                class="ba-btn ba-btn--primary ba-btn--lg ba-w-full"
                                disabled={isProcessing()}
                                onClick={() => gifFileInputRef?.click()}
                            >
                                {isProcessing() ? "分解中..." : "GIFファイルを選択してコマ抜き"}
                            </button>
                        </Show>

                        <Show when={activeTab() === "video-to-gif"}>
                            <input
                                ref={videoFileInputRef}
                                type="file"
                                accept="video/*"
                                aria-label="GIFにする動画ファイルを選択"
                                style={{ display: "none" }}
                                onChange={(e) => {
                                    const f = e.currentTarget.files?.[0] ?? null;
                                    if (f) {
                                        setVideoFile(f);
                                        setSourceVideoMaxFps(60);
                                        const probeUrl = URL.createObjectURL(f);
                                        const probe = document.createElement("video");
                                        probe.muted = true;
                                        probe.preload = "metadata";
                                        probe.src = probeUrl;
                                        probe.onloadedmetadata = () => {
                                            try {
                                                const stream = (
                                                    probe as HTMLVideoElement & {
                                                        captureStream?: () => MediaStream;
                                                    }
                                                ).captureStream?.();
                                                const track = stream?.getVideoTracks()?.[0];
                                                const fr = track?.getSettings?.().frameRate;
                                                if (typeof fr === "number" && Number.isFinite(fr) && fr >= 1) {
                                                    const rounded = Math.min(60, Math.max(1, Math.round(fr)));
                                                    setSourceVideoMaxFps(rounded);
                                                    setVideoFps((cur) => Math.min(cur, rounded));
                                                }
                                                stream?.getTracks().forEach((t) => t.stop());
                                            } catch {
                                                // fallback to 60fps max
                                            } finally {
                                                URL.revokeObjectURL(probeUrl);
                                            }
                                        };
                                        probe.onerror = () => URL.revokeObjectURL(probeUrl);
                                    }
                                    e.currentTarget.value = "";
                                }}
                            />
                            <button
                                type="button"
                                class="ba-btn ba-btn--outline ba-w-full"
                                onClick={() => videoFileInputRef?.click()}
                            >
                                {videoFile() ? `選択中: ${videoFile()!.name}（変更）` : "動画ファイルを選択（MP4 / WebM / MOV）"}
                            </button>

                            <div class="ba-stack-2">
                                <span class="ba-text-xs ba-font-semibold">
                                    フレームレート (FPS / 最大 {sourceVideoMaxFps()}fps)
                                </span>
                                <div class="ba-flex ba-flex-wrap ba-gap-2">
                                    {[5, 10, 15, 24, 30]
                                        .filter((f) => f <= sourceVideoMaxFps())
                                        .map((fps) => (
                                            <button
                                                type="button"
                                                class={`ba-btn ba-btn--xs ${videoFps() === fps ? "ba-btn--primary" : "ba-btn--outline"}`}
                                                onClick={() => setVideoFps(fps)}
                                            >
                                                {fps} fps
                                            </button>
                                        ))}
                                    <button
                                        type="button"
                                        class={`ba-btn ba-btn--xs ${videoFps() === sourceVideoMaxFps() ? "ba-btn--primary" : "ba-btn--outline"}`}
                                        onClick={() => setVideoFps(sourceVideoMaxFps())}
                                    >
                                        元と同じ ({sourceVideoMaxFps()} fps)
                                    </button>
                                </div>
                                <div class="ba-flex ba-items-center ba-gap-2">
                                    <label for="v2g-fps" class="ba-text-xs ba-shrink-0">
                                        FPS指定:
                                    </label>
                                    <input
                                        id="v2g-fps"
                                        type="number"
                                        min="1"
                                        max={sourceVideoMaxFps()}
                                        step="1"
                                        class="ba-input ba-input--sm"
                                        style={{ width: "5.5rem" }}
                                        value={videoFps()}
                                        onInput={(e) => {
                                            const v = Number(e.currentTarget.value);
                                            if (Number.isFinite(v)) {
                                                setVideoFps(clampGifNumber(Math.round(v), 1, sourceVideoMaxFps(), 10));
                                            }
                                        }}
                                    />
                                </div>
                            </div>

                            <div class="ba-stack-2">
                                <span class="ba-text-xs ba-font-semibold">最大サイズ</span>
                                <div class="ba-flex ba-flex-wrap ba-gap-2">
                                    {[320, 480, 640].map((px) => (
                                        <button
                                            type="button"
                                            class={`ba-btn ba-btn--xs ${maxSize() === px ? "ba-btn--primary" : "ba-btn--outline"}`}
                                            onClick={() => setMaxSize(px)}
                                        >
                                            {px}px
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div class="ba-grid-2 ba-gap-3">
                                <div class="ba-field">
                                    <label class="ba-label" for="v2g-start">
                                        <span>開始位置 (秒)</span>
                                    </label>
                                    <input
                                        id="v2g-start"
                                        type="number"
                                        min="0"
                                        step="0.5"
                                        class="ba-input ba-input--sm"
                                        value={videoStartSec()}
                                        onInput={(e) => {
                                            const v = Number(e.currentTarget.value);
                                            if (Number.isFinite(v) && v >= 0) setVideoStartSec(v);
                                        }}
                                    />
                                </div>
                                <div class="ba-field">
                                    <label class="ba-label" for="v2g-duration">
                                        <span>切り出し秒数 (最大15秒)</span>
                                    </label>
                                    <input
                                        id="v2g-duration"
                                        type="number"
                                        min="0.5"
                                        max="15"
                                        step="0.5"
                                        class="ba-input ba-input--sm"
                                        value={videoDurationSec()}
                                        onInput={(e) => {
                                            const v = Number(e.currentTarget.value);
                                            if (Number.isFinite(v)) {
                                                setVideoDurationSec(clampGifNumber(v, 0.5, 15, 5));
                                            }
                                        }}
                                    />
                                </div>
                            </div>

                            <button
                                type="button"
                                class="ba-btn ba-btn--primary ba-btn--lg ba-w-full"
                                disabled={!videoFile() || isProcessing()}
                                onClick={() => void handleVideoToGif()}
                            >
                                {isProcessing() ? "GIF変換中..." : "動画をGIFに変換"}
                            </button>
                        </Show>

                        <Show when={activeTab() === "gif-to-video"}>
                            <input
                                ref={gifToVideoInputRef}
                                type="file"
                                accept="image/gif"
                                aria-label="動画に変換するGIFファイルを選択"
                                style={{ display: "none" }}
                                onChange={(e) => {
                                    const f = e.currentTarget.files?.[0] ?? null;
                                    if (f) setGifToVideoFile(f);
                                    e.currentTarget.value = "";
                                }}
                            />
                            <button
                                type="button"
                                class="ba-btn ba-btn--outline ba-w-full"
                                onClick={() => gifToVideoInputRef?.click()}
                            >
                                {gifToVideoFile() ? `選択中: ${gifToVideoFile()!.name}（変更）` : "GIFファイルを選択"}
                            </button>

                            <div class="ba-stack-2">
                                <span class="ba-text-xs ba-font-semibold">ループ回数（SNS投稿用に尺を延長）</span>
                                <div class="ba-flex ba-flex-wrap ba-gap-2">
                                    {[1, 2, 3, 5].map((cnt) => (
                                        <button
                                            type="button"
                                            class={`ba-btn ba-btn--xs ${videoLoopCount() === cnt ? "ba-btn--primary" : "ba-btn--outline"}`}
                                            onClick={() => setVideoLoopCount(cnt)}
                                        >
                                            {cnt}回
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div class="ba-stack-2">
                                <span class="ba-text-xs ba-font-semibold">出力最大解像度</span>
                                <div class="ba-flex ba-flex-wrap ba-gap-2">
                                    {[480, 720, 1080].map((px) => (
                                        <button
                                            type="button"
                                            class={`ba-btn ba-btn--xs ${videoMaxSize() === px ? "ba-btn--primary" : "ba-btn--outline"}`}
                                            onClick={() => setVideoMaxSize(px)}
                                        >
                                            {px}px
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <button
                                type="button"
                                class="ba-btn ba-btn--primary ba-btn--lg ba-w-full"
                                disabled={!gifToVideoFile() || isProcessing()}
                                onClick={() => void handleGifToVideo()}
                            >
                                {isProcessing() ? "動画変換中..." : "GIFを動画に変換"}
                            </button>
                        </Show>
                    </div>
                </section>
            }
        />
    );
}
