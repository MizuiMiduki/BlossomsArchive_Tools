import { describe, it, expect } from "vitest";
import {
    parseDelimitedText,
    parseJsonTable,
    parseMarkdownTable,
    formatTableToCsv,
    formatTableToJson,
    formatTableToMarkdown,
    detectTableFormat,
    convertTable,
} from "../utils/tableConverter";

describe("tableConverter utilities", () => {
    it("parses and formats RFC 4180 CSV with quotes, commas, and newlines", () => {
        const csv = 'name,note\n"Alice","hello, ""world"""\nBob,simple';
        const parsed = parseDelimitedText(csv, ",");
        expect(parsed.headers).toEqual(["name", "note"]);
        expect(parsed.rows).toEqual([
            ["Alice", 'hello, "world"'],
            ["Bob", "simple"],
        ]);

        const reEncoded = formatTableToCsv(parsed, ",");
        expect(reEncoded).toContain('"hello, ""world"""');
    });

    it("parses JSON object arrays and 2D arrays", () => {
        const objJson = '[{"id":1,"name":"A"},{"id":2,"name":"B","extra":"X"}]';
        const t1 = parseJsonTable(objJson);
        expect(t1.headers).toEqual(["id", "name", "extra"]);
        expect(t1.rows[0]).toEqual(["1", "A", ""]);
        expect(t1.rows[1]).toEqual(["2", "B", "X"]);

        const matrixJson = '[["col1","col2"],["v1","v2"]]';
        const t2 = parseJsonTable(matrixJson);
        expect(t2.headers).toEqual(["col1", "col2"]);
        expect(t2.rows).toEqual([["v1", "v2"]]);
    });

    it("parses and pretty-aligns Markdown tables with alignment options", () => {
        const md = "| Name | Score |\n| :--- | ---: |\n| Alice | 100 |\n| Bob | 95 |";
        const parsed = parseMarkdownTable(md);
        expect(parsed.headers).toEqual(["Name", "Score"]);
        expect(parsed.rows).toEqual([
            ["Alice", "100"],
            ["Bob", "95"],
        ]);

        const outCenter = formatTableToMarkdown(parsed, "center", true);
        expect(outCenter).toContain(":---:");
        const outJson = formatTableToJson(parsed, 0);
        expect(outJson).toBe('[{"Name":"Alice","Score":"100"},{"Name":"Bob","Score":"95"}]');
    });

    it("detects formats and converts across CSV, JSON, and Markdown", () => {
        expect(detectTableFormat('[{"a":1}]')).toBe("json");
        expect(detectTableFormat("| a | b |\n| --- | --- |")).toBe("markdown");
        expect(detectTableFormat("a,b\n1,2")).toBe("csv");

        const res = convertTable("a,b\n1,2", "csv", "json", { jsonIndent: 0 });
        expect(res.output).toBe('[{"a":"1","b":"2"}]');
    });

    it("parses double-quoted JSON strings, smart-quoted JSON, and single JSON objects", () => {
        const doubleQuoted = '"[{\\"name\\":\\"Alice\\",\\"score\\":100}]"';
        const t1 = parseJsonTable(doubleQuoted);
        expect(t1.headers).toEqual(["name", "score"]);
        expect(t1.rows).toEqual([["Alice", "100"]]);

        const smartQuoted = '[{“name”:“Bob”,“score”:90}]';
        const t2 = parseJsonTable(smartQuoted);
        expect(t2.rows).toEqual([["Bob", "90"]]);

        const singleObj = '{"name":"Carol","role":"Dev"}';
        const t3 = parseJsonTable(singleObj);
        expect(t3.headers).toEqual(["name", "role"]);
        expect(t3.rows).toEqual([["Carol", "Dev"]]);
    });

    it("escapes backslashes, pipes, and newlines safely when formatting to Markdown", () => {
        const md = formatTableToMarkdown(
            {
                headers: ["Key", "Value"],
                rows: [["a\\b|c", "line1\nline2\\|end"]],
            },
            "left",
            false,
        );
        expect(md).toContain("| a\\\\b\\|c | line1 line2\\\\\\|end |");
    });
});
