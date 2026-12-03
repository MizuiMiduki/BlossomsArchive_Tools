import { describe, it, expect, vi, afterEach } from "vitest";
import {
    ASPECT_RATIO_OPTIONS,
    COLOR_PALETTE_PRESETS,
    normalizeHexColor,
    getContrastTextColor,
    derivePaletteFromCustom,
    clampFinite,
    getAspectRatioOption,
} from "../utils/snsCardCanvas";
import {
    PROFILE_PURPOSES,
    PROFILE_DESIGNS,
    getProfilePurposeDefinition,
    cloneProfileTemplateData,
    renderProfileCardToCanvas,
} from "../utils/snsProfileMaker";
import {
    ANNOUNCEMENT_PURPOSES,
    ANNOUNCEMENT_DESIGNS,
    getAnnouncementPurposeDefinition,
    cloneAnnouncementTemplateData,
    renderAnnouncementCardToCanvas,
} from "../utils/snsAnnouncementMaker";
import {
    isValidMisskeyHost,
    parseMisskeyInput,
    validateHttpsImageUrl,
    extractHashtagsFromText,
    fetchMisskeyUserProfile,
    fetchMisskeyNote,
} from "../utils/misskeyApi";

function createMockCanvasContext(): CanvasRenderingContext2D {
    return {
        clearRect: vi.fn(),
        fillRect: vi.fn(),
        strokeRect: vi.fn(),
        beginPath: vi.fn(),
        closePath: vi.fn(),
        moveTo: vi.fn(),
        lineTo: vi.fn(),
        quadraticCurveTo: vi.fn(),
        arc: vi.fn(),
        fill: vi.fn(),
        stroke: vi.fn(),
        clip: vi.fn(),
        save: vi.fn(),
        restore: vi.fn(),
        fillText: vi.fn(),
        drawImage: vi.fn(),
        setLineDash: vi.fn(),
        measureText: vi.fn((text: string) => ({ width: text.length * 14 })),
        createLinearGradient: vi.fn(() => ({
            addColorStop: vi.fn(),
        })),
    } as unknown as CanvasRenderingContext2D;
}

describe("snsCardCanvas utilities", () => {
    it("normalizes 3-digit and 6-digit hex colors and falls back safely", () => {
        expect(normalizeHexColor("#AbC", "#000000")).toBe("#aabbcc");
        expect(normalizeHexColor(" #123456 ", "#000000")).toBe("#123456");
        expect(normalizeHexColor("invalid", "#ff0000")).toBe("#ff0000");
    });

    it("computes high-contrast text color for light and dark backgrounds", () => {
        expect(getContrastTextColor("#ffffff")).toBe("#111827");
        expect(getContrastTextColor("#0f172a")).toBe("#ffffff");
    });

    it("derives custom palette and clamps finite numbers safely", () => {
        const custom = derivePaletteFromCustom("#e11d74", "#0f172a", "#f8fafc");
        expect(custom.id).toBe("custom");
        expect(custom.accent).toBe("#e11d74");
        expect(clampFinite(Number.NaN, 0.5, 2.0, 1.0)).toBe(1.0);
        expect(clampFinite(5, 0.5, 2.0, 1.0)).toBe(2.0);
        expect(getAspectRatioOption("16:9").width).toBe(1600);
        expect(ASPECT_RATIO_OPTIONS.length).toBe(3);
        expect(COLOR_PALETTE_PRESETS.length).toBeGreaterThanOrEqual(8);
    });
});

describe("snsProfileMaker & snsAnnouncementMaker rendering", () => {
    it("renders all profile purpose/design/aspect combinations without throwing", () => {
        const canvas = document.createElement("canvas");
        const ctx = createMockCanvasContext();
        vi.spyOn(canvas, "getContext").mockReturnValue(ctx);

        for (const purpose of PROFILE_PURPOSES) {
            const def = getProfilePurposeDefinition(purpose.id);
            const cloned = cloneProfileTemplateData(def.defaultData);
            for (const design of PROFILE_DESIGNS) {
                for (const ratio of ASPECT_RATIO_OPTIONS) {
                    renderProfileCardToCanvas(canvas, {
                        purpose: purpose.id,
                        design: design.id,
                        aspectRatio: ratio.id,
                        palette: COLOR_PALETTE_PRESETS[0],
                        data: cloned,
                        avatarImage: null,
                        avatarZoom: 1,
                        avatarOffsetX: 0,
                        avatarOffsetY: 0,
                        showWatermark: true,
                    });
                    expect(canvas.width).toBe(ratio.width);
                    expect(canvas.height).toBe(ratio.height);
                }
            }
        }
    });

    it("renders all announcement purpose/design/aspect combinations without throwing", () => {
        const canvas = document.createElement("canvas");
        const ctx = createMockCanvasContext();
        vi.spyOn(canvas, "getContext").mockReturnValue(ctx);

        for (const purpose of ANNOUNCEMENT_PURPOSES) {
            const def = getAnnouncementPurposeDefinition(purpose.id);
            const cloned = cloneAnnouncementTemplateData(def.defaultData);
            for (const design of ANNOUNCEMENT_DESIGNS) {
                for (const ratio of ASPECT_RATIO_OPTIONS) {
                    renderAnnouncementCardToCanvas(canvas, {
                        purpose: purpose.id,
                        design: design.id,
                        aspectRatio: ratio.id,
                        palette: COLOR_PALETTE_PRESETS[1],
                        data: cloned,
                        coverImage: null,
                        imageZoom: 1,
                        imageOffsetX: 0,
                        imageOffsetY: 0,
                        showWatermark: true,
                    });
                    expect(canvas.width).toBe(ratio.width);
                    expect(canvas.height).toBe(ratio.height);
                }
            }
        }
    });
});

describe("misskeyApi utilities", () => {
    afterEach(() => {
        vi.restoreAllMocks();
    });

    it("parses Misskey user handles, profile URLs, and note URLs safely", () => {
        expect(parseMisskeyInput("@alice@misskey.io")).toEqual({
            kind: "user",
            host: "misskey.io",
            username: "alice",
        });
        expect(parseMisskeyInput("https://misskey.design/@bob")).toEqual({
            kind: "user",
            host: "misskey.design",
            username: "bob",
        });
        expect(parseMisskeyInput("https://misskey.io/notes/9abc1234")).toEqual({
            kind: "note",
            host: "misskey.io",
            noteId: "9abc1234",
        });
        expect(parseMisskeyInput("http://misskey.io/@alice")).toBeNull();
        expect(isValidMisskeyHost("localhost")).toBe(false);
        expect(validateHttpsImageUrl("javascript:alert(1)")).toBeNull();
        expect(validateHttpsImageUrl("https://cdn.misskey.io/avatar.png")).toBe(
            "https://cdn.misskey.io/avatar.png",
        );
    });

    it("extracts unique hashtags from bio text", () => {
        expect(extractHashtagsFromText("推し活中 #推し活 #カメラ #推し活")).toEqual([
            "推し活",
            "カメラ",
        ]);
    });

    it("fetches Misskey user profile and note via API", async () => {
        const fetchMock = vi
            .fn()
            .mockResolvedValueOnce({
                ok: true,
                json: async () => ({
                    id: "u1",
                    username: "alice",
                    name: "Alice",
                    description: "Hello #misskey",
                    avatarUrl: "https://misskey.io/avatar.png",
                    bannerUrl: null,
                    fields: [{ name: "Camera", value: "35mm" }],
                    followersCount: 120,
                    followingCount: 30,
                    notesCount: 500,
                }),
            })
            .mockResolvedValueOnce({
                ok: true,
                json: async () => ({
                    id: "n1",
                    text: "新刊のお知らせ\nよろしくお願いします",
                    createdAt: "2026-12-01T12:00:00.000Z",
                    tags: ["新刊"],
                    files: [
                        {
                            type: "image/png",
                            url: "https://misskey.io/files/sample.png",
                        },
                    ],
                    user: {
                        username: "alice",
                        name: "Alice",
                        avatarUrl: "https://misskey.io/avatar.png",
                    },
                }),
            });
        vi.stubGlobal("fetch", fetchMock);

        const profile = await fetchMisskeyUserProfile("misskey.io", "alice");
        expect(profile.name).toBe("Alice");
        expect(profile.fields).toEqual([{ name: "Camera", value: "35mm" }]);

        const note = await fetchMisskeyNote("misskey.io", "9abc1234");
        expect(note.text).toContain("新刊のお知らせ");
        expect(note.imageUrl).toBe("https://misskey.io/files/sample.png");
    });
});
