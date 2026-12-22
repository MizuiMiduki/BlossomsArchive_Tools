export interface IdPhotoPreset {
    id: string;
    label: string;
    widthMm: number;
    heightMm: number;
    hint: string;
}

export const ID_PHOTO_PRESETS: ReadonlyArray<IdPhotoPreset> = [
    { id: "resume", label: "履歴書 (30×40mm)", widthMm: 30, heightMm: 40, hint: "一般的な履歴書・職務経歴書" },
    { id: "passport", label: "マイナンバー・パスポート (35×45mm)", widthMm: 35, heightMm: 45, hint: "マイナンバー・パスポート・各種申請" },
    { id: "license", label: "運転免許証 (24×30mm)", widthMm: 24, heightMm: 30, hint: "運転免許・小型証明写真" },
    { id: "large", label: "資格試験・大型 (40×50mm)", widthMm: 40, heightMm: 50, hint: "国家試験・ビザ等" },
];

export const ID_PHOTO_BG_COLORS: ReadonlyArray<{
    id: string;
    label: string;
    color: string | null;
}> = [
    { id: "none", label: "元の背景", color: null },
    { id: "blue", label: "青", color: "#dbeafe" },
    { id: "light-blue", label: "水色", color: "#e0f2fe" },
    { id: "white", label: "白", color: "#ffffff" },
    { id: "gray", label: "グレー", color: "#f3f4f6" },
];

export interface CropParams {
    zoom: number;
    offsetX: number;
    offsetY: number;
    brightness: number;
    contrast: number;
    bgColor: string | null;
}

/**
 * 300 DPI の mm -> px 変換
 */
export function mmToPx(mm: number, dpi = 300): number {
    if (!Number.isFinite(mm) || mm <= 0 || !Number.isFinite(dpi) || dpi <= 0) {
        return 1;
    }
    return Math.max(1, Math.round((mm / 25.4) * dpi));
}

/**
 * L判（89×127mm @ 300DPI = 1051×1500px）シート上の配置座標を計算する
 */
export function computeLPrintGrid(
    preset: IdPhotoPreset,
    copies: 4 | 6,
    dpi = 300,
): {
    sheetWidth: number;
    sheetHeight: number;
    photoWidth: number;
    photoHeight: number;
    positions: Array<{ x: number; y: number }>;
} {
    const sheetWidth = mmToPx(127, dpi); // 横長L判 (127×89mm)
    const sheetHeight = mmToPx(89, dpi);
    const photoWidth = mmToPx(preset.widthMm, dpi);
    const photoHeight = mmToPx(preset.heightMm, dpi);

    // 2×2 (4枚) または 3×2 (6枚) で余白を均等配置（収まらない場合は自動フィット）
    const cols = copies === 6 ? 3 : 2;
    const rows = 2;
    const gap = Math.max(8, Math.round(mmToPx(3, dpi)));

    const totalW = cols * photoWidth + (cols - 1) * gap;
    const totalH = rows * photoHeight + (rows - 1) * gap;
    const scale = Math.min(
        1,
        (sheetWidth - gap * 2) / totalW,
        (sheetHeight - gap * 2) / totalH,
    );

    const drawW = Math.round(photoWidth * scale);
    const drawH = Math.round(photoHeight * scale);
    const startX = Math.round((sheetWidth - (cols * drawW + (cols - 1) * gap)) / 2);
    const startY = Math.round((sheetHeight - (rows * drawH + (rows - 1) * gap)) / 2);

    const positions: Array<{ x: number; y: number }> = [];
    for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
            positions.push({
                x: startX + c * (drawW + gap),
                y: startY + r * (drawH + gap),
            });
        }
    }

    return {
        sheetWidth,
        sheetHeight,
        photoWidth: drawW,
        photoHeight: drawH,
        positions,
    };
}

/**
 * 単体の証明写真キャンバスを描画する
 */
export function renderIdPhotoCanvas(
    source: CanvasImageSource,
    sourceWidth: number,
    sourceHeight: number,
    preset: IdPhotoPreset,
    params: CropParams,
    dpi = 300,
): HTMLCanvasElement {
    const outW = mmToPx(preset.widthMm, dpi);
    const outH = mmToPx(preset.heightMm, dpi);
    const canvas = document.createElement("canvas");
    canvas.width = outW;
    canvas.height = outH;
    const ctx = canvas.getContext("2d");
    if (!ctx) return canvas;

    ctx.fillStyle = params.bgColor ?? "#ffffff";
    ctx.fillRect(0, 0, outW, outH);

    const safeW = Math.max(1, sourceWidth);
    const safeH = Math.max(1, sourceHeight);
    const zoom = Number.isFinite(params.zoom) ? Math.max(0.5, Math.min(3, params.zoom)) : 1;
    const offsetX = Number.isFinite(params.offsetX) ? Math.max(-100, Math.min(100, params.offsetX)) : 0;
    const offsetY = Number.isFinite(params.offsetY) ? Math.max(-100, Math.min(100, params.offsetY)) : 0;
    const brightness = Number.isFinite(params.brightness)
        ? Math.max(60, Math.min(150, params.brightness))
        : 100;
    const contrast = Number.isFinite(params.contrast)
        ? Math.max(60, Math.min(150, params.contrast))
        : 100;

    const coverScale = Math.max(outW / safeW, outH / safeH) * zoom;
    const drawW = safeW * coverScale;
    const drawH = safeH * coverScale;
    const dx = (outW - drawW) / 2 + (offsetX / 100) * outW * 0.5;
    const dy = (outH - drawH) / 2 + (offsetY / 100) * outH * 0.5;

    ctx.save();
    if ("filter" in ctx) {
        ctx.filter = `brightness(${brightness}%) contrast(${contrast}%)`;
    }
    ctx.drawImage(source, dx, dy, drawW, drawH);
    ctx.restore();

    return canvas;
}

/**
 * コンビニL判プリント用シート（切り取り線付き）を描画する
 */
export function renderLPrintSheetCanvas(
    singlePhotoCanvas: HTMLCanvasElement,
    preset: IdPhotoPreset,
    copies: 4 | 6,
    dpi = 300,
): HTMLCanvasElement {
    const grid = computeLPrintGrid(preset, copies, dpi);
    const sheet = document.createElement("canvas");
    sheet.width = grid.sheetWidth;
    sheet.height = grid.sheetHeight;
    const ctx = sheet.getContext("2d");
    if (!ctx) return sheet;

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, sheet.width, sheet.height);

    for (const pos of grid.positions) {
        ctx.drawImage(
            singlePhotoCanvas,
            pos.x,
            pos.y,
            grid.photoWidth,
            grid.photoHeight,
        );
        // 薄い切り取りガイド枠
        ctx.strokeStyle = "#94a3b8";
        ctx.lineWidth = 1;
        ctx.strokeRect(pos.x, pos.y, grid.photoWidth, grid.photoHeight);
    }

    return sheet;
}
