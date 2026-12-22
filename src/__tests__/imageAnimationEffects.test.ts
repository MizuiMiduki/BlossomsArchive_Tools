import { describe, it, expect, vi, beforeEach } from "vitest";
import {
    IMAGE_EFFECT_PRESETS,
    getEffectDelayMs,
    renderEffectFrame,
    generateAnimatedEffectGif,
} from "../utils/imageAnimationEffects";

describe("imageAnimationEffects utility", () => {
    beforeEach(() => {
        const w = 160;
        const h = 160;
        vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({
            clearRect: vi.fn(),
            drawImage: vi.fn(),
            fillRect: vi.fn(),
            save: vi.fn(),
            restore: vi.fn(),
            beginPath: vi.fn(),
            closePath: vi.fn(),
            moveTo: vi.fn(),
            lineTo: vi.fn(),
            bezierCurveTo: vi.fn(),
            ellipse: vi.fn(),
            arc: vi.fn(),
            fill: vi.fn(),
            stroke: vi.fn(),
            translate: vi.fn(),
            rotate: vi.fn(),
            createLinearGradient: vi.fn(() => ({
                addColorStop: vi.fn(),
            })),
            getImageData: vi.fn(() => ({
                data: new Uint8ClampedArray(w * h * 4),
            })),
        } as unknown as CanvasRenderingContext2D);
    });

    it("getEffectDelayMs が速度プリセットに応じたフレーム間隔を返すこと", () => {
        expect(getEffectDelayMs("slow")).toBeGreaterThan(getEffectDelayMs("normal"));
        expect(getEffectDelayMs("normal")).toBeGreaterThan(getEffectDelayMs("fast"));
    });

    it("すべてのエフェクトプリセットで renderEffectFrame が例外なく描画できること", () => {
        const canvas = document.createElement("canvas");
        const ctx = canvas.getContext("2d")!;
        const fakeSource = {} as CanvasImageSource;

        for (const preset of IMAGE_EFFECT_PRESETS) {
            expect(() =>
                renderEffectFrame(ctx, fakeSource, 320, 320, 160, 160, preset.id, 0.35, "normal"),
            ).not.toThrow();
        }
    });

    it("generateAnimatedEffectGif が有効なGIF89aヘッダのBlobを生成すること", async () => {
        const fakeSource = {} as CanvasImageSource;
        const blob = generateAnimatedEffectGif(fakeSource, 320, 320, {
            effect: "sparkle",
            maxSize: 160,
            intensity: "normal",
            speed: "normal",
            frameCount: 8,
        });
        expect(blob.type).toBe("image/gif");
        const buf = new Uint8Array(await blob.arrayBuffer());
        const header = String.fromCharCode(...buf.slice(0, 6));
        expect(header).toBe("GIF89a");
    });
});
