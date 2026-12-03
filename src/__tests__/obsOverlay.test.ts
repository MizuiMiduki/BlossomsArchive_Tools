import { describe, it, expect } from "vitest";
import {
    DEFAULT_OBS_CONFIG,
    parseObsOverlayParams,
    buildObsOverlayUrl,
    formatClockStrings,
    formatCountdownMMSS,
    buildOverlayPanelStyle,
} from "../utils/obsOverlay";

describe("obsOverlay utilities", () => {
    it("parses URL parameters safely and clamps invalid values", () => {
        const parsed = parseObsOverlayParams(
            "?obs=1&mode=timer&font=mono&accent=%23e11d74&bg=%23111827&text=%23ffffff&bgAlpha=90&minutes=15&showSeconds=0",
        );
        expect(parsed.obsMode).toBe(true);
        expect(parsed.mode).toBe("timer");
        expect(parsed.font).toBe("mono");
        expect(parsed.accentColor).toBe("#e11d74");
        expect(parsed.bgAlphaPercent).toBe(90);
        expect(parsed.timerMinutes).toBe(15);
        expect(parsed.showSeconds).toBe(false);

        const fallback = parseObsOverlayParams("?mode=unknown&accent=javascript:alert(1)&minutes=999");
        expect(fallback.mode).toBe(DEFAULT_OBS_CONFIG.mode);
        expect(fallback.accentColor).toBe(DEFAULT_OBS_CONFIG.accentColor);
        expect(fallback.timerMinutes).toBe(180);
    });

    it("roundtrips config through buildObsOverlayUrl and parseObsOverlayParams", () => {
        const url = buildObsOverlayUrl("https://tools.blossomsarchive.com/obs-overlay", {
            ...DEFAULT_OBS_CONFIG,
            mode: "comment",
            widgets: ["comment", "clock"],
            font: "hud_tech",
            commentTitle: "CHAT BOX",
            bgAlphaPercent: 65,
        });
        expect(url).toContain("obs=1");
        expect(url).toContain("order=comment%2Cclock");
        const query = url.split("?")[1];
        const parsed = parseObsOverlayParams(query);
        expect(parsed.obsMode).toBe(true);
        expect(parsed.widgets).toEqual(["comment", "clock"]);
        expect(parsed.font).toBe("hud_tech");
        expect(parsed.commentTitle).toBe("CHAT BOX");
        expect(parsed.bgAlphaPercent).toBe(65);
    });

    it("formats clock, countdown, and panel styles", () => {
        const d = new Date(2026, 11, 4, 9, 5, 7);
        expect(formatClockStrings(d, true)).toEqual({
            dateLabel: "2026/12/04 (金)",
            timeLabel: "09:05:07",
        });
        expect(formatClockStrings(d, false).timeLabel).toBe("09:05");
        expect(formatCountdownMMSS(125)).toBe("02:05");

        const style = buildOverlayPanelStyle(DEFAULT_OBS_CONFIG);
        expect(style["background-color"]).toContain("rgba(");
        expect(style.border).toContain(DEFAULT_OBS_CONFIG.accentColor);
    });
});
