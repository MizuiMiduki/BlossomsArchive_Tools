import { clampFinite, drawImageCover, createSafeObjectUrl, exportCanvasToPngBlob } from "./snsCardCanvas";

export type CheckerSnsId = "x" | "bluesky" | "misskey" | "threads" | "mastodon" | "line";

export interface SnsAvatarHeaderSpec {
    id: CheckerSnsId;
    name: string;
    avatarSize: number;
    avatarShape: "circle" | "rounded";
    hasHeader: boolean;
    headerWidth: number;
    headerHeight: number;
    headerRatioLabel: string;
    avatarOverlayPosition: "bottom-left" | "bottom-center" | "center-bottom";
    note: string;
}

export const SNS_SPECS: SnsAvatarHeaderSpec[] = [
    {
        id: "x",
        name: "X (Twitter)",
        avatarSize: 400,
        avatarShape: "circle",
        hasHeader: true,
        headerWidth: 1500,
        headerHeight: 500,
        headerRatioLabel: "3:1 (1500×500)",
        avatarOverlayPosition: "bottom-left",
        note: "ヘッダー左下に丸型アイコンが重なります。上下端はスマホ表示で少し見切れる場合があります。",
    },
    {
        id: "bluesky",
        name: "Bluesky",
        avatarSize: 1000,
        avatarShape: "circle",
        hasHeader: true,
        headerWidth: 1500,
        headerHeight: 500,
        headerRatioLabel: "3:1 (1500×500)",
        avatarOverlayPosition: "bottom-left",
        note: "ヘッダー左下に丸型アイコンが重なります。高解像度アイコン推奨です。",
    },
    {
        id: "misskey",
        name: "Misskey",
        avatarSize: 512,
        avatarShape: "circle",
        hasHeader: true,
        headerWidth: 1500,
        headerHeight: 500,
        headerRatioLabel: "3:1 (1500×500)",
        avatarOverlayPosition: "bottom-center",
        note: "インスタンスやテーマによりバナー中央〜下部にアイコンとユーザー名が重なります。",
    },
    {
        id: "threads",
        name: "Threads",
        avatarSize: 320,
        avatarShape: "circle",
        hasHeader: false,
        headerWidth: 0,
        headerHeight: 0,
        headerRatioLabel: "ヘッダーなし",
        avatarOverlayPosition: "bottom-left",
        note: "Threadsはプロフィールヘッダー画像がないため、丸型アイコンの視認性確認に最適化されています。",
    },
    {
        id: "mastodon",
        name: "Mastodon",
        avatarSize: 400,
        avatarShape: "rounded",
        hasHeader: true,
        headerWidth: 1500,
        headerHeight: 500,
        headerRatioLabel: "3:1 (1500×500)",
        avatarOverlayPosition: "bottom-center",
        note: "Web版では角丸/丸型アイコンがヘッダー下部中央付近に配置されます。",
    },
    {
        id: "line",
        name: "LINE",
        avatarSize: 640,
        avatarShape: "circle",
        hasHeader: true,
        headerWidth: 1080,
        headerHeight: 1920,
        headerRatioLabel: "9:16 (1080×1920)",
        avatarOverlayPosition: "center-bottom",
        note: "プロフィール背景は縦長9:16で、下部中央付近に丸型アイコンと名前が重なります。",
    },
];

export function getSnsSpec(id: CheckerSnsId): SnsAvatarHeaderSpec {
    return SNS_SPECS.find((s) => s.id === id) || SNS_SPECS[0];
}

export interface CropTransform {
    zoom: number;
    offsetX: number;
    offsetY: number;
}

export function renderCroppedImageToCanvas(
    canvas: HTMLCanvasElement,
    img: HTMLImageElement,
    width: number,
    height: number,
    transform: CropTransform,
    circleMask = false,
): void {
    const safeW = Math.max(16, Math.round(width));
    const safeH = Math.max(16, Math.round(height));
    if (canvas.width !== safeW) canvas.width = safeW;
    if (canvas.height !== safeH) canvas.height = safeH;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.clearRect(0, 0, safeW, safeH);
    const radius = circleMask ? Math.min(safeW, safeH) / 2 : 0;
    drawImageCover(ctx, img, 0, 0, safeW, safeH, {
        radius,
        zoom: clampFinite(transform.zoom, 0.5, 3, 1),
        offsetXPercent: clampFinite(transform.offsetX, -50, 50, 0),
        offsetYPercent: clampFinite(transform.offsetY, -50, 50, 0),
    });
}

export async function exportCroppedCanvasDownload(
    img: HTMLImageElement,
    width: number,
    height: number,
    transform: CropTransform,
    fileName: string,
    circleMask = false,
): Promise<boolean> {
    const canvas = document.createElement("canvas");
    renderCroppedImageToCanvas(canvas, img, width, height, transform, circleMask);
    const blob = await exportCanvasToPngBlob(canvas);
    if (!blob) return false;

    const url = createSafeObjectUrl(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = fileName;
    a.rel = "noopener noreferrer";
    a.style.display = "none";
    document.body.appendChild(a);
    a.click();
    window.setTimeout(() => a.remove(), 1000);
    window.setTimeout(() => URL.revokeObjectURL(url), 60000);
    return true;
}
