import { describe, it, expect } from "vitest";
import type { Psd } from "ag-psd";
import {
    applyVisibilityMap,
    buildZipBlob,
    extractLayerTree,
    findVariationGroups,
    flattenLayerTreeForDisplay,
    sanitizeFileNamePart,
    setExclusiveSiblingVisible,
    snapshotVisibilityMap,
    toggleLayerVisibility,
} from "../utils/psdConverter";

const mockPsd: Psd = {
    width: 100,
    height: 100,
    children: [
        { name: "背景", hidden: false },
        {
            name: "表情",
            hidden: false,
            children: [
                { name: "通常", hidden: false },
                { name: "笑顔", hidden: true },
                { name: "怒り", hidden: true },
            ],
        },
    ],
};

describe("psdConverter utils", () => {
    it("extracts and flattens layer tree in top-to-bottom order", () => {
        const tree = extractLayerTree(mockPsd);
        expect(tree).toHaveLength(2);
        const flat = flattenLayerTreeForDisplay(tree);
        expect(flat.map((n) => n.name)).toEqual(["表情", "怒り", "笑顔", "通常", "背景"]);
    });

    it("toggles visibility and performs exclusive sibling switching for expression diffs", () => {
        let tree = extractLayerTree(mockPsd);
        const groups = findVariationGroups(tree);
        expect(groups).toHaveLength(1);
        expect(groups[0].name).toBe("表情");

        // Select "笑顔" (id "1.1") exclusively within "表情"
        tree = setExclusiveSiblingVisible(tree, "1.1");
        const exprChildren = tree[1].children;
        expect(exprChildren[0].visible).toBe(false); // 通常
        expect(exprChildren[1].visible).toBe(true); // 笑顔
        expect(exprChildren[2].visible).toBe(false); // 怒り

        // Snapshot & restore
        const snap = snapshotVisibilityMap(tree);
        tree = toggleLayerVisibility(tree, "0", false);
        expect(tree[0].visible).toBe(false);
        tree = applyVisibilityMap(tree, snap);
        expect(tree[0].visible).toBe(true);
    });

    it("sanitizes filenames and builds valid ZIP blob", async () => {
        expect(sanitizeFileNamePart("表情/笑顔:*?")).toBe("表情_笑顔___");
        const zip = buildZipBlob([
            { name: "01_normal.png", data: new Uint8Array([1, 2, 3, 4]) },
            { name: "02_smile.png", data: new Uint8Array([5, 6]) },
        ]);
        expect(zip.type).toBe("application/zip");
        const buf = new Uint8Array(await zip.arrayBuffer());
        // Local file header signature PK\x03\x04
        expect(buf[0]).toBe(0x50);
        expect(buf[1]).toBe(0x4b);
        expect(buf[2]).toBe(0x03);
        expect(buf[3]).toBe(0x04);
    });
});
