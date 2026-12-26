import { describe, it, expect } from "vitest";
import {
    resolveIdPhotoPresetFromSearch,
    resolvePdfPresetFromSearch,
    resolveImageSizePresetFromSearch,
} from "../utils/toolPresets";
import { getToolGuide } from "../utils/toolGuides";
import { buildSnsShareLinks } from "../utils/snsShare";

describe("toolPresets & growth helpers", () => {
    it("resolves valid ID photo presets and rejects invalid/malicious query values", () => {
        expect(resolveIdPhotoPresetFromSearch("?preset=passport")).toBe("passport");
        expect(resolveIdPhotoPresetFromSearch("?preset=mynumber")).toBe("passport");
        expect(resolveIdPhotoPresetFromSearch("?preset=LICENSE")).toBe("license");
        expect(resolveIdPhotoPresetFromSearch("?preset=resume")).toBe("resume");
        expect(resolveIdPhotoPresetFromSearch("?preset=<script>")).toBeNull();
        expect(resolveIdPhotoPresetFromSearch("")).toBeNull();
    });

    it("resolves valid PDF compression presets and aliases", () => {
        expect(resolvePdfPresetFromSearch("?preset=email")).toBe("light");
        expect(resolvePdfPresetFromSearch("?preset=web")).toBe("light");
        expect(resolvePdfPresetFromSearch("?preset=balanced")).toBe("balanced");
        expect(resolvePdfPresetFromSearch("?preset=high")).toBe("high");
        expect(resolvePdfPresetFromSearch("?preset=unknown")).toBeNull();
    });

    it("resolves valid image target size presets", () => {
        expect(resolveImageSizePresetFromSearch("?preset=50kb")).toEqual({ value: 50, unit: "KB" });
        expect(resolveImageSizePresetFromSearch("?preset=100KB")).toEqual({ value: 100, unit: "KB" });
        expect(resolveImageSizePresetFromSearch("?preset=1mb")).toEqual({ value: 1, unit: "MB" });
        expect(resolveImageSizePresetFromSearch("?preset=2mb")).toEqual({ value: 2, unit: "MB" });
        expect(resolveImageSizePresetFromSearch("?preset=toString")).toBeNull();
        expect(resolveImageSizePresetFromSearch("?preset=999gb")).toBeNull();
    });

    it("returns structured usage guides for high-demand tools and null for unknown paths", () => {
        expect(getToolGuide("/image-compressor/")?.steps.length).toBeGreaterThanOrEqual(2);
        expect(getToolGuide("/pdf-compressor")?.tips.length).toBeGreaterThanOrEqual(2);
        expect(getToolGuide("/id-photo-maker")?.steps.length).toBeGreaterThanOrEqual(2);
        expect(getToolGuide("/nonexistent-tool")).toBeNull();
    });

    it("normalizes share URLs to canonical trailing slash", () => {
        const links = buildSnsShareLinks("テスト", "/image-compressor");
        const x = links.find((l) => l.id === "x");
        expect(x?.href).toContain(encodeURIComponent("/image-compressor/"));
        expect(x?.href).not.toContain(encodeURIComponent("/image-compressor//"));
    });
});
