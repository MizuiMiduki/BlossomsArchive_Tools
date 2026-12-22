export interface RegexPreset {
    id: string;
    label: string;
    pattern: string;
    flags: string;
    sampleText: string;
}

export interface RegexMatchItem {
    index: number;
    text: string;
    groups: string[];
}

export interface RegexTextSegment {
    text: string;
    isMatch: boolean;
}

export interface RegexEvalResult {
    ok: boolean;
    error: string;
    matches: RegexMatchItem[];
    segments: RegexTextSegment[];
}

export const REGEX_PRESETS: RegexPreset[] = [
    {
        id: "postal",
        label: "郵便番号",
        pattern: "\\d{3}-\\d{4}",
        flags: "g",
        sampleText: "東京都〒100-0001 / 大阪府〒530-0001",
    },
    {
        id: "phone",
        label: "電話番号",
        pattern: "0\\d{1,4}-\\d{1,4}-\\d{3,4}",
        flags: "g",
        sampleText: "代表: 03-1234-5678 / 携帯: 090-1111-2222",
    },
    {
        id: "email",
        label: "メールアドレス",
        pattern: "[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}",
        flags: "g",
        sampleText: "連絡先: info@example.com / support@blossomsarchive.com",
    },
    {
        id: "url",
        label: "URL",
        pattern: "https?://[\\w/:%#$&?()~.=+\\-]+",
        flags: "g",
        sampleText: "公式: https://tools.blossomsarchive.com/regex-tester を開く",
    },
    {
        id: "date",
        label: "日付 (YYYY-MM-DD)",
        pattern: "\\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\\d|3[01])",
        flags: "g",
        sampleText: "開始日: 2026-04-01 / 終了日: 2026-12-31",
    },
    {
        id: "hiragana",
        label: "ひらがな",
        pattern: "[ぁ-んー]+",
        flags: "g",
        sampleText: "テスト用のひらがなとカタカナMixed文字列",
    },
];

export const REGEX_CHEATSHEET: Array<{ token: string; desc: string }> = [
    { token: "\\d", desc: "半角数字 (0-9)" },
    { token: "\\w", desc: "英数字とアンダースコア" },
    { token: "\\s", desc: "空白文字・改行" },
    { token: ".", desc: "任意の1文字" },
    { token: "^ / $", desc: "行頭 / 行末" },
    { token: "+ / * / ?", desc: "1回以上 / 0回以上 / 0または1回" },
    { token: "{n,m}", desc: "n回以上m回以下" },
    { token: "[a-z]", desc: "文字クラス（範囲指定）" },
];

export function sanitizeRegexFlags(flags: string): string {
    const allowed = ["g", "i", "m", "s", "u"];
    const set = new Set<string>();
    for (const ch of flags) {
        if (allowed.includes(ch)) set.add(ch);
    }
    return Array.from(set).join("");
}

export function evaluateRegexSafe(
    pattern: string,
    flags: string,
    text: string,
    maxMatches = 200,
): RegexEvalResult {
    if (!pattern) {
        return {
            ok: true,
            error: "",
            matches: [],
            segments: text ? [{ text, isMatch: false }] : [],
        };
    }

    const cleanFlags = sanitizeRegexFlags(flags);
    let regex: RegExp;
    try {
        regex = new RegExp(pattern, cleanFlags);
    } catch (err) {
        return {
            ok: false,
            error: err instanceof Error ? err.message : "正規表現の構文エラーです。",
            matches: [],
            segments: text ? [{ text, isMatch: false }] : [],
        };
    }

    const matches: RegexMatchItem[] = [];
    const segments: RegexTextSegment[] = [];
    let lastEnd = 0;

    if (!cleanFlags.includes("g")) {
        const m = regex.exec(text);
        if (m) {
            matches.push({
                index: m.index,
                text: m[0],
                groups: m.slice(1).map((g) => g ?? ""),
            });
            if (m.index > 0) {
                segments.push({ text: text.slice(0, m.index), isMatch: false });
            }
            if (m[0].length > 0) {
                segments.push({ text: m[0], isMatch: true });
            }
            lastEnd = m.index + m[0].length;
        }
    } else {
        let count = 0;
        let m: RegExpExecArray | null;
        while ((m = regex.exec(text)) !== null && count < maxMatches) {
            count++;
            matches.push({
                index: m.index,
                text: m[0],
                groups: m.slice(1).map((g) => g ?? ""),
            });
            if (m.index > lastEnd) {
                segments.push({ text: text.slice(lastEnd, m.index), isMatch: false });
            }
            if (m[0].length > 0) {
                segments.push({ text: m[0], isMatch: true });
            }
            lastEnd = m.index + m[0].length;
            if (m[0].length === 0) {
                regex.lastIndex = m.index + 1;
            }
        }
    }

    if (lastEnd < text.length) {
        segments.push({ text: text.slice(lastEnd), isMatch: false });
    }

    return { ok: true, error: "", matches, segments };
}
