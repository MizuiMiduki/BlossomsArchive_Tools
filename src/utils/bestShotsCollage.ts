import { fetchCorsImageAsElement } from "./misskeyApi";
import { filterPostsByYear, type SnsYearPostItem } from "./snsAccountClient";

export type BestShotLayoutMode = "calendar" | "mosaic-3x3" | "mosaic-4x3" | "mosaic-4x4";
export type BestShotSortMode = "popular" | "latest";

export interface BestShotItem {
    id: string;
    src: string;
    createdAt: Date;
    score: number;
    caption: string;
}

export function extractBestShotsFromPosts(
    posts: SnsYearPostItem[],
    targetYear: number,
    sortMode: BestShotSortMode = "popular",
): BestShotItem[] {
    const yearPosts = filterPostsByYear(posts, targetYear);
    const items: BestShotItem[] = [];

    for (const p of yearPosts) {
        if (!p.imageUrls || p.imageUrls.length === 0) continue;
        const score = (p.reactionsCount ?? 0) + (p.repostsCount ?? 0) * 2;
        items.push({
            id: p.id,
            src: p.imageUrls[0],
            createdAt: p.createdAt,
            score,
            caption: p.text.slice(0, 40),
        });
    }

    if (sortMode === "popular") {
        items.sort((a, b) => b.score - a.score || b.createdAt.getTime() - a.createdAt.getTime());
    } else {
        items.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    }
    return items;
}

export function selectMonthlyBestShots(
    items: BestShotItem[],
    targetYear: number,
): Array<BestShotItem | null> {
    const slots = new Array<BestShotItem | null>(12).fill(null);
    const yearFiltered = filterPostsByYear(items, targetYear);

    for (const item of yearFiltered) {
        const m = item.createdAt.getMonth();
        if (m < 0 || m > 11) continue;
        const existing = slots[m];
        if (!existing || item.score > existing.score) {
            slots[m] = item;
        }
    }
    return slots;
}

async function loadImageSafe(src: string): Promise<{ img: HTMLImageElement; revoke?: () => void } | null> {
    if (src.startsWith("blob:") || src.startsWith("data:")) {
        return new Promise((resolve) => {
            const img = new Image();
            img.onload = () => resolve({ img });
            img.onerror = () => resolve(null);
            img.src = src;
        });
    }
    try {
        const res = await fetchCorsImageAsElement(src);
        if (!res) return null;
        return {
            img: res.img,
            revoke: () => URL.revokeObjectURL(res.objectUrl),
        };
    } catch {
        return null;
    }
}

function drawCoverImage(
    ctx: CanvasRenderingContext2D,
    img: HTMLImageElement,
    x: number,
    y: number,
    w: number,
    h: number,
): void {
    const iw = img.naturalWidth || img.width || 1;
    const ih = img.naturalHeight || img.height || 1;
    const scale = Math.max(w / iw, h / ih);
    const sw = w / scale;
    const sh = h / scale;
    const sx = (iw - sw) / 2;
    const sy = (ih - sh) / 2;
    ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
}

export async function renderBestShotsCanvasPng(options: {
    items: BestShotItem[];
    targetYear: number;
    layout: BestShotLayoutMode;
    titleText?: string;
    subtitleText?: string;
}): Promise<Blob> {
    const { items, targetYear, layout, titleText, subtitleText } = options;

    const canvas = document.createElement("canvas");
    const isCalendar = layout === "calendar";
    canvas.width = 1440;
    canvas.height = isCalendar ? 1280 : layout === "mosaic-4x3" ? 1180 : 1440;

    const ctx = canvas.getContext("2d");
    if (!ctx) {
        throw new Error("Canvas 2D コンテキストを初期化できませんでした。");
    }

    // 背景
    const grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
    grad.addColorStop(0, "#0f172a");
    grad.addColorStop(1, "#1e293b");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // ヘッダー（選択された年を動的に反映）
    const resolvedTitle =
        titleText?.trim() ||
        (isCalendar ? `${targetYear} Best Shots Calendar` : `${targetYear} Best Shots`);
    const resolvedSub = subtitleText?.trim() || `${targetYear}年のお気に入り写真・画像コレクション`;

    ctx.fillStyle = "#f8fafc";
    ctx.font = "bold 48px sans-serif";
    ctx.fillText(resolvedTitle, 64, 88);

    ctx.fillStyle = "#94a3b8";
    ctx.font = "24px sans-serif";
    ctx.fillText(resolvedSub, 64, 128);

    const padX = 64;
    const startY = 165;
    const gap = 18;
    const availW = canvas.width - padX * 2;
    const availH = canvas.height - startY - 80;

    if (isCalendar) {
        const cols = 4;
        const rows = 3;
        const cellW = (availW - gap * (cols - 1)) / cols;
        const cellH = (availH - gap * (rows - 1)) / rows;
        const monthlySlots = selectMonthlyBestShots(items, targetYear);

        for (let m = 0; m < 12; m++) {
            const col = m % cols;
            const row = Math.floor(m / cols);
            const x = padX + col * (cellW + gap);
            const y = startY + row * (cellH + gap);

            ctx.save();
            ctx.beginPath();
            ctx.roundRect(x, y, cellW, cellH, 16);
            ctx.clip();

            ctx.fillStyle = "rgba(255, 255, 255, 0.06)";
            ctx.fillRect(x, y, cellW, cellH);

            const shot = monthlySlots[m];
            if (shot) {
                const loaded = await loadImageSafe(shot.src);
                if (loaded) {
                    drawCoverImage(ctx, loaded.img, x, y, cellW, cellH);
                    loaded.revoke?.();
                }
            }

            // 月ラベルバッジ
            ctx.fillStyle = "rgba(15, 23, 42, 0.78)";
            ctx.beginPath();
            ctx.roundRect(x + 12, y + 12, 74, 34, 10);
            ctx.fill();

            ctx.fillStyle = "#f8fafc";
            ctx.font = "bold 20px sans-serif";
            ctx.fillText(`${m + 1}月`, x + 26, y + 36);
            ctx.restore();
        }
    } else {
        const cols = layout === "mosaic-3x3" ? 3 : 4;
        const rows = layout === "mosaic-4x3" ? 3 : cols;
        const totalSlots = cols * rows;
        const cellW = (availW - gap * (cols - 1)) / cols;
        const cellH = (availH - gap * (rows - 1)) / rows;

        const yearItems = filterPostsByYear(items, targetYear).slice(0, totalSlots);
        for (let i = 0; i < totalSlots; i++) {
            const col = i % cols;
            const row = Math.floor(i / cols);
            const x = padX + col * (cellW + gap);
            const y = startY + row * (cellH + gap);

            ctx.save();
            ctx.beginPath();
            ctx.roundRect(x, y, cellW, cellH, 14);
            ctx.clip();

            ctx.fillStyle = "rgba(255, 255, 255, 0.05)";
            ctx.fillRect(x, y, cellW, cellH);

            const shot = yearItems[i];
            if (shot) {
                const loaded = await loadImageSafe(shot.src);
                if (loaded) {
                    drawCoverImage(ctx, loaded.img, x, y, cellW, cellH);
                    loaded.revoke?.();
                }
            }
            ctx.restore();
        }
    }

    ctx.fillStyle = "#64748b";
    ctx.font = "20px sans-serif";
    ctx.fillText("BlossomsArchive Tools | 100% ブラウザ完結生成", 64, canvas.height - 32);

    return new Promise<Blob>((resolve, reject) => {
        canvas.toBlob((blob) => {
            if (!blob) {
                reject(new Error("コラージュ画像の生成に失敗しました。"));
                return;
            }
            resolve(blob);
        }, "image/png");
    });
}
