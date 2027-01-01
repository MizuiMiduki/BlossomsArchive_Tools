import { describe, expect, it } from "vitest";
import {
    clampThumbnailNumber,
    hitTestThumbnailCharacter,
    type ThumbnailCharacterLayer,
} from "../utils/thumbnailMaker";

describe("thumbnailMaker", () => {
    it("数値クランプが NaN や範囲外を安全に補正すること", () => {
        expect(clampThumbnailNumber(Number.NaN, 0, 10, 5)).toBe(5);
        expect(clampThumbnailNumber(-10, 0, 10, 5)).toBe(0);
        expect(clampThumbnailNumber(99, 0, 10, 5)).toBe(10);
    });

    it("立ち絵レイヤーのヒットテストが前面レイヤーを優先して返すこと", () => {
        const fakeImg = {} as HTMLImageElement;
        const layers: ThumbnailCharacterLayer[] = [
            {
                id: "back",
                name: "back.png",
                imgElement: fakeImg,
                width: 400,
                height: 600,
                normX: 0.5,
                normY: 0.5,
                scale: 0.8,
                rotationDeg: 0,
                flipX: false,
                opacity: 1,
                outlinePx: 0,
                outlineColor: "#ffffff",
                shadowAlpha: 0,
            },
            {
                id: "front",
                name: "front.png",
                imgElement: fakeImg,
                width: 400,
                height: 600,
                normX: 0.5,
                normY: 0.5,
                scale: 0.8,
                rotationDeg: 0,
                flipX: false,
                opacity: 1,
                outlinePx: 0,
                outlineColor: "#ffffff",
                shadowAlpha: 0,
            },
        ];

        expect(hitTestThumbnailCharacter(layers, 1280, 720, 640, 360)).toBe("front");
        expect(hitTestThumbnailCharacter(layers, 1280, 720, 20, 20)).toBeNull();
    });
});
