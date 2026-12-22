export interface RgbColor {
    r: number;
    g: number;
    b: number;
}

export interface WcagEvaluation {
    ratio: number;
    aaNormal: boolean;
    aaaNormal: boolean;
    aaLarge: boolean;
    aaaLarge: boolean;
}

export interface ContrastPairPreset {
    id: string;
    label: string;
    fg: string;
    bg: string;
}

export const CONTRAST_PRESETS: ContrastPairPreset[] = [
    { id: "dark-text", label: "白背景＋濃紺文字", fg: "#0f172a", bg: "#ffffff" },
    { id: "indigo-btn", label: "インディゴボタン", fg: "#ffffff", bg: "#4338ca" },
    { id: "dark-mode", label: "ダークモード配色", fg: "#f1f5f9", bg: "#0f172a" },
    { id: "warn-low", label: "低コントラスト例", fg: "#94a3b8", bg: "#f8fafc" },
];

export function normalizeHex(input: string, fallback = "#000000"): string {
    const cleaned = input.trim().replace(/^#/, "");
    if (/^[0-9a-fA-F]{3}$/.test(cleaned)) {
        return `#${cleaned[0]}${cleaned[0]}${cleaned[1]}${cleaned[1]}${cleaned[2]}${cleaned[2]}`.toLowerCase();
    }
    if (/^[0-9a-fA-F]{6}$/.test(cleaned)) {
        return `#${cleaned.toLowerCase()}`;
    }
    return fallback;
}

export function hexToRgb(hex: string): RgbColor {
    const norm = normalizeHex(hex);
    return {
        r: parseInt(norm.slice(1, 3), 16),
        g: parseInt(norm.slice(3, 5), 16),
        b: parseInt(norm.slice(5, 7), 16),
    };
}

export function rgbToHex(r: number, g: number, b: number): string {
    const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(Number.isFinite(n) ? n : 0)));
    return (
        "#" +
        [clamp(r), clamp(g), clamp(b)]
            .map((v) => v.toString(16).padStart(2, "0"))
            .join("")
    );
}

export function getRelativeLuminance(rgb: RgbColor): number {
    const toLinear = (c: number) => {
        const s = c / 255;
        return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    };
    return 0.2126 * toLinear(rgb.r) + 0.7152 * toLinear(rgb.g) + 0.0722 * toLinear(rgb.b);
}

export function getContrastRatio(fgHex: string, bgHex: string): number {
    const l1 = getRelativeLuminance(hexToRgb(fgHex));
    const l2 = getRelativeLuminance(hexToRgb(bgHex));
    const lighter = Math.max(l1, l2);
    const darker = Math.min(l1, l2);
    return (lighter + 0.05) / (darker + 0.05);
}

export function evaluateWcagContrast(fgHex: string, bgHex: string): WcagEvaluation {
    const ratio = getContrastRatio(fgHex, bgHex);
    return {
        ratio,
        aaNormal: ratio >= 4.5,
        aaaNormal: ratio >= 7.0,
        aaLarge: ratio >= 3.0,
        aaaLarge: ratio >= 4.5,
    };
}

/**
 * 背景色を固定し、前景色を指定したターゲットコントラスト比（例: 4.5 or 7.0）を満たす色へ自動補正する
 */
export function autoAdjustForegroundForContrast(
    fgHex: string,
    bgHex: string,
    targetRatio = 4.5,
): string {
    const fg = hexToRgb(fgHex);
    const bg = hexToRgb(bgHex);
    const bgLum = getRelativeLuminance(bg);
    const goDarker = bgLum > 0.179;

    if (getContrastRatio(fgHex, bgHex) >= targetRatio) {
        return normalizeHex(fgHex);
    }

    let lo = 0;
    let hi = 1;
    let best = goDarker ? "#000000" : "#ffffff";

    for (let step = 0; step < 24; step++) {
        const mid = (lo + hi) / 2;
        const candidate = goDarker
            ? rgbToHex(fg.r * (1 - mid), fg.g * (1 - mid), fg.b * (1 - mid))
            : rgbToHex(
                  fg.r + (255 - fg.r) * mid,
                  fg.g + (255 - fg.g) * mid,
                  fg.b + (255 - fg.b) * mid,
              );
        const ratio = getContrastRatio(candidate, bgHex);
        if (ratio >= targetRatio) {
            best = candidate;
            hi = mid;
        } else {
            lo = mid;
        }
    }

    return best;
}
