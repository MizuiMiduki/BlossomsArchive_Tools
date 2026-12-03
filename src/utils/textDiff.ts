export type DiffOpType = "equal" | "add" | "remove";

export interface DiffLine {
    type: DiffOpType;
    text: string;
    oldLineNo: number | null;
    newLineNo: number | null;
}

export interface InlineSegment {
    type: DiffOpType;
    text: string;
}

export interface SideBySideRow {
    left: {
        lineNo: number | null;
        type: "equal" | "remove" | "empty";
        segments: InlineSegment[];
    };
    right: {
        lineNo: number | null;
        type: "equal" | "add" | "empty";
        segments: InlineSegment[];
    };
}

export interface DiffOptions {
    ignoreWhitespace?: boolean;
    ignoreCase?: boolean;
}

export interface DiffStats {
    added: number;
    removed: number;
    unchanged: number;
}

function normalizeForCompare(line: string, options: DiffOptions): string {
    let val = line;
    if (options.ignoreWhitespace) {
        val = val.replace(/\s+/g, " ").trim();
    }
    if (options.ignoreCase) {
        val = val.toLowerCase();
    }
    return val;
}

function computeLcsOps<T>(
    a: T[],
    b: T[],
    isEqual: (x: T, y: T) => boolean,
): Array<{ type: DiffOpType; aIdx: number | null; bIdx: number | null }> {
    const n = a.length;
    const m = b.length;

    // 巨大入力時のメモリ暴発を防ぐため、セル数上限を超えた場合は単純フォールバック
    if (n * m > 2_000_000) {
        const ops: Array<{ type: DiffOpType; aIdx: number | null; bIdx: number | null }> = [];
        const maxLen = Math.max(n, m);
        for (let i = 0; i < maxLen; i++) {
            if (i < n && i < m && isEqual(a[i], b[i])) {
                ops.push({ type: "equal", aIdx: i, bIdx: i });
            } else {
                if (i < n) ops.push({ type: "remove", aIdx: i, bIdx: null });
                if (i < m) ops.push({ type: "add", aIdx: null, bIdx: i });
            }
        }
        return ops;
    }

    const dp = new Int32Array((n + 1) * (m + 1));
    const cols = m + 1;

    for (let i = n - 1; i >= 0; i--) {
        for (let j = m - 1; j >= 0; j--) {
            if (isEqual(a[i], b[j])) {
                dp[i * cols + j] = dp[(i + 1) * cols + (j + 1)] + 1;
            } else {
                const down = dp[(i + 1) * cols + j];
                const right = dp[i * cols + (j + 1)];
                dp[i * cols + j] = down >= right ? down : right;
            }
        }
    }

    const ops: Array<{ type: DiffOpType; aIdx: number | null; bIdx: number | null }> = [];
    let i = 0;
    let j = 0;
    while (i < n && j < m) {
        if (isEqual(a[i], b[j])) {
            ops.push({ type: "equal", aIdx: i, bIdx: j });
            i++;
            j++;
        } else if (dp[(i + 1) * cols + j] >= dp[i * cols + (j + 1)]) {
            ops.push({ type: "remove", aIdx: i, bIdx: null });
            i++;
        } else {
            ops.push({ type: "add", aIdx: null, bIdx: j });
            j++;
        }
    }
    while (i < n) {
        ops.push({ type: "remove", aIdx: i, bIdx: null });
        i++;
    }
    while (j < m) {
        ops.push({ type: "add", aIdx: null, bIdx: j });
        j++;
    }
    return ops;
}

export function computeLineDiff(
    oldText: string,
    newText: string,
    options: DiffOptions = {},
): DiffLine[] {
    const oldLines = oldText === "" ? [] : oldText.split(/\r?\n/);
    const newLines = newText === "" ? [] : newText.split(/\r?\n/);

    const oldNorm = oldLines.map((l) => normalizeForCompare(l, options));
    const newNorm = newLines.map((l) => normalizeForCompare(l, options));

    const ops = computeLcsOps(oldNorm, newNorm, (a, b) => a === b);

    return ops.map((op) => {
        if (op.type === "equal") {
            return {
                type: "equal",
                text: newLines[op.bIdx!],
                oldLineNo: op.aIdx! + 1,
                newLineNo: op.bIdx! + 1,
            };
        }
        if (op.type === "remove") {
            return {
                type: "remove",
                text: oldLines[op.aIdx!],
                oldLineNo: op.aIdx! + 1,
                newLineNo: null,
            };
        }
        return {
            type: "add",
            text: newLines[op.bIdx!],
            oldLineNo: null,
            newLineNo: op.bIdx! + 1,
        };
    });
}

export function computeInlineDiff(
    oldLine: string,
    newLine: string,
): { left: InlineSegment[]; right: InlineSegment[] } {
    const aChars = Array.from(oldLine);
    const bChars = Array.from(newLine);
    const ops = computeLcsOps(aChars, bChars, (x, y) => x === y);

    const left: InlineSegment[] = [];
    const right: InlineSegment[] = [];

    const pushSeg = (arr: InlineSegment[], type: DiffOpType, ch: string) => {
        const last = arr[arr.length - 1];
        if (last && last.type === type) {
            last.text += ch;
        } else {
            arr.push({ type, text: ch });
        }
    };

    for (const op of ops) {
        if (op.type === "equal") {
            pushSeg(left, "equal", aChars[op.aIdx!]);
            pushSeg(right, "equal", bChars[op.bIdx!]);
        } else if (op.type === "remove") {
            pushSeg(left, "remove", aChars[op.aIdx!]);
        } else {
            pushSeg(right, "add", bChars[op.bIdx!]);
        }
    }

    return { left, right };
}

export function buildSideBySideRows(diffLines: DiffLine[]): SideBySideRow[] {
    const rows: SideBySideRow[] = [];
    let i = 0;

    while (i < diffLines.length) {
        const cur = diffLines[i];
        if (cur.type === "equal") {
            rows.push({
                left: {
                    lineNo: cur.oldLineNo,
                    type: "equal",
                    segments: [{ type: "equal", text: cur.text }],
                },
                right: {
                    lineNo: cur.newLineNo,
                    type: "equal",
                    segments: [{ type: "equal", text: cur.text }],
                },
            });
            i++;
            continue;
        }

        const removed: DiffLine[] = [];
        while (i < diffLines.length && diffLines[i].type === "remove") {
            removed.push(diffLines[i]);
            i++;
        }
        const added: DiffLine[] = [];
        while (i < diffLines.length && diffLines[i].type === "add") {
            added.push(diffLines[i]);
            i++;
        }

        const pairCount = Math.max(removed.length, added.length);
        for (let k = 0; k < pairCount; k++) {
            const rem = removed[k];
            const add = added[k];
            if (rem && add) {
                const inline = computeInlineDiff(rem.text, add.text);
                rows.push({
                    left: { lineNo: rem.oldLineNo, type: "remove", segments: inline.left },
                    right: { lineNo: add.newLineNo, type: "add", segments: inline.right },
                });
            } else if (rem) {
                rows.push({
                    left: {
                        lineNo: rem.oldLineNo,
                        type: "remove",
                        segments: [{ type: "remove", text: rem.text }],
                    },
                    right: { lineNo: null, type: "empty", segments: [] },
                });
            } else if (add) {
                rows.push({
                    left: { lineNo: null, type: "empty", segments: [] },
                    right: {
                        lineNo: add.newLineNo,
                        type: "add",
                        segments: [{ type: "add", text: add.text }],
                    },
                });
            }
        }
    }

    return rows;
}

export function calculateDiffStats(diffLines: DiffLine[]): DiffStats {
    let added = 0;
    let removed = 0;
    let unchanged = 0;
    for (const line of diffLines) {
        if (line.type === "add") added++;
        else if (line.type === "remove") removed++;
        else unchanged++;
    }
    return { added, removed, unchanged };
}

export function formatUnifiedDiff(
    diffLines: DiffLine[],
    oldLabel = "before.txt",
    newLabel = "after.txt",
): string {
    const header = [`--- ${oldLabel}`, `+++ ${newLabel}`];
    if (diffLines.length === 0) return header.join("\n");

    const oldCount = diffLines.filter((l) => l.type !== "add").length;
    const newCount = diffLines.filter((l) => l.type !== "remove").length;
    header.push(`@@ -1,${oldCount} +1,${newCount} @@`);

    const body = diffLines.map((l) => {
        if (l.type === "add") return `+${l.text}`;
        if (l.type === "remove") return `-${l.text}`;
        return ` ${l.text}`;
    });

    return [...header, ...body].join("\n");
}
