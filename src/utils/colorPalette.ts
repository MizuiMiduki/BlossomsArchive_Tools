export interface RgbColor {
    r: number; // 0-255
    g: number; // 0-255
    b: number; // 0-255
}

export interface HslColor {
    h: number; // 0-360
    s: number; // 0-100
    l: number; // 0-100
}

export interface CmykColor {
    c: number; // 0-100
    m: number; // 0-100
    y: number; // 0-100
    k: number; // 0-100
}

export interface ShadeSwatch {
    step: number;
    hex: string;
    textColor: string;
}

export interface HarmonyGroup {
    id: string;
    name: string;
    colors: Array<{
        label: string;
        hex: string;
        textColor: string;
    }>;
}

export function clampFinite(value: number, min: number, max: number, fallback: number): number {
    if (!Number.isFinite(value)) return fallback;
    return Math.min(max, Math.max(min, value));
}

export function rgbToHex(rgb: RgbColor): string {
    const toHex = (n: number) =>
        Math.round(clampFinite(n, 0, 255, 0))
            .toString(16)
            .padStart(2, "0");
    return `#${toHex(rgb.r)}${toHex(rgb.g)}${toHex(rgb.b)}`;
}

export function hexToRgb(hex: string): RgbColor | null {
    const cleaned = hex.trim().replace(/^#/, "");
    if (/^[0-9a-fA-F]{3}$/.test(cleaned)) {
        return {
            r: parseInt(cleaned[0] + cleaned[0], 16),
            g: parseInt(cleaned[1] + cleaned[1], 16),
            b: parseInt(cleaned[2] + cleaned[2], 16),
        };
    }
    if (/^[0-9a-fA-F]{6}$/.test(cleaned)) {
        return {
            r: parseInt(cleaned.slice(0, 2), 16),
            g: parseInt(cleaned.slice(2, 4), 16),
            b: parseInt(cleaned.slice(4, 6), 16),
        };
    }
    return null;
}

export function rgbToHsl(rgb: RgbColor): HslColor {
    const r = clampFinite(rgb.r, 0, 255, 0) / 255;
    const g = clampFinite(rgb.g, 0, 255, 0) / 255;
    const b = clampFinite(rgb.b, 0, 255, 0) / 255;

    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const d = max - min;
    const l = (max + min) / 2;

    let h = 0;
    let s = 0;
    if (d !== 0) {
        s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
        if (max === r) {
            h = (g - b) / d + (g < b ? 6 : 0);
        } else if (max === g) {
            h = (b - r) / d + 2;
        } else {
            h = (r - g) / d + 4;
        }
        h /= 6;
    }

    return {
        h: Math.round(h * 360) % 360,
        s: Math.round(s * 100),
        l: Math.round(l * 100),
    };
}

export function hslToRgb(hsl: HslColor): RgbColor {
    const h = (((hsl.h % 360) + 360) % 360) / 360;
    const s = clampFinite(hsl.s, 0, 100, 0) / 100;
    const l = clampFinite(hsl.l, 0, 100, 0) / 100;

    if (s === 0) {
        const gray = Math.round(l * 255);
        return { r: gray, g: gray, b: gray };
    }

    const hue2rgb = (p: number, q: number, tInput: number) => {
        let t = tInput;
        if (t < 0) t += 1;
        if (t > 1) t -= 1;
        if (t < 1 / 6) return p + (q - p) * 6 * t;
        if (t < 1 / 2) return q;
        if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
        return p;
    };

    const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    const p = 2 * l - q;

    return {
        r: Math.round(hue2rgb(p, q, h + 1 / 3) * 255),
        g: Math.round(hue2rgb(p, q, h) * 255),
        b: Math.round(hue2rgb(p, q, h - 1 / 3) * 255),
    };
}

export function hslToHex(hsl: HslColor): string {
    return rgbToHex(hslToRgb(hsl));
}

export function rgbToCmyk(rgb: RgbColor): CmykColor {
    const r = clampFinite(rgb.r, 0, 255, 0) / 255;
    const g = clampFinite(rgb.g, 0, 255, 0) / 255;
    const b = clampFinite(rgb.b, 0, 255, 0) / 255;
    const k = 1 - Math.max(r, g, b);
    if (k >= 0.999) {
        return { c: 0, m: 0, y: 0, k: 100 };
    }
    return {
        c: Math.round(((1 - r - k) / (1 - k)) * 100),
        m: Math.round(((1 - g - k) / (1 - k)) * 100),
        y: Math.round(((1 - b - k) / (1 - k)) * 100),
        k: Math.round(k * 100),
    };
}

/**
 * HEX / rgb(...) / r,g,b / hsl(...) 形式のカラー文字列をパースして正規化HEXを返す
 */
export function parseAnyColorInput(raw: string): string | null {
    const trimmed = raw.trim();
    if (!trimmed || trimmed.length > 64) return null;

    // HEX (#fff, fff, #4338ca, 4338ca)
    if (/^#?[0-9a-fA-F]{3}$/.test(trimmed) || /^#?[0-9a-fA-F]{6}$/.test(trimmed)) {
        const rgb = hexToRgb(trimmed);
        return rgb ? rgbToHex(rgb) : null;
    }

    const lower = trimmed.toLowerCase();

    // hsl(h, s%, l%) / hsl(h s% l%)
    if (lower.startsWith("hsl(") && lower.endsWith(")")) {
        const hslBody = trimmed.slice(4, -1).trim();
        const parts = hslBody.split(/[\s,]+/).filter(Boolean);
        if (parts.length === 3) {
            const hRaw = parts[0].replace(/deg$/i, "");
            const sRaw = parts[1].replace(/%$/, "");
            const lRaw = parts[2].replace(/%$/, "");
            if (
                /^-?\d+(?:\.\d+)?$/.test(hRaw) &&
                /^\d{1,3}(?:\.\d+)?$/.test(sRaw) &&
                /^\d{1,3}(?:\.\d+)?$/.test(lRaw)
            ) {
                const h = Number(hRaw);
                const s = Number(sRaw);
                const l = Number(lRaw);
                if (s <= 100 && l <= 100) {
                    return hslToHex({ h, s, l });
                }
            }
        }
        return null;
    }

    // rgb(r, g, b) または r, g, b
    const isRgbFunc = lower.startsWith("rgb(") && lower.endsWith(")");
    const rgbBody = isRgbFunc ? trimmed.slice(4, -1).trim() : trimmed;
    const rgbParts = rgbBody.split(/[\s,]+/).filter(Boolean);
    if (rgbParts.length === 3 && rgbParts.every((p) => /^\d{1,3}$/.test(p))) {
        const [r, g, b] = rgbParts.map(Number);
        if (r <= 255 && g <= 255 && b <= 255) {
            return rgbToHex({ r, g, b });
        }
        return null;
    }

    return null;
}

export function getRelativeLuminance(rgb: RgbColor): number {
    const channel = (val: number) => {
        const srgb = clampFinite(val, 0, 255, 0) / 255;
        return srgb <= 0.03928 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
    };
    return 0.2126 * channel(rgb.r) + 0.7152 * channel(rgb.g) + 0.0722 * channel(rgb.b);
}

export function getContrastRatio(hexA: string, hexB: string): number {
    const rgbA = hexToRgb(hexA) ?? { r: 255, g: 255, b: 255 };
    const rgbB = hexToRgb(hexB) ?? { r: 0, g: 0, b: 0 };
    const lumA = getRelativeLuminance(rgbA);
    const lumB = getRelativeLuminance(rgbB);
    const bright = Math.max(lumA, lumB);
    const dark = Math.min(lumA, lumB);
    return Number(((bright + 0.05) / (dark + 0.05)).toFixed(2));
}

export function getAccessibleTextColor(bgHex: string): string {
    const contrastDark = getContrastRatio(bgHex, "#0f172a");
    const contrastLight = getContrastRatio(bgHex, "#ffffff");
    return contrastDark >= contrastLight ? "#0f172a" : "#ffffff";
}

export function generateShadeScale(baseHex: string): ShadeSwatch[] {
    const rgb = hexToRgb(baseHex) ?? { r: 67, g: 56, b: 202 };
    const hsl = rgbToHsl(rgb);
    const steps: Array<{ step: number; l: number }> = [
        { step: 50, l: 96 },
        { step: 100, l: 91 },
        { step: 200, l: 82 },
        { step: 300, l: 72 },
        { step: 400, l: 61 },
        { step: 500, l: 50 },
        { step: 600, l: 41 },
        { step: 700, l: 33 },
        { step: 800, l: 25 },
        { step: 900, l: 17 },
    ];

    return steps.map(({ step, l }) => {
        const hex = hslToHex({ h: hsl.h, s: hsl.s, l });
        return {
            step,
            hex,
            textColor: getAccessibleTextColor(hex),
        };
    });
}

export function generateHarmonyGroups(baseHex: string): HarmonyGroup[] {
    const rgb = hexToRgb(baseHex) ?? { r: 67, g: 56, b: 202 };
    const hsl = rgbToHsl(rgb);

    const makeSwatch = (label: string, hueOffset: number) => {
        const hex = hslToHex({ h: (hsl.h + hueOffset + 360) % 360, s: hsl.s, l: hsl.l });
        return { label, hex, textColor: getAccessibleTextColor(hex) };
    };

    return [
        {
            id: "complementary",
            name: "補色 (Complementary)",
            colors: [makeSwatch("基準色", 0), makeSwatch("補色 (+180°)", 180)],
        },
        {
            id: "analogous",
            name: "類似色 (Analogous)",
            colors: [
                makeSwatch("-30°", -30),
                makeSwatch("基準色", 0),
                makeSwatch("+30°", 30),
            ],
        },
        {
            id: "triadic",
            name: "トライアド (Triadic)",
            colors: [
                makeSwatch("基準色", 0),
                makeSwatch("+120°", 120),
                makeSwatch("+240°", 240),
            ],
        },
        {
            id: "split",
            name: "スプリット補色 (Split)",
            colors: [
                makeSwatch("基準色", 0),
                makeSwatch("+150°", 150),
                makeSwatch("+210°", 210),
            ],
        },
        {
            id: "tetradic",
            name: "テトラード (Tetradic)",
            colors: [
                makeSwatch("基準色", 0),
                makeSwatch("+90°", 90),
                makeSwatch("+180°", 180),
                makeSwatch("+270°", 270),
            ],
        },
    ];
}

export function formatCssVariables(shades: ShadeSwatch[], prefix = "color"): string {
    const lines = shades.map((s) => `  --${prefix}-${s.step}: ${s.hex};`);
    return `:root {\n${lines.join("\n")}\n}`;
}
