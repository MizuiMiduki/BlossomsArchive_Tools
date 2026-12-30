export function clampSvgScale(val: number): number {
    if (!Number.isFinite(val)) return 2;
    return Math.min(16, Math.max(1, Math.round(val * 10) / 10));
}

export function extractSvgBaseDimensions(svgText: string): { width: number; height: number } {
    const vbMatch = svgText.match(/viewBox\s*=\s*["']\s*([-\d.]+)\s+([-\d.]+)\s+([\d.]+)\s+([\d.]+)\s*["']/i);
    if (vbMatch) {
        const w = Number(vbMatch[3]);
        const h = Number(vbMatch[4]);
        if (Number.isFinite(w) && Number.isFinite(h) && w > 0 && h > 0) {
            return { width: Math.round(w), height: Math.round(h) };
        }
    }
    const wMatch = svgText.match(/\bwidth\s*=\s*["']\s*([\d.]+)(?:px)?\s*["']/i);
    const hMatch = svgText.match(/\bheight\s*=\s*["']\s*([\d.]+)(?:px)?\s*["']/i);
    const w = wMatch ? Number(wMatch[1]) : 512;
    const h = hMatch ? Number(hMatch[1]) : 512;
    return {
        width: Number.isFinite(w) && w > 0 ? Math.round(w) : 512,
        height: Number.isFinite(h) && h > 0 ? Math.round(h) : 512,
    };
}

export function sanitizeSvgForRaster(svgText: string): string {
    // XML パーサーで安全に検証し、<script> 要素や on* ハンドラを除去する
    const parser = new DOMParser();
    const doc = parser.parseFromString(svgText, "image/svg+xml");
    const root = doc.documentElement;
    if (!root || root.nodeName.toLowerCase() !== "svg" || doc.querySelector("parsererror")) {
        throw new Error("有効な SVG データではありません。");
    }
    for (const script of Array.from(doc.querySelectorAll("script"))) {
        script.remove();
    }
    for (const el of Array.from(doc.querySelectorAll("*"))) {
        for (const attr of Array.from(el.attributes)) {
            const name = attr.name.toLowerCase();
            const val = attr.value.trim().toLowerCase();
            if (name.startsWith("on") || val.startsWith("javascript:")) {
                el.removeAttribute(attr.name);
            }
        }
    }
    if (!root.getAttribute("xmlns")) {
        root.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    }
    return new XMLSerializer().serializeToString(doc);
}

export function buildSvgOutputFilename(originalName: string, ext: "png" | "webp"): string {
    const base = (originalName || "vector").replace(/\.[^.]+$/, "") || "vector";
    return `${base}.${ext}`;
}
