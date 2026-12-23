import type { Layer, Psd } from "ag-psd";

export interface PsdLayerNode {
    id: string;
    name: string;
    isGroup: boolean;
    visible: boolean;
    opacity: number;
    depth: number;
    layer: Layer;
    children: PsdLayerNode[];
}

export interface PsdVariationPreset {
    id: string;
    name: string;
    visibilityMap: Record<string, boolean>;
}

export type PsdExportFormat = "image/png" | "image/webp" | "image/jpeg";

/**
 * Parses a PSD ArrayBuffer client-side using ag-psd (dynamically loaded on demand).
 */
export async function parsePsdBuffer(buffer: ArrayBuffer): Promise<Psd> {
    const { readPsd } = await import("ag-psd");
    return readPsd(buffer, { skipThumbnail: true });
}

function buildNodes(layers: Layer[] | undefined, prefix: string, depth: number): PsdLayerNode[] {
    if (!layers || layers.length === 0) return [];
    return layers.map((layer, index) => {
        const id = prefix ? `${prefix}.${index}` : `${index}`;
        const children = buildNodes(layer.children, id, depth + 1);
        const opacity =
            typeof layer.opacity === "number" && Number.isFinite(layer.opacity)
                ? Math.min(1, Math.max(0, layer.opacity))
                : 1;
        return {
            id,
            name: layer.name || `レイヤー ${index + 1}`,
            isGroup: Boolean(layer.children && layer.children.length > 0),
            visible: !layer.hidden,
            opacity,
            depth,
            layer,
            children,
        };
    });
}

/**
 * Extracts a structured layer tree from a parsed PSD document.
 */
export function extractLayerTree(psd: Psd): PsdLayerNode[] {
    return buildNodes(psd.children, "", 0);
}

/**
 * Flattens the layer tree in UI display order (top-most layer first, matching Photoshop).
 */
export function flattenLayerTreeForDisplay(nodes: PsdLayerNode[]): PsdLayerNode[] {
    const out: PsdLayerNode[] = [];
    for (let i = nodes.length - 1; i >= 0; i--) {
        const node = nodes[i];
        out.push(node);
        if (node.children.length > 0) {
            out.push(...flattenLayerTreeForDisplay(node.children));
        }
    }
    return out;
}

/**
 * Collects a flat map of layer id -> visibility.
 */
export function snapshotVisibilityMap(nodes: PsdLayerNode[]): Record<string, boolean> {
    const map: Record<string, boolean> = {};
    const walk = (list: PsdLayerNode[]) => {
        for (const node of list) {
            map[node.id] = node.visible;
            if (node.children.length > 0) walk(node.children);
        }
    };
    walk(nodes);
    return map;
}

/**
 * Applies a visibility snapshot back onto a layer tree.
 */
export function applyVisibilityMap(
    nodes: PsdLayerNode[],
    visibilityMap: Record<string, boolean>,
): PsdLayerNode[] {
    return nodes.map((node) => ({
        ...node,
        visible:
            Object.prototype.hasOwnProperty.call(visibilityMap, node.id)
                ? Boolean(visibilityMap[node.id])
                : node.visible,
        children:
            node.children.length > 0
                ? applyVisibilityMap(node.children, visibilityMap)
                : node.children,
    }));
}

/**
 * Toggles or sets visibility of a specific layer node by id.
 */
export function toggleLayerVisibility(
    nodes: PsdLayerNode[],
    targetId: string,
    nextVisible?: boolean,
): PsdLayerNode[] {
    return nodes.map((node) => {
        if (node.id === targetId) {
            return {
                ...node,
                visible: nextVisible !== undefined ? nextVisible : !node.visible,
            };
        }
        if (node.children.length > 0) {
            return {
                ...node,
                children: toggleLayerVisibility(node.children, targetId, nextVisible),
            };
        }
        return node;
    });
}

/**
 * Turns ON targetId and turns OFF all its direct siblings (ideal for expression/face diffs).
 */
export function setExclusiveSiblingVisible(
    nodes: PsdLayerNode[],
    targetId: string,
): PsdLayerNode[] {
    const hasDirectTarget = nodes.some((n) => n.id === targetId);
    if (hasDirectTarget) {
        return nodes.map((n) => ({
            ...n,
            visible: n.id === targetId,
        }));
    }
    return nodes.map((n) => {
        if (n.children.length > 0) {
            return {
                ...n,
                children: setExclusiveSiblingVisible(n.children, targetId),
            };
        }
        return n;
    });
}

/**
 * Finds layer groups that contain at least 2 child layers (candidate expression diff groups).
 */
export function findVariationGroups(nodes: PsdLayerNode[]): PsdLayerNode[] {
    const groups: PsdLayerNode[] = [];
    const walk = (list: PsdLayerNode[]) => {
        for (const node of list) {
            if (node.isGroup && node.children.length >= 2) {
                groups.push(node);
            }
            if (node.children.length > 0) walk(node.children);
        }
    };
    walk(nodes);
    return groups;
}

function drawVisibleNodesBottomToTop(
    ctx: CanvasRenderingContext2D,
    nodes: PsdLayerNode[],
    parentOpacity: number,
): void {
    // ag-psd stores children in bottom-to-top order (index 0 is bottom-most)
    for (const node of nodes) {
        if (!node.visible) continue;
        const effectiveOpacity = parentOpacity * node.opacity;
        if (effectiveOpacity <= 0) continue;

        if (node.isGroup) {
            drawVisibleNodesBottomToTop(ctx, node.children, effectiveOpacity);
        } else if (node.layer.canvas) {
            const left = typeof node.layer.left === "number" && Number.isFinite(node.layer.left) ? node.layer.left : 0;
            const top = typeof node.layer.top === "number" && Number.isFinite(node.layer.top) ? node.layer.top : 0;
            ctx.save();
            ctx.globalAlpha = effectiveOpacity;
            ctx.drawImage(node.layer.canvas, left, top);
            ctx.restore();
        }
    }
}

/**
 * Composites visible PSD layers onto targetCanvas (with optional background fill for JPEG).
 */
export function renderPsdCompositeToCanvas(
    psdWidth: number,
    psdHeight: number,
    nodes: PsdLayerNode[],
    targetCanvas: HTMLCanvasElement,
    options?: { scale?: number; backgroundColor?: string | null },
): void {
    const safeW = Math.max(1, Math.round(Number.isFinite(psdWidth) ? psdWidth : 1));
    const safeH = Math.max(1, Math.round(Number.isFinite(psdHeight) ? psdHeight : 1));
    const scale =
        options?.scale && Number.isFinite(options.scale) && options.scale > 0
            ? Math.min(2, Math.max(0.05, options.scale))
            : 1;

    targetCanvas.width = Math.max(1, Math.round(safeW * scale));
    targetCanvas.height = Math.max(1, Math.round(safeH * scale));

    const ctx = targetCanvas.getContext("2d");
    if (!ctx) return;

    ctx.clearRect(0, 0, targetCanvas.width, targetCanvas.height);
    if (options?.backgroundColor) {
        ctx.fillStyle = options.backgroundColor;
        ctx.fillRect(0, 0, targetCanvas.width, targetCanvas.height);
    }

    ctx.save();
    if (scale !== 1) {
        ctx.scale(scale, scale);
    }
    drawVisibleNodesBottomToTop(ctx, nodes, 1);
    ctx.restore();
}

/**
 * Sanitizes a layer or preset name into a safe filename segment.
 */
export function sanitizeFileNamePart(name: string): string {
    const cleaned = Array.from(name.trim())
        .map((ch) => ("/\\:*?\"<>|".includes(ch) || ch.charCodeAt(0) < 32 ? "_" : ch))
        .join("");
    return cleaned || "layer";
}

// --- Pure TypeScript Store-mode ZIP builder (no external dependency) ---
const CRC32_TABLE = (() => {
    const table = new Uint32Array(256);
    for (let i = 0; i < 256; i++) {
        let c = i;
        for (let j = 0; j < 8; j++) {
            c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
        }
        table[i] = c >>> 0;
    }
    return table;
})();

function crc32(bytes: Uint8Array): number {
    let crc = 0xffffffff;
    for (let i = 0; i < bytes.length; i++) {
        crc = CRC32_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
    }
    return (crc ^ 0xffffffff) >>> 0;
}

/**
 * Packages multiple files into an uncompressed (Store-mode) ZIP Blob.
 */
export function buildZipBlob(files: Array<{ name: string; data: Uint8Array }>): Blob {
    const encoder = new TextEncoder();
    const localParts: Uint8Array[] = [];
    const centralParts: Uint8Array[] = [];
    let offset = 0;

    for (const file of files) {
        const nameBytes = encoder.encode(file.name);
        const checksum = crc32(file.data);
        const size = file.data.length;

        const localHeader = new Uint8Array(30 + nameBytes.length);
        const lv = new DataView(localHeader.buffer);
        lv.setUint32(0, 0x04034b50, true); // Local file header signature
        lv.setUint16(4, 20, true); // Version needed
        lv.setUint16(6, 0x0800, true); // UTF-8 filename flag
        lv.setUint16(8, 0, true); // Compression: Store (0)
        lv.setUint16(10, 0, true); // Mod time
        lv.setUint16(12, 0, true); // Mod date
        lv.setUint32(14, checksum, true);
        lv.setUint32(18, size, true);
        lv.setUint32(22, size, true);
        lv.setUint16(26, nameBytes.length, true);
        lv.setUint16(28, 0, true);
        localHeader.set(nameBytes, 30);

        localParts.push(localHeader, file.data);

        const centralHeader = new Uint8Array(46 + nameBytes.length);
        const cv = new DataView(centralHeader.buffer);
        cv.setUint32(0, 0x02014b50, true); // Central directory header signature
        cv.setUint16(4, 20, true);
        cv.setUint16(6, 20, true);
        cv.setUint16(8, 0x0800, true);
        cv.setUint16(10, 0, true);
        cv.setUint16(12, 0, true);
        cv.setUint16(14, 0, true);
        cv.setUint32(16, checksum, true);
        cv.setUint32(20, size, true);
        cv.setUint32(24, size, true);
        cv.setUint16(28, nameBytes.length, true);
        cv.setUint16(30, 0, true);
        cv.setUint16(32, 0, true);
        cv.setUint16(34, 0, true);
        cv.setUint16(36, 0, true);
        cv.setUint32(38, 0, true);
        cv.setUint32(42, offset, true);
        centralHeader.set(nameBytes, 46);

        centralParts.push(centralHeader);
        offset += localHeader.length + size;
    }

    const centralSize = centralParts.reduce((sum, p) => sum + p.length, 0);
    const eocd = new Uint8Array(22);
    const ev = new DataView(eocd.buffer);
    ev.setUint32(0, 0x06054b50, true);
    ev.setUint16(4, 0, true);
    ev.setUint16(6, 0, true);
    ev.setUint16(8, files.length, true);
    ev.setUint16(10, files.length, true);
    ev.setUint32(12, centralSize, true);
    ev.setUint32(16, offset, true);
    ev.setUint16(20, 0, true);

    const blobParts = [...localParts, ...centralParts, eocd].map(
        (chunk) => new Uint8Array(chunk),
    );
    return new Blob(blobParts, { type: "application/zip" });
}
