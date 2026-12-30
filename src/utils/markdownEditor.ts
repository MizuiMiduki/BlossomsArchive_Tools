export type MdBlock =
    | { type: "heading"; level: 1 | 2 | 3; text: string }
    | { type: "code"; lang: string; code: string }
    | { type: "quote"; text: string }
    | { type: "list"; items: string[] }
    | { type: "hr" }
    | { type: "paragraph"; text: string };

export function escapeHtmlText(text: string): string {
    let out = "";
    for (let i = 0; i < text.length; i++) {
        const ch = text[i];
        if (ch === "&") out += "&amp;";
        else if (ch === "<") out += "&lt;";
        else if (ch === ">") out += "&gt;";
        else if (ch === '"') out += "&quot;";
        else if (ch === "'") out += "&#39;";
        else out += ch;
    }
    return out;
}

export function parseMarkdownBlocks(markdown: string): MdBlock[] {
    const lines = markdown.replace(/\r\n/g, "\n").split("\n");
    const blocks: MdBlock[] = [];
    let i = 0;

    while (i < lines.length) {
        const line = lines[i];
        const trimmed = line.trim();

        if (!trimmed) {
            i += 1;
            continue;
        }

        if (trimmed.startsWith("```")) {
            const lang = trimmed.slice(3).trim();
            const codeLines: string[] = [];
            i += 1;
            while (i < lines.length && !lines[i].trim().startsWith("```")) {
                codeLines.push(lines[i]);
                i += 1;
            }
            if (i < lines.length) i += 1;
            blocks.push({ type: "code", lang, code: codeLines.join("\n") });
            continue;
        }

        if (trimmed === "---" || trimmed === "***") {
            blocks.push({ type: "hr" });
            i += 1;
            continue;
        }

        if (trimmed.startsWith("### ")) {
            blocks.push({ type: "heading", level: 3, text: trimmed.slice(4).trim() });
            i += 1;
            continue;
        }
        if (trimmed.startsWith("## ")) {
            blocks.push({ type: "heading", level: 2, text: trimmed.slice(3).trim() });
            i += 1;
            continue;
        }
        if (trimmed.startsWith("# ")) {
            blocks.push({ type: "heading", level: 1, text: trimmed.slice(2).trim() });
            i += 1;
            continue;
        }

        if (trimmed.startsWith("> ")) {
            blocks.push({ type: "quote", text: trimmed.slice(2).trim() });
            i += 1;
            continue;
        }

        if (trimmed.startsWith("- ") || trimmed.startsWith("* ")) {
            const items: string[] = [];
            while (
                i < lines.length &&
                (lines[i].trim().startsWith("- ") || lines[i].trim().startsWith("* "))
            ) {
                items.push(lines[i].trim().slice(2).trim());
                i += 1;
            }
            blocks.push({ type: "list", items });
            continue;
        }

        const paraLines: string[] = [];
        while (
            i < lines.length &&
            lines[i].trim() !== "" &&
            !lines[i].trim().startsWith("#") &&
            !lines[i].trim().startsWith("```") &&
            !lines[i].trim().startsWith("> ") &&
            !lines[i].trim().startsWith("- ") &&
            !lines[i].trim().startsWith("* ")
        ) {
            paraLines.push(lines[i]);
            i += 1;
        }
        blocks.push({ type: "paragraph", text: paraLines.join(" ") });
    }

    return blocks;
}

export function renderMarkdownToSafeHtml(markdown: string): string {
    const blocks = parseMarkdownBlocks(markdown);
    return blocks
        .map((b) => {
            if (b.type === "heading") {
                return `<h${b.level}>${escapeHtmlText(b.text)}</h${b.level}>`;
            }
            if (b.type === "code") {
                return `<pre><code>${escapeHtmlText(b.code)}</code></pre>`;
            }
            if (b.type === "quote") {
                return `<blockquote>${escapeHtmlText(b.text)}</blockquote>`;
            }
            if (b.type === "list") {
                return `<ul>${b.items.map((it) => `<li>${escapeHtmlText(it)}</li>`).join("")}</ul>`;
            }
            if (b.type === "hr") {
                return "<hr />";
            }
            return `<p>${escapeHtmlText(b.text)}</p>`;
        })
        .join("\n");
}
