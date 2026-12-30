export type SortMode = "none" | "asc" | "desc" | "length_asc" | "reverse";

export interface TextListOptions {
    trimLines: boolean;
    removeEmpty: boolean;
    deduplicate: boolean;
    sortMode: SortMode;
    addLineNumbers: boolean;
    findText: string;
    replaceText: string;
}

export function processTextLines(raw: string, opts: TextListOptions): {
    output: string;
    inputLines: number;
    outputLines: number;
} {
    const rawLines = raw.replace(/\r\n/g, "\n").split("\n");
    let lines = rawLines.map((l) => (opts.trimLines ? l.trim() : l));

    if (opts.findText) {
        lines = lines.map((l) => l.split(opts.findText).join(opts.replaceText));
    }

    if (opts.removeEmpty) {
        lines = lines.filter((l) => l.length > 0);
    }

    if (opts.deduplicate) {
        const seen = new Set<string>();
        const unique: string[] = [];
        for (const l of lines) {
            if (!seen.has(l)) {
                seen.add(l);
                unique.push(l);
            }
        }
        lines = unique;
    }

    if (opts.sortMode === "asc") {
        lines = [...lines].sort((a, b) => a.localeCompare(b, "ja"));
    } else if (opts.sortMode === "desc") {
        lines = [...lines].sort((a, b) => b.localeCompare(a, "ja"));
    } else if (opts.sortMode === "length_asc") {
        lines = [...lines].sort((a, b) => a.length - b.length);
    } else if (opts.sortMode === "reverse") {
        lines = [...lines].reverse();
    }

    if (opts.addLineNumbers) {
        lines = lines.map((l, idx) => `${idx + 1}. ${l}`);
    }

    return {
        output: lines.join("\n"),
        inputLines: rawLines.length,
        outputLines: lines.length,
    };
}
