export type TableFormat = "csv" | "json" | "markdown";
export type MarkdownAlignment = "left" | "center" | "right";
export type CsvDelimiter = "," | "\t";

export interface TableData {
    headers: string[];
    rows: string[][];
}

export interface TableConvertOptions {
    csvDelimiter?: CsvDelimiter;
    jsonIndent?: number;
    markdownAlignment?: MarkdownAlignment;
    prettyAlignMarkdown?: boolean;
}

/**
 * RFC 4180 準拠の CSV/TSV パーサ（クォート内改行・"" エスケープ対応）
 */
export function parseDelimitedText(
    input: string,
    delimiter: CsvDelimiter = ",",
): TableData {
    const trimmed = input.replace(/^\uFEFF/, "").trim();
    if (!trimmed) {
        return { headers: [], rows: [] };
    }

    const records: string[][] = [];
    let currentRow: string[] = [];
    let currentCell = "";
    let inQuotes = false;

    for (let i = 0; i < trimmed.length; i++) {
        const ch = trimmed[i];
        const next = trimmed[i + 1];

        if (inQuotes) {
            if (ch === '"' && next === '"') {
                currentCell += '"';
                i++;
            } else if (ch === '"') {
                inQuotes = false;
            } else {
                currentCell += ch;
            }
            continue;
        }

        if (ch === '"') {
            inQuotes = true;
        } else if (ch === delimiter) {
            currentRow.push(currentCell.trim());
            currentCell = "";
        } else if (ch === "\r" && next === "\n") {
            currentRow.push(currentCell.trim());
            records.push(currentRow);
            currentRow = [];
            currentCell = "";
            i++;
        } else if (ch === "\n" || ch === "\r") {
            currentRow.push(currentCell.trim());
            records.push(currentRow);
            currentRow = [];
            currentCell = "";
        } else {
            currentCell += ch;
        }
    }

    currentRow.push(currentCell.trim());
    records.push(currentRow);

    const nonEmpty = records.filter((r) => r.some((c) => c !== ""));
    if (nonEmpty.length === 0) {
        return { headers: [], rows: [] };
    }

    const maxCols = Math.max(...nonEmpty.map((r) => r.length));
    const headers = Array.from({ length: maxCols }, (_, idx) => nonEmpty[0][idx] || `col_${idx + 1}`);
    const rows = nonEmpty.slice(1).map((r) =>
        Array.from({ length: maxCols }, (_, idx) => r[idx] ?? ""),
    );

    return { headers, rows };
}

function parseJsonFlexible(raw: string): unknown {
    const attempt = (text: string): unknown => {
        let val = JSON.parse(text) as unknown;
        for (let depth = 0; depth < 2 && typeof val === "string"; depth++) {
            const inner = val.trim();
            if (
                (inner.startsWith("{") && inner.endsWith("}")) ||
                (inner.startsWith("[") && inner.endsWith("]")) ||
                (inner.startsWith('"') && inner.endsWith('"'))
            ) {
                val = JSON.parse(inner) as unknown;
            } else {
                break;
            }
        }
        return val;
    };

    try {
        return attempt(raw);
    } catch {
        const normalizedQuotes = raw.replace(/[\u201C\u201D\uFF02]/g, '"');
        return attempt(normalizedQuotes);
    }
}

export function parseJsonTable(input: string): TableData {
    const trimmed = input.trim();
    if (!trimmed) return { headers: [], rows: [] };

    let parsed = parseJsonFlexible(trimmed);
    if (!Array.isArray(parsed) && typeof parsed === "object" && parsed !== null) {
        const obj = parsed as Record<string, unknown>;
        const arrayValues = Object.values(obj).filter((v) => Array.isArray(v) && v.length > 0);
        if (arrayValues.length === 1) {
            parsed = arrayValues[0];
        } else {
            parsed = [obj];
        }
    }
    if (!Array.isArray(parsed) || parsed.length === 0) {
        throw new Error("JSONは1件以上の要素を含む配列（[{...}] または [[...]]）またはオブジェクトである必要があります。");
    }

    // 2次元配列形式 [[...], [...]]
    if (Array.isArray(parsed[0])) {
        const matrix = parsed as unknown[][];
        const maxCols = Math.max(...matrix.map((r) => (Array.isArray(r) ? r.length : 0)));
        const headers = Array.from({ length: maxCols }, (_, idx) =>
            String(matrix[0]?.[idx] ?? `col_${idx + 1}`),
        );
        const rows = matrix.slice(1).map((r) =>
            Array.from({ length: maxCols }, (_, idx) => {
                const val = Array.isArray(r) ? r[idx] : "";
                return val === null || val === undefined ? "" : String(val);
            }),
        );
        return { headers, rows };
    }

    // オブジェクト配列形式 [{...}, {...}]
    const headerSet: string[] = [];
    for (const item of parsed) {
        if (typeof item === "object" && item !== null && !Array.isArray(item)) {
            for (const key of Object.keys(item)) {
                if (!headerSet.includes(key)) headerSet.push(key);
            }
        }
    }

    if (headerSet.length === 0) {
        throw new Error("JSON配列内のオブジェクトから列キーを検出できませんでした。");
    }

    const rows = parsed.map((item) => {
        const obj =
            typeof item === "object" && item !== null && !Array.isArray(item)
                ? (item as Record<string, unknown>)
                : {};
        return headerSet.map((h) => {
            const val = obj[h];
            if (val === null || val === undefined) return "";
            if (typeof val === "object") return JSON.stringify(val);
            return String(val);
        });
    });

    return { headers: headerSet, rows };
}

function splitMarkdownRow(line: string): string[] {
    let trimmed = line.trim();
    if (trimmed.startsWith("|")) trimmed = trimmed.slice(1);
    if (trimmed.endsWith("|")) trimmed = trimmed.slice(0, -1);

    const cells: string[] = [];
    let buf = "";
    for (let i = 0; i < trimmed.length; i++) {
        const ch = trimmed[i];
        if (ch === "\\" && trimmed[i + 1] === "|") {
            buf += "|";
            i++;
        } else if (ch === "|") {
            cells.push(buf.trim());
            buf = "";
        } else {
            buf += ch;
        }
    }
    cells.push(buf.trim());
    return cells;
}

function isMarkdownSeparatorLine(line: string): boolean {
    const cells = splitMarkdownRow(line);
    return cells.length > 0 && cells.every((c) => /^:?-{2,}:?$/.test(c.trim()));
}

export function parseMarkdownTable(input: string): TableData {
    const lines = input
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter((l) => l.length > 0);
    if (lines.length === 0) return { headers: [], rows: [] };

    const headerCells = splitMarkdownRow(lines[0]);
    const hasSeparator = lines.length >= 2 && isMarkdownSeparatorLine(lines[1]);
    const bodyLines = hasSeparator ? lines.slice(2) : lines.slice(1);

    const maxCols = Math.max(
        headerCells.length,
        ...bodyLines.map((l) => splitMarkdownRow(l).length),
    );

    const headers = Array.from(
        { length: maxCols },
        (_, idx) => headerCells[idx] || `col_${idx + 1}`,
    );
    const rows = bodyLines.map((line) => {
        const cells = splitMarkdownRow(line);
        return Array.from({ length: maxCols }, (_, idx) => cells[idx] ?? "");
    });

    return { headers, rows };
}

export function formatTableToCsv(
    table: TableData,
    delimiter: CsvDelimiter = ",",
): string {
    if (table.headers.length === 0) return "";
    const escapeCell = (cell: string): string => {
        if (
            cell.includes(delimiter) ||
            cell.includes('"') ||
            cell.includes("\n") ||
            cell.includes("\r")
        ) {
            return `"${cell.replace(/"/g, '""')}"`;
        }
        return cell;
    };

    const lines = [
        table.headers.map(escapeCell).join(delimiter),
        ...table.rows.map((r) => r.map(escapeCell).join(delimiter)),
    ];
    return lines.join("\n");
}

export function formatTableToJson(table: TableData, indent = 2): string {
    if (table.headers.length === 0) return "[]";
    const objects = table.rows.map((row) => {
        const obj: Record<string, string> = {};
        table.headers.forEach((h, idx) => {
            obj[h] = row[idx] ?? "";
        });
        return obj;
    });
    return JSON.stringify(objects, null, indent > 0 ? indent : undefined);
}

function getDisplayWidth(str: string): number {
    let w = 0;
    for (const ch of Array.from(str)) {
        const code = ch.codePointAt(0) ?? 0;
        w += code > 0xff ? 2 : 1;
    }
    return w;
}

function padDisplayEnd(str: string, targetWidth: number): string {
    const diff = targetWidth - getDisplayWidth(str);
    return diff > 0 ? str + " ".repeat(diff) : str;
}

export function formatTableToMarkdown(
    table: TableData,
    alignment: MarkdownAlignment = "left",
    prettyAlign = true,
): string {
    if (table.headers.length === 0) return "";

    const sanitizeMd = (val: string) =>
        val.replace(/\\/g, "\\\\").replace(/\|/g, "\\|").replace(/\r?\n/g, " ");

    const safeHeaders = table.headers.map(sanitizeMd);
    const safeRows = table.rows.map((r) => r.map(sanitizeMd));

    const colWidths = safeHeaders.map((h, idx) => {
        if (!prettyAlign) return 3;
        const cellWidths = safeRows.map((r) => getDisplayWidth(r[idx] ?? ""));
        return Math.max(3, getDisplayWidth(h), ...cellWidths);
    });

    const formatSep = (w: number): string => {
        if (alignment === "center") return `:${"-".repeat(Math.max(2, w - 2))}:`;
        if (alignment === "right") return `${"-".repeat(Math.max(2, w - 1))}:`;
        return "-".repeat(w);
    };

    const headerLine = `| ${safeHeaders
        .map((h, i) => (prettyAlign ? padDisplayEnd(h, colWidths[i]) : h))
        .join(" | ")} |`;
    const sepLine = `| ${colWidths.map((w) => formatSep(w)).join(" | ")} |`;
    const bodyLines = safeRows.map(
        (r) =>
            `| ${safeHeaders
                .map((_, i) => {
                    const cell = r[i] ?? "";
                    return prettyAlign ? padDisplayEnd(cell, colWidths[i]) : cell;
                })
                .join(" | ")} |`,
    );

    return [headerLine, sepLine, ...bodyLines].join("\n");
}

export function detectTableFormat(input: string): TableFormat {
    const trimmed = input.trim();
    if (!trimmed) return "csv";
    if (trimmed.startsWith("[") || trimmed.startsWith("{")) return "json";
    const firstLine = trimmed.split(/\r?\n/)[0] || "";
    if (firstLine.includes("|")) return "markdown";
    return "csv";
}

export function parseTableInput(
    input: string,
    format: TableFormat,
    delimiter: CsvDelimiter = ",",
): TableData {
    if (format === "json") return parseJsonTable(input);
    if (format === "markdown") return parseMarkdownTable(input);
    return parseDelimitedText(input, delimiter);
}

export function convertTable(
    input: string,
    from: TableFormat,
    to: TableFormat,
    options: TableConvertOptions = {},
): { output: string; table: TableData } {
    const delimiter = options.csvDelimiter ?? ",";
    const table = parseTableInput(input, from, delimiter);

    if (to === "json") {
        return {
            output: formatTableToJson(table, options.jsonIndent ?? 2),
            table,
        };
    }
    if (to === "markdown") {
        return {
            output: formatTableToMarkdown(
                table,
                options.markdownAlignment ?? "left",
                options.prettyAlignMarkdown ?? true,
            ),
            table,
        };
    }
    return {
        output: formatTableToCsv(table, delimiter),
        table,
    };
}
