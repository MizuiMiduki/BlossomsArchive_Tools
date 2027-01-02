export interface PickedColorInfo {
    hex: string;
    rgb: string;
    hsl: string;
    r: number;
    g: number;
    b: number;
    textColor: "#ffffff" | "#111827";
}

function clampByte(n: number): number {
    if (!Number.isFinite(n)) return 0;
    return Math.min(255, Math.max(0, Math.round(n)));
}

export function rgbToHex(r: number, g: number, b: number): string {
    const toHex = (v: number) => clampByte(v).toString(16).padStart(2, "0");
    return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
}

export function rgbToHslString(r: number, g: number, b: number): string {
    const rn = clampByte(r) / 255;
    const gn = clampByte(g) / 255;
    const bn = clampByte(b) / 255;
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

    return `hsl(${Math.round(h * 360)}, ${Math.round(s * 100)}%, ${Math.round(l * 100)}%)`;
}

export function buildPickedColorInfo(r: number, g: number, b: number): PickedColorInfo {
    const cr = clampByte(r);
    const cg = clampByte(g);
    const cb = clampByte(b);
    const lum = (0.299 * cr + 0.587 * cg + 0.114 * cb) / 255;
    return {
        hex: rgbToHex(cr, cg, cb),
        rgb: `rgb(${cr}, ${cg}, ${cb})`,
        hsl: rgbToHslString(cr, cg, cb),
        r: cr,
        g: cg,
        b: cb,
        textColor: lum > 0.6 ? "#111827" : "#ffffff",
    };
}

export function extractDominantColorsFromRgba(
    data: Uint8ClampedArray,
    maxColors = 6,
): PickedColorInfo[] {
    const buckets = new Map<string, { count: number; rSum: number; gSum: number; bSum: number }>();
    const totalPixels = Math.floor(data.length / 4);
    const stride = Math.max(1, Math.floor(totalPixels / 4000));

    for (let i = 0; i < totalPixels; i += stride) {
        const idx = i * 4;
        const a = data[idx + 3];
        if (a < 128) continue;
        const r = data[idx];
        const g = data[idx + 1];
        const b = data[idx + 2];
        // Quantize to 24-step buckets to group near-identical shades
        const key = `${Math.floor(r / 24)}-${Math.floor(g / 24)}-${Math.floor(b / 24)}`;
        const entry = buckets.get(key) ?? { count: 0, rSum: 0, gSum: 0, bSum: 0 };
        entry.count += 1;
        entry.rSum += r;
        entry.gSum += g;
        entry.bSum += b;
        buckets.set(key, entry);
    }

    return Array.from(buckets.values())
        .sort((a, b) => b.count - a.count)
        .slice(0, Math.max(1, Math.min(12, maxColors)))
        .map((e) =>
            buildPickedColorInfo(
                e.rSum / e.count,
                e.gSum / e.count,
                e.bSum / e.count,
            ),
        );
}
