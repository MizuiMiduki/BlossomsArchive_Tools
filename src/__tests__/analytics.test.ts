import { describe, it, expect, vi, afterEach } from "vitest";
import { trackEvent } from "../utils/analytics";
import { resolveQrPresetFromSearch } from "../utils/toolPresets";

describe("analytics & QR presets", () => {
    afterEach(() => {
        delete window.gtag;
    });

    it("no-ops safely when gtag is unavailable and sends valid events when loaded", () => {
        expect(() => trackEvent("tool_download", { tool: "image-compressor" })).not.toThrow();

        const spy = vi.fn();
        window.gtag = spy;
        trackEvent("tool_download", { tool: "image-compressor", preset: "100kb" });
        expect(spy).toHaveBeenCalledWith("event", "tool_download", {
            tool: "image-compressor",
            preset: "100kb",
        });

        spy.mockClear();
        trackEvent("bad event!", { x: 1 });
        expect(spy).not.toHaveBeenCalled();
    });

    it("resolves valid QR presets and ignores invalid query strings", () => {
        expect(resolveQrPresetFromSearch("?preset=wifi")).toBe("wifi");
        expect(resolveQrPresetFromSearch("?preset=URL")).toBe("text");
        expect(resolveQrPresetFromSearch("?preset=text")).toBe("text");
        expect(resolveQrPresetFromSearch("?preset=hack")).toBeNull();
    });
});
