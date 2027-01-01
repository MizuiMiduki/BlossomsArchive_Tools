export type CssGenMode = "gradient" | "shadow";

export function clampRange(val: number, min: number, max: number, fallback: number): number {
    if (!Number.isFinite(val)) return fallback;
    return Math.min(max, Math.max(min, Math.round(val)));
}

export function hexToRgba(hex: string, opacityPercent: number): string {
    const clean = hex.trim().replace(/^#/, "");
    const alpha = clampRange(opacityPercent, 0, 100, 20) / 100;
    if (!/^[0-9a-fA-F]{6}$/.test(clean)) {
        return `rgba(15, 23, 42, ${alpha.toFixed(2)})`;
    }
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(2)})`;
}

export function buildLinearGradientCss(
    angleDeg: number,
    color1: string,
    color2: string,
    color3?: string,
): string {
    const deg = clampRange(angleDeg, 0, 360, 135);
    const c1 = color1 || "#6366f1";
    const c2 = color2 || "#ec4899";
    const stops = color3 && color3.trim() ? `${c1}, ${c2}, ${color3}` : `${c1}, ${c2}`;
    return `background: linear-gradient(${deg}deg, ${stops});`;
}

export function buildBoxShadowCss(
    offsetX: number,
    offsetY: number,
    blur: number,
    spread: number,
    colorHex: string,
    opacityPercent: number,
    inset = false,
): string {
    const x = clampRange(offsetX, -100, 100, 0);
    const y = clampRange(offsetY, -100, 100, 12);
    const b = clampRange(blur, 0, 150, 28);
    const s = clampRange(spread, -50, 50, -4);
    const rgba = hexToRgba(colorHex, opacityPercent);
    const prefix = inset ? "inset " : "";
    return `box-shadow: ${prefix}${x}px ${y}px ${b}px ${s}px ${rgba};`;
}
