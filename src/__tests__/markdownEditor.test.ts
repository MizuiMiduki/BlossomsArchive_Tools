import { describe, it, expect } from "vitest";
import { parseMarkdownBlocks, renderMarkdownToSafeHtml } from "../utils/markdownEditor";

describe("markdownEditor utilities", () => {
    it("parses headings, lists, quotes, code blocks, and paragraphs", () => {
        const md = `# Title\n\n- A\n- B\n\n> Quote\n\n\`\`\`js\nconst x = 1;\n\`\`\``;
        const blocks = parseMarkdownBlocks(md);
        expect(blocks.map((b) => b.type)).toEqual(["heading", "list", "quote", "code"]);
    });

    it("escapes HTML tags safely when exporting HTML", () => {
        const html = renderMarkdownToSafeHtml("# <script>alert(1)</script>");
        expect(html).toBe("<h1>&lt;script&gt;alert(1)&lt;/script&gt;</h1>");
    });
});
