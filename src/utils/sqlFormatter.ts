const MAJOR_CLAUSES = [
    "SELECT",
    "FROM",
    "WHERE",
    "GROUP BY",
    "HAVING",
    "ORDER BY",
    "LIMIT",
    "OFFSET",
    "INNER JOIN",
    "LEFT JOIN",
    "RIGHT JOIN",
    "FULL JOIN",
    "CROSS JOIN",
    "JOIN",
    "ON",
    "INSERT INTO",
    "VALUES",
    "UPDATE",
    "SET",
    "DELETE FROM",
    "UNION ALL",
    "UNION",
];

const SUB_CLAUSES = ["AND", "OR"];

export function formatSql(rawSql: string, uppercaseKeywords = true): string {
    const collapsed = rawSql.trim().replace(/\s+/g, " ");
    if (!collapsed) return "";

    let out = "";
    let i = 0;
    let inSingle = false;
    let inDouble = false;

    const matchKeywordAt = (pos: number, kw: string): boolean => {
        const slice = collapsed.slice(pos, pos + kw.length);
        if (slice.toUpperCase() !== kw) return false;
        const prev = pos === 0 ? " " : collapsed[pos - 1];
        const next = pos + kw.length >= collapsed.length ? " " : collapsed[pos + kw.length];
        const isWord = (c: string) => /[A-Za-z0-9_]/.test(c);
        return !isWord(prev) && !isWord(next);
    };

    while (i < collapsed.length) {
        const ch = collapsed[i];
        if (ch === "'" && !inDouble) {
            inSingle = !inSingle;
            out += ch;
            i += 1;
            continue;
        }
        if (ch === '"' && !inSingle) {
            inDouble = !inDouble;
            out += ch;
            i += 1;
            continue;
        }

        if (!inSingle && !inDouble) {
            let matched = false;
            for (const kw of MAJOR_CLAUSES) {
                if (matchKeywordAt(i, kw)) {
                    const text = uppercaseKeywords ? kw : kw.toLowerCase();
                    out = out.trimEnd();
                    out += (out.length > 0 ? "\n" : "") + text + " ";
                    i += kw.length;
                    while (i < collapsed.length && collapsed[i] === " ") i += 1;
                    matched = true;
                    break;
                }
            }
            if (matched) continue;

            for (const sub of SUB_CLAUSES) {
                if (matchKeywordAt(i, sub)) {
                    const text = uppercaseKeywords ? sub : sub.toLowerCase();
                    out = out.trimEnd();
                    out += `\n  ${text} `;
                    i += sub.length;
                    while (i < collapsed.length && collapsed[i] === " ") i += 1;
                    matched = true;
                    break;
                }
            }
            if (matched) continue;

            if (ch === ";") {
                out = out.trimEnd() + ";\n\n";
                i += 1;
                while (i < collapsed.length && collapsed[i] === " ") i += 1;
                continue;
            }
        }

        out += ch;
        i += 1;
    }

    return out.trim();
}

export function minifySql(rawSql: string): string {
    return rawSql.trim().replace(/\s+/g, " ");
}
