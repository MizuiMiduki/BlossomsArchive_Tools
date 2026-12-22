export type WritingIssueSeverity = "warn" | "info";

export interface WritingIssue {
    id: string;
    category: string;
    severity: WritingIssueSeverity;
    message: string;
    examples: string[];
}

export interface WritingAnalysisResult {
    charCount: number;
    charCountNoSpaces: number;
    lineCount: number;
    readingMinutes: number;
    desuMasuCount: number;
    daDearuCount: number;
    issues: WritingIssue[];
}

const RANUKI_PATTERNS = [
    "見れる",
    "見れます",
    "食べれる",
    "食べれます",
    "来れる",
    "来れます",
    "寝れる",
    "寝れます",
    "起きれる",
    "起きれます",
    "出れる",
    "出れます",
    "着れる",
    "着れます",
];

export function analyzeJapaneseWriting(text: string): WritingAnalysisResult {
    const normalized = text ?? "";
    const charCount = Array.from(normalized).length;
    const charCountNoSpaces = Array.from(normalized.replace(/\s/g, "")).length;
    const lineCount = normalized ? normalized.split(/\r?\n/).length : 0;
    const readingMinutes = Math.max(0, Math.ceil(charCountNoSpaces / 500));

    const desuMasuMatches = normalized.match(/(?:です|ます|でした|ました|ません|でしょう)(?=[。、！？\s\n]|$)/g) ?? [];
    const daDearuMatches = normalized.match(/(?:である|だった|だろう|ではない|[^す]だ)(?=[。、！？\s\n]|$)/g) ?? [];

    const issues: WritingIssue[] = [];

    // 1. 文体の混在（敬体 vs 常体）
    if (desuMasuMatches.length > 0 && daDearuMatches.length > 0) {
        issues.push({
            id: "style-mix",
            category: "文体混在",
            severity: "warn",
            message: `「です・ます調」(${desuMasuMatches.length}箇所) と「だ・である調」(${daDearuMatches.length}箇所) が混在しています。`,
            examples: [...desuMasuMatches.slice(0, 2), ...daDearuMatches.slice(0, 2)],
        });
    }

    // 2. 全角・半角数字の混在
    const halfDigits = normalized.match(/[0-9]+/g) ?? [];
    const fullDigits = normalized.match(/[０-９]+/g) ?? [];
    if (halfDigits.length > 0 && fullDigits.length > 0) {
        issues.push({
            id: "digit-width-mix",
            category: "表記ゆれ",
            severity: "warn",
            message: `半角数字 (${halfDigits.length}箇所) と全角数字 (${fullDigits.length}箇所) が混在しています。`,
            examples: [halfDigits[0] ?? "", fullDigits[0] ?? ""],
        });
    }

    // 3. 全角・半角英字の混在
    const halfAlpha = normalized.match(/[A-Za-z]+/g) ?? [];
    const fullAlpha = normalized.match(/[Ａ-Ｚａ-ｚ]+/g) ?? [];
    if (halfAlpha.length > 0 && fullAlpha.length > 0) {
        issues.push({
            id: "alpha-width-mix",
            category: "表記ゆれ",
            severity: "warn",
            message: `半角英字 (${halfAlpha.length}箇所) と全角英字 (${fullAlpha.length}箇所) が混在しています。`,
            examples: [halfAlpha[0] ?? "", fullAlpha[0] ?? ""],
        });
    }

    // 4. ら抜き言葉候補
    const foundRanuki = RANUKI_PATTERNS.filter((w) => normalized.includes(w));
    if (foundRanuki.length > 0) {
        issues.push({
            id: "ranuki",
            category: "文法・表現",
            severity: "info",
            message: `ら抜き言葉の可能性があります（例: ${foundRanuki.slice(0, 3).join(" / ")}）。`,
            examples: foundRanuki.slice(0, 3),
        });
    }

    // 5. 二重表現・重複句読点
    const dupPunct = normalized.match(/[。、]{2,}/g) ?? [];
    if (dupPunct.length > 0) {
        issues.push({
            id: "dup-punct",
            category: "句読点",
            severity: "info",
            message: `句読点（。や、）が連続している箇所が ${dupPunct.length} 箇所あります。`,
            examples: dupPunct.slice(0, 3),
        });
    }

    return {
        charCount,
        charCountNoSpaces,
        lineCount,
        readingMinutes,
        desuMasuCount: desuMasuMatches.length,
        daDearuCount: daDearuMatches.length,
        issues,
    };
}
