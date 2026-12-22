import { describe, it, expect, vi, beforeEach } from "vitest";
import {
    ID_PHOTO_PRESETS,
    mmToPx,
    computeLPrintGrid,
    renderIdPhotoCanvas,
    renderLPrintSheetCanvas,
} from "../utils/idPhotoMaker";

describe("idPhotoMaker utility", () => {
    beforeEach(() => {
        vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({
            fillStyle: "",
            strokeStyle: "",
            lineWidth: 1,
            filter: "",
            fillRect: vi.fn(),
            strokeRect: vi.fn(),
            drawImage: vi.fn(),
            save: vi.fn(),
            restore: vi.fn(),
        } as unknown as CanvasRenderingContext2D);
    });

    it("mmToPx が 300DPI の寸法を正確かつ安全に変換すること", () => {
        expect(mmToPx(25.4, 300)).toBe(300);
        expect(mmToPx(30, 300)).toBe(354);
        expect(mmToPx(40, 300)).toBe(472);
        expect(mmToPx(Number.NaN, 300)).toBe(1);
        expect(mmToPx(-10, 300)).toBe(1);
    });

    it("computeLPrintGrid が L判シートに 4枚・6枚 の配置座標を重複なく生成すること", () => {
        const resume = ID_PHOTO_PRESETS[0];
        const grid4 = computeLPrintGrid(resume, 4, 300);
        expect(grid4.sheetWidth).toBe(mmToPx(127, 300));
        expect(grid4.sheetHeight).toBe(mmToPx(89, 300));
        expect(grid4.positions).toHaveLength(4);

        const grid6 = computeLPrintGrid(resume, 6, 300);
        expect(grid6.positions).toHaveLength(6);
        expect(grid6.positions[1].x).toBeGreaterThan(grid6.positions[0].x);
        expect(grid6.positions[3].y).toBeGreaterThan(grid6.positions[0].y);
    });

    it("renderIdPhotoCanvas と renderLPrintSheetCanvas が正しい出力キャンバスを生成すること", () => {
        const resume = ID_PHOTO_PRESETS[0];
        const fakeImg = {} as CanvasImageSource;
        const single = renderIdPhotoCanvas(fakeImg, 1200, 1600, resume, {
            zoom: 1.2,
            offsetX: 0,
            offsetY: -10,
            brightness: 105,
            contrast: 100,
            bgColor: "#dbeafe",
        });
        expect(single.width).toBe(mmToPx(30, 300));
        expect(single.height).toBe(mmToPx(40, 300));

        const sheet = renderLPrintSheetCanvas(single, resume, 6);
        expect(sheet.width).toBe(mmToPx(127, 300));
        expect(sheet.height).toBe(mmToPx(89, 300));
    });
});
