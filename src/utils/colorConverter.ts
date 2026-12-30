export interface RgbColor {
    r: number;
    g: number;
    b: number;
}

export interface HslColor {
    h: number;
    s: number;
    l: number;
}

export interface CmykColor {
    c: number;
    m: number;
    y: number;
    k: number;
}

export function normalizeHex(raw: string): string | null {
    const cleaned = raw.trim().replace(/^#/, "");
    if (/^[0-9a-fA-F]{3}$/.test(cleaned)) {
        return (
            "#" +
            cleaned
                .split("")
                .map((ch) => ch + ch)
                .join("")
                .toLowerCase()
        );
    }
    if (/^[0-9a-fA-F]{6}$/.test(cleaned)) {
        return `#${cleaned.toLowerCase()}`;
    }
    return null;
}

export function hexToRgb(hex: string): RgbColor | null {
    const norm = normalizeHex(hex);
    if (!norm) return null;
    const n = parseInt(norm.slice(1), 16);
    return {
        r: (n >> 16) & 255,
        g: (n >> 8) & 255,
        b: n & 255,
    };
}

export function rgbToHex(r: number, g: number, b: number): string {
    const clamp = (v: number) => Math.min(255, Math.max(0, Math.round(Number.isFinite(v) ? v : 0)));
    const toHex = (v: number) => clamp(v).toString(16).padStart(2, "0");
    return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

export function rgbToHsl(r: number, g: number, b: number): HslColor {
    const rn = Math.min(255, Math.max(0, r)) / 255;
    const gn = Math.min(255, Math.max(0, g)) / 255;
    const bn = Math.min(255, Math.max(0, b)) / 255;
    const max = Math.max(rn, gn, bn);
    const min = Math.min(rn, gn, bn);
    const l = (max + min) / 2;
    let h = 0;
    let s = 0;

    if (max !== min) {
        const d = max - min;
        s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
        if (max === rn) h = (gn - bn) / d + (gn < bn ? 6 : 0);
        else if (max === gn) h = (bn - rn) / d + 2;
        else h = (rn - gn) / d + 4;
        h /= 6;
    }

    return {
        h: Math.round(h * 360),
        s: Math.round(s * 100),
        l: Math.round(l * 100),
    };
}

export function rgbToCmyk(r: number, g: number, b: number): CmykColor {
    const rn = Math.min(255, Math.max(0, r)) / 255;
    const gn = Math.min(255, Math.max(0, g)) / 255;
    const bn = Math.min(255, Math.max(0, b)) / 255;
    const k = 1 - Math.max(rn, gn, bn);
    if (k >= 1) return { c: 0, m: 0, y: 0, k: 100 };
    return {
        c: Math.round(((1 - rn - k) / (1 - k)) * 100),
        m: Math.round(((1 - gn - k) / (1 - k)) * 100),
        y: Math.round(((1 - bn - k) / (1 - k)) * 100),
        k: Math.round(k * 100),
    };
}
