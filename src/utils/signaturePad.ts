export interface SignaturePoint {
    x: number;
    y: number;
}

export interface SignatureStroke {
    points: SignaturePoint[];
    color: string;
    width: number;
}

export interface SignatureInkPreset {
    id: string;
    label: string;
    hex: string;
}

export const SIGNATURE_INK_COLORS: SignatureInkPreset[] = [
    { id: "black", label: "黒インク", hex: "#111827" },
    { id: "blue", label: "青インク", hex: "#1d4ed8" },
    { id: "red", label: "朱色", hex: "#dc2626" },
    { id: "white", label: "白インク", hex: "#ffffff" },
];

export function clampSignatureNumber(
    val: number,
    min: number,
    max: number,
    fallback: number,
): number {
    if (!Number.isFinite(val)) return fallback;
    return Math.max(min, Math.min(max, val));
}

export function renderSignatureStrokes(
    ctx: CanvasRenderingContext2D,
    strokes: SignatureStroke[],
    width: number,
    height: number,
    backgroundColor: string | null = null,
): void {
    ctx.clearRect(0, 0, width, height);
    if (backgroundColor) {
        ctx.fillStyle = backgroundColor;
        ctx.fillRect(0, 0, width, height);
    }

    for (const stroke of strokes) {
        if (stroke.points.length === 0) continue;
        ctx.save();
        ctx.strokeStyle = stroke.color;
        ctx.fillStyle = stroke.color;
        ctx.lineWidth = clampSignatureNumber(stroke.width, 1, 32, 4);
        ctx.lineCap = "round";
        ctx.lineJoin = "round";

        if (stroke.points.length === 1) {
            const p = stroke.points[0];
            ctx.beginPath();
            ctx.arc(p.x, p.y, ctx.lineWidth / 2, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
            continue;
        }

        ctx.beginPath();
        ctx.moveTo(stroke.points[0].x, stroke.points[0].y);
        for (let i = 1; i < stroke.points.length - 1; i++) {
            const curr = stroke.points[i];
            const next = stroke.points[i + 1];
            const midX = (curr.x + next.x) / 2;
            const midY = (curr.y + next.y) / 2;
            ctx.quadraticCurveTo(curr.x, curr.y, midX, midY);
        }
        const last = stroke.points[stroke.points.length - 1];
        ctx.lineTo(last.x, last.y);
        ctx.stroke();
        ctx.restore();
    }
}

export function computeSignatureBounds(
    strokes: SignatureStroke[],
    padding = 16,
): { minX: number; minY: number; width: number; height: number } | null {
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    let maxHalfStroke = 0;

    for (const s of strokes) {
        maxHalfStroke = Math.max(maxHalfStroke, clampSignatureNumber(s.width, 1, 32, 4) / 2);
        for (const p of s.points) {
            if (!Number.isFinite(p.x) || !Number.isFinite(p.y)) continue;
            if (p.x < minX) minX = p.x;
            if (p.y < minY) minY = p.y;
            if (p.x > maxX) maxX = p.x;
            if (p.y > maxY) maxY = p.y;
        }
    }

    if (!Number.isFinite(minX) || !Number.isFinite(minY)) return null;
    const pad = clampSignatureNumber(padding, 0, 100, 16) + maxHalfStroke;
    const x0 = Math.max(0, Math.floor(minX - pad));
    const y0 = Math.max(0, Math.floor(minY - pad));
    const w = Math.max(8, Math.ceil(maxX + pad) - x0);
    const h = Math.max(8, Math.ceil(maxY + pad) - y0);
    return { minX: x0, minY: y0, width: w, height: h };
}
