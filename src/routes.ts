import {
    DEFAULT_LOCALE,
    SUPPORTED_LOCALES,
    getLocaleFromPath,
    getPathWithLocale,
    getPathWithoutLocale,
    getUiTranslations,
    type SupportedLocale,
} from "./i18n/index";
import { getRuntimeRouteMeta } from "./i18n/runtimeRouteMeta";
import { buildFaqPageJsonLd } from "./utils/toolFaqs";

export interface Route {
    path: string;
    title: string;
    description: string;
    hidden?: boolean;
    applicationCategory?:
        | "UtilityApplication"
        | "DeveloperApplication"
        | "DesignApplication"
        | "MultimediaApplication";
    keywords?: string[];
}

export const SITE_URL = "https://tools.blossomsarchive.com";
export const SITE_TITLE = "BlossomsArchive Tools";
export const SITE_DESCRIPTION =
    "BlossomsArchive Toolsは、電卓やQRコード生成、画像変換、動画圧縮、文字コード変換、OGP・SEOメタタグ確認など、日常やWeb制作・開発に役立つ高品質なWebツールを完全無料で提供しています。";
export const SITE_FAVICON = "https://tools.blossomsarchive.com/icon-32.png";
export const SITE_LOGO =
    "https://tools.blossomsarchive.com/icon-192.png";
export const DEFAULT_OG_IMAGE =
    "https://tools.blossomsarchive.com/icon-192.png";
export const PUBLISHER_NAME = "BlossomsArchive";
export const PUBLISHER_URL = "https://blossomsarchive.com";
export const INDEXNOW_KEY = "cd0faa6619fc661161fd621dde383c52";
export const INDEXNOW_KEY_LOCATION = `${SITE_URL}/${INDEXNOW_KEY}.txt`;

export const routes: Route[] = [
    {
        path: "/",
        title: "ホーム",
        description: SITE_DESCRIPTION,
        keywords: [
            "Webツール",
            "便利ツール",
            "オンラインツール",
            "無料ツール",
            "BlossomsArchive Tools",
        ],
    },
    {
        path: "/calculator",
        title: "電卓ツール",
        description:
            "計算履歴を自動保存・クリック再利用しながら使えるシンプルで高機能な無料Web電卓です。四則演算や小数計算、連続計算、丸め誤差の自動補正にも対応し、ブラウザ完結で安全に動作します。",
        applicationCategory: "UtilityApplication",
        keywords: ["電卓", "計算機", "計算履歴", "無料電卓", "Web電卓"],
    },
    {
        path: "/qr_code",
        title: "QRコード生成",
        description:
            "URLや任意のテキストから高精細なQRコードをブラウザ上で即座に作成・ダウンロードできる無料ツールです。PNG・JPEG・WebPのほか印刷に最適なベクターSVG出力にも対応しています。",
        applicationCategory: "UtilityApplication",
        keywords: ["QRコード作成", "QRコード生成", "無料QR", "QRコードダウンロード"],
    },
    {
        path: "/password-generator",
        title: "パスワード生成",
        description:
            "文字種（大文字・小文字・数字・記号）や桁数を自由に指定し、Web Crypto API（CSPRNG）を用いて暗号学的に安全性の高い強固なパスワードを一括生成できる無料Webツールです。",
        applicationCategory: "UtilityApplication",
        keywords: ["パスワード生成", "パスワード作成", "ランダムパスワード", "セキュリティ"],
    },
    {
        path: "/lottery",
        title: "抽選ツール",
        description:
            "名前や項目リストから暗号学的疑似乱数（CSPRNG）を用いて公正・ランダムに抽選・選定できる無料ツールです。重複なし抽選や複数人同時選出、実行履歴の記録・コピーにも対応しています。",
        applicationCategory: "UtilityApplication",
        keywords: ["抽選ツール", "ランダム抽選", "くじ引き", "ルーレット", "公正抽選"],
    },
    {
        path: "/image-editor",
        title: "画像エディタ",
        description:
            "切り抜き・回転反転・色調補正・モザイクぼかし・ペン描画・文字入れ・透かし・署名をブラウザ内で完結できる無料画像エディタです。スマホ対応・外部送信なしで安全に編集できます。",
        applicationCategory: "DesignApplication",
        keywords: ["画像編集", "画像エディタ", "切り抜き", "モザイク", "透かし", "署名"],
    },
    {
        path: "/video-compressor",
        title: "動画圧縮",
        description:
            "動画ファイルの解像度やビットレート、フレームレートをブラウザ上で調整し、サーバーへアップロードせず完全ローカル処理で安全に圧縮・軽量化できる無料Webツールです。音声有無も設定可能です。",
        applicationCategory: "MultimediaApplication",
        keywords: ["動画圧縮", "動画軽量化", "MP4圧縮", "ブラウザ動画圧縮", "ファイル軽量化"],
    },
    {
        path: "/charset-converter",
        title: "文字コード変換",
        description:
            "UTF-8・Shift_JIS・EUC-JP・JIS等の文字コードや改行コードを相互変換。16進数HEXやUnicode表記、Base64変換、Unicode正規化、文字化け修復もブラウザ内で安全に行えます。",
        applicationCategory: "DeveloperApplication",
        keywords: ["文字コード変換", "Shift_JIS", "UTF-8", "EUC-JP", "文字化け修復"],
    },
    {
        path: "/access-info",
        title: "アクセス情報確認",
        description:
            "現在のグローバルIPアドレス、プロバイダ(ISP)、ブラウザ(User-Agent)、論理解像度・物理解像度、回線種別、バッテリー残量などのアクセス環境情報を一括確認・コピーできる無料ツールです。",
        applicationCategory: "DeveloperApplication",
        keywords: ["IPアドレス確認", "アクセス情報", "ユーザーエージェント", "環境確認"],
    },
    {
        path: "/ogp-checker",
        title: "OGP確認",
        description:
            "URLやHTMLからOGPタグ・Twitterカードの設定状況を解析し、X（旧Twitter）・Facebook・LINE・Discordでのシェアカード表示をリアルタイムにプレビュー確認できます。",
        applicationCategory: "DeveloperApplication",
        keywords: ["OGP確認", "Twitterカードプレビュー", "SNSシェア確認", "Open Graph", "メタタグ"],
    },
    {
        path: "/seo-checker",
        title: "SEO診断・メタタグ確認ツール（無料）",
        description:
            "URLやHTMLを入れるだけでSEO診断・確認を無料で即実行。title・description・canonical・見出し階層(H1-H6)・JSON-LD構造化データ・Google検索プレビューを一括チェックできます。",
        applicationCategory: "DeveloperApplication",
        keywords: ["SEO診断", "SEO確認", "メタタグ確認", "SEOチェッカー", "構造化データ"],
    },
    {
        path: "/exif-frame",
        title: "EXIFフレーム生成",
        description:
            "写真に撮影日時、カメラ機種、レンズ名、焦点距離、F値、シャッタースピード、ISO感度などのEXIF情報を美しくレイアウトしたフレーム画像をブラウザ完結で生成・保存できる無料ツールです。",
        applicationCategory: "DesignApplication",
        keywords: ["EXIFフレーム", "カメラ情報", "写真フレーム", "撮影データ", "フィルム風枠"],
    },
    {
        path: "/exif-editor",
        title: "Exifエディター",
        description:
            "写真のExif情報（焦点距離・35mm換算・F値・シャッター速度・ISO・カメラ/レンズ名）をテレコン×1.4 / ×2.0ワンタップや任意数値で書き換えてJPEG保存できる無料ツールです。",
        applicationCategory: "MultimediaApplication",
        keywords: ["Exif編集", "Exifエディター", "テレコン", "焦点距離変更", "Exif書き換え"],
    },
    {
        path: "/transparent-bg",
        title: "透過画像・背景追加",
        description:
            "透過PNGやWebP画像に単色・グラデーション・お好みの背景画像をワンタップで付けて、PNG・JPEG・WebPとしてブラウザ完結で保存できる無料ツールです。",
        applicationCategory: "DesignApplication",
        keywords: ["透過画像 背景", "PNG 背景追加", "背景色 追加", "透過PNG 変換"],
    },
    {
        path: "/timer",
        title: "時計（ミリ秒・アナログ）・タイマー・ストップウォッチ",
        description:
            "ミリ秒まで正確なリアルタイム時計・アナログ時計、ラップ対応ストップウォッチ、アラーム付きカウントダウン＆ポモドーロタイマーを1画面に統合。全画面表示対応・無料ブラウザ完結ツールです。",
        applicationCategory: "UtilityApplication",
        keywords: ["ミリ秒時計", "アナログ時計", "タイマー", "ストップウォッチ", "ポモドーロ"],
    },
    {
        path: "/hyperfocal",
        title: "過焦点距離計算",
        description:
            "カメラのセンサーサイズ、レンズ焦点距離、絞り値（F値）からパンフォーカス撮影に最適な過焦点距離と被写界深度（前方・後方ピント限界）を精密にシミュレーション計算できる無料ツールです。",
        applicationCategory: "UtilityApplication",
        keywords: ["過焦点距離", "パンフォーカス", "被写界深度", "カメラ計算", "DOF計算"],
    },
    {
        path: "/headphone-driveability",
        title: "イヤホン・ヘッドホン鳴らしやすさ",
        description:
            "イヤホンやヘッドホンのインピーダンスと音圧感度から、目標音圧に必要な出力電圧・電流・電力を計算し、スマホ直挿しやポタアン・据置アンプの駆動適性を判定できる無料ツールです。",
        applicationCategory: "UtilityApplication",
        keywords: ["ヘッドホン鳴らしやすさ", "インピーダンス", "音圧感度", "アンプ出力", "ポタアン"],
    },
    {
        path: "/text-converter",
        title: "テキスト・マークアップ変換",
        description:
            "MarkdownからHTML、HTMLからMarkdown・プレーンテキスト抽出、HTML特殊文字エスケープ・アンエスケープ、URLエンコード・デコードをブラウザ内で安全に相互変換できる無料ツールです。",
        applicationCategory: "DeveloperApplication",
        keywords: ["テキスト変換", "Markdown HTML変換", "HTMLプレーンテキスト変換", "全角半角変換"],
    },
    {
        path: "/exposure-calculator",
        title: "カメラ露出計算機",
        description:
            "スマホカメラでのリアルタイム露出計(測光)からND長秒露光・星空撮影まで、絞り(F値)・シャッター速度・ISO・NDの適正露出をシミュレーション・換算できる無料Webツールです。",
        applicationCategory: "MultimediaApplication",
        keywords: [
            "カメラ露出計算",
            "適正露出",
            "カメラ露出計",
            "スマホ露出計",
            "長秒露光",
            "NDフィルター計算",
            "シャッタースピード",
            "F値",
            "ISO感度",
            "露出換算",
        ],
    },
    {
        path: "/timelapse-calculator",
        title: "タイムラプス撮影計算機",
        description:
            "完成動画の長さや撮影間隔、実撮影時間から、タイムラプスに必要な総撮影枚数とSDカード容量を相互シミュレーションできる無料Web計算ツールです。",
        applicationCategory: "MultimediaApplication",
        keywords: ["タイムラプス計算", "インターバル撮影", "撮影間隔", "SDカード容量", "タイムラプス動画"],
    },
    {
        path: "/bpm-calculator",
        title: "BPMディレイ換算機",
        description:
            "テンポ（BPM）から音符ごとのディレイタイム（ms）やLFO周波数（Hz）を瞬時に算出。タップテンポ機能も備えたDTMや音響制作に役立つ無料Webツールです。",
        applicationCategory: "UtilityApplication",
        keywords: ["BPM計算", "ディレイタイム", "タップテンポ", "DTMツール", "LFO周波数"],
    },
    {
        path: "/json-formatter",
        title: "JSON整形・検証ツール",
        description:
            "JSONデータの構文エラー検証やインデント整形、1行圧縮（Minify）、データ統計をブラウザ内で安全に行える無料ツールです。サーバー通信なしの完全ローカル処理。",
        applicationCategory: "DeveloperApplication",
        keywords: ["JSON整形", "JSONバリデーター", "JSON検証", "JSONミニファイ", "JSONフォーマッター"],
    },
    {
        path: "/word-counter",
        title: "文字数カウント・原稿用紙換算",
        description:
            "入力テキストの文字数（空白除外）、行数、原稿用紙枚数、読了時間、文字種別（ひらがな・漢字等）の割合をリアルタイムに集計・分析できる無料Webツールです。",
        applicationCategory: "UtilityApplication",
        keywords: ["文字数カウント", "原稿用紙換算", "文字数チェッカー", "読了時間", "文章分析"],
    },
    {
        path: "/tier-maker",
        title: "ティア表作成ツール・Tier表メーカー",
        description:
            "【無料・登録不要・スマホ対応】テンプレから即作成！画像や文字をS/A/B/Cのランク行にドラッグ＆ドロップで並べてオリジナルTier表を作成し、高画質PNGで保存・共有できるブラウザ完結ツールです。",
        applicationCategory: "DesignApplication",
        keywords: ["Tier表作成ツール", "ティア表メーカー", "tier表 テンプレ", "ティアリスト", "ランキング作成"],
    },
    {
        path: "/sitemap-visualizer",
        title: "サイトマップ構造可視化",
        description:
            "sitemap.xmlやサイトURLからサイト構造を自動解析し、ディレクトリツリー・URL一覧表・多言語(hreflang)対応状況を可視化できる無料ツールです。sitemapindex再帰展開やrobots.txt自動検出にも対応。",
        applicationCategory: "DeveloperApplication",
        keywords: [
            "sitemap.xml",
            "サイトマップ可視化",
            "サイト構造",
            "hreflang",
            "多言語SEO",
            "sitemapindex",
        ],
    },
    {
        path: "/mosaic-art",
        title: "モザイクアート作成",
        description:
            "【無料・登録不要】お好みの完成画像と複数の構成画像から、色味の加工なしで素材本来の写真を並べた高精細モザイクアートをブラウザ完結で安全に生成できるツールです。",
        applicationCategory: "DesignApplication",
        keywords: [
            "モザイクアート",
            "フォトモザイク",
            "モザイク写真",
            "モザイクアート作成",
            "画像生成",
        ],
    },
    {
        path: "/ar-camera",
        title: "ARカメラ・立ち絵重ね撮影",
        description:
            "カメラ映像に立ち絵などの透過画像を重ねて写真や動画を撮影できる無料Webツールです。位置やサイズの調整・縦横向き切り替えに対応。",
        applicationCategory: "MultimediaApplication",
        keywords: [
            "ARカメラ",
            "立ち絵合成",
            "透過画像",
            "オーバーレイカメラ",
            "リアル影計算",
            "ブラウザカメラ",
        ],
    },
    {
        path: "/photo-composite",
        title: "写真・立ち絵合成スタジオ",
        description:
            "背景写真に複数の立ち絵を後から自然に組み合わせて、1枚の写真として保存できる無料Webツールです。拡大縮小・位置調整・レイヤー重ね順の編集に対応。",
        applicationCategory: "MultimediaApplication",
        keywords: [
            "写真合成",
            "立ち絵合成",
            "複数体",
            "被写界深度",
            "AI奥行き",
            "透過画像合成",
        ],
    },
    {
        path: "/sns-profile-maker",
        title: "SNSプロフィール画像メーカー",
        description:
            "推し活・カメラ機材紹介・クリエイター・ゲーマーなどの用途別テンプレートとデザイン・カラーを選び、Misskey連携や写真・文字の差し替えでPNG出力できる無料ツールです。",
        applicationCategory: "DesignApplication",
        keywords: [
            "SNSプロフィール画像",
            "SNSプロフカード",
            "自己紹介カード",
            "ビジネス名刺カード",
            "推し活プロフィール",
            "カメラ機材紹介",
            "Misskey連携",
            "自己紹介カード",
        ],
    },
    {
        path: "/sns-announcement-maker",
        title: "SNS告知画像メーカー",
        description:
            "イベントお品書き・配信告知・新作リリース・募集案内などの用途別テンプレートとデザイン・カラーを選び、Misskey連携や画像差し替えでPNG出力できる無料ツールです。",
        applicationCategory: "DesignApplication",
        keywords: [
            "SNS告知画像",
            "イベントお品書き",
            "配信告知",
            "Misskey連携",
            "フライヤー作成",
        ],
    },
    {
        path: "/pdf-studio",
        title: "PDF結合・分割・並べ替え・画像変換",
        description:
            "複数のPDFファイルの結合・ページ分割・ドラッグ並べ替え・回転・PNG/JPEG/WebP画像変換をすべてブラウザ完結で安全に行える無料Webツールです。",
        applicationCategory: "UtilityApplication",
        keywords: [
            "PDF結合",
            "PDF分割",
            "PDF並べ替え",
            "PDF画像変換",
            "ブラウザ完結",
        ],
    },
    {
        path: "/split-bill",
        title: "割り勘・イベント精算ツール",
        description:
            "旅行や飲み会の立て替え分を入力すると最小送金回数で精算額を自動計算し、圧縮データをURLフラグメント(#)に保存してLINEなどでそのまま共有できる無料ツールです。",
        applicationCategory: "UtilityApplication",
        keywords: [
            "割り勘",
            "立て替え精算",
            "旅行精算",
            "飲み会精算",
            "LINE共有",
        ],
    },
    {
        path: "/table-converter",
        title: "CSV・JSON・Markdown表変換",
        description:
            "CSV・TSV・JSON配列・Markdownテーブルをブラウザ上で相互変換・整形できる無料ツールです。列幅揃え、JSONインデント調整、テーブルプレビュー、ファイル保存に対応しています。",
        applicationCategory: "DeveloperApplication",
        keywords: [
            "CSV変換",
            "JSON変換",
            "Markdownテーブル",
            "表変換",
            "TSV変換",
        ],
    },
    {
        path: "/text-diff",
        title: "テキスト差分比較 (Diff)",
        description:
            "2つのテキストやコードの差分を行単位・文字単位ハイライトで比較できる無料Webツールです。並べて比較・統合表示・Unified Diff出力・ファイル読込に対応しています。",
        applicationCategory: "DeveloperApplication",
        keywords: [
            "Diff",
            "テキスト比較",
            "差分比較",
            "Unified Diff",
            "コード比較",
        ],
    },
    {
        path: "/price-compare",
        title: "割引・ポイント・単価比較計算機",
        description:
            "商品の割引率（%引き・円引き）・ポイント還元率・内容量（g/kg/ml/L/個）から1g・100gあたりの実質単価を自動計算し、どれが一番お得かを比較できる無料Webツールです。",
        applicationCategory: "UtilityApplication",
        keywords: [
            "割引計算",
            "ポイント還元",
            "単価比較",
            "1gあたり",
            "お得比較",
        ],
    },
    {
        path: "/age-era-table",
        title: "年齢・和暦・西暦・干支早見表",
        description:
            "生年月日や和暦から満年齢・数え年・干支・和暦西暦変換を自動計算し、令和・平成・昭和の年齢早見表として活用できる無料Webツールです。",
        applicationCategory: "UtilityApplication",
        keywords: [
            "年齢早見表",
            "和暦西暦変換",
            "干支",
            "満年齢",
            "数え年",
        ],
    },
    {
        path: "/sns-avatar-checker",
        title: "SNSアイコン・ヘッダー比率確認",
        description:
            "X・Bluesky・Misskey・Threads・Mastodon・LINEの丸型アイコン見切れやヘッダー比率（3:1 / 9:16）・アイコン重なり位置をリアルタイム確認し、推奨サイズでPNG出力できる無料ツールです。",
        applicationCategory: "DesignApplication",
        keywords: [
            "SNSアイコン",
            "丸型アイコン",
            "ヘッダーサイズ",
            "比率チェッカー",
            "Misskey Bluesky",
        ],
    },
    {
        path: "/obs-overlay",
        title: "OBS配信用時計・タイマー・枠",
        description:
            "色・フォント・透過度をURLパラメータで自由にカスタマイズし、そのままOBS Studioのブラウザソースに貼って使えるサーバー不要の配信用時計・カウントダウン・コメント枠ツールです。",
        applicationCategory: "MultimediaApplication",
        keywords: [
            "OBS",
            "ブラウザソース",
            "配信時計",
            "コメント枠",
            "カウントダウン",
        ],
    },
    {
        path: "/sns-style-analyzer",
        title: "投稿スタイル・口癖・活動時間診断",
        description:
            "SNS投稿テキストやMisskey・Bluesky・Mastodonの公開投稿から、あなたの投稿タイプ・口癖ランキング・24時間活動時間帯を完全ブラウザ完結で無料診断し画像保存・共有できるWebツールです。",
        applicationCategory: "UtilityApplication",
        keywords: [
            "投稿スタイル診断",
            "口癖診断",
            "活動時間帯",
            "SNS分析",
            "Misskey Bluesky",
        ],
    },
    {
        path: "/sns-wrapped",
        title: "SNS年間まとめカードメーカー",
        description:
            "Misskey・Mastodon・Blueskyと連携し、対象年（アカウント開設年〜今年）の投稿数・頻出ワード・反響投稿をブラウザ内だけで集計してSNS年間まとめ画像（PNG）を作成できるツールです。",
        applicationCategory: "UtilityApplication",
        keywords: [
            "SNS年間まとめ",
            "Wrapped",
            "振り返りカード",
            "Misskey Bluesky Mastodon",
            "年次レポート",
        ],
    },
    {
        path: "/best-shots-collage",
        title: "ベストショットモザイク＆カレンダー",
        description:
            "連携SNSの対象年の画像投稿やローカル写真から、年間カレンダー風レイアウトやモザイクアート・コラージュ画像を完全ブラウザ完結で生成・保存できる無料Webツールです。",
        applicationCategory: "DesignApplication",
        keywords: [
            "ベストショット",
            "モザイクアート",
            "写真カレンダー",
            "コラージュ生成",
            "年間まとめ画像",
        ],
    },
    {
        path: "/youtube-thumbnail",
        title: "YouTubeサムネイル大画面確認",
        description:
            "指定したYouTube動画のURLやIDからサムネイル画像を大画面・全画面で鮮明に確認できる無料ビューア。再生時間バッジ被りや縮小時の視認性チェックにも対応しています。",
        applicationCategory: "MultimediaApplication",
        keywords: [
            "YouTubeサムネイル",
            "サムネイル確認",
            "大画面プレビュー",
            "YouTube",
            "サムネチェック",
        ],
    },
    {
        path: "/healing-sound",
        title: "ヒーリングサウンド生成・自然音ミキサー",
        description:
            "雨音・波・焚き火・風・せせらぎ等の自然音や528Hz・シンギングボウル・バイノーラルビートをWeb Audio APIで非周期生成し、自由にブレンドできる無料ヒーリング音ツールです。",
        applicationCategory: "MultimediaApplication",
        keywords: [
            "ヒーリング音",
            "自然音",
            "環境音ミキサー",
            "雨音",
            "焚き火",
            "528Hz",
            "シンギングボウル",
            "作業用BGM",
        ],
    },
    {
        path: "/video-editor",
        title: "SNS動画エディタ・トリミング＆モザイク",
        description:
            "SNS投稿向けに動画のカット・比率変換(16:9/9:16/1:1)・余白ぼかし・モザイク隠し・ミュート・倍速・テロップや透かし入れをブラウザ完結で行える無料動画編集ツールです。",
        applicationCategory: "MultimediaApplication",
        keywords: [
            "動画編集",
            "動画トリミング",
            "動画モザイク",
            "SNS動画",
            "アスペクト比変換",
            "動画ミュート",
        ],
    },
    {
        path: "/image-padding",
        title: "画像余白追加・比率調整",
        description:
            "画像の上下や左右に指定色の余白（レターボックス・ピラーボックス）を追加し、1:1や4:5・16:9・9:16などSNSや投稿先向けのアスペクト比に調整できる無料Webツールです。",
        applicationCategory: "DesignApplication",
        keywords: [
            "画像余白",
            "アスペクト比調整",
            "レターボックス",
            "ピラーボックス",
            "SNS画像",
            "白枠",
        ],
    },
    {
        path: "/rss-checker",
        title: "RSSチェッカー・フィード検証",
        description:
            "RSS 2.0・RSS 1.0(RDF)・Atom・JSON FeedのURLやXMLを解析し、チャンネル情報・記事一覧・日付・リンク・バリデーション警告を一括チェックできる無料ツールです。",
        applicationCategory: "DeveloperApplication",
        keywords: [
            "RSSチェッカー",
            "RSS確認",
            "Atom検証",
            "JSON Feed",
            "フィードチェック",
            "XML解析",
        ],
    },
    {
        path: "/color-palette",
        title: "色見本・カラーパレット作成",
        description:
            "任意のHEX・RGB・HSLカラーコードやカラーピッカーから、明度・彩度グラデーション、補色・類似色・トライアド等の配色見本とWCAGコントラスト比を一括生成できる無料ツールです。",
        applicationCategory: "DesignApplication",
        keywords: [
            "色見本",
            "カラーパレット",
            "カラーコード",
            "配色ツール",
            "WCAGコントラスト",
            "HEX変換",
        ],
    },
    {
        path: "/emoji-generator",
        title: "カスタム絵文字ジェネレーター",
        description:
            "テキストや画像からSlack・Misskey・Discord用のカスタム絵文字（静止画PNG/WebP・透過アニメGIF）をブラウザ完結で作成・容量チェックできる無料ツールです。",
        applicationCategory: "DesignApplication",
        keywords: [
            "絵文字ジェネレーター",
            "Slack絵文字",
            "Misskey絵文字",
            "カスタム絵文字",
            "GIF絵文字",
            "えもじ作成",
        ],
    },
    {
        path: "/screenshot-mockup",
        title: "モックアップ画像ジェネレーター",
        description:
            "スクリーンショットや画像にウィンドウ枠・ブラウザ枠・スマホ枠・グラデーション背景・立体シャドウを1タップで合成し、PNG/WebP画像として保存できる無料ツールです。",
        applicationCategory: "DesignApplication",
        keywords: ["モックアップ生成", "スクリーンショット加工", "デバイス枠", "ウィンドウ枠"],
    },
    {
        path: "/unit-converter",
        title: "単位・紙サイズ一括変換",
        description:
            "長さ・重さ・データ容量(KB/MB/GB/KiB/MiB)・温度・面積(坪/畳)・A4/B5/L判など紙サイズ一覧をワンタップで一括換算できる無料Webツールです。",
        applicationCategory: "UtilityApplication",
        keywords: ["単位変換", "紙サイズ", "A4サイズ", "データ容量変換", "坪畳換算"],
    },
    {
        path: "/favicon-generator",
        title: "ファビコン・アイコン一括生成",
        description:
            "1枚の画像からfavicon.ico(16/32/48pxマルチサイズ)・Apple Touch Icon(180px)・PWA用アイコン(192/512px)とHTML/manifestコードをブラウザ完結で生成できる無料ツールです。",
        applicationCategory: "DeveloperApplication",
        keywords: ["ファビコン生成", "favicon.ico", "アプリアイコン", "apple-touch-icon"],
    },
    {
        path: "/video-to-audio",
        title: "動画から音声抽出 (MP3/WAV/M4A)",
        description:
            "MP4・WebM・MOVなどの動画ファイルから音声トラックを完全ブラウザ処理で抽出し、MP3・WAV・M4A・AIFFとしてダウンロードできる無料ツールです。",
        applicationCategory: "MultimediaApplication",
        keywords: ["動画音声抽出", "MP4音声抜き出し", "MP3変換", "WAV変換", "M4A変換"],
    },
    {
        path: "/date-timezone-calculator",
        title: "日数・タイムゾーン計算",
        description:
            "2つの日付の日数差・〇日後/前の加減算・世界地図や任意都市でのタイムゾーン時差変換を行える無料ツールです。",
        applicationCategory: "UtilityApplication",
        keywords: ["日数計算", "日付計算", "タイムゾーン変換", "時差計算", "何日後"],
    },
    {
        path: "/gif-maker",
        title: "GIFアニメ作成・コマ抜きツール",
        description:
            "複数の画像や動画からアニメーションGIFを作成したり、GIFアニメから全フレームをPNG画像としてコマ抜き・分解保存できる無料ツールです。",
        applicationCategory: "MultimediaApplication",
        keywords: ["GIF作成", "GIFアニメ", "GIFコマ抜き", "GIF分解", "連番画像GIF"],
    },
    {
        path: "/signature-pad",
        title: "電子署名・透過サイン画像メーカー",
        description:
            "マウスや指で書いた手書きサインを背景透過PNGとしてブラウザ完結で作成・保存できる無料ツールです。インク色や線の太さ変更、余白トリミングにも対応します。",
        applicationCategory: "DesignApplication",
        keywords: ["電子署名", "手書きサイン", "透過PNG", "サイン作成", "オンライン署名"],
    },
    {
        path: "/audio-device-test",
        title: "マイク・スピーカー音質テスト",
        description:
            "イヤホン・ヘッドホン・スピーカーの左右(L/R)定位や低音〜高音チェック、マイクの入力レベル確認・テスト録音をブラウザ完結で行える無料ツールです。",
        applicationCategory: "MultimediaApplication",
        keywords: ["スピーカーテスト", "イヤホン左右確認", "マイクテスト", "音質チェック"],
    },
    {
        path: "/regex-tester",
        title: "正規表現テスター＆チートシート",
        description:
            "郵便番号・電話番号・メールアドレス・URLなど日本語向けプリセット付きで、正規表現の一致箇所をリアルタイムにハイライト確認できる無料開発者ツールです。",
        applicationCategory: "DeveloperApplication",
        keywords: ["正規表現", "RegExpテスター", "正規表現チェッカー", "チートシート"],
    },
    {
        path: "/font-preview",
        title: "フォント見比べ・文字サイズ確認",
        description:
            "游ゴシック・ヒラギノ・メイリオ・明朝・等幅など主要フォントに任意の文章を入力し、太さ・文字サイズ・行間を並べて見比べられる無料ツールです。",
        applicationCategory: "DesignApplication",
        keywords: ["フォント比較", "Webフォント", "日本語フォント", "書体確認"],
    },
    {
        path: "/contrast-checker",
        title: "コントラスト比・配色アクセシビリティ検証",
        description:
            "文字色と背景色のWCAG 2.1コントラスト比（AA/AAA基準）を即座に判定し、基準を満たす色へ1タップで自動補正できる無料Web制作・デザインツールです。",
        applicationCategory: "DeveloperApplication",
        keywords: ["コントラスト比", "WCAG", "アクセシビリティ", "配色チェック"],
    },
    {
        path: "/screen-test",
        title: "画面ドット抜け・焼き付き確認",
        description:
            "モニターやスマホ画面のドット抜け・輝点・黒点・有機ELの焼き付き・色ムラを全画面の単色（赤/緑/青/白/黒/グレー）や階調グラデで確認できる無料ツールです。",
        applicationCategory: "UtilityApplication",
        keywords: ["ドット抜け", "液晶テスト", "焼き付き確認", "モニターチェック"],
    },
    {
        path: "/keyboard-mouse-test",
        title: "キーボード・マウス故障チェッカー",
        description:
            "キーボードの反応しないキーやチャタリング（二重入力）、同時押し数（NKRO）、マウスの各ボタン故障・ダブルクリック現象・ホイール逆流・ポーリングレートをブラウザ内で簡単に診断できる無料ツールです。",
        applicationCategory: "UtilityApplication",
        keywords: ["キーボードテスト", "チャタリングチェック", "マウス故障診断", "ダブルクリック現象"],
    },
    {
        path: "/fps-test",
        title: "フレームレート・Hz確認テスト",
        description:
            "モニターのリフレッシュレート（60Hz / 120Hz / 144Hz / 240Hz等）を自動計測し、移動オブジェクトでフルレート・1/2・1/4の滑らかさやフレームドロップをリアルタイム比較できる無料ツールです。",
        applicationCategory: "UtilityApplication",
        keywords: ["フレームレート確認", "リフレッシュレート計測", "Hz確認", "FPS比較テスト"],
    },
    {
        path: "/gamepad-test",
        title: "コントローラー・ゲームパッド故障診断",
        description:
            "PC・スマホに接続したゲームパッドやコントローラーのスティックドリフト（勝手な入力）、全ボタン反応、トリガー押し込み値、振動テストをブラウザ完結で診断できる無料ツールです。",
        applicationCategory: "UtilityApplication",
        keywords: ["コントローラーテスト", "ゲームパッド診断", "スティックドリフト", "振動テスト"],
    },
    {
        path: "/salary-calculator",
        title: "年収・月収 手取り計算シミュレーター",
        description:
            "額面年収から手取り年収・月収の目安、健康保険・介護保険・厚生年金・雇用保険・所得税・住民税の内訳をリアルタイムに概算シミュレーションできる無料ツールです。",
        applicationCategory: "UtilityApplication",
        keywords: ["手取り計算", "年収シミュレーター", "社会保険料計算", "税金計算"],
    },
    {
        path: "/tax-calculator",
        title: "消費税（税込・税抜・軽減税率）計算機",
        description:
            "標準税率10%と軽減税率8%に対応し、税込・税抜の相互計算、端数処理（切捨/四捨五入/切上）、複数行の混在リスト一括計算をブラウザ内で即座に行える無料ツールです。",
        applicationCategory: "UtilityApplication",
        keywords: ["消費税計算", "税込計算", "税抜計算", "軽減税率8%"],
    },
    {
        path: "/reaction-test",
        title: "反応速度・クリック連打(CPS)テスト",
        description:
            "緑色に変わった瞬間の反応速度（ms計測・平均/自己ベスト）と、1秒〜30秒間のクリック連打速度（CPS）をブラウザで簡単に計測・シェアできる無料ツールです。",
        applicationCategory: "UtilityApplication",
        keywords: ["反応速度テスト", "CPSテスト", "クリック連打", "反射神経測定"],
    },
    {
        path: "/wage-converter",
        title: "時給・日給・月給・年収 換算ツール",
        description:
            "時給・日給・月給・年収のいずれかを入力するだけで、1日の労働時間・週勤務日数・賞与月数に応じてすべて相互換算できる無料ツールです。",
        applicationCategory: "UtilityApplication",
        keywords: ["時給年収換算", "月給時給計算", "日給換算", "給与計算"],
    },
    {
        path: "/image-compressor",
        title: "画像圧縮・容量指定(KB/MB)",
        description:
            "画像を指定したファイルサイズ（KB・MB以下）に自動で圧縮・軽量化できる無料ツールです。WebP・JPEG・PNG対応、複数画像の一括処理やサイズ縮小もブラウザ完結で安全に行えます。",
        applicationCategory: "DesignApplication",
        keywords: ["画像圧縮", "容量指定", "KB指定", "画像軽量化", "WebP圧縮"],
    },
    {
        path: "/id-photo-maker",
        title: "証明写真作成・履歴書＆L判",
        description:
            "スマホやPCの写真から履歴書(30×40mm)・マイナンバー/パスポート(35×45mm)・免許証サイズを自動作成し、コンビニL判プリント用の4枚/6枚レイアウト画像もブラウザ完結で出力できる無料ツールです。",
        applicationCategory: "DesignApplication",
        keywords: ["証明写真", "履歴書写真", "L判プリント", "パスポート写真", "証明写真作成"],
    },
    {
        path: "/pdf-compressor",
        title: "PDF圧縮・軽量化（無料）",
        description:
            "PDFファイルの容量をブラウザ内で安全に圧縮・軽量化できる無料ツールです。解像度(DPI)や画質プリセット、モノクロ化に対応し、サーバー送信なしでWeb提出・メール添付用にサイズを削減できます。",
        applicationCategory: "UtilityApplication",
        keywords: ["PDF圧縮", "PDF軽量化", "PDFサイズ削減", "PDF容量減らす"],
    },
    {
        path: "/encoder-decoder",
        title: "URLエンコード・Base64・SHA256",
        description:
            "URLエンコード・デコード、Base64（UTF-8/URL-Safe）、HTMLエスケープ、Hex、SHA-1/SHA-256/SHA-384/SHA-512ハッシュ値をブラウザ完結で一括変換・コピーできる無料開発者ツールです。",
        applicationCategory: "DeveloperApplication",
        keywords: ["URLエンコード", "Base64変換", "SHA256", "ハッシュ生成", "HTMLエスケープ"],
    },
    {
        path: "/compound-calculator",
        title: "複利・積立・ローン返済計算機",
        description:
            "初期元本・毎月積立額・想定年利・運用年数から複利運用の最終金額と年次推移を計算したり、借入額・金利・返済期間から毎月のローン返済額（元利均等）と総利息を即座にシミュレーションできる無料ツールです。",
        applicationCategory: "UtilityApplication",
        keywords: ["複利計算", "積立シミュレーション", "ローン返済計算", "利回り計算"],
    },
    {
        path: "/screen-recorder",
        title: "ブラウザ画面録画（透かしなし）",
        description:
            "ソフトのインストール不要でPC画面・ブラウザタブ・ウィンドウを録画し、透かしなしでMP4/WebM動画として保存できる無料ツールです。マイク音声の同時録音にも対応し、サーバー送信なしで完結します。",
        applicationCategory: "MultimediaApplication",
        keywords: ["画面録画", "スクリーンレコーダー", "ブラウザ画面録画", "無料画面録画"],
    },
    {
        path: "/resume-builder",
        title: "履歴書作成ツール（JIS規格・PDF）",
        description:
            "JIS規格準拠の履歴書をブラウザだけで作成し、そのまま印刷・PDF保存できる無料ツールです。入力内容はサーバーに送信されず、証明写真の貼り付けやJSONバックアップにも対応しています。",
        applicationCategory: "UtilityApplication",
        keywords: ["履歴書作成", "履歴書 PDF", "JIS規格 履歴書", "履歴書 ブラウザ", "無料履歴書"],
    },
    {
        path: "/psd-converter",
        title: "PSD画像変換・表情差分書き出し",
        description:
            "Photoshop形式（.psd）をブラウザだけでPNG・WebP・JPEGに変換できる無料ツールです。レイヤー表示切替や排他選択による表情差分の作成・ZIP一括書き出しに対応しています。",
        applicationCategory: "DesignApplication",
        keywords: ["PSD 画像変換", "PSD PNG 変換", "PSD 表情差分", "立ち絵 差分 書き出し", "PSDビューアー"],
    },
    {
        path: "/image-converter",
        title: "画像フォーマット一括変換 (WebP/PNG/JPEG)",
        description:
            "WebP・PNG・JPEG・GIF・SVG・BMP画像をブラウザ完結で相互に一括変換し、個別保存またはZIPでまとめてダウンロードできる無料ツールです。",
        applicationCategory: "MultimediaApplication",
        keywords: ["WebP PNG 変換", "画像フォーマット変換", "PNG JPEG 変換", "画像一括変換"],
    },
    {
        path: "/image-blur",
        title: "写真モザイク・ぼかし加工",
        description:
            "画像の顔や個人情報・ナンバープレート部分をドラッグで囲んで、モザイク・ぼかし・黒塗りをブラウザ完結で安全にかけられる無料プライバシー保護ツールです。",
        applicationCategory: "MultimediaApplication",
        keywords: ["画像 モザイク", "写真 ぼかし", "顔隠し ツール", "黒塗り マスキング"],
    },
    {
        path: "/loan-calculator",
        title: "ローン返済・金利シミュレーター",
        description:
            "借入金額・金利・返済期間から毎月の返済額・総返済額・利息総額を元利均等・元金均等で即座に計算できる無料ローンシミュレーターです。",
        applicationCategory: "UtilityApplication",
        keywords: ["ローン計算機", "住宅ローン シミュレーション", "返済額 計算", "元利均等 元金均等"],
    },
    {
        path: "/image-resize",
        title: "画像リサイズ・一括サイズ変更",
        description:
            "PNG・JPEG・WebP画像の横幅・高さをpx指定やSNS向けプリセットで複数枚まとめてリサイズし、個別保存やZIPダウンロードできる無料ツールです。",
        applicationCategory: "MultimediaApplication",
        keywords: ["画像 リサイズ", "画像 サイズ変更", "一括リサイズ", "px指定 リサイズ"],
    },
    {
        path: "/svg-converter",
        title: "SVG → PNG / WebP 高解像度変換",
        description:
            "SVGベクター画像やSVGコードをブラウザ完結で1x〜8xの高解像度PNG・WebPへ綺麗に変換してダウンロードできる無料ツールです。",
        applicationCategory: "DesignApplication",
        keywords: ["SVG PNG 変換", "SVG WebP 変換", "SVG 画像変換", "ベクター変換"],
    },
    {
        path: "/invoice-maker",
        title: "請求書・見積書・領収書 PDF作成",
        description:
            "インボイス制度（適格請求書・登録番号・10%/8%軽減税率別集計）に対応した請求書・見積書・領収書をブラウザだけで作成し、そのまま印刷・PDF保存できる無料ツールです。",
        applicationCategory: "UtilityApplication",
        keywords: ["請求書 作成 無料", "見積書 PDF", "領収書 作成", "インボイス対応 請求書"],
    },
    {
        path: "/cron-builder",
        title: "Cron式 GUIジェネレーター",
        description:
            "毎分・毎時・毎日・曜日指定などのCron式（crontab / GitHub Actions等）をGUIで直感的に組み立て、日本語の意味と次回実行予定時刻を即座に確認・コピーできる無料ツールです。",
        applicationCategory: "DeveloperApplication",
        keywords: ["cron 作成", "cron 式 ジェネレーター", "crontab 書き方", "cron 確認"],
    },
    {
        path: "/markdown-editor",
        title: "Markdown プレビュー＆HTML/PDF変換",
        description:
            "Markdown記法をリアルタイムでプレビューしながら、安全なHTMLコード変換・.mdファイル保存・印刷PDF書き出しができるブラウザ完結の無料エディターです。",
        applicationCategory: "DeveloperApplication",
        keywords: ["Markdown プレビュー", "Markdown HTML 変換", "Markdown PDF", "マークダウンエディター"],
    },
    {
        path: "/color-converter",
        title: "カラーコード変換 (HEX/RGB/HSL/CMYK)",
        description:
            "HEX・RGB・HSL・CMYKカラーコードをリアルタイムで相互変換し、CSSグラデーション生成とワンタップコピーができるWeb制作・デザイン向け無料ツールです。",
        applicationCategory: "DesignApplication",
        keywords: ["カラーコード 変換", "HEX RGB 変換", "RGB CMYK 変換", "CSS グラデーション"],
    },
    {
        path: "/sql-formatter",
        title: "SQL整形・フォーマットツール",
        description:
            "SELECT・JOIN・WHERE・GROUP BYを含むSQLクエリを見やすく自動改行・インデント整形、キーワード大文字/小文字変換、1行圧縮（Minify）できるブラウザ完結の無料ツールです。",
        applicationCategory: "DeveloperApplication",
        keywords: ["SQL 整形", "SQL フォーマット", "SQL beautifier", "SQL 圧縮"],
    },
    {
        path: "/bmi-calculator",
        title: "BMI・適正体重・基礎代謝計算",
        description:
            "身長と体重・年齢を入力するだけでBMI値、肥満度判定（日本肥満学会基準）、標準体重・美容体重、基礎代謝量・消費カロリー目安を即座に計算できる無料ツールです。",
        applicationCategory: "UtilityApplication",
        keywords: ["BMI 計算", "適正体重 計算", "基礎代謝 計算", "肥満度 チェック"],
    },
    {
        path: "/text-list-tools",
        title: "テキスト行操作・重複削除・ソート",
        description:
            "複数行テキストの重複行削除、空行削除、五十音/ABC順ソート、連番付与、一括置換をブラウザ完結で瞬時に処理してコピーできる無料リスト整形ツールです。",
        applicationCategory: "UtilityApplication",
        keywords: ["重複行 削除", "テキスト ソート", "改行 整理", "一括置換 ツール"],
    },
    {
        path: "/time-calculator",
        title: "時間計算・〇〇分後／時間後",
        description:
            "現在時刻や指定した時刻から〇〇分後・〇〇時間後（または前）が何時何分か、翌日・前日の日付またぎも含めて即座に計算できる無料時間計算ツールです。",
        applicationCategory: "UtilityApplication",
        keywords: ["何分後 計算", "何時間後 何時", "時間計算 ツール", "時刻 足し算 引き算"],
    },
    {
        path: "/work-hours-calculator",
        title: "経過時間・勤務時間計算機",
        description:
            "開始時刻と終了時刻・休憩時間から実働時間（〇〇時間〇〇分・小数時間）を即座に計算できる無料ツールです。日またぎの夜勤シフトにも対応しています。",
        applicationCategory: "UtilityApplication",
        keywords: ["勤務時間 計算", "経過時間 計算", "実働時間 計算", "シフト 時間計算"],
    },
    {
        path: "/percentage-calculator",
        title: "パーセント・割合計算機",
        description:
            "「AはBの何%？」「AのB%は？」「増減率・割引・割増」「変化率」の4種類の割合・パーセント計算をワンタップで切り替えられる無料計算ツールです。",
        applicationCategory: "UtilityApplication",
        keywords: ["パーセント 計算", "割合 計算", "増減率 計算", "割引 計算"],
    },
    {
        path: "/sleep-calculator",
        title: "睡眠時間・起床時刻シミュレーター",
        description:
            "90分の睡眠サイクルと入眠時間をもとに、すっきり起きられる就寝時刻・起床時刻を逆算・シミュレーションできる無料睡眠計算ツールです。",
        applicationCategory: "UtilityApplication",
        keywords: ["睡眠時間 計算", "睡眠サイクル 計算", "寝る時間 起きる時間", "起床時刻"],
    },
    {
        path: "/download-time-calculator",
        title: "ダウンロード時間・転送時間計算機",
        description:
            "ファイルサイズ（GB/MB）と回線速度（Mbps/Gbps/MB/s）からダウンロード・ファイル転送の所要時間を即座に計算できる無料ツールです。",
        applicationCategory: "UtilityApplication",
        keywords: ["ダウンロード時間 計算", "転送時間 計算", "Mbps 計算", "回線速度 時間"],
    },
    {
        path: "/revolving-calculator",
        title: "リボ払い・分割払い 利息シミュレーター",
        description:
            "リボ払いの利用残高・実質年率・毎月の支払額から、完済まで何ヶ月かかるか、総支払額と支払利息がいくらになるかを即座に試算できる無料シミュレーターです。",
        applicationCategory: "UtilityApplication",
        keywords: ["リボ払い シミュレーション", "リボ払い 利息 計算", "リボ いつ終わる"],
    },
    {
        path: "/dividend-calculator",
        title: "配当金・目標利回り 必要資金シミュレーター",
        description:
            "「毎月〇万円の配当金を得るために必要な投資元本」や「保有資産からの年間・月間配当額」を想定利回りと税率設定から即座に計算できる無料シミュレーターです。",
        applicationCategory: "UtilityApplication",
        keywords: ["配当金 シミュレーション", "高配当株 必要資金", "配当利回り 計算"],
    },
    {
        path: "/electricity-calculator",
        title: "電気代・消費電力コスト計算機",
        description:
            "家電の消費電力（W）と1日の使用時間・電気料金単価（円/kWh）から、1時間・1日・1ヶ月・1年間の電気代を即座に計算できる無料電気代シミュレーターです。",
        applicationCategory: "UtilityApplication",
        keywords: ["電気代 計算", "ワット数 電気代", "消費電力 計算", "家電 電気代"],
    },
    {
        path: "/split-bill-calculator",
        title: "割り勘・傾斜配分 精算計算機",
        description:
            "飲み会や旅行の合計金額を均等割り・傾斜配分（多め/普通/少なめ）で即座に計算できる無料割り勘ツールです。100円・500円単位の切り上げや精算メッセージコピーにも対応。",
        applicationCategory: "UtilityApplication",
        keywords: ["割り勘 計算", "傾斜 割り勘", "飲み会 精算", "幹事 割り勘"],
    },
    {
        path: "/image-cropper",
        title: "画像切り抜き・アスペクト比クロップ",
        description:
            "PNG・JPEG・WebP画像をSNSアイコン(1:1)・YouTube(16:9)・OGP(1.91:1)などの比率プリセットや自由サイズでブラウザ完結で切り抜き保存できる無料ツールです。",
        applicationCategory: "DesignApplication",
        keywords: ["画像 切り抜き", "画像 トリミング", "アスペクト比 切り抜き"],
    },
    {
        path: "/audio-cutter",
        title: "音声カット・トリミング（MP3/WAV切り出し）",
        description:
            "MP3・WAV・M4Aなどの音声ファイルの開始位置と終了位置を指定して、必要な区間だけをサーバー送信なしで切り出してWAV保存できる無料音声トリミングツールです。",
        applicationCategory: "MultimediaApplication",
        keywords: ["音声 カット", "mp3 トリミング", "音声 切り出し", "wav 編集"],
    },
    {
        path: "/fuel-calculator",
        title: "ガソリン代・燃費・ドライブ費用計算機",
        description:
            "走行距離(km)・車の燃費(km/L)・ガソリン単価(円/L)と高速道路料金から、ガソリン代・必要給油量・ドライブ総額・1人あたり割り勘額を即座に計算できる無料ツールです。",
        applicationCategory: "UtilityApplication",
        keywords: ["ガソリン代 計算", "燃費 計算", "ドライブ 費用 割り勘"],
    },
    {
        path: "/uuid-generator",
        title: "UUID・ULID・ランダムトークン一括生成",
        description:
            "暗号学的乱数(CSPRNG)を使用してUUID v4・時系列ソート可能なUUID v7・ULID・ランダムAPIトークンを1〜100件まとめてブラウザ完結で生成できる無料開発ツールです。",
        applicationCategory: "DeveloperApplication",
        keywords: ["uuid 生成", "ulid 生成", "uuid v7", "ランダムトークン 生成"],
    },
    {
        path: "/gacha-probability",
        title: "ガチャ・抽選確率シミュレーター",
        description:
            "排出率(%)と試行回数（10連・100連など）から、1回以上当たる確率・0回（爆死）確率・90%/99%当たる必要回数を即座に計算できる無料確率シミュレーターです。",
        applicationCategory: "UtilityApplication",
        keywords: ["ガチャ 確率 計算", "抽選 確率", "n回 当たる確率"],
    },
    {
        path: "/exif-remover",
        title: "写真 EXIF・位置情報一括削除ツール",
        description:
            "SNS投稿前に写真(JPEG/PNG/WebP)に含まれるGPS位置情報・撮影日時・カメラ機材などのExifメタデータをブラウザ完結で一括削除し、個別またはZIPで保存できる無料ツールです。",
        applicationCategory: "DesignApplication",
        keywords: ["exif 削除", "写真 位置情報 削除", "exif 一括削除"],
    },
    {
        path: "/utm-builder",
        title: "UTMパラメータ生成・URL解析ビルダー",
        description:
            "Google Analytics (GA4) の計測用UTMパラメータ（utm_source / utm_medium / utm_campaign 等）付きURLをワンタッププリセットで生成・分解できる無料ツールです。",
        applicationCategory: "DeveloperApplication",
        keywords: ["utm パラメータ 生成", "utm ビルダー", "ga4 パラメータ"],
    },
    {
        path: "/css-generator",
        title: "CSS グラデーション・Box-Shadow 生成",
        description:
            "Web制作でよく使う美しいCSS linear-gradientとbox-shadowをリアルタイムプレビューしながら調整し、そのまま使えるCSSコードをワンタップコピーできる無料ツールです。",
        applicationCategory: "DeveloperApplication",
        keywords: ["css グラデーション ジェネレーター", "box-shadow 生成", "css 生成"],
    },
    {
        path: "/complete-calculator",
        title: "ランダムグッズ コンプ期待値計算機",
        description:
            "全何種類のランダムグッズ・ブラインド商品をコンプリートするのに必要な購入数の期待値と50%/80%/90%確率ラインを計算。1パック2個以上入りにも対応した無料ツールです。",
        applicationCategory: "UtilityApplication",
        keywords: ["ランダムグッズ コンプ 期待値", "コンプリート 確率 計算", "ブラインドグッズ 期待値"],
    },
    {
        path: "/resignation-calculator",
        title: "退職日・有給消化カレンダー逆算ツール",
        description:
            "希望する退職日と有給休暇の残日数から、有給消化開始日・最終出社日・退職届提出の目安日（14日前）を土日祝日ルールに合わせて逆算できる無料ツールです。",
        applicationCategory: "UtilityApplication",
        keywords: ["退職日 計算", "有給消化 逆算", "最終出社日 計算"],
    },
    {
        path: "/point-calculator",
        title: "ポイント還元 vs 現金値引き 比較計算機",
        description:
            "「20%ポイント還元」と「18%現金値引き」のどちらがお得かを実質負担額で比較し、ポイント付与上限にぴったり到達する購入金額も即座に計算できる無料ツールです。",
        applicationCategory: "UtilityApplication",
        keywords: ["ポイント還元 値引き 比較", "ポイント上限 計算", "キャッシュレス 還元"],
    },
    {
        path: "/subscription-calculator",
        title: "サブスク・固定費 年間コスト計算機",
        description:
            "月額サブスクや固定費を登録して1年間・3年間・5年間の総額を可視化し、月額払いと年額プランの割引率・損益分岐月数も比較できる無料節約シミュレーターです。",
        applicationCategory: "UtilityApplication",
        keywords: ["サブスク 計算", "固定費 年間", "年払い 比較"],
    },
    {
        path: "/room-size-calculator",
        title: "畳・平米(㎡)・坪 換算＆間取り計算機",
        description:
            "部屋の広さ（畳・平米㎡・坪）を江戸間・京間・不動産標準ごとに相互換算し、ベッドやデスクを置いた後の有効スペースも即座に計算できる無料引っ越しツールです。",
        applicationCategory: "UtilityApplication",
        keywords: ["畳 平米 換算", "坪 平米 計算", "間取り 広さ 計算"],
    },
    {
        path: "/moving-cost-calculator",
        title: "引っ越し初期費用・適正家賃計算機",
        description:
            "家賃・敷金・礼金・仲介手数料・引越し業者費用・家具家電費から新生活の初期費用総額を一括試算し、手取り月収に対する適正家賃の目安もチェックできる無料シミュレーターです。",
        applicationCategory: "UtilityApplication",
        keywords: ["引っ越し 初期費用 計算", "適正家賃", "賃貸 初期費用 シミュレーション"],
    },
    {
        path: "/sns-post-checker",
        title: "SNS投稿文字数・ハッシュタグ整理ツール",
        description:
            "X (Twitter)・Threads・Instagram・TikTok・YouTube概要欄の文字数上限や全角半角ウェイト、ハッシュタグの重複・個数をリアルタイムで確認・整理できる無料ツールです。",
        applicationCategory: "UtilityApplication",
        keywords: ["X 文字数 カウント", "SNS 文字数", "ハッシュタグ 重複 削除"],
    },
    {
        path: "/thumbnail-maker",
        title: "被写体検出サムネイル作成ツール",
        description:
            "写真内の人物やモノをブラウザ内AIで自動検出し、文字を被写体の裏面に回り込ませて立体的なYouTube・SNSサムネイルを作成・PNG保存できる無料ツールです。",
        applicationCategory: "DesignApplication",
        keywords: ["サムネイル 作成", "文字 裏 回り込み", "YouTube サムネイル メーカー"],
    },
    {
        path: "/wareki-converter",
        title: "和暦・西暦・年齢・卒業年 変換ツール",
        description:
            "西暦と和暦（令和・平成・昭和・大正・明治）を相互変換し、今年の年齢・干支・小学校から大学までの入学・卒業年度一覧を履歴書作成向けに一括計算できる無料ツールです。",
        applicationCategory: "UtilityApplication",
        keywords: ["和暦 西暦 変換", "入学 卒業年 早見表", "履歴書 年号 計算"],
    },
    {
        path: "/schedule-text",
        title: "日程調整テキスト一括生成ツール",
        description:
            "直近のカレンダー日付と時間帯をタップするだけで、ビジネス敬語・カジュアル・配信コラボ向けの「◯月◯日(火) 19:00〜21:00」候補リストを一括生成・コピーできる無料ツールです。",
        applicationCategory: "UtilityApplication",
        keywords: ["日程調整 テンプレート", "候補日 作成", "スケジュール 調整 文面"],
    },
    {
        path: "/watermark-maker",
        title: "画像透かし（ウォーターマーク）一括入れ",
        description:
            "画像に「無断転載禁止」「SAMPLE」「提出専用」などの透かし文字を斜めタイルや角配置でブラウザ完結で追加し、PNG/JPEGまたはZIPで一括保存できる無料ツールです。",
        applicationCategory: "MultimediaApplication",
        keywords: ["画像 透かし", "ウォーターマーク 一括", "無断転載禁止 透かし"],
    },
    {
        path: "/pii-masker",
        title: "個人情報マスク・匿名化ツール",
        description:
            "AIやチャットに文章・ログを貼り付ける前に、メールアドレス・電話番号・IPアドレス・郵便番号・URLをブラウザ内で自動検出し、安全に伏せ字・匿名化できる無料ツールです。",
        applicationCategory: "DeveloperApplication",
        keywords: ["個人情報 マスク", "匿名化 ツール", "AI 個人情報 伏せ字"],
    },
    {
        path: "/days-calculator",
        title: "日数カウントダウン・営業日計算",
        description:
            "目標日までの残り日数や2つの日付間の総日数・週数・土日祝を除いた営業日数を即座に計算。条件URL共有にも対応した無料日数計算ツールです。",
        applicationCategory: "UtilityApplication",
        keywords: ["日数 計算", "あと何日 カウントダウン", "営業日 計算"],
    },
    {
        path: "/color-picker",
        title: "画像スポイト・配色抽出ツール",
        description:
            "手元の画像をクリックしてHEX・RGB・HSLカラーコードを瞬時に取得し、画像内の主要カラーパレットも自動抽出できる無料スポイトツールです。",
        applicationCategory: "DesignApplication",
        keywords: ["画像 スポイト", "色 抽出", "カラーコード 取得"],
    },
    {
        path: "/serp-preview",
        title: "Google検索結果 (SERP) プレビュー",
        description:
            "記事タイトルとメタディスクリプションがPC・スマホのGoogle検索結果でどう表示・省略されるかをリアルタイムで確認できる無料SEOスニペットチェッカーです。",
        applicationCategory: "DeveloperApplication",
        keywords: ["Google検索結果 プレビュー", "SERP チェッカー", "タイトル 文字数"],
    },
    {
        path: "/team-divider",
        title: "チーム分け・順番シャッフルツール",
        description:
            "メンバー名を入力してワンタップで均等なチーム分けやランダムな発表順を決定できる無料ツールです。暗号学的乱数で公平にシャッフルします。",
        applicationCategory: "UtilityApplication",
        keywords: ["チーム分け ツール", "グループ分け ルーレット", "順番 シャッフル"],
    },
    {
        path: "/data-uri",
        title: "画像 Base64 Data URI 変換ツール",
        description:
            "PNG・JPEG・SVG画像をHTML/CSS埋め込み用のBase64 Data URIへ相互変換し、CSSコードコピーやData URIからの画像プレビュー・保存ができる無料開発ツールです。",
        applicationCategory: "DeveloperApplication",
        keywords: ["Data URI 変換", "画像 Base64 変換", "SVG Data URI"],
    },
    {
        path: "/privacy",
        title: "プライバシーポリシー",
        description: "BlossomsArchive Toolsのプライバシーポリシーです。ユーザーの入力データやファイルの完全クライアントサイド処理および個人情報保護に関する基本方針を掲載しています。",
        hidden: true,
    },
    {
        path: "/credits",
        title: "使用ライブラリ",
        description:
            "BlossomsArchive Toolsの開発・動作に使用しているオープンソースライブラリ（Solid.js・Tailwind CSS・DaisyUI等）とアイコンのライセンス情報一覧です。",
        hidden: true,
    },
];

export interface PageMetadata {
    title: string;
    description: string;
    url: string;
    keywords?: string[];
    locale: SupportedLocale;
    langTag: string;
    ogLocale: string;
}

export function normalizePath(pathname: string): string {
    if (!pathname || pathname === "/") return "/";
    return pathname.replace(/\/+$/, "");
}

export function getPageMetadata(
    pathname: string,
    explicitLocale?: SupportedLocale,
): PageMetadata {
    const locale = explicitLocale ?? getLocaleFromPath(pathname);
    const internalPath = normalizePath(getPathWithoutLocale(pathname));
    const route = routes.find((item) => item.path === internalPath);
    const localizedMeta = getRuntimeRouteMeta(internalPath, locale);
    const localeConfig = SUPPORTED_LOCALES[locale] ?? SUPPORTED_LOCALES[DEFAULT_LOCALE];

    const title =
        !route || internalPath === "/"
            ? SITE_TITLE
            : `${localizedMeta?.title ?? route.title} | ${SITE_TITLE}`;

    const localizedPath = getPathWithLocale(internalPath, locale);
    const fullUrl = `${SITE_URL}${localizedPath === "/" ? "/" : localizedPath}`;

    return {
        title,
        description:
            localizedMeta?.description ??
            route?.description ??
            SITE_DESCRIPTION,
        url: fullUrl,
        keywords: localizedMeta?.keywords ?? route?.keywords ?? [],
        locale,
        langTag: localeConfig.langTag,
        ogLocale: localeConfig.ogLocale,
    };
}

export interface JsonLdGraph {
    "@context": "https://schema.org";
    "@graph": any[];
}

/**
 * ページパスに応じた完全なJSON-LD構造化データ（Schema.org）を生成する。
 * Organization, WebSite, WebApplication, BreadcrumbList などを網羅。
 */
export function getPageJsonLd(
    pathname: string,
    explicitLocale?: SupportedLocale,
): JsonLdGraph {
    const locale = explicitLocale ?? getLocaleFromPath(pathname);
    const internalPath = normalizePath(getPathWithoutLocale(pathname));
    const route = routes.find((r) => r.path === internalPath);
    const localizedMeta = getRuntimeRouteMeta(internalPath, locale);
    const localeConfig = SUPPORTED_LOCALES[locale] ?? SUPPORTED_LOCALES[DEFAULT_LOCALE];
    const ui = getUiTranslations(locale);

    const localizedPath = getPathWithLocale(internalPath, locale);
    const currentUrl = `${SITE_URL}${localizedPath === "/" ? "/" : localizedPath}`;
    const localizedHomePath = getPathWithLocale("/", locale);
    const homeUrl = `${SITE_URL}${localizedHomePath === "/" ? "/" : localizedHomePath}`;

    const pageTitle =
        !route || internalPath === "/"
            ? SITE_TITLE
            : `${localizedMeta?.title ?? route.title} | ${SITE_TITLE}`;
    const pageDescription =
        localizedMeta?.description ??
        route?.description ??
        ui.siteDescription;

    const graph: any[] = [
        {
            "@type": "Organization",
            "@id": `${PUBLISHER_URL}#organization`,
            name: PUBLISHER_NAME,
            url: PUBLISHER_URL,
            logo: {
                "@type": "ImageObject",
                url: SITE_LOGO,
            },
        },
        {
            "@type": "WebSite",
            "@id": `${SITE_URL}/#website`,
            url: `${SITE_URL}/`,
            name: SITE_TITLE,
            description: ui.siteDescription,
            publisher: {
                "@id": `${PUBLISHER_URL}#organization`,
            },
            inLanguage: localeConfig.langTag,
            potentialAction: {
                "@type": "SearchAction",
                target: {
                    "@type": "EntryPoint",
                    urlTemplate: `${SITE_URL}/?q={search_term_string}`,
                },
                "query-input": "required name=search_term_string",
            },
        },
    ];

    if (internalPath === "/") {
        const publicTools = routes.filter((r) => r.path !== "/" && !r.hidden);
        // トップページ
        graph.push({
            "@type": "WebPage",
            "@id": `${currentUrl}#webpage`,
            url: currentUrl,
            name: SITE_TITLE,
            description: pageDescription,
            inLanguage: localeConfig.langTag,
            primaryImageOfPage: {
                "@type": "ImageObject",
                url: DEFAULT_OG_IMAGE,
            },
            speakable: {
                "@type": "SpeakableSpecification",
                cssSelector: ["h1", "header p"],
            },
            isPartOf: {
                "@id": `${SITE_URL}/#website`,
            },
            about: {
                "@id": `${PUBLISHER_URL}#organization`,
            },
            mainEntity: {
                "@type": "ItemList",
                numberOfItems: publicTools.length,
                itemListElement: publicTools.map((r, index) => {
                    const itemMeta = getRuntimeRouteMeta(r.path, locale);
                    const itemUrl = `${SITE_URL}${getPathWithLocale(r.path, locale)}`;
                    return {
                        "@type": "ListItem",
                        position: index + 1,
                        url: itemUrl,
                        name: itemMeta?.title ?? r.title,
                    };
                }),
            },
            hasPart: publicTools.map((r) => {
                const itemMeta = getRuntimeRouteMeta(r.path, locale);
                const itemUrl = `${SITE_URL}${getPathWithLocale(r.path, locale)}`;
                return {
                    "@type": "WebApplication",
                    name: itemMeta?.title ?? r.title,
                    url: itemUrl,
                    description: itemMeta?.description ?? r.description,
                };
            }),
        });

        return {
            "@context": "https://schema.org",
            "@graph": graph,
        };
    }

    if (route) {
        if (!route.hidden) {
            // 各WebツールのWebPage
            graph.push({
                "@type": "WebPage",
                "@id": `${currentUrl}#webpage`,
                url: currentUrl,
                name: pageTitle,
                description: pageDescription,
                inLanguage: localeConfig.langTag,
                primaryImageOfPage: {
                    "@type": "ImageObject",
                    url: DEFAULT_OG_IMAGE,
                },
                speakable: {
                    "@type": "SpeakableSpecification",
                    cssSelector: ["h1", "p"],
                },
                isPartOf: {
                    "@id": `${SITE_URL}/#website`,
                },
                breadcrumb: {
                    "@id": `${currentUrl}#breadcrumb`,
                },
                mainEntity: {
                    "@id": `${currentUrl}#webapp`,
                },
            });

            // 各Webアプリケーションツール (AI/GEO・検索エンジン向け完全仕様)
            graph.push({
                "@type": "WebApplication",
                "@id": `${currentUrl}#webapp`,
                name: pageTitle,
                url: currentUrl,
                description: pageDescription,
                applicationCategory:
                    route.applicationCategory || "UtilityApplication",
                operatingSystem: "All",
                browserRequirements: "Requires JavaScript. Requires HTML5.",
                inLanguage: localeConfig.langTag,
                isAccessibleForFree: true,
                softwareVersion: "1.0.0",
                featureList: pageDescription,
                keywords: localizedMeta?.keywords
                    ? localizedMeta.keywords.join(", ")
                    : route.keywords
                      ? route.keywords.join(", ")
                      : undefined,
                author: {
                    "@id": `${PUBLISHER_URL}#organization`,
                },
                offers: {
                    "@type": "Offer",
                    price: "0",
                    priceCurrency: "JPY",
                },
                provider: {
                    "@id": `${PUBLISHER_URL}#organization`,
                },
            });
        } else {
            // プライバシーポリシー等の静的ページ
            graph.push({
                "@type": "WebPage",
                "@id": `${currentUrl}#webpage`,
                name: pageTitle,
                url: currentUrl,
                description: pageDescription,
                inLanguage: localeConfig.langTag,
                primaryImageOfPage: {
                    "@type": "ImageObject",
                    url: DEFAULT_OG_IMAGE,
                },
                speakable: {
                    "@type": "SpeakableSpecification",
                    cssSelector: ["h1", "p"],
                },
                isPartOf: {
                    "@id": `${SITE_URL}/#website`,
                },
                breadcrumb: {
                    "@id": `${currentUrl}#breadcrumb`,
                },
            });
        }

        // パンくずリスト (BreadcrumbList)
        graph.push({
            "@type": "BreadcrumbList",
            "@id": `${currentUrl}#breadcrumb`,
            itemListElement: [
                {
                    "@type": "ListItem",
                    position: 1,
                    name: ui.home,
                    item: homeUrl,
                },
                {
                    "@type": "ListItem",
                    position: 2,
                    name: localizedMeta?.title ?? route.title,
                    item: currentUrl,
                },
            ],
        });

        if (locale === "ja") {
            const faqNode = buildFaqPageJsonLd(internalPath, currentUrl);
            if (faqNode) {
                graph.push(faqNode);
            }
        }
    }

    return {
        "@context": "https://schema.org",
        "@graph": graph,
    };
}
