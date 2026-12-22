export type ScreenTestPatternId =
    | "red"
    | "green"
    | "blue"
    | "white"
    | "black"
    | "gray"
    | "gradient"
    | "grid";

export interface ScreenTestPattern {
    id: ScreenTestPatternId;
    label: string;
    bgCss: string;
    note: string;
}

export const SCREEN_TEST_PATTERNS: ScreenTestPattern[] = [
    { id: "red", label: "赤 (Red)", bgCss: "#ff0000", note: "赤サブピクセル欠損確認" },
    { id: "green", label: "緑 (Green)", bgCss: "#00ff00", note: "緑サブピクセル欠損確認" },
    { id: "blue", label: "青 (Blue)", bgCss: "#0000ff", note: "青サブピクセル欠損確認" },
    { id: "white", label: "白 (White)", bgCss: "#ffffff", note: "黒点・色ムラ・黄ばみ確認" },
    { id: "black", label: "黒 (Black)", bgCss: "#000000", note: "輝点・バックライト漏れ確認" },
    { id: "gray", label: "グレー (50%)", bgCss: "#808080", note: "有機EL焼き付き・均一性確認" },
    {
        id: "gradient",
        label: "階調グラデ",
        bgCss: "linear-gradient(90deg, #000000 0%, #ffffff 100%)",
        note: "バンディング・色階調確認",
    },
    {
        id: "grid",
        label: "格子グリッド",
        bgCss:
            "repeating-linear-gradient(0deg, #334155 0 1px, #0f172a 1px 24px), repeating-linear-gradient(90deg, #334155 0 1px, transparent 1px 24px)",
        note: "歪み・滲み・スケーリング確認",
    },
];

export function getNextScreenPatternIndex(currentIndex: number, delta: 1 | -1): number {
    const len = SCREEN_TEST_PATTERNS.length;
    return (((currentIndex + delta) % len) + len) % len;
}
