import { describe, it, expect } from "vitest";
import { resolveIndexNowTargets } from "../utils/indexnowDiff";
import { ROUTE_CHUNK_PREFIX } from "../utils/routeChunkMap";

describe("resolveIndexNowTargets", () => {
    it("テスト・ドキュメント・CIのみの変更時は skip を返すこと", () => {
        expect(
            resolveIndexNowTargets(
                ["src/__tests__/ExifEditor.test.tsx", ".github/workflows/deploy.yml", "AGENTS.md"],
                ROUTE_CHUNK_PREFIX,
            ),
        ).toEqual({ mode: "skip" });
    });

    it("特定ツールページや専用ユーティリティのみ変更時は該当ルートのみ返すこと", () => {
        expect(
            resolveIndexNowTargets(
                [
                    "src/pages/ExifEditor.tsx",
                    "src/utils/exifEditor.ts",
                    "src/__tests__/exifEditor.test.ts",
                ],
                ROUTE_CHUNK_PREFIX,
            ),
        ).toEqual({ mode: "routes", routes: ["/exif-editor"] });

        expect(
            resolveIndexNowTargets(
                ["src/pages/GifMaker.tsx", "src/pages/FontPreview.tsx"],
                ROUTE_CHUNK_PREFIX,
            ),
        ).toEqual({ mode: "routes", routes: ["/gif-maker", "/font-preview"] });
    });

    it("共通レイアウト・翻訳・routes等の変更時は all を返すこと", () => {
        expect(
            resolveIndexNowTargets(
                ["src/pages/ExifEditor.tsx", "src/i18n/routeTranslations.ts"],
                ROUTE_CHUNK_PREFIX,
            ),
        ).toEqual({ mode: "all" });

        expect(
            resolveIndexNowTargets(["src/components/SimpleToolLayout.tsx"], ROUTE_CHUNK_PREFIX),
        ).toEqual({ mode: "all" });
    });
});
