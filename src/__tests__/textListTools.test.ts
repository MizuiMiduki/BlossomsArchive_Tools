import { describe, it, expect } from "vitest";
import { processTextLines } from "../utils/textListTools";

describe("textListTools utilities", () => {
    it("deduplicates, removes empty lines, trims, and sorts lines", () => {
        const res = processTextLines(" b \n\n a \n b \n c ", {
            trimLines: true,
            removeEmpty: true,
            deduplicate: true,
            sortMode: "asc",
            addLineNumbers: true,
            findText: "",
            replaceText: "",
        });
        expect(res.output).toBe("1. a\n2. b\n3. c");
        expect(res.outputLines).toBe(3);
    });

    it("supports bulk text replacement", () => {
        const res = processTextLines("foo-1\nfoo-2", {
            trimLines: true,
            removeEmpty: true,
            deduplicate: false,
            sortMode: "none",
            addLineNumbers: false,
            findText: "foo",
            replaceText: "bar",
        });
        expect(res.output).toBe("bar-1\nbar-2");
    });
});
