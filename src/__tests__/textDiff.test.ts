import { describe, it, expect } from "vitest";
import {
    computeLineDiff,
    computeInlineDiff,
    buildSideBySideRows,
    calculateDiffStats,
    formatUnifiedDiff,
} from "../utils/textDiff";

describe("textDiff utilities", () => {
    it("computes line diffs and stats accurately", () => {
        const oldText = "line1\nline2\nline3";
        const newText = "line1\nline2-mod\nline3\nline4";
        const diff = computeLineDiff(oldText, newText);
        const stats = calculateDiffStats(diff);

        expect(stats.unchanged).toBe(2);
        expect(stats.removed).toBe(1);
        expect(stats.added).toBe(2);
    });

    it("supports ignoreWhitespace and ignoreCase options", () => {
        const diffWs = computeLineDiff("  hello   world  ", "hello world", {
            ignoreWhitespace: true,
        });
        expect(diffWs).toHaveLength(1);
        expect(diffWs[0].type).toBe("equal");

        const diffCase = computeLineDiff("Hello", "hello", { ignoreCase: true });
        expect(diffCase).toHaveLength(1);
        expect(diffCase[0].type).toBe("equal");
    });

    it("computes inline character diffs and side-by-side rows", () => {
        const inline = computeInlineDiff("version 1.0", "version 2.0");
        expect(inline.left.some((s) => s.type === "remove" && s.text === "1")).toBe(true);
        expect(inline.right.some((s) => s.type === "add" && s.text === "2")).toBe(true);

        const lines = computeLineDiff("a\nb", "a\nc");
        const rows = buildSideBySideRows(lines);
        expect(rows).toHaveLength(2);
        expect(rows[1].left.type).toBe("remove");
        expect(rows[1].right.type).toBe("add");
    });

    it("formats standard Unified Diff patch output", () => {
        const lines = computeLineDiff("alpha\nbeta", "alpha\ngamma");
        const patch = formatUnifiedDiff(lines, "a.txt", "b.txt");
        expect(patch).toContain("--- a.txt");
        expect(patch).toContain("+++ b.txt");
        expect(patch).toContain("-beta");
        expect(patch).toContain("+gamma");
    });
});
