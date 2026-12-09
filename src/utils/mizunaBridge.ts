import { createSignal } from "solid-js";

export const ALLOWED_MIZUNA_ORIGINS = new Set<string>([
    "https://mizuna.blossomsarchive.com",
    "https://mizuna-canary.blossomsarchive.com",
]);

export interface MizunaToolPreset {
    id: string;
    label: string;
    path: string;
    icon: string;
    role?: "editor" | "wrapper";
    mediaTypes?: ("image" | "video")[];
}

/**
 * Mizuna 側のメディア編集モーダルに公開するツール一覧（新ツール追加時はここに追加するだけで Mizuna 側に自動反映される）
 */
export const MIZUNA_TOOL_PRESETS: readonly MizunaToolPreset[] = [
    { id: "image-editor", label: "画像編集", path: "/image-editor", icon: "tune", mediaTypes: ["image"] },
    { id: "exif-frame", label: "EXIFフレーム", path: "/exif-frame", icon: "photo_frame", role: "wrapper", mediaTypes: ["image"] },
    { id: "photo-composite", label: "立ち絵合成", path: "/photo-composite", icon: "layers", mediaTypes: ["image"] },
    { id: "mosaic-art", label: "モザイクアート", path: "/mosaic-art", icon: "grid_on", mediaTypes: ["image"] },
    { id: "video-editor", label: "動画編集", path: "/video-editor", icon: "movie", mediaTypes: ["video"] },
];

export interface MizunaEditorPresets {
    watermark?: {
        enabled?: boolean;
        text?: string;
        pattern?: "diagonal" | "grid" | "center-huge";
        opacity?: number;
    };
    signature?: {
        enabled?: boolean;
        text?: string;
        position?: "top-left" | "top-right" | "bottom-left" | "bottom-right" | "center";
        opacity?: number;
    };
}

export interface MizunaIncomingImage {
    file: File;
    exifSourceFile?: File;
    name: string;
    mimeType: string;
    receivedAt: number;
    presets?: MizunaEditorPresets;
}

export interface MizunaIncomingVideo {
    file: File;
    name: string;
    mimeType: string;
    receivedAt: number;
    presets?: MizunaEditorPresets;
}

export interface MizunaExporter {
    label?: string;
    mediaType?: "image" | "video";
    exportImage: (options?: {
        forHandoff?: boolean;
    }) => Promise<{ blob: Blob; fileName: string } | null> | { blob: Blob; fileName: string } | null;
}

const [isMizunaMode, setIsMizunaMode] = createSignal(false);
const [mizunaOrigin, setMizunaOrigin] = createSignal<string | null>(null);
const [incomingImage, setIncomingImage] = createSignal<MizunaIncomingImage | null>(null);
const [incomingVideo, setIncomingVideo] = createSignal<MizunaIncomingVideo | null>(null);
const [activeExporter, setActiveExporter] = createSignal<MizunaExporter | null>(null);

let initialized = false;
let readySent = false;
let mizunaModeActive = false;
let currentExporter: MizunaExporter | null = null;
let messageHandler: ((event: MessageEvent) => void) | null = null;
let navigateHandler: ((path: string) => void) | null = null;
let pendingNavigatePath: string | null = null;
let prefetchedToolChunks = false;
const toolStateCache = new Map<string, { receivedAt: number; state: unknown }>();

function prefetchMizunaToolChunks(): void {
    if (prefetchedToolChunks || typeof window === "undefined") return;
    if (import.meta.env?.MODE === "test") return;
    prefetchedToolChunks = true;
    const loadAll = () => {
        void import("../pages/ImageEditor");
        void import("../pages/ExifFrameGenerator");
        void import("../pages/PhotoComposite");
        void import("../pages/MosaicArt");
        void import("../pages/VideoEditor");
    };
    if (typeof window.requestIdleCallback === "function") {
        window.requestIdleCallback(loadAll, { timeout: 800 });
    } else {
        window.setTimeout(loadAll, 50);
    }
}

export function isAllowedMizunaOrigin(origin: string): boolean {
    return ALLOWED_MIZUNA_ORIGINS.has(origin);
}

export function getMizunaHostWindow(): Window | null {
    if (typeof window === "undefined") return null;
    if (window.parent && window.parent !== window) {
        return window.parent;
    }
    if (window.opener && !window.opener.closed) {
        return window.opener as Window;
    }
    return null;
}

export function detectMizunaQueryParam(search?: string): boolean {
    if (typeof window === "undefined" && search === undefined) return false;
    const raw = search ?? window.location.search;
    return new URLSearchParams(raw).get("from") === "mizuna";
}

function normalizeToFile(
    blob: Blob,
    name?: unknown,
    mimeType?: unknown,
    defaultName = "mizuna-image.png",
    defaultMime = "image/png",
): File {
    const resolvedName =
        typeof name === "string" && name.trim() ? name.trim() : defaultName;
    const resolvedType =
        typeof mimeType === "string" && mimeType.trim()
            ? mimeType.trim()
            : blob.type || defaultMime;

    if (blob instanceof File && blob.name === resolvedName) {
        return blob;
    }
    return new File([blob], resolvedName, { type: resolvedType });
}

function isBlobLike(val: unknown): val is Blob {
    if (typeof Blob !== "undefined" && val instanceof Blob) return true;
    return (
        typeof val === "object" &&
        val !== null &&
        typeof (val as Blob).size === "number" &&
        typeof (val as Blob).slice === "function" &&
        typeof (val as Blob).type === "string"
    );
}

export function initMizunaBridge(explicitSearch?: string): () => void {
    if (typeof window === "undefined") return () => {};

    if (detectMizunaQueryParam(explicitSearch)) {
        mizunaModeActive = true;
        setIsMizunaMode(true);
    }

    if (!mizunaModeActive) {
        return () => {};
    }

    if (!initialized) {
        messageHandler = (event: MessageEvent) => {
            if (!isAllowedMizunaOrigin(event.origin)) return;
            const data = event.data as Record<string, unknown> | null | undefined;
            if (!data) return;

            if (data.type === "mizuna:navigate") {
                if (typeof data.path === "string" && data.path.startsWith("/")) {
                    setMizunaOrigin(event.origin);
                    if (navigateHandler) {
                        navigateHandler(data.path);
                    } else {
                        pendingNavigatePath = data.path;
                    }
                }
                return;
            }

            if (
                data.type === "mizuna:request-result" ||
                data.type === "mizuna:request-handoff"
            ) {
                const isHandoff = data.type === "mizuna:request-handoff";
                const exporter = currentExporter ?? activeExporter();
                const isVideoExporter = exporter?.mediaType === "video";
                const resultType = isHandoff
                    ? "mizuna:handoff-result"
                    : isVideoExporter
                      ? "mizuna:video-result"
                      : "mizuna:image-result";
                const errorType = isHandoff ? "mizuna:handoff-error" : "mizuna:export-error";
                setMizunaOrigin(event.origin);
                const hostWindow = getMizunaHostWindow();
                if (!exporter) {
                    hostWindow?.postMessage(
                        {
                            type: errorType,
                            message: "現在表示中のツールはメディア書き出しに対応していません。",
                        },
                        event.origin,
                    );
                    return;
                }
                void Promise.resolve(exporter.exportImage({ forHandoff: isHandoff }))
                    .then((result) => {
                        if (!result) {
                            hostWindow?.postMessage(
                                {
                                    type: errorType,
                                    message: "反映できるメディアがありません。編集・生成を実行してからお試しください。",
                                },
                                event.origin,
                            );
                            return;
                        }
                        if (!hostWindow || !isAllowedMizunaOrigin(event.origin)) return;
                        hostWindow.postMessage(
                            {
                                type: resultType,
                                file: result.blob,
                                name: result.fileName,
                                mimeType: result.blob.type || (isVideoExporter ? "video/webm" : "image/png"),
                            },
                            event.origin,
                        );
                    })
                    .catch((err) => {
                        hostWindow?.postMessage(
                            {
                                type: errorType,
                                message:
                                    err instanceof Error
                                        ? err.message
                                        : "メディアの書き出しに失敗しました。",
                            },
                            event.origin,
                        );
                    });
                return;
            }

            if (data.type === "mizuna:edit-video") {
                if (!isBlobLike(data.file)) return;
                setMizunaOrigin(event.origin);
                const file = normalizeToFile(data.file, data.name, data.mimeType, "mizuna-video.mp4", "video/mp4");
                const presets =
                    data.presets && typeof data.presets === "object"
                        ? (data.presets as MizunaEditorPresets)
                        : undefined;
                setIncomingVideo({
                    file,
                    name: file.name,
                    mimeType: file.type || "video/mp4",
                    receivedAt: Date.now(),
                    presets,
                });
                return;
            }

            if (data.type !== "mizuna:edit-image") return;
            if (!isBlobLike(data.file)) return;

            setMizunaOrigin(event.origin);
            const rawMime =
                typeof data.mimeType === "string" && data.mimeType.trim()
                    ? data.mimeType.trim()
                    : data.file.type || "";
            if (rawMime.startsWith("video/")) {
                const videoFile = normalizeToFile(data.file, data.name, rawMime, "mizuna-video.mp4", "video/mp4");
                const presets =
                    data.presets && typeof data.presets === "object"
                        ? (data.presets as MizunaEditorPresets)
                        : undefined;
                setIncomingVideo({
                    file: videoFile,
                    name: videoFile.name,
                    mimeType: videoFile.type || "video/mp4",
                    receivedAt: Date.now(),
                    presets,
                });
                return;
            }

            const file = normalizeToFile(data.file, data.name, data.mimeType);
            const exifSourceFile = isBlobLike(data.exifSourceFile)
                ? normalizeToFile(data.exifSourceFile, data.name, data.exifSourceFile.type || data.mimeType)
                : undefined;
            const presets =
                data.presets && typeof data.presets === "object"
                    ? (data.presets as MizunaEditorPresets)
                    : undefined;
            setIncomingImage({
                file,
                ...(exifSourceFile ? { exifSourceFile } : {}),
                name: file.name,
                mimeType: file.type || "image/png",
                receivedAt: Date.now(),
                presets,
            });
        };
        window.addEventListener("message", messageHandler);
        initialized = true;
    }

    if (!readySent) {
        const hostWindow = getMizunaHostWindow();
        if (hostWindow) {
            hostWindow.postMessage({ type: "mizuna:tools-ready", tools: MIZUNA_TOOL_PRESETS }, "*");
            readySent = true;
        }
    }

    prefetchMizunaToolChunks();

    return () => {
        // ルート遷移でLayoutが再評価されてもリスナーを維持するため、テスト時の明示リセット用のみ別関数で提供
    };
}

export function resetMizunaBridgeForTest(): void {
    if (typeof window !== "undefined" && messageHandler) {
        window.removeEventListener("message", messageHandler);
    }
    messageHandler = null;
    initialized = false;
    readySent = false;
    mizunaModeActive = false;
    setIsMizunaMode(false);
    setMizunaOrigin(null);
    setIncomingImage(null);
    setIncomingVideo(null);
    currentExporter = null;
    setActiveExporter(null);
    navigateHandler = null;
    pendingNavigatePath = null;
    toolStateCache.clear();
}

export function registerMizunaNavigateHandler(handler: (path: string) => void): () => void {
    navigateHandler = handler;
    if (pendingNavigatePath) {
        const pending = pendingNavigatePath;
        pendingNavigatePath = null;
        handler(pending);
    }
    return () => {
        if (navigateHandler === handler) {
            navigateHandler = null;
        }
    };
}

export function saveMizunaToolState<T>(toolId: string, receivedAt: number, state: T): void {
    toolStateCache.set(toolId, { receivedAt, state });
}

export function getMizunaToolState<T>(toolId: string, receivedAt: number): T | null {
    const entry = toolStateCache.get(toolId);
    if (!entry || entry.receivedAt !== receivedAt) return null;
    return entry.state as T;
}

export function useMizunaMode(): boolean {
    return isMizunaMode() || mizunaModeActive;
}

export function getMizunaIncomingImage(): MizunaIncomingImage | null {
    return incomingImage();
}

export function getMizunaIncomingVideo(): MizunaIncomingVideo | null {
    return incomingVideo();
}

export function getMizunaTargetOrigin(): string | null {
    return mizunaOrigin();
}

export function registerMizunaExporter(exporter: MizunaExporter): () => void {
    currentExporter = exporter;
    setActiveExporter(() => exporter);
    return () => {
        if (currentExporter === exporter) {
            currentExporter = null;
        }
        setActiveExporter((cur) => (cur === exporter ? null : cur));
    };
}

export function getMizunaActiveExporter(): MizunaExporter | null {
    return activeExporter();
}

export function sendMizunaImageResult(editedBlob: Blob, fileName: string): boolean {
    const hostWindow = getMizunaHostWindow();
    const targetOrigin = mizunaOrigin();
    if (!hostWindow || !targetOrigin || !isAllowedMizunaOrigin(targetOrigin)) {
        return false;
    }
    hostWindow.postMessage(
        {
            type: "mizuna:image-result",
            file: editedBlob,
            name: fileName,
            mimeType: editedBlob.type || "image/png",
        },
        targetOrigin,
    );
    return true;
}

export function sendMizunaVideoResult(editedBlob: Blob, fileName: string): boolean {
    const hostWindow = getMizunaHostWindow();
    const targetOrigin = mizunaOrigin();
    if (!hostWindow || !targetOrigin || !isAllowedMizunaOrigin(targetOrigin)) {
        return false;
    }
    hostWindow.postMessage(
        {
            type: "mizuna:video-result",
            file: editedBlob,
            name: fileName,
            mimeType: editedBlob.type || "video/webm",
        },
        targetOrigin,
    );
    return true;
}

export function sendMizunaExportProgress(progress: number, stage?: string): boolean {
    const hostWindow = getMizunaHostWindow();
    const targetOrigin = mizunaOrigin();
    if (!hostWindow || !targetOrigin || !isAllowedMizunaOrigin(targetOrigin)) {
        return false;
    }
    const clamped = Math.max(0, Math.min(100, Math.round(progress)));
    hostWindow.postMessage(
        {
            type: "mizuna:export-progress",
            progress: clamped,
            ...(stage ? { stage } : {}),
        },
        targetOrigin,
    );
    return true;
}

export function sendMizunaCancel(): boolean {
    const hostWindow = getMizunaHostWindow();
    const targetOrigin = mizunaOrigin();
    if (!hostWindow) return false;
    if (targetOrigin && isAllowedMizunaOrigin(targetOrigin)) {
        hostWindow.postMessage({ type: "mizuna:tools-cancel" }, targetOrigin);
        return true;
    }
    // まだ mizuna:edit-image を受け取っていない状態でキャンセルする場合、referrer が許可オリジンならそちらへ送信
    if (typeof document !== "undefined" && document.referrer) {
        try {
            const refOrigin = new URL(document.referrer).origin;
            if (isAllowedMizunaOrigin(refOrigin)) {
                hostWindow.postMessage({ type: "mizuna:tools-cancel" }, refOrigin);
                return true;
            }
        } catch {
            // ignore invalid referrer
        }
    }
    return false;
}
