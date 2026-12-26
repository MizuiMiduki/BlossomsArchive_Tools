export type UnitCategoryId = "length" | "weight" | "data" | "temperature" | "area" | "css" | "paper";

export interface UnitDefinition {
    id: string;
    label: string;
    symbol: string;
    factorToBase: number;
}

export interface UnitCategory {
    id: UnitCategoryId;
    label: string;
    units: UnitDefinition[];
}

export const UNIT_CATEGORIES: UnitCategory[] = [
    {
        id: "length",
        label: "長さ",
        units: [
            { id: "mm", label: "ミリメートル", symbol: "mm", factorToBase: 0.001 },
            { id: "cm", label: "センチメートル", symbol: "cm", factorToBase: 0.01 },
            { id: "m", label: "メートル", symbol: "m", factorToBase: 1 },
            { id: "km", label: "キロメートル", symbol: "km", factorToBase: 1000 },
            { id: "inch", label: "インチ", symbol: "in", factorToBase: 0.0254 },
            { id: "ft", label: "フィート", symbol: "ft", factorToBase: 0.3048 },
            { id: "yd", label: "ヤード", symbol: "yd", factorToBase: 0.9144 },
            { id: "mile", label: "マイル", symbol: "mi", factorToBase: 1609.344 },
        ],
    },
    {
        id: "weight",
        label: "重さ",
        units: [
            { id: "mg", label: "ミリグラム", symbol: "mg", factorToBase: 0.001 },
            { id: "g", label: "グラム", symbol: "g", factorToBase: 1 },
            { id: "kg", label: "キログラム", symbol: "kg", factorToBase: 1000 },
            { id: "t", label: "トン", symbol: "t", factorToBase: 1_000_000 },
            { id: "oz", label: "オンス", symbol: "oz", factorToBase: 28.349523125 },
            { id: "lb", label: "ポンド", symbol: "lb", factorToBase: 453.59237 },
        ],
    },
    {
        id: "data",
        label: "データ容量",
        units: [
            { id: "B", label: "バイト", symbol: "B", factorToBase: 1 },
            { id: "KB", label: "キロバイト (1000進)", symbol: "KB", factorToBase: 1000 },
            { id: "MB", label: "メガバイト (1000進)", symbol: "MB", factorToBase: 1000 ** 2 },
            { id: "GB", label: "ギガバイト (1000進)", symbol: "GB", factorToBase: 1000 ** 3 },
            { id: "TB", label: "テラバイト (1000進)", symbol: "TB", factorToBase: 1000 ** 4 },
            { id: "KiB", label: "キビバイト (1024進)", symbol: "KiB", factorToBase: 1024 },
            { id: "MiB", label: "メビバイト (1024進)", symbol: "MiB", factorToBase: 1024 ** 2 },
            { id: "GiB", label: "ギビバイト (1024進)", symbol: "GiB", factorToBase: 1024 ** 3 },
            { id: "TiB", label: "テビバイト (1024進)", symbol: "TiB", factorToBase: 1024 ** 4 },
        ],
    },
    {
        id: "temperature",
        label: "温度",
        units: [
            { id: "C", label: "摂氏 (°C)", symbol: "°C", factorToBase: 1 },
            { id: "F", label: "華氏 (°F)", symbol: "°F", factorToBase: 1 },
            { id: "K", label: "ケルビン (K)", symbol: "K", factorToBase: 1 },
        ],
    },
    {
        id: "area",
        label: "面積・広さ",
        units: [
            { id: "cm2", label: "平方センチ", symbol: "cm²", factorToBase: 0.0001 },
            { id: "m2", label: "平方メートル", symbol: "m²", factorToBase: 1 },
            { id: "tsubo", label: "坪", symbol: "坪", factorToBase: 3.305785124 },
            { id: "tatami", label: "畳 (江戸間目安)", symbol: "畳", factorToBase: 1.5488 },
            { id: "a", label: "アール", symbol: "a", factorToBase: 100 },
            { id: "ha", label: "ヘクタール", symbol: "ha", factorToBase: 10000 },
            { id: "km2", label: "平方キロ", symbol: "km²", factorToBase: 1_000_000 },
        ],
    },
    {
        id: "css",
        label: "CSS・Web",
        units: [
            { id: "px", label: "ピクセル (基準16px)", symbol: "px", factorToBase: 1 },
            { id: "rem", label: "rem (1rem=16px)", symbol: "rem", factorToBase: 16 },
            { id: "em", label: "em (1em=16px)", symbol: "em", factorToBase: 16 },
            { id: "pt", label: "ポイント (印刷)", symbol: "pt", factorToBase: 96 / 72 },
            { id: "css_mm", label: "ミリメートル (96dpi)", symbol: "mm", factorToBase: 96 / 25.4 },
            { id: "css_in", label: "インチ (96dpi)", symbol: "in", factorToBase: 96 },
        ],
    },
    {
        id: "paper",
        label: "紙サイズ一覧",
        units: [],
    },
];

export interface PaperSizeEntry {
    name: string;
    widthMm: number;
    heightMm: number;
    px300Dpi: string;
    note: string;
}

export const PAPER_SIZES: PaperSizeEntry[] = [
    { name: "A3", widthMm: 297, heightMm: 420, px300Dpi: "3508 × 4961 px", note: "ポスター・見開き資料" },
    { name: "A4", widthMm: 210, heightMm: 297, px300Dpi: "2480 × 3508 px", note: "ビジネス文書・標準コピー用紙" },
    { name: "A5", widthMm: 148, heightMm: 210, px300Dpi: "1748 × 2480 px", note: "手帳・同人誌・チラシ" },
    { name: "A6", widthMm: 105, heightMm: 148, px300Dpi: "1240 × 1748 px", note: "文庫本・ポストカード近似" },
    { name: "B4", widthMm: 257, heightMm: 364, px300Dpi: "3035 × 4299 px", note: "新聞折込・原稿用紙" },
    { name: "B5", widthMm: 182, heightMm: 257, px300Dpi: "2150 × 3035 px", note: "大学ノート・週刊誌" },
    { name: "ハガキ", widthMm: 100, heightMm: 148, px300Dpi: "1181 × 1748 px", note: "郵便はがき・年賀状" },
    { name: "L判", widthMm: 89, heightMm: 127, px300Dpi: "1051 × 1500 px", note: "写真プリント標準" },
    { name: "2L判", widthMm: 127, heightMm: 178, px300Dpi: "1500 × 2102 px", note: "写真プリント大判" },
    { name: "名刺", widthMm: 55, heightMm: 91, px300Dpi: "650 × 1075 px", note: "日本標準4号名刺" },
];

export function convertUnitValue(
    categoryId: UnitCategoryId,
    value: number,
    fromUnitId: string,
    toUnitId: string,
): number {
    if (!Number.isFinite(value)) return 0;

    if (categoryId === "temperature") {
        let celsius = value;
        if (fromUnitId === "F") celsius = (value - 32) * (5 / 9);
        else if (fromUnitId === "K") celsius = value - 273.15;

        if (toUnitId === "F") return celsius * (9 / 5) + 32;
        if (toUnitId === "K") return celsius + 273.15;
        return celsius;
    }

    const category = UNIT_CATEGORIES.find((c) => c.id === categoryId);
    if (!category) return value;
    const fromDef = category.units.find((u) => u.id === fromUnitId);
    const toDef = category.units.find((u) => u.id === toUnitId);
    if (!fromDef || !toDef || toDef.factorToBase === 0) return value;

    const baseVal = value * fromDef.factorToBase;
    return baseVal / toDef.factorToBase;
}

export function formatConvertedNumber(val: number): string {
    if (!Number.isFinite(val)) return "0";
    if (val === 0) return "0";
    const abs = Math.abs(val);
    if (abs >= 1e9 || abs < 1e-6) {
        return val.toExponential(4);
    }
    const rounded = Number(val.toPrecision(8));
    return String(rounded);
}
