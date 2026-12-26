import { ID_PHOTO_PRESETS } from "./idPhotoMaker";
import { PDF_COMPRESSION_PRESETS, type PdfCompressionPresetId } from "./pdfCompressor";

const ID_PHOTO_PRESET_IDS = new Set<string>(ID_PHOTO_PRESETS.map((p) => p.id));
const PDF_PRESET_IDS = new Set<string>(PDF_COMPRESSION_PRESETS.map((p) => p.id));

const IMAGE_SIZE_PRESET_MAP: Record<string, { value: number; unit: "KB" | "MB" }> = {
    "50kb": { value: 50, unit: "KB" },
    "100kb": { value: 100, unit: "KB" },
    "200kb": { value: 200, unit: "KB" },
    "500kb": { value: 500, unit: "KB" },
    "1mb": { value: 1, unit: "MB" },
    "2mb": { value: 2, unit: "MB" },
    "5mb": { value: 5, unit: "MB" },
};

const PDF_ALIAS_MAP: Record<string, PdfCompressionPresetId> = {
    email: "light",
    web: "light",
    light: "light",
    balanced: "balanced",
    high: "high",
    hq: "high",
};

export function resolveIdPhotoPresetFromSearch(search: string): string | null {
    if (!search) return null;
    try {
        const raw = new URLSearchParams(search).get("preset")?.trim().toLowerCase() ?? "";
        if (!raw) return null;
        if (raw === "mynumber") return "passport";
        return ID_PHOTO_PRESET_IDS.has(raw) ? raw : null;
    } catch {
        return null;
    }
}

export function resolvePdfPresetFromSearch(search: string): PdfCompressionPresetId | null {
    if (!search) return null;
    try {
        const raw = new URLSearchParams(search).get("preset")?.trim().toLowerCase() ?? "";
        if (!raw) return null;
        const mapped = PDF_ALIAS_MAP[raw] ?? raw;
        return PDF_PRESET_IDS.has(mapped) ? (mapped as PdfCompressionPresetId) : null;
    } catch {
        return null;
    }
}

export function resolveQrPresetFromSearch(search: string): "text" | "wifi" | null {
    if (!search) return null;
    try {
        const raw = new URLSearchParams(search).get("preset")?.trim().toLowerCase() ?? "";
        if (raw === "wifi") return "wifi";
        if (raw === "text" || raw === "url") return "text";
        return null;
    } catch {
        return null;
    }
}

export function resolveImageSizePresetFromSearch(
    search: string,
): { value: number; unit: "KB" | "MB" } | null {
    if (!search) return null;
    try {
        const raw = new URLSearchParams(search).get("preset")?.trim().toLowerCase() ?? "";
        if (!raw || !Object.prototype.hasOwnProperty.call(IMAGE_SIZE_PRESET_MAP, raw)) {
            return null;
        }
        return IMAGE_SIZE_PRESET_MAP[raw];
    } catch {
        return null;
    }
}
