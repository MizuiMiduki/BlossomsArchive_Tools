import { describe, it, expect, vi, afterEach } from "vitest";
import {
    SNS_SPECS,
    getSnsSpec,
    renderCroppedImageToCanvas,
    exportCroppedCanvasDownload,
} from "../utils/snsAvatarChecker";

describe("snsAvatarChecker utilities", () => {
    afterEach(() => {
        vi.restoreAllMocks();
    });

    it("includes X, Bluesky, Misskey, Threads, Mastodon, and LINE specs", () => {
        expect(SNS_SPECS.map((s) => s.id)).toEqual([
            "x",
            "bluesky",
            "misskey",
            "threads",
            "mastodon",
            "line",
        ]);
        expect(getSnsSpec("x").headerWidth).toBe(1500);
        expect(getSnsSpec("x").headerHeight).toBe(500);
        expect(getSnsSpec("threads").hasHeader).toBe(false);
        expect(getSnsSpec("line").headerWidth).toBe(1080);
        expect(getSnsSpec("line").headerHeight).toBe(1920);
    });

    it("renders cropped image to canvas and downloads repeatedly", async () => {
        const mockCtx = {
            clearRect: vi.fn(),
            save: vi.fn(),
            restore: vi.fn(),
            beginPath: vi.fn(),
            moveTo: vi.fn(),
            lineTo: vi.fn(),
            quadraticCurveTo: vi.fn(),
            closePath: vi.fn(),
            clip: vi.fn(),
            drawImage: vi.fn(),
        } as unknown as CanvasRenderingContext2D;
        vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(mockCtx);
        vi.spyOn(HTMLCanvasElement.prototype, "toBlob").mockImplementation((cb) => {
            cb(new Blob(["png"], { type: "image/png" }));
        });
        let seq = 0;
        if (!URL.createObjectURL) {
            URL.createObjectURL = vi.fn(() => `blob:http://localhost/av-${++seq}`);
        } else {
            vi.spyOn(URL, "createObjectURL").mockImplementation(
                () => `blob:http://localhost/av-${++seq}`,
            );
        }
        if (!URL.revokeObjectURL) {
            URL.revokeObjectURL = vi.fn();
        } else {
            vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});
        }
        const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});

        const img = {
            naturalWidth: 800,
            naturalHeight: 800,
            width: 800,
            height: 800,
        } as unknown as HTMLImageElement;

        const canvas = document.createElement("canvas");
        renderCroppedImageToCanvas(canvas, img, 400, 400, { zoom: 1.2, offsetX: 5, offsetY: -5 }, true);
        expect(canvas.width).toBe(400);
        expect(canvas.height).toBe(400);

        const ok1 = await exportCroppedCanvasDownload(img, 400, 400, { zoom: 1, offsetX: 0, offsetY: 0 }, "icon.png", false);
        const ok2 = await exportCroppedCanvasDownload(img, 400, 400, { zoom: 1, offsetX: 0, offsetY: 0 }, "icon.png", false);
        expect(ok1).toBe(true);
        expect(ok2).toBe(true);
        expect(clickSpy).toHaveBeenCalledTimes(2);
    });
});
