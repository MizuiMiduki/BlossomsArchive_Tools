export interface ToolFaqItem {
    question: string;
    answer: string;
}

export const DEFAULT_TOOL_FAQS: ReadonlyArray<ToolFaqItem> = [
    {
        question: "データは外部サーバーに送信されますか？",
        answer:
            "いいえ。画像・音声・PDF・テキスト処理はすべてお使いのブラウザ内で完結し、外部サーバーへ送信・保存されません。",
    },
    {
        question: "無料で登録・ログインなしで使えますか？",
        answer:
            "はい。アカウント登録やログイン不要で、個人・商用を問わず完全無料でご利用いただけます。",
    },
    {
        question: "スマホやタブレットでも使えますか？",
        answer:
            "はい。PC・iPhone・Android など各種モダンブラウザの画面サイズに自動対応しています。",
    },
];

export const TOOL_FAQS: Record<string, ReadonlyArray<ToolFaqItem>> = {
    "/image-compressor": [
        {
            question: "100KB以下や2MB以下など指定した容量にピッタリ圧縮できますか？",
            answer:
                "はい。50KB〜5MBのワンタッププリセットや任意のKB/MB指定に対応し、画質の二分探索と必要時の自動縮小で指定容量以下に最適化します。",
        },
        {
            question: "透過PNGやWebP・JPEGの相互変換にも対応していますか？",
            answer:
                "はい。WebP・JPEG・PNGの出力形式を1タップで切り替えられ、JPEG変換時の透過背景は自動で白背景に補完されます。",
        },
        {
            question: "複数枚の画像を一括で圧縮して保存できますか？",
            answer:
                "はい。複数の画像をまとめてドロップ（またはCtrl+V貼り付け）し、一括圧縮した結果をZIPファイルでまとめて保存できます。",
        },
    ],
    "/id-photo-maker": [
        {
            question: "履歴書・マイナンバー・パスポートなど規格サイズに対応していますか？",
            answer:
                "はい。履歴書(30×40mm)、マイナンバー・パスポート(35×45mm)、運転免許(24×30mm)、資格試験(40×50mm)の300dpi高精細出力に対応しています。",
        },
        {
            question: "コンビニのマルチコピー機でそのまま印刷できますか？",
            answer:
                "はい。「L判プリント（4枚/6枚配置）」で保存した画像をセブン・ローソン・ファミマ等の写真プリント（L判）で印刷し、枠線に沿って切るだけで使えます。",
        },
        {
            question: "顔写真をアップロードして個人情報漏洩の心配はありませんか？",
            answer:
                "ご安心ください。画像の切り抜き・明るさ調整・シート生成はすべてブラウザ内のみで完結し、外部サーバーには一切送信されません。",
        },
    ],
    "/pdf-compressor": [
        {
            question: "PDFの画質を保ったままファイル容量を減らせますか？",
            answer:
                "はい。72dpi（最大圧縮）・120dpi（標準バランス）・150dpi（高画質軽量）のプリセットやJPEG画質調整、モノクロ化を用途に合わせて選べます。",
        },
        {
            question: "社外秘の請求書や履歴書PDFを圧縮しても安全ですか？",
            answer:
                "はい。すべてのPDF解析・再圧縮処理はお使いの端末（ブラウザ）内で行われるため、サーバーへファイルがアップロードされることはありません。",
        },
        {
            question: "何ページまでのPDFに対応していますか？",
            answer:
                "端末のメモリが許す限り複数ページのPDFを一括圧縮でき、進捗状況もページ単位でリアルタイム表示されます。",
        },
    ],
    "/encoder-decoder": [
        {
            question: "日本語を含むURLやBase64の変換で文字化けしませんか？",
            answer:
                "はい。UTF-8ベースのエンコード・デコードに対応しているため、日本語や絵文字を含む文字列も文字化けせず正確に相互変換できます。",
        },
        {
            question: "URL-Safe Base64や大文字SHA-256ハッシュ出力に対応していますか？",
            answer:
                "はい。オプションでURL-Safe Base64（+/=置換）、encodeURIComponent切替、SHA-1/SHA-256/SHA-512の大文字出力を1タップで切り替えられます。",
        },
        {
            question: "入力した文字列やハッシュ値が外部に記録されませんか？",
            answer:
                "いいえ。Web Crypto API等を用いてブラウザ内で即座に変換・ハッシュ計算を行うため、機密トークンやパスワードも外部送信されません。",
        },
    ],
    "/gif-maker": [
        {
            question: "1枚の静止画からキラキラや桜吹雪の動くGIFを作れますか？",
            answer:
                "はい。「静止画エフェクト」タブで画像を1枚選ぶだけで、キラキラ・桜吹雪・雪・ハート・シマー光沢・ズーム等のループGIFを作成できます。",
        },
        {
            question: "既存のGIFアニメを1コマずつPNG画像に分解できますか？",
            answer:
                "はい。「GIFコマ抜き分解」タブにGIFファイルを読み込むと、全フレームをPNG画像としてプレビュー・個別保存できます。",
        },
        {
            question: "作成したGIFに透かし（ウォーターマーク）は入りますか？",
            answer:
                "いいえ。透かしなしでそのまま保存でき、SNSアイコン・カスタム絵文字・ブログ記事素材として自由にご利用いただけます。",
        },
    ],
    "/qr_code": [
        {
            question: "作成したQRコードに有効期限やスキャン回数制限はありますか？",
            answer:
                "いいえ。標準規格の静的QRコードを生成するため有効期限や回数制限はなく、URLが変わらない限り永久に使用できます。",
        },
        {
            question: "印刷物向けにベクター形式（SVG）でも保存できますか？",
            answer:
                "はい。PNG・JPEG・WebPに加えて、拡大しても劣化しないSVGベクター形式でのダウンロードに対応しています。",
        },
        {
            question: "生成したQRコードは商用利用できますか？",
            answer:
                "はい。チラシ・名刺・店舗POP・Webサイトなど、商用・非商用を問わず無料でご利用いただけます。",
        },
    ],
    "/video-compressor": [
        {
            question: "X (Twitter) やDiscord・LINEの容量制限に合わせて動画を圧縮できますか？",
            answer:
                "はい。目標サイズ・解像度・ビットレートを指定して、ブラウザ上のWebCodecs / Canvas処理でMP4動画を軽量化できます。",
        },
        {
            question: "動画ファイルはサーバーにアップロードされますか？",
            answer:
                "いいえ。すべてのエンコード処理はお使いの端末内で実行されるため、大容量動画のアップロード待ち時間や情報漏洩リスクがありません。",
        },
        {
            question: "音声付きの動画もそのまま圧縮できますか？",
            answer:
                "はい。映像と音声を同期させたままMP4ファイルとして書き出せます。",
        },
    ],
    "/image-padding": [
        {
            question: "InstagramやX向けに画像を切り抜かずに1:1や4:5にできますか？",
            answer:
                "はい。元画像をトリミングせず上下または左右に白・黒・透過・画像端の平均色などで余白を追加し、最適な比率へ調整できます。",
        },
        {
            question: "スクリーンショットをCtrl+Vで直接貼り付けできますか？",
            answer:
                "はい。コピーした画像をそのままCtrl+V（MacはCmd+V）で貼り付けて即座に余白加工できます。",
        },
        {
            question: "高画質のままPNGやJPEGで保存できますか？",
            answer:
                "はい。PNG（可逆・透過対応）・JPEG・WebPから選んで元解像度を活かしたまま出力できます。",
        },
    ],
    "/password-generator": [
        {
            question: "生成されるパスワードのランダム性は安全ですか？",
            answer:
                "はい。一般的なMath.random()ではなく、暗号学的に安全なWeb Crypto API（window.crypto.getRandomValues）を使用して生成しています。",
        },
        {
            question: "記号なしや似た文字（0/O, 1/l）の除外に対応していますか？",
            answer:
                "はい。大文字・小文字・数字・記号の有無や桁数を自由に指定し、複数個を一括生成してワンクリックでコピーできます。",
        },
        {
            question: "生成履歴が外部サーバーに保存されることはありませんか？",
            answer:
                "一切ありません。パスワードの生成処理は完全にブラウザ内で完結し、通信は行われません。",
        },
    ],
    "/compound-calculator": [
        {
            question: "複利計算では毎月積立と年利を自由に設定できますか？",
            answer:
                "はい。初期元本・毎月積立額・想定年利・運用期間（最大60年）を自由に設定し、年ごとの元本・利息・合計残高を一覧で確認できます。",
        },
        {
            question: "住宅ローンや分割払いの毎月返済額も計算できますか？",
            answer:
                "はい。「ローン返済計算」タブで借入金額・年利・返済年数を入力すると、元利均等返済の毎月返済額・総返済額・総利息を即座に計算します。",
        },
        {
            question: "計算結果に税金や手数料は含まれますか？",
            answer:
                "いいえ。税制や金融機関ごとの手数料に依存しない純粋な複利・元利均等数式に基づく概算シミュレーションです。",
        },
    ],
    "/screen-recorder": [
        {
            question: "録画時間の上限や透かし（ウォーターマーク）はありますか？",
            answer:
                "いいえ。時間無制限・透かし（ウォーターマーク）なしで、お使いのPCのメモリが許す限り自由に録画・保存できます。",
        },
        {
            question: "録画した動画はサーバーに送信されませんか？",
            answer:
                "はい。ブラウザ標準のMediaRecorder APIを用いてお使いのPC内部のみで録画データを生成するため、外部サーバーへは一切送信されません。",
        },
        {
            question: "音声やマイクも一緒に録音できますか？",
            answer:
                "はい。「タブ・システム音声を録音する」および「マイク音声を同時に録音する」チェックボックスで柔軟に選択できます。",
        },
    ],
    "/resume-builder": [
        {
            question: "入力した個人情報や住所はサーバーに送信されますか？",
            answer:
                "いいえ。すべてお使いのブラウザ内のみで処理され、下書きもブラウザのlocalStorageにのみ保存されます。外部サーバーへ送信されることは一切ありません。",
        },
        {
            question: "PDFとして保存するにはどうすればよいですか？",
            answer:
                "「PDF保存 / 印刷」ボタンを押し、ブラウザの印刷ダイアログで出力先（送信先）に「PDFに保存」を選択してください。A4・B5サイズに対応しています。",
        },
    ],
    "/psd-converter": [
        {
            question: "PSDファイルが外部サーバーにアップロードされることはありますか？",
            answer:
                "いいえ。ブラウザ内で直接PSDファイルを解析してCanvas合成・書き出しを行うため、イラストや立ち絵データが外部に送信されることはありません。",
        },
        {
            question: "表情差分をまとめて書き出すことはできますか？",
            answer:
                "はい。レイヤー一覧の「排他」ボタンで目・口・表情などを切り替えながら差分リストに登録するか、グループ一括登録を使ってZIPファイルとしてまとめて書き出せます。",
        },
    ],
};

export function getToolFaqs(path: string): ReadonlyArray<ToolFaqItem> {
    return TOOL_FAQS[path] ?? DEFAULT_TOOL_FAQS;
}

export function buildFaqPageJsonLd(
    path: string,
    pageUrl: string,
): Record<string, unknown> | null {
    const items = TOOL_FAQS[path];
    if (!items || items.length === 0) return null;
    return {
        "@type": "FAQPage",
        "@id": `${pageUrl}#faq`,
        mainEntity: items.map((item) => ({
            "@type": "Question",
            name: item.question,
            acceptedAnswer: {
                "@type": "Answer",
                text: item.answer,
            },
        })),
    };
}
