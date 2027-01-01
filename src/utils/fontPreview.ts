export interface FontComparePreset {
    id: string;
    label: string;
    fontFamily: string;
    category: string;
}

export const FONT_COMPARE_PRESETS: FontComparePreset[] = [
    {
        id: "system-sans",
        label: "標準ゴシック (System Sans)",
        fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
        category: "ゴシック",
    },
    {
        id: "yu-gothic",
        label: "游ゴシック体 (Yu Gothic)",
        fontFamily: '"Yu Gothic", "YuGothic", "Hiragino Kaku Gothic ProN", sans-serif',
        category: "ゴシック",
    },
    {
        id: "hiragino",
        label: "ヒラギノ角ゴ (Hiragino Sans)",
        fontFamily: '"Hiragino Sans", "Hiragino Kaku Gothic ProN", "Meiryo", sans-serif',
        category: "ゴシック",
    },
    {
        id: "meiryo",
        label: "メイリオ (Meiryo)",
        fontFamily: '"Meiryo", "Hiragino Kaku Gothic ProN", sans-serif',
        category: "ゴシック",
    },
    {
        id: "serif",
        label: "明朝体 (Yu Mincho / Serif)",
        fontFamily: '"Yu Mincho", "YuMincho", "Hiragino Mincho ProN", Georgia, serif',
        category: "明朝",
    },
    {
        id: "rounded",
        label: "丸ゴシック (Rounded)",
        fontFamily: '"Hiragino Maru Gothic ProN", "Yu Gothic", ui-rounded, sans-serif',
        category: "丸ゴシック",
    },
    {
        id: "mono",
        label: "等幅フォント (Monospace)",
        fontFamily: 'ui-monospace, "SFMono-Regular", Menlo, Consolas, monospace',
        category: "等幅",
    },
];

export const FONT_SAMPLE_TEXTS: Array<{ id: string; label: string; text: string }> = [
    {
        id: "ja-mix",
        label: "日本語＋英数字",
        text: "美しい日本語タイポグラフィの比較 0123456789 ABCabc",
    },
    {
        id: "ui-heading",
        label: "見出し・バナー",
        text: "完全無料・登録不要のWebツール集",
    },
    {
        id: "code",
        label: "コード・等幅確認",
        text: "0O 1Il | const tools = ['GIF', 'WAV', 'PDF'];",
    },
];

export function clampFontNumber(
    val: number,
    min: number,
    max: number,
    fallback: number,
): number {
    if (!Number.isFinite(val)) return fallback;
    return Math.max(min, Math.min(max, val));
}

/**
 * ユーザー入力のフォント名から CSS インジェクションに繋がる記号を除去し、安全に正規化する
 */
export function sanitizeFontFamilyInput(raw: string): string {
    return raw.replace(/[;{}<>\\]/g, "").trim();
}

/**
 * 単一フォント名に空白が含まれる場合は引用符で囲む
 */
export function formatCustomFontFamily(name: string): string {
    const clean = sanitizeFontFamilyInput(name);
    if (!clean) return "";
    if (clean.includes(",") || /^["'].*["']$/.test(clean)) {
        return clean;
    }
    return /\s/.test(clean) ? `"${clean}"` : clean;
}
