import { describe, it, expect } from "vitest";
import { convertRoomArea } from "../utils/roomSizeCalculator";

describe("roomSizeCalculator utils", () => {
    it("8畳を不動産標準(1.62㎡)で㎡・坪・残りスペースへ換算できること", () => {
        const res = convertRoomArea(8, "tatami", "fudosan", 3.2);
        expect(res.sqm).toBeCloseTo(12.96, 2);
        expect(res.tatami).toBeCloseTo(8, 2);
        expect(res.freeSqm).toBeCloseTo(9.76, 2);
    });
});
