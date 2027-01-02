export const AMAZON_ASSOCIATE_TAG = "blossomsarchi-22";

export interface AmazonPrItem {
    label: string;
    keyword: string;
}

export interface AmazonPrLink {
    label: string;
    href: string;
}

export function buildAmazonSearchUrl(
    keyword: string,
    tag = AMAZON_ASSOCIATE_TAG,
): string {
    return `https://www.amazon.co.jp/s?k=${encodeURIComponent(keyword)}&tag=${encodeURIComponent(tag)}`;
}

const TOOL_PR_MAP: Record<string, AmazonPrItem[]> = {
    "/exif-frame": [
        { label: "UHS-II 高速SDカードを見る", keyword: "SDカード UHS-II 128GB" },
        { label: "写真保存用 外付けSSDを見る", keyword: "外付けSSD ポータブル 1TB" },
    ],
    "/hyperfocal": [
        { label: "風景撮影用 三脚・雲台を見る", keyword: "トラベル三脚 カメラ" },
        { label: "UHS-II 高速SDカードを見る", keyword: "SDカード UHS-II 128GB" },
    ],
    "/exposure-calculator": [
        { label: "可変NDフィルターを見る", keyword: "可変NDフィルター カメラ" },
        { label: "レリーズ・リモコンを見る", keyword: "カメラ リモートレリーズ" },
    ],
    "/timelapse-calculator": [
        { label: "大容量SDカードを見る", keyword: "SDカード 256GB V30" },
        { label: "モバイルバッテリーを見る", keyword: "モバイルバッテリー 大容量 PD" },
    ],
    "/thumbnail-maker": [
        { label: "デスク用モニターライトを見る", keyword: "モニターライト デスクライト" },
        { label: "配信用USBマイクを見る", keyword: "USB コンデンサーマイク 配信" },
    ],
    "/photo-composite": [
        { label: "液晶ペンタブレットを見る", keyword: "液晶ペンタブレット" },
        { label: "写真編集向け外付けSSDを見る", keyword: "外付けSSD ポータブル 1TB" },
    ],
    "/transparent-bg": [
        { label: "ペンタブレット・左手デバイスを見る", keyword: "左手デバイス クリエイター" },
    ],
    "/image-compressor": [
        { label: "写真整理用 外付けSSDを見る", keyword: "外付けSSD ポータブル 1TB" },
    ],
    "/headphone-driveability": [
        { label: "USB DAC・ヘッドホンアンプを見る", keyword: "USB DAC ヘッドホンアンプ" },
        { label: "モニターヘッドホンを見る", keyword: "モニターヘッドホン 有線" },
    ],
    "/audio-cutter": [
        { label: "オーディオインターフェースを見る", keyword: "オーディオインターフェース USB" },
    ],
    "/video-to-audio": [
        { label: "モニターヘッドホンを見る", keyword: "モニターヘッドホン 有線" },
    ],
    "/moving-cost-calculator": [
        { label: "引っ越しダンボール・梱包資材を見る", keyword: "引っ越し ダンボール セット" },
        { label: "レーザー距離計・メジャーを見る", keyword: "レーザー距離計 部屋" },
    ],
    "/room-size-calculator": [
        { label: "レーザー距離計・メジャーを見る", keyword: "レーザー距離計 部屋" },
        { label: "家具配置に便利なインテリアを見る", keyword: "シングルベッド フレーム" },
    ],
    "/electricity-calculator": [
        { label: "消費電力が測れるスマートプラグを見る", keyword: "スマートプラグ 電力計測" },
    ],
    "/resume-builder": [
        { label: "JIS規格 履歴書用紙セットを見る", keyword: "履歴書 JIS規格 A4" },
    ],
    "/wareki-converter": [
        { label: "JIS規格 履歴書用紙セットを見る", keyword: "履歴書 JIS規格 A4" },
    ],
};

/**
 * 日本語ページ限定で、ツールの用途に合う Amazon アソシエイト関連リンクを返す。
 * 海外ロケールでは空配列を返す。
 */
export function getToolPrRecommendations(
    rawPath: string,
    locale: string,
): AmazonPrLink[] {
    if (locale !== "ja") return [];
    const clean = rawPath.replace(/\/+$/, "") || "/";
    const items = TOOL_PR_MAP[clean];
    if (!items || items.length === 0) return [];
    return items.map((item) => ({
        label: item.label,
        href: buildAmazonSearchUrl(item.keyword),
    }));
}
