import type { SupportedLocale } from "./types";

export interface LocalizedRouteMeta {
    title: string;
    description: string;
    keywords?: string[];
}

export type RouteTranslationsMap = Record<
    string,
    Record<SupportedLocale, LocalizedRouteMeta>
>;

export const ROUTE_TRANSLATIONS: RouteTranslationsMap = {
    "/": {
        ja: {
            title: "ホーム",
            description:
                "電卓やQRコード生成、画像変換、動画圧縮、文字コード変換、OGP・SEOメタタグ確認など、日常やWeb制作・開発に役立つ高品質なWebツールを完全無料で提供しています。",
            keywords: ["Webツール", "便利ツール", "オンラインツール", "無料ツール", "BlossomsArchive Tools"],
        },
        en: {
            title: "Home",
            description:
                "Free, high-quality, privacy-first web tools for daily tasks and web dev: calculator, QR codes, media conversion, compression, and SEO checkers in your browser.",
            keywords: ["web tools", "online tools", "free utilities", "developer tools", "BlossomsArchive Tools"],
        },
        ko: {
            title: "홈",
            description:
                "계산기, QR 코드 생성, 이미지 변환, 동영상 압축, 문자 코드 변환, OGP 및 SEO 메타태그 확인 등 일상과 웹 개발에 유용한 고품질 웹 도구를 완전 무료로 제공합니다.",
            keywords: ["웹 도구", "무료 온라인 도구", "유틸리티", "개발자 도구", "BlossomsArchive Tools"],
        },
        "zh-hans": {
            title: "首页",
            description:
                "免费提供高质量、注重隐私的在线工具箱：包含计算器、二维码生成、图片转换、视频压缩、字符编码转换、SEO及OGP检测等，满足日常与开发需求。",
            keywords: ["在线工具", "免费工具箱", "实用工具", "开发者工具", "BlossomsArchive Tools"],
        },
        "zh-hant": {
            title: "首頁",
            description:
                "免費提供高品質、注重隱私的線上工具箱：包含計算機、QR碼生成、圖片轉換、影片壓縮、字元編碼轉換、SEO與OGP檢測等，滿足日常與開發需求。",
            keywords: ["線上工具", "免費工具箱", "實用工具", "開發者工具", "BlossomsArchive Tools"],
        },
        ru: {
            title: "Главная",
            description:
                "Бесплатные веб-инструменты для повседневных задач и разработки: калькулятор, QR-коды, конвертер картинок, сжатие видео, проверка SEO и OGP в браузере.",
            keywords: ["онлайн инструменты", "бесплатные утилиты", "веб инструменты", "BlossomsArchive Tools"],
        },
    },
    "/calculator": {
        ja: {
            title: "電卓ツール",
            description:
                "計算履歴を自動保存・クリック再利用しながら使えるシンプルで高機能な無料Web電卓です。四則演算や小数計算、連続計算、丸め誤差の自動補正にも対応し、ブラウザ完結で安全に動作します。",
            keywords: ["電卓", "計算機", "計算履歴", "無料電卓", "Web電卓"],
        },
        en: {
            title: "Free Online Calculator with History",
            description:
                "Free, fast online calculator with auto-saved calculation history, click-to-reuse results, keyboard shortcuts, and precise decimal math in your browser.",
            keywords: ["calculator", "online calculator", "free calculator", "calculation history", "math tool"],
        },
        ko: {
            title: "온라인 계산기",
            description:
                "계산 기록을 자동 저장하고 클릭으로 재사용할 수 있는 깔끔하고 강력한 무료 웹 계산기입니다. 사칙연산, 소수점 계산, 키보드 입력을 완벽하게 지원합니다.",
            keywords: ["계산기", "온라인 계산기", "무료 계산기", "계산 기록", "웹 계산기"],
        },
        "zh-hans": {
            title: "在线计算器",
            description:
                "简洁高效的免费网页计算器，支持自动保存历史记录、快捷点击复用、高精度浮点数运算与键盘快捷操作，纯本地运行安全可靠。",
            keywords: ["计算器", "在线计算器", "免费计算器", "计算历史", "网页计算器"],
        },
        "zh-hant": {
            title: "線上計算機",
            description:
                "簡潔高效的免費網頁計算機，支援自動儲存歷史紀錄、點擊重複使用、高精度浮點數運算與鍵盤快捷操作，純本地運行安全可靠。",
            keywords: ["計算機", "線上計算機", "免費計算機", "計算紀錄", "網頁計算機"],
        },
        ru: {
            title: "Онлайн калькулятор",
            description:
                "Удобный бесплатный веб-калькулятор с сохранением истории вычислений, поддержкой клавиатуры, точными расчетами с плавающей точкой и локальной обработкой.",
            keywords: ["калькулятор", "онлайн калькулятор", "история вычислений", "бесплатный калькулятор"],
        },
    },
    "/qr_code": {
        ja: {
            title: "QRコード生成",
            description:
                "URLや任意のテキストから高精細なQRコードをブラウザ上で即座に作成・ダウンロードできる無料ツールです。PNG・JPEG・WebPのほか印刷に最適なベクターSVG出力にも対応しています。",
            keywords: ["QRコード作成", "QRコード生成", "無料QR", "QRコードダウンロード"],
        },
        en: {
            title: "QR Code Generator",
            description:
                "Generate high-resolution QR codes from URLs or text. Supports downloading in PNG, JPEG, WebP, and crisp vector SVG formats for print and digital use.",
            keywords: ["qr generator", "create qr code", "free qr code", "vector svg qr", "download qr"],
        },
        ko: {
            title: "QR 코드 생성기",
            description:
                "URL이나 텍스트를 입력하여 고화질 QR 코드를 즉시 생성하고 다운로드할 수 있는 무료 도구입니다. PNG, JPEG, WebP 및 인쇄용 고해상도 SVG 벡터 출력을 지원합니다.",
            keywords: ["QR코드 생성", "QR코드 만들기", "무료 QR", "SVG QR코드", "QR코드 다운로드"],
        },
        "zh-hans": {
            title: "二维码生成器",
            description:
                "快速将网址或文本生成高清晰度二维码，支持即时预览并免费导出为 PNG、JPEG、WebP 以及适用于印刷的高保真 SVG 矢量图格式。",
            keywords: ["二维码生成", "创建二维码", "免费二维码", "SVG二维码", "二维码下载"],
        },
        "zh-hant": {
            title: "QR碼生成器",
            description:
                "快速將網址或文字生成高解析度QR碼，支援即時預覽並免費匯出為 PNG、JPEG、WebP 以及適用於印刷的高解析度 SVG 向量圖格式。",
            keywords: ["QR碼生成", "製作QR碼", "免費QR碼", "SVG向量QR碼", "QR碼下載"],
        },
        ru: {
            title: "Генератор QR-кодов",
            description:
                "Бесплатный инструмент для быстрого создания QR-кодов из текста или ссылок. Скачивайте готовые коды в форматах PNG, JPEG, WebP и векторном SVG для печати.",
            keywords: ["генератор qr кодов", "создать qr код", "скачать qr", "векторный qr svg"],
        },
    },
    "/password-generator": {
        ja: {
            title: "パスワード生成",
            description:
                "文字種（大文字・小文字・数字・記号）や桁数を自由に指定し、Web Crypto API（CSPRNG）を用いて暗号学的に安全性の高い強固なパスワードを一括生成できる無料Webツールです。",
            keywords: ["パスワード生成", "パスワード作成", "ランダムパスワード", "セキュリティ"],
        },
        en: {
            title: "Password Generator",
            description:
                "Generate strong passwords using the browser's Web Crypto API (CSPRNG). Customize length, uppercase, lowercase, numbers, and symbols safely and securely.",
            keywords: ["password generator", "secure passwords", "random password", "csprng", "crypto generator"],
        },
        ko: {
            title: "비밀번호 생성기",
            description:
                "Web Crypto API(CSPRNG)를 사용하여 암호학적으로 안전한 강력한 무작위 비밀번호를 생성합니다. 대소문자, 숫자, 특수문자 조합 및 자릿수를 자유롭게 설정할 수 있습니다.",
            keywords: ["비밀번호 생성기", "랜덤 비밀번호", "강력한 패스워드", "보안 비밀번호"],
        },
        "zh-hans": {
            title: "强密码生成器",
            description:
                "利用浏览器原生 Web Crypto API (CSPRNG) 生成密码学级安全随机密码。可自由定制字符长度、大写字母、小写字母、数字及特殊符号组合。",
            keywords: ["密码生成器", "强密码", "随机密码", "密码安全", "在线密码生成"],
        },
        "zh-hant": {
            title: "強密碼產生器",
            description:
                "利用瀏覽器原生 Web Crypto API (CSPRNG) 生成密碼學級安全隨機密碼。可自由自訂字元長度、大寫字母、小寫字母、數字及特殊符號組合。",
            keywords: ["密碼產生器", "強密碼", "隨機密碼", "密碼安全", "線上密碼生成"],
        },
        ru: {
            title: "Генератор паролей",
            description:
                "Создавайте криптографически стойкие и надежные пароли с помощью Web Crypto API. Настраивайте длину, заглавные и строчные буквы, цифры и спецсимволы.",
            keywords: ["генератор паролей", "надежный пароль", "безопасный пароль", "случайный пароль"],
        },
    },
    "/lottery": {
        ja: {
            title: "抽選ツール",
            description:
                "名前や項目リストから暗号学的疑似乱数（CSPRNG）を用いて公正・ランダムに抽選・選定できる無料ツールです。重複なし抽選や複数人同時選出、実行履歴の記録・コピーにも対応しています。",
            keywords: ["抽選ツール", "ランダム抽選", "くじ引き", "ルーレット", "公正抽選"],
        },
        en: {
            title: "Fair Lottery & Raffle",
            description:
                "Pick fair, unbiased random winners from any list using cryptographic randomness (CSPRNG). Supports multiple winners, unique draws, and draw history.",
            keywords: ["lottery tool", "random picker", "raffle generator", "draw winners", "fair draw"],
        },
        ko: {
            title: "추첨 도구",
            description:
                "이름이나 항목 목록에서 암호학적 난수(CSPRNG)를 활용하여 공정하게 무작위 추첨을 진행하는 무료 도구입니다. 중복 없는 추첨, 다중 당첨자 선정, 추첨 기록을 지원합니다.",
            keywords: ["추첨 도구", "랜덤 추첨", "제비뽑기", "당첨자 추첨", "공정 추첨"],
        },
        "zh-hans": {
            title: "公正抽奖与随机挑选",
            description:
                "基于密码学伪随机数 (CSPRNG) 的完全公正随机抽奖与名单挑选工具。支持不重复抽取、多人同时中奖、结果导出与历史记录回顾。",
            keywords: ["抽奖工具", "随机抽选", "幸运抽奖", "公正抽奖", "名单挑选"],
        },
        "zh-hant": {
            title: "公正抽獎與隨機挑選",
            description:
                "基於密碼學偽隨機數 (CSPRNG) 的完全公正隨機抽獎與名單挑選工具。支援不重複抽取、多人同時中獎、結果匯出與歷史紀錄回顧。",
            keywords: ["抽獎工具", "隨機挑選", "幸運抽獎", "公正抽獎", "名單挑選"],
        },
        ru: {
            title: "Инструмент жеребьевки",
            description:
                "Честный генератор случайного выбора и розыгрышей на базе CSPRNG. Выбирайте победителей из списка без повторений с сохранением истории результатов.",
            keywords: ["жеребьевка", "случайный выбор", "генератор розыгрыша", "выбор победителя"],
        },
    },
    "/image_conversion": {
        ja: {
            title: "画像形式変換",
            description:
                "PNG・JPEG・WebPなどの画像フォーマットをサーバーへアップロードせずブラウザ内のCanvas APIで安全かつ高速に相互変換できる無料ツールです。透過画像の白背景補完にも対応します。",
            keywords: ["画像変換", "WebP変換", "PNG変換", "JPEG変換", "フォーマット変換"],
        },
        en: {
            title: "Image Format Converter",
            description:
                "Convert images between PNG, JPEG, and WebP instantly inside your browser using Canvas API without uploading files to any server. Fast, secure, and private.",
            keywords: ["image converter", "png to webp", "jpeg to webp", "convert image", "browser converter"],
        },
        ko: {
            title: "이미지 형식 변환기",
            description:
                "서버에 파일을 업로드하지 않고 브라우저 내 Canvas API를 활용하여 PNG, JPEG, WebP 이미지 형식을 안전하고 빠르게 상호 변환하는 무료 웹 도구입니다.",
            keywords: ["이미지 변환", "WebP 변환", "PNG 변환", "JPEG 변환", "포맷 변환"],
        },
        "zh-hans": {
            title: "图片格式转换工具",
            description:
                "无需上传服务器，完全在浏览器本地利用 Canvas API 极速相互转换 PNG、JPEG、WebP 格式图片，保护隐私并支持透明背景白色填充。",
            keywords: ["图片转换", "WebP转换", "PNG转换", "JPEG转换", "本地图片格式转换"],
        },
        "zh-hant": {
            title: "圖片格式轉換工具",
            description:
                "無需上傳伺服器，完全在瀏覽器本地利用 Canvas API 極速相互轉換 PNG、JPEG、WebP 格式圖片，保護隱私並支援透明背景白色填充。",
            keywords: ["圖片轉換", "WebP轉換", "PNG轉換", "JPEG轉換", "本地圖片格式轉換"],
        },
        ru: {
            title: "Конвертер изображений",
            description:
                "Быстрая и безопасная конвертация изображений между форматами PNG, JPEG и WebP прямо в браузере без загрузки на сервер с помощью Canvas API.",
            keywords: ["конвертер картинок", "png в webp", "jpeg в png", "конвертация фото онлайн"],
        },
    },
    "/image-editor": {
        ja: {
            title: "画像エディタ",
            description:
                "切り抜き・回転反転・色調補正・モザイクぼかし・ペン描画・文字入れ・透かし・署名をブラウザ内で完結できる無料画像エディタです。スマホ対応・外部送信なしで安全に編集できます。",
            keywords: ["画像編集", "画像エディタ", "切り抜き", "モザイク", "透かし", "署名"],
        },
        en: {
            title: "Image Editor",
            description:
                "Free browser image editor with crop, rotate, flip, color tuning, mosaic blur, pen, text, watermark, and signature. Runs locally with zero server uploads.",
            keywords: ["image editor", "crop image", "mosaic blur", "watermark", "photo editor"],
        },
        ko: {
            title: "이미지 편집기",
            description:
                "자르기, 회전/반전, 색감 보정, 모자이크/흐림, 펜 그리기, 텍스트, 워터마크, 서명을 서버 업로드 없이 브라우저에서 안전하게 처리하는 무료 이미지 편집기입니다.",
            keywords: ["이미지 편집기", "사진 자르기", "모자이크", "워터마크", "서명"],
        },
        "zh-hans": {
            title: "图像编辑器",
            description:
                "支持裁剪、旋转翻转、色彩调节、马赛克模糊、画笔涂鸦、文字添加、水印与签名的免费在线图像编辑器。全流程浏览器本地处理，无需上传服务器。",
            keywords: ["图像编辑器", "图片裁剪", "马赛克", "水印", "本地修图"],
        },
        "zh-hant": {
            title: "圖像編輯器",
            description:
                "支援裁切、旋轉翻轉、色彩調整、馬賽克模糊、畫筆塗鴉、文字添加、浮水印與簽名的免費線上圖像編輯器。全流程瀏覽器本地處理，無需上傳伺服器。",
            keywords: ["圖像編輯器", "圖片裁切", "馬賽克", "浮水印", "本地修圖"],
        },
        ru: {
            title: "Редактор изображений",
            description:
                "Браузерный редактор изображений: обрезка, поворот, цветокоррекция, мозаика, рисование, текст, водяной знак и подпись без загрузки на сервер.",
            keywords: ["редактор изображений", "обрезка фото", "мозаика", "водяной знак", "подпись"],
        },
    },
    "/video-compressor": {
        ja: {
            title: "動画圧縮",
            description:
                "動画ファイルの解像度やビットレート、フレームレートをブラウザ上で調整し、サーバーへアップロードせず完全ローカル処理で安全に圧縮・軽量化できる無料Webツールです。音声有無も設定可能です。",
            keywords: ["動画圧縮", "動画軽量化", "MP4圧縮", "ブラウザ動画圧縮", "ファイル軽量化"],
        },
        en: {
            title: "Free Video Compressor (No Upload)",
            description:
                "Compress MP4 videos locally in your browser with zero server uploads. Adjust resolution, bitrate, and FPS privately and download instantly.",
            keywords: ["free video compressor", "compress mp4 no upload", "reduce video file size", "private video compression"],
        },
        ko: {
            title: "동영상 압축기",
            description:
                "서버 업로드 없이 브라우저 로컬 환경에서 동영상의 해상도, 비트레이트, 프레임 레이트를 조절하여 안전하게 용량을 줄이고 최적화하는 무료 웹 도구입니다.",
            keywords: ["동영상 압축", "비디오 용량 줄이기", "MP4 압축", "동영상 최적화"],
        },
        "zh-hans": {
            title: "视频压缩与体积优化",
            description:
                "无需上传外部服务器，直接在浏览器端调节视频分辨率、比特率和帧率，全本地离线处理，高效安全地大幅压缩 MP4 等视频文件体积。",
            keywords: ["视频压缩", "减小视频体积", "MP4压缩", "本地视频压缩", "在线视频轻量化"],
        },
        "zh-hant": {
            title: "影片壓縮與容量最佳化",
            description:
                "無需上傳外部伺服器，直接在瀏覽器端調節影片解析度、位元速率和影格率，全本地離線處理，高效安全地大幅壓縮 MP4 等影片檔案容量。",
            keywords: ["影片壓縮", "減小影片容量", "MP4壓縮", "本地影片壓縮", "線上影片輕量化"],
        },
        ru: {
            title: "Сжатие видео онлайн",
            description:
                "Сжимайте MP4 видео локально в браузере без отправки на сервер. Настраивайте разрешение, битрейт и частоту кадров для уменьшения размера файла.",
            keywords: ["сжатие видео", "уменьшить размер mp4", "сжать видео онлайн", "оптимизация видео"],
        },
    },
    "/charset-converter": {
        ja: {
            title: "文字コード変換",
            description:
                "UTF-8・Shift_JIS・EUC-JP・JIS等の文字コードや改行コードを相互変換。16進数HEXやUnicode表記、Base64変換、Unicode正規化、文字化け修復もブラウザ内で安全に行えます。",
            keywords: ["文字コード変換", "Shift_JIS", "UTF-8", "EUC-JP", "文字化け修復"],
        },
        en: {
            title: "Charset Converter",
            description:
                "Convert text encodings between UTF-8, Shift_JIS, EUC-JP, JIS, Hex bytes, and Base64. Includes mojibake repair, newline conversion, and Unicode normalization.",
            keywords: ["charset converter", "text encoding", "utf-8", "shift_jis", "mojibake repair", "base64"],
        },
        ko: {
            title: "문자 인코딩 변환기",
            description:
                "UTF-8, Shift_JIS, EUC-JP, JIS 등 문자 인코딩과 줄바꿈 코드를 상호 변환하고, 16진수 HEX, Base64, 유니코드 정규화 및 깨진 텍스트 복구를 지원합니다.",
            keywords: ["문자 인코딩 변환", "UTF-8", "Shift_JIS", "인코딩 변환기", "텍스트 복구"],
        },
        "zh-hans": {
            title: "字符编码转换与乱码修复",
            description:
                "支持 UTF-8、Shift_JIS、EUC-JP、JIS、十六进制 HEX、Base64 与换行符的相互转换，提供 Unicode 文本正规化及乱码分析修复功能。",
            keywords: ["字符编码转换", "乱码修复", "UTF-8转换", "Shift_JIS", "Base64转换"],
        },
        "zh-hant": {
            title: "字元編碼轉換與亂碼修復",
            description:
                "支援 UTF-8、Shift_JIS、EUC-JP、JIS、十六進位 HEX、Base64 與換行符號的相互轉換，提供 Unicode 文字正規化及亂碼分析修復功能。",
            keywords: ["字元編碼轉換", "亂碼修復", "UTF-8轉換", "Shift_JIS", "Base64轉換"],
        },
        ru: {
            title: "Конвертер кодировок",
            description:
                "Конвертируйте текст между UTF-8, Shift_JIS, EUC-JP, HEX, Base64 и нормализуйте символы Unicode с функцией исправления кракозябр (модзибакэ).",
            keywords: ["конвертер кодировок", "utf-8", "кодировка текста", "исправление кракозябр"],
        },
    },
    "/access-info": {
        ja: {
            title: "アクセス情報確認",
            description:
                "IPアドレス、ホスト名、User-Agent、ブラウザ種別、画面解像度、WebGL・Canvas対応状況など、現在の接続環境や端末情報をブラウザ完結で安全・詳細に確認できる無料ツールです。",
            keywords: ["アクセス情報", "IP確認", "UserAgent", "接続情報", "端末情報"],
        },
        en: {
            title: "Connection & Device Info",
            description:
                "Inspect your current IP address, User-Agent, browser engine, screen resolution, WebGL/Canvas capabilities, and network connection details instantly.",
            keywords: ["my ip", "user agent", "device info", "browser specs", "network details"],
        },
        ko: {
            title: "접속 환경 및 기기 정보 확인",
            description:
                "IP 주소, 호스트명, User-Agent, 브라우저 버전, 화면 해상도, WebGL 및 Canvas 지원 여부 등 현재 기기와 네트워크 접속 환경을 상세하게 확인하는 무료 도구입니다.",
            keywords: ["내 IP 확인", "유저에이전트", "접속 정보", "기기 사양", "브라우저 정보"],
        },
        "zh-hans": {
            title: "网络连接与设备信息检测",
            description:
                "即时查询并详细检测当前的公网 IP 地址、User-Agent、浏览器内核、屏幕分辨率、颜色深度及 WebGL/Canvas 硬件加速支持情况。",
            keywords: ["IP查询", "UserAgent检测", "设备信息", "屏幕分辨率", "网络连接信息"],
        },
        "zh-hant": {
            title: "網路連線與裝置資訊檢測",
            description:
                "即時查詢並詳細檢測當前的公網 IP 位址、User-Agent、瀏覽器核心、螢幕解析度、色彩深度及 WebGL/Canvas 硬體加速支援情況。",
            keywords: ["IP查詢", "UserAgent檢測", "裝置資訊", "螢幕解析度", "網路連線資訊"],
        },
        ru: {
            title: "Информация об устройстве и сети",
            description:
                "Проверьте ваш IP-адрес, User-Agent, версию браузера, разрешение экрана, параметры сети, поддержку WebGL и Canvas прямо на одной странице.",
            keywords: ["мой ip адрес", "user agent", "характеристики устройства", "информация о сети"],
        },
    },
    "/ogp-checker": {
        ja: {
            title: "OGP確認",
            description:
                "WebサイトのURLを入力するだけで、X（旧Twitter）やFacebook、LINEでのシェア時に表示されるOGP画像・タイトル・説明文のプレビューとHTMLタグ解析を即座に行える無料ツールです。",
            keywords: ["OGP確認", "OGPチェッカー", "Twitterカード", "SNSプレビュー", "メタタグ確認"],
        },
        en: {
            title: "OGP Meta Tags & Social Preview",
            description:
                "Preview how your website URL appears when shared on X (Twitter), Facebook, and messaging apps. Inspect Open Graph tags, Twitter Cards, and meta descriptions.",
            keywords: ["ogp checker", "open graph preview", "twitter card validator", "social preview tool"],
        },
        ko: {
            title: "OGP 메타태그 및 SNS 미리보기",
            description:
                "웹사이트 URL을 입력하여 X(트위터), 페이스북, 카카오톡 등에 공유될 때 표시되는 OGP 이미지, 제목, 설명 미리보기와 메타태그 구성을 즉시 분석합니다.",
            keywords: ["OGP 확인", "트위터 카드 검사", "SNS 미리보기", "오픈그래프", "메타태그"],
        },
        "zh-hans": {
            title: "OGP 社交分享预览与标签检测",
            description:
                "输入网址即可即时预览在 X (Twitter)、Facebook 等社交平台分享时的 OGP 卡片效果，全面解析 Open Graph 与 Twitter Card 网页元标签。",
            keywords: ["OGP检测", "社交分享预览", "Twitter卡片", "OpenGraph检查", "网页元标签"],
        },
        "zh-hant": {
            title: "OGP 社群分享預覽與標籤檢測",
            description:
                "輸入網址即可即時預覽在 X (Twitter)、Facebook 等社群平台分享時的 OGP 卡片效果，全面解析 Open Graph 與 Twitter Card 網頁元標籤。",
            keywords: ["OGP檢測", "社群分享預覽", "Twitter卡片", "OpenGraph檢查", "網頁元標籤"],
        },
        ru: {
            title: "Проверка OGP и соцсетей",
            description:
                "Проверяйте метатеги Open Graph и Twitter Cards для любой страницы. Смотрите, как ссылки выглядят при отправке в X (Twitter), Facebook и мессенджерах.",
            keywords: ["проверка ogp", "open graph превью", "twitter card валидатор", "сниппет ссылки"],
        },
    },
    "/seo-checker": {
        ja: {
            title: "SEO診断・メタタグ確認ツール（無料）",
            description:
                "URLやHTMLを入れるだけでSEO診断・確認を無料で即実行。title・description・canonical・見出し階層(H1-H6)・JSON-LD構造化データ・Google検索プレビューを一括チェックできます。",
            keywords: ["SEO診断", "SEO確認", "メタタグ確認", "SEOチェッカー", "構造化データ"],
        },
        en: {
            title: "SEO Meta Tags & Structure Checker",
            description:
                "Comprehensive on-page SEO analyzer: audit Title, Meta Description, Canonical URLs, Robots directives, H1-H6 heading hierarchy, and JSON-LD schema.",
            keywords: ["seo checker", "meta tags audit", "on-page seo", "canonical tag check", "heading structure"],
        },
        ko: {
            title: "SEO 메타태그 및 구조 분석",
            description:
                "웹사이트의 Title, Description, Canonical, Robots 설정, H1-H6 제목 계층 구조, JSON-LD 구조화 데이터 등을 정밀 진단하여 온페이지 SEO 개선점을 제시합니다.",
            keywords: ["SEO 검사기", "메타태그 분석", "검색엔진 최적화", "온페이지 SEO", "구조화 데이터"],
        },
        "zh-hans": {
            title: "SEO 页面元标签与结构分析",
            description:
                "全面诊断网页 Title、Description、Canonical 规范网址、Robots 指令、H1-H6 标题层级结构及 JSON-LD 结构化数据，提供针对性 SEO 优化建议。",
            keywords: ["SEO检测", "页面SEO诊断", "元标签分析", "Title优化", "规范网址检测"],
        },
        "zh-hant": {
            title: "SEO 頁面元標籤與結構分析",
            description:
                "全面診斷網頁 Title、Description、Canonical 規範網址、Robots 指令、H1-H6 標題階層結構及 JSON-LD 結構化資料，提供針對性 SEO 最佳化建議。",
            keywords: ["SEO檢測", "頁面SEO診斷", "元標籤分析", "Title優化", "規範網址檢測"],
        },
        ru: {
            title: "Анализатор SEO метатегов",
            description:
                "Проверяйте SEO-параметры страницы: теги Title, Description, Canonical, Robots, структуру заголовков H1-H6 и микроразметку JSON-LD.",
            keywords: ["seo аудит", "проверка метатегов", "on-page seo", "анализ заголовков", "canonical url"],
        },
    },
    "/exif-frame": {
        ja: {
            title: "EXIFフレーム生成",
            description:
                "撮影写真のEXIF情報（カメラ機種・レンズ・F値・シャッタースピード・ISO感度・撮影日時等）を自動解析し、白枠や黒枠のおしゃれな額縁フレーム付き画像を作成・ダウンロードできるツールです。",
            keywords: ["EXIF", "写真フレーム", "カメラ情報", "額縁加工", "写真枠作成"],
        },
        en: {
            title: "Free EXIF Photo Frame Generator",
            description:
                "Free browser-based EXIF frame maker: extract camera, lens, aperture, shutter speed & ISO metadata and export clean framed photos with no upload.",
            keywords: ["exif frame", "free photo border", "camera metadata frame", "shot on frame"],
        },
        ko: {
            title: "EXIF 사진 프레임 생성기",
            description:
                "사진의 EXIF 메타데이터(카메라 기종, 렌즈, 조리개값, 셔터속도, ISO 등)를 자동 분석하여 고급스러운 액자 프레임이 합성된 사진을 생성하고 다운로드합니다.",
            keywords: ["EXIF 프레임", "사진 액자", "카메라 정보 표시", "사진 테두리", "출사 사진"],
        },
        "zh-hans": {
            title: "EXIF 摄影参数画框生成器",
            description:
                "自动读取照片 EXIF 信息（相机型号、镜头、光圈、快门速度、ISO 等），一键合成极具质感的拍立得式留白画框与相机水印图并导出。",
            keywords: ["EXIF画框", "相机参数边框", "照片加框", "摄影水印", "相机型号水印"],
        },
        "zh-hant": {
            title: "EXIF 攝影參數畫框生成器",
            description:
                "自動讀取照片 EXIF 資訊（相機型號、鏡頭、光圈、快門速度、ISO 等），一鍵合成極具質感的拍立得式留白畫框與相機浮水印圖並匯出。",
            keywords: ["EXIF畫框", "相機參數邊框", "照片加框", "攝影浮水印", "相機型號浮水印"],
        },
        ru: {
            title: "Рамка с EXIF параметрами фото",
            description:
                "Автоматическое считывание EXIF данных (камера, объектив, выдержка, диафрагма, ISO) и создание стильных рамок для ваших фотографий с параметрами съемки.",
            keywords: ["exif рамка", "параметры съемки на фото", "фоторамка с exif", "shot on frame"],
        },
    },
    "/clock": {
        ja: {
            title: "ミリ秒・アナログ時計（リアルタイム現在時刻）",
            description:
                "ミリ秒単位まで正確に刻むデジタル時計と美しいアナログ時計。日本標準時（JST）や世界主要都市の世界時計、フルスクリーン全画面表示にも対応した無料のWeb時計ツールです。",
            keywords: ["Web時計", "デジタル時計", "アナログ時計", "世界時計", "ミリ秒時計"],
        },
        en: {
            title: "Precision Online Clock",
            description:
                "A minimalist full-screen online digital and analog clock with millisecond precision, major world timezones, and dark mode for desk display and focus sessions.",
            keywords: ["online clock", "digital clock", "analog clock", "world clock", "precision time"],
        },
        ko: {
            title: "정밀시계 · 밀리초 온라인 아날로그 시계",
            description:
                "밀리초 단위까지 정확한 디지털 시계와 세련된 아날로그 시계. 주요 세계 도시 시간 및 전체 화면 표시를 지원하는 고정밀 무료 웹 시계 도구입니다.",
            keywords: ["온라인 시계", "디지털 시계", "아날로그 시계", "세계 시계", "밀리초 시계"],
        },
        "zh-hans": {
            title: "高精度在线时钟与世界时间",
            description:
                "毫秒级精准走时的数字时钟与优雅指针式时钟，支持全球主要城市世界时间对照、全屏沉浸显示与深色模式，非常适合桌面常驻显示。",
            keywords: ["在线时钟", "数字时钟", "模拟时钟", "世界时间", "毫秒时钟"],
        },
        "zh-hant": {
            title: "高精度線上時鐘與世界時間",
            description:
                "毫秒級精準走時的數位時鐘與優雅指針式時鐘，支援全球主要城市世界時間對照、全螢幕沉浸顯示與深色模式，非常適合桌面常駐顯示。",
            keywords: ["線上時鐘", "數位時鐘", "指針時鐘", "世界時間", "毫秒時鐘"],
        },
        ru: {
            title: "Точные онлайн часы",
            description:
                "Минималистичные цифровые и стрелочные веб-часы с миллисекундами, мировым временем и полноэкранным режимом для отображения на мониторе.",
            keywords: ["онлайн часы", "цифровые часы", "мировое время", "точные часы с миллисекундами"],
        },
    },
    "/timer": {
        ja: {
            title: "時計（ミリ秒・アナログ）・タイマー・ストップウォッチ",
            description:
                "ミリ秒まで正確なリアルタイム時計・アナログ時計、ラップ対応ストップウォッチ、アラーム付きカウントダウン＆ポモドーロタイマーを1画面に統合。全画面表示対応・無料ブラウザ完結ツールです。",
            keywords: ["ミリ秒時計", "アナログ時計", "タイマー", "ストップウォッチ", "ポモドーロ"],
        },
        en: {
            title: "Free Online Timer & Stopwatch",
            description:
                "Free online stopwatch with lap times, countdown timer, Pomodoro, and full-screen digital/analog clock with alarms—works instantly in your browser.",
            keywords: ["free online timer", "stopwatch", "countdown timer", "pomodoro clock"],
        },
        ko: {
            title: "정밀시계(밀리초)·아날로그·타이머·스톱워치",
            description:
                "밀리초 단위 실시간 정밀시계와 아날로그 시계, 랩타임 스톱워치, 알람·전체화면 카운트다운 타이머를 무료로 한 곳에서 사용하세요. 설치 없이 브라우저에서 즉시 실행됩니다.",
            keywords: ["정밀시계", "밀리초 시계", "아날로그 시계", "타이머", "스톱워치"],
        },
        "zh-hans": {
            title: "在线计时器与秒表",
            description:
                "支持分段计圈的精准秒表与带声音提醒、全屏显示的倒计时器。适用于番茄工作法、专注学习、运动健身及演讲时间控制。",
            keywords: ["在线计时器", "秒表", "倒计时", "分段计圈", "番茄时钟"],
        },
        "zh-hant": {
            title: "線上計時器與碼表",
            description:
                "支援分段計圈的精準碼表與帶聲音提醒、全螢幕顯示的倒數計時器。適用於番茄工作法、專注學習、運動健身及演講時間控制。",
            keywords: ["線上計時器", "碼表", "倒數計時", "分段計圈", "番茄鐘"],
        },
        ru: {
            title: "Таймер и секундомер",
            description:
                "Удобный онлайн секундомер с записью кругов и таймер обратного отсчета со звуковым сигналом и полноэкранным режимом для работы и тренировок.",
            keywords: ["онлайн таймер", "секундомер с кругами", "обратный отсчет", "таймер помидоро"],
        },
    },
    "/hyperfocal": {
        ja: {
            title: "過焦点距離計算",
            description:
                "センサーサイズ、焦点距離、絞り値（F値）から過焦点距離・被写界深度（前方・後方限界、ピント深度）を即座に算出。風景写真やスナップでパンフォーカス撮影を行うための計算ツールです。",
            keywords: ["過焦点距離", "被写界深度", "パンフォーカス", "カメラ計算", "DOF計算機"],
        },
        en: {
            title: "Hyperfocal & DoF Calculator",
            description:
                "Calculate hyperfocal distance, near/far limits, and total depth of field (DoF) for full frame, APS-C, and M4/3 sensors for tack-sharp landscape shots.",
            keywords: ["hyperfocal distance", "depth of field calculator", "dof calculator", "sharp landscapes"],
        },
        ko: {
            title: "과초점 거리 및 피사계 심도 계산기",
            description:
                "센서 크기, 초점 거리, 조리개값(F값)을 입력하여 과초점 거리와 피사계 심도(DoF)를 계산합니다. 풍경 및 스냅 사진에서 팬포커스 촬영을 위한 전문 도구입니다.",
            keywords: ["과초점 거리", "피사계 심도", "팬포커스", "DOF 계산기", "카메라 계산기"],
        },
        "zh-hans": {
            title: "超焦距与景深计算器",
            description:
                "根据感光元件画幅、焦距和光圈值，快速计算超焦距与景深前后清晰范围（DoF），为风光摄影和街头快拍实现全景深超焦距合焦提供精准指导。",
            keywords: ["超焦距计算", "景深计算器", "DoF计算", "风光摄影", "全景深对焦"],
        },
        "zh-hant": {
            title: "超焦距與景深計算器",
            description:
                "根據感光元件畫幅、焦距和光圈值，快速計算超焦距與景深前後清晰範圍（DoF），為風景攝影和街頭快拍實現全景深超焦距合焦提供精準指導。",
            keywords: ["超焦距計算", "景深計算器", "DoF計算", "風景攝影", "全景深對焦"],
        },
        ru: {
            title: "Калькулятор ГРИП и гиперфокала",
            description:
                "Рассчитывайте гиперфокальное расстояние и глубину резко изображаемого пространства (ГРИП) для пейзажной фотографии с учетом размера матрицы и диафрагмы.",
            keywords: ["гиперфокальное расстояние", "калькулятор грип", "глубина резкости", "dof калькулятор"],
        },
    },
    "/headphone-driveability": {
        ja: {
            title: "イヤホン・ヘッドホン鳴らしやすさ",
            description:
                "ヘッドホン・イヤホンのインピーダンス（Ω）と感度（dB/mWまたはdB/V）から、目標音圧（dB SPL）に必要な電圧（Vrms）・電流（mA）・電力（mW）を正確に計算するオーディオ設計ツールです。",
            keywords: ["ヘッドホン感度", "インピーダンス", "アンプ出力計算", "音圧レベル", "オーディオ計算機"],
        },
        en: {
            title: "Headphone Power Calculator",
            description:
                "Calculate required voltage (Vrms), current (mA), and power (mW) to drive headphones to desired sound pressure levels (SPL) based on impedance and sensitivity.",
            keywords: ["headphone power calculator", "headphone sensitivity", "impedance matching", "headphone amp"],
        },
        ko: {
            title: "헤드폰 구동력 및 필요 출력 계산기",
            description:
                "헤드폰의 임피던스(Ω)와 음압 감도(dB/mW, dB/V)를 바탕으로 목표 음압(dB SPL) 달성에 필요한 전압, 전류 및 앰프 출력(mW)을 정확하게 산출합니다.",
            keywords: ["헤드폰 계산기", "임피던스", "헤드폰 앰프 출력", "음압 감도", "오디오 계산기"],
        },
        "zh-hans": {
            title: "耳机推力与功率需求计算器",
            description:
                "依据耳机的阻抗（Ω）和灵敏度（dB/mW 或 dB/V），精确测算达到目标声压级（SPL）所需的耳放驱动电压（Vrms）、电流（mA）及输出功率（mW）。",
            keywords: ["耳机推力计算", "耳机灵敏度", "阻抗匹配", "耳放功率计算", "音频声压级"],
        },
        "zh-hant": {
            title: "耳機推力與功率需求計算器",
            description:
                "依據耳機的阻抗（Ω）和靈敏度（dB/mW 或 dB/V），精確測算達到目標聲壓級（SPL）所需的耳擴驅動電壓（Vrms）、電流（mA）及輸出功率（mW）。",
            keywords: ["耳機推力計算", "耳機靈敏度", "阻抗匹配", "耳擴功率計算", "音訊聲壓級"],
        },
        ru: {
            title: "Калькулятор мощности наушников",
            description:
                "Рассчитывайте необходимое напряжение (В), ток (мА) и мощность (мВт) усилителя для достижения нужной громкости наушников по их импедансу и чувствительности.",
            keywords: ["мощность наушников", "импеданс наушников", "чувствительность", "усилитель для наушников"],
        },
    },
    "/text-converter": {
        ja: {
            title: "テキスト・マークアップ変換",
            description:
                "全角・半角変換、大文字・小文字・キャメルケース等の命名規則変換、空白・重複行の削除、ソート、HTMLエスケープ、正規表現置換などをブラウザ内で瞬時に実行できる文章整形ツールです。",
            keywords: ["テキスト変換", "全角半角変換", "ケース変換", "重複行削除", "文章整形"],
        },
        en: {
            title: "Text Formatter & Case Converter",
            description:
                "Format, clean, and convert text: case conversions (camelCase, snake_case), zenkaku/hankaku, trim whitespace, remove duplicates, sort lines, and HTML escape.",
            keywords: ["text converter", "case converter", "remove duplicates", "text formatting tool"],
        },
        ko: {
            title: "텍스트 변환 및 텍스트 정리 도구",
            description:
                "전각/반각 변환, 대소문자 및 카멜케이스 변환, 중복 줄 제거, 텍스트 정렬, 공백 정리, HTML 이스케이프 등을 브라우저에서 즉시 처리하는 텍스트 도구입니다.",
            keywords: ["텍스트 변환", "전각 반각", "대소문자 변환", "중복 줄 제거", "텍스트 정리"],
        },
        "zh-hans": {
            title: "文本转换与排版处理工具",
            description:
                "支持全角半角转换、大小写及命名格式转换（camelCase/snake_case）、删除重复行、文本排序、空白清理、HTML 转义及正则批量替换。",
            keywords: ["文本转换", "全角半角", "大小写转换", "去除重复行", "在线文本排版"],
        },
        "zh-hant": {
            title: "文字轉換與排版處理工具",
            description:
                "支援全形半形轉換、大小寫及命名格式轉換（camelCase/snake_case）、刪除重複行、文字排序、空白清理、HTML 轉義及正規表達式批次取代。",
            keywords: ["文字轉換", "全形半形", "大小寫轉換", "去除重複行", "線上文字排版"],
        },
        ru: {
            title: "Форматирование текста",
            description:
                "Инструмент для обработки текста: смена регистра (camelCase, snake_case), удаление дубликатов строк, сортировка, экранирование HTML и замена пробелов.",
            keywords: ["форматирование текста", "смена регистра", "удаление дубликатов", "очистка текста"],
        },
    },
    "/exposure-calculator": {
        ja: {
            title: "カメラ露出計算機",
            description:
                "ISO感度、絞り値（F値）、シャッタースピードから露出値（EV）を相互計算。NDフィルター装着時の減光段数計算や長時間露光タイマーも備えた本格カメラマン向け計算ツールです。",
            keywords: ["露出計算", "EV計算", "NDフィルター計算", "シャッタースピード", "露出計"],
        },
        en: {
            title: "Exposure & ND Filter Calculator",
            description:
                "Calculate Exposure Value (EV), reciprocal shutter speeds, aperture, and ISO. Features an ND filter exposure compensation calculator and long exposure timer.",
            keywords: ["exposure calculator", "ev calculator", "nd filter calculator", "long exposure timer"],
        },
        ko: {
            title: "노출 및 ND 필터 계산기",
            description:
                "ISO 감도, 조리개값(F값), 셔터 속도로부터 노출값(EV)을 상호 계산합니다. ND 필터 장착 시 장노출 시간 보정 계산과 타이머 기능을 제공합니다.",
            keywords: ["노출 계산기", "EV 계산", "ND 필터 계산기", "셔터스피드", "장노출 타이머"],
        },
        "zh-hans": {
            title: "曝光值与 ND 滤镜曝光计算器",
            description:
                "在 ISO 感光度、光圈和快门速度之间相互换算曝光值（EV）。内置多档 ND 减光滤镜等效曝光换算以及贴心的长曝光计时器。",
            keywords: ["曝光计算器", "EV值计算", "ND滤镜换算", "长曝光计时", "摄影曝光表"],
        },
        "zh-hant": {
            title: "曝光值與 ND 濾鏡曝光計算器",
            description:
                "在 ISO 感光度、光圈和快門速度之間相互換算曝光值（EV）。內建多檔 ND 減光濾鏡等效曝光換算以及貼心的長曝光計時器。",
            keywords: ["曝光計算器", "EV值計算", "ND濾鏡換算", "長曝光計時", "攝影曝光表"],
        },
        ru: {
            title: "Калькулятор экспозиции и ND фильтров",
            description:
                "Расчет экспозиции (EV), взаимосвязи выдержки, диафрагмы и ISO. Включает расчет ND-фильтров и таймер длинных выдержек для фотографов.",
            keywords: ["калькулятор экспозиции", "число ev", "расчет nd фильтра", "длинная выдержка"],
        },
    },
    "/timelapse-calculator": {
        ja: {
            title: "タイムラプス撮影計算機",
            description:
                "撮影間隔（インターバル）、撮影時間、完成動画のフレームレート（fps）や目標尺から必要な総撮影枚数とストレージ容量を正確にシミュレーションできる計算ツールです。",
            keywords: ["タイムラプス計算", "インターバル撮影", "撮影枚数計算", "動画尺計算", "星空撮影"],
        },
        en: {
            title: "Timelapse Shooting Calculator",
            description:
                "Calculate shooting intervals, total frames, shooting duration, and finished clip length at various frame rates (24, 30, 60 fps) with storage space estimations.",
            keywords: ["timelapse calculator", "intervalometer", "timelapse shooting interval", "total frames"],
        },
        ko: {
            title: "타임랩스 인터벌 촬영 계산기",
            description:
                "촬영 간격, 총 촬영 시간, 결과물 프레임레이트(fps) 및 목표 영상 길이에 따른 필요한 촬영 컷 수와 예상 메모리 저장 용량을 정밀하게 계산합니다.",
            keywords: ["타임랩스 계산기", "인터벌 촬영", "촬영 컷수 계산", "영상 길이 계산"],
        },
        "zh-hans": {
            title: "延时摄影拍摄参数计算器",
            description:
                "根据拍摄间隔时间、总拍摄时长、成片帧率（fps）及预期视频时长，精准计算所需拍摄总张数以及存储卡空间占用预估。",
            keywords: ["延时摄影计算", "拍摄间隔计算", "延时快门", "总张数计算", "星空延时"],
        },
        "zh-hant": {
            title: "縮時攝影拍攝參數計算器",
            description:
                "根據拍攝間隔時間、總拍攝時長、成片影格率（fps）及預期影片時長，精準計算所需拍攝總張數以及記憶卡空間佔用預估。",
            keywords: ["縮時攝影計算", "拍攝間隔計算", "縮時快門", "總張數計算", "星空縮時"],
        },
        ru: {
            title: "Калькулятор таймлапса и интервала",
            description:
                "Бесплатный расчёт интервала съёмки, числа фото, длительности видео и места на карте памяти для таймлапса (24/30/60 fps) без регистрации прямо в браузере.",
            keywords: ["калькулятор таймлапса", "интервал съемки", "интервалометр", "расчет кадров"],
        },
    },
    "/bpm-calculator": {
        ja: {
            title: "BPMディレイ換算機",
            description:
                "スペースキーや画面タップのリズムから楽曲のテンポ（BPM）を即座に高精度測定。BPMに応じた音符ごとのミリ秒数（ms）やHz周波数一覧も自動換算し、DTMやDJに役立ちます。",
            keywords: ["BPM測定", "タップテンポ", "BPM計算", "ミリ秒換算", "DTMツール"],
        },
        en: {
            title: "Tap Tempo BPM Calculator",
            description:
                "Accurately measure tempo (BPM) by tapping. Includes conversion table for note values to milliseconds (ms) and frequency (Hz) for audio mixing.",
            keywords: ["tap tempo", "bpm calculator", "tempo detector", "delay time ms", "bpm to ms"],
        },
        ko: {
            title: "탭 템포 BPM 측정기",
            description:
                "화면 탭이나 스페이스바 입력을 통해 음악의 템포(BPM)를 즉시 정밀 측정합니다. 음표별 딜레이 타임(ms)과 Hz 주파수 변환표를 함께 제공하여 DTM 및 DJ 작업에 유용합니다.",
            keywords: ["BPM 측정", "탭 템포", "템포 측정기", "음표 딜레이 계산", "DTM 도구"],
        },
        "zh-hans": {
            title: "BPM 测速与 Tap 节奏计算器",
            description:
                "通过按键或点击节拍即时精准测算音乐速度（BPM）。自动换算各音符时值对应的延迟毫秒数（ms）与赫兹频率（Hz），助力编曲与 DJ 混音。",
            keywords: ["BPM测速", "TapTempo", "节拍计算器", "延迟时间ms换算", "编曲音频工具"],
        },
        "zh-hant": {
            title: "BPM 測速與 Tap 節奏計算器",
            description:
                "透過按鍵或點擊節拍即時精準測算音樂速度（BPM）。自動換算各音符時值對應的延遲毫秒數（ms）與赫茲頻率（Hz），助力編曲與 DJ 混音。",
            keywords: ["BPM測速", "TapTempo", "節拍計算器", "延遲時間ms換算", "編曲音訊工具"],
        },
        ru: {
            title: "Измеритель BPM онлайн — Tap Tempo",
            description:
                "Узнайте темп трека (BPM) нажатием клавиши или кликом. Мгновенный расчёт задержки (delay) в мс и частоты в Гц для нот — бесплатно и без регистрации.",
            keywords: ["tap tempo", "определить bpm", "калькулятор темпа", "bpm в миллисекунды"],
        },
    },
    "/json-formatter": {
        ja: {
            title: "JSON整形・検証ツール",
            description:
                "JSONデータの構文エラー検証、見やすいインデント整形、データ圧縮（minify）、キーソート、構文木ツリー表示などをブラウザ完結で高速に行えるWeb開発ツールです。",
            keywords: ["JSON整形", "JSONバリデーター", "JSON検証", "JSONフォーマッター", "minify"],
        },
        en: {
            title: "JSON Formatter & Validator",
            description:
                "Format, validate, prettify, and minify JSON data. Features syntax error highlighting, key sorting, and an interactive tree viewer in your browser.",
            keywords: ["json formatter", "json validator", "prettify json", "minify json", "json tree viewer"],
        },
        ko: {
            title: "JSON 포맷터 및 문법 검사기",
            description:
                "JSON 데이터의 문법 오류 검증, 깔끔한 들여쓰기 정렬, 공백 제거 압축(Minify), 키 정렬 및 대화형 트리 뷰어 기능을 브라우저 내에서 안전하게 제공합니다.",
            keywords: ["JSON 포맷터", "JSON 검사기", "JSON 정렬", "JSON 유효성 검사", "JSON 뷰어"],
        },
        "zh-hans": {
            title: "JSON 格式化与语法校验器",
            description:
                "高效在线格式化并美化 JSON 数据，提供语法错误即时定位、紧凑压缩（Minify）、键名排序以及交互式树状结构视图，完全本地解析保护数据隐私。",
            keywords: ["JSON格式化", "JSON校验", "JSON美化", "JSON压缩", "JSON树状图"],
        },
        "zh-hant": {
            title: "JSON 格式化與語法校驗器",
            description:
                "高效線上格式化並美化 JSON 資料，提供語法錯誤即時定位、緊湊壓縮（Minify）、鍵名排序以及互動式樹狀結構視圖，完全本地解析保護資料隱私。",
            keywords: ["JSON格式化", "JSON校驗", "JSON美化", "JSON壓縮", "JSON樹狀圖"],
        },
        ru: {
            title: "JSON форматирование и валидация",
            description:
                "Проверяйте валидность, форматируйте и сжимайте (minify) JSON данные. Удобный просмотрщик древовидной структуры и подсветка синтаксических ошибок в браузере.",
            keywords: ["json форматирование", "валидатор json", "форматирование json онлайн", "json minify"],
        },
    },
    "/word-counter": {
        ja: {
            title: "文字数カウント・原稿用紙換算",
            description:
                "リアルタイムで文字数（空白除外含む）、単語数、行数、段落数、原稿用紙枚数、読了目安時間を算出。全角半角や記号の内訳もグラフィカルに可視化します。",
            keywords: ["文字数カウント", "文字数チェッカー", "単語数", "原稿用紙換算", "読了時間"],
        },
        en: {
            title: "Word & Character Counter",
            description:
                "Real-time word, character, line, paragraph, and reading time counter. Analyzes text statistics and estimated reading speeds completely client-side.",
            keywords: ["word counter", "character counter", "reading time estimator", "text statistics"],
        },
        ko: {
            title: "글자 수 세기 및 텍스트 분석",
            description:
                "실시간 공백 포함/제외 글자 수, 단어 수, 줄 수, 문단 수, 원고지 분량 환산 및 예상 읽기 시간을 분석합니다. 텍스트는 서버로 전송되지 않고 로컬에서 안전하게 처리됩니다.",
            keywords: ["글자수 세기", "단어수 계산", "원고지 매수", "읽기 시간 계산", "텍스트 통계"],
        },
        "zh-hans": {
            title: "字数统计与文本分析工具",
            description:
                "实时统计文字总数（含/不含空格）、词数、行数、段落数及预估阅读耗时。直观分析中英文、标点符号分布，文本完全在本地安全统计。",
            keywords: ["字数统计", "在线字符计数", "阅读时间估算", "文本统计分析", "段落数统计"],
        },
        "zh-hant": {
            title: "字數統計與文字分析工具",
            description:
                "即時統計文字總數（含/不含空格）、詞數、行數、段落數及預估閱讀耗時。直觀分析中英文、標點符號分佈，文字完全在本地安全統計。",
            keywords: ["字數統計", "線上字元計數", "閱讀時間估算", "文字統計分析", "段落數統計"],
        },
        ru: {
            title: "Подсчет символов и слов",
            description:
                "Мгновенный подсчет количества символов (с пробелами и без), слов, строк, абзацев и расчет примерного времени чтения текста без отправки данных на сервер.",
            keywords: ["подсчет символов", "количество слов", "счетчик знаков", "время чтения текста"],
        },
    },
    "/tier-maker": {
        ja: {
            title: "ティア表作成ツール・Tier表メーカー",
            description:
                "【無料・登録不要・スマホ対応】テンプレから即作成！画像や文字をS/A/B/Cのランク行にドラッグ＆ドロップで並べてオリジナルTier表を作成し、高画質PNGで保存・共有できるブラウザ完結ツールです。",
            keywords: ["Tier表作成ツール", "ティア表メーカー", "tier表 テンプレ", "ティアリスト", "ランキング作成"],
        },
        en: {
            title: "Free Tier List Maker (No Login)",
            description:
                "Free online tier list maker—no signup required! Drag & drop images or labels into S/A/B/C/D tiers and export crisp HD PNG rankings right in your browser.",
            keywords: ["tier list maker", "free tier list", "no login tier maker", "ranking creator"],
        },
        ko: {
            title: "티어표 제작기 (Tier List)",
            description:
                "이미지나 텍스트를 S, A, B, C, D 등 등급 행에 드래그 앤 드롭으로 자유롭게 배치하여 나만의 티어리스트를 만들고 고화질 이미지로 저장 및 공유할 수 있습니다.",
            keywords: ["티어표 만들기", "티어리스트", "순위표 제작", "티어메이커", "랭킹 생성기"],
        },
        "zh-hans": {
            title: "在线 Tier 排名制作器",
            description:
                "通过拖拽图片或文本标签将项目轻松划分至 S、A、B、C 等不同梯队，快速生成定制化的 Tier 梯队排行榜并导出高清图片分享至社交网络。",
            keywords: ["Tier表制作", "天梯榜制作", "排行榜生成器", "梯队排名", "TierListMaker"],
        },
        "zh-hant": {
            title: "線上 Tier 排名製作器",
            description:
                "透過拖曳圖片或文字標籤將項目輕鬆劃分至 S、A、B、C 等不同梯隊，快速生成客製化的 Tier 梯隊排行榜並匯出高解析度圖片分享至社群平台。",
            keywords: ["Tier表製作", "天梯榜製作", "排行榜生成器", "梯隊排名", "TierListMaker"],
        },
        ru: {
            title: "Создание тир-листов (Tier List)",
            description:
                "Создавайте собственные тир-листы (рейтинги S, A, B, C, D), перетаскивая изображения или текст. Экспортируйте красивые изображения для соцсетей.",
            keywords: ["тир лист", "создать тир лист", "рейтинг s a b c", "генератор tier list"],
        },
    },
    "/json-ld-viewer": {
        ja: {
            title: "JSON-LD構造可視化・検証",
            description:
                "URLを入力するだけでHTML内のJSON-LD構造化データ（Schema.org）を自動抽出・構文解析。シンタックスハイライト、エラー検証、プロパティ検索を行えるSEO支援ツールです。",
            keywords: ["JSON-LD確認", "Schema.org", "構造化データ検証", "リッチリザルト", "SEO構造化データ"],
        },
        en: {
            title: "JSON-LD & Schema Validator",
            description:
                "Extract, view, and validate JSON-LD structured data and Schema.org entities from any URL. Features syntax highlighting, error checks, and filtering.",
            keywords: ["json-ld viewer", "schema.org validator", "structured data test", "rich snippet checker"],
        },
        ko: {
            title: "JSON-LD 및 Schema.org 구조화 데이터 검사기",
            description:
                "웹사이트 URL에서 JSON-LD 구조화 데이터(Schema.org)를 자동 추출하고 문법을 분석합니다. 구문 강조, 유효성 검사, 속성 검색을 지원하는 SEO 도구입니다.",
            keywords: ["JSON-LD 검사", "Schema.org", "구조화 데이터", "리치 검색결과", "SEO 데이터 검사"],
        },
        "zh-hans": {
            title: "JSON-LD 与 Schema.org 结构化数据检测",
            description:
                "输入网页链接即可自动提取并解析其中的 JSON-LD 结构化数据（Schema.org），提供语法高亮、合规校验与属性检索功能，助力富媒体搜索结果优化。",
            keywords: ["JSON-LD检测", "Schema结构化数据", "富文本摘要", "SEO结构化数据", "数据校验"],
        },
        "zh-hant": {
            title: "JSON-LD 與 Schema.org 結構化資料檢測",
            description:
                "輸入網頁連結即可自動提取並解析其中的 JSON-LD 結構化資料（Schema.org），提供語法反白、合規校驗與屬性檢索功能，助力富媒體搜尋結果最佳化。",
            keywords: ["JSON-LD檢測", "Schema結構化資料", "複合式搜尋結果", "SEO結構化資料", "資料校驗"],
        },
        ru: {
            title: "Проверка микроразметки JSON-LD",
            description:
                "Извлекайте и проверяйте структурированные данные JSON-LD и Schema.org по URL веб-страницы с подсветкой синтаксиса и фильтрацией свойств для SEO-оптимизации.",
            keywords: ["проверка json-ld", "валидатор schema.org", "микроразметка", "структурированные данные"],
        },
    },
    "/sitemap-visualizer": {
        ja: {
            title: "サイトマップ構造可視化",
            description:
                "sitemap.xmlのURLやXMLテキストからURL一覧、更新日時（lastmod）、更新頻度、優先度、hreflang多言語設定、サイトマップインデックス階層を解析・可視化するSEOツールです。",
            keywords: ["sitemap.xml", "サイトマップ可視化", "サイト構造", "hreflang", "多言語SEO"],
        },
        en: {
            title: "XML Sitemap Visualizer & Analyzer",
            description:
                "Inspect XML sitemaps and index files. Analyze URL trees, lastmod timestamps, changefreq, priority, and hreflang multilingual alternate links.",
            keywords: ["sitemap visualizer", "sitemap xml analyzer", "hreflang audit", "sitemap index viewer"],
        },
        ko: {
            title: "sitemap.xml 사이트맵 시각화 및 분석기",
            description:
                "sitemap.xml URL 또는 XML 파일로부터 URL 목록, 최종 수정일(lastmod), 변경 주기, 우선순위, hreflang 다국어 설정 및 사이트맵 인덱스 계층을 파싱하고 시각화합니다.",
            keywords: ["sitemap.xml", "사이트맵 시각화", "사이트맵 분석", "hreflang 검사", "다국어 SEO"],
        },
        "zh-hans": {
            title: "XML 网站地图可视化与深度分析",
            description:
                "解析 sitemap.xml 网址或 XML 代码，直观可视化网址层级、最后修改时间（lastmod）、更新频率、优先级、hreflang 多语言设置及站点地图索引结构。",
            keywords: ["sitemap可视化", "网站地图分析", "XML网站地图", "hreflang分析", "多语言SEO"],
        },
        "zh-hant": {
            title: "XML 網站地圖視覺化與深度分析",
            description:
                "解析 sitemap.xml 網址或 XML 程式碼，直觀視覺化網址階層、最後修改時間（lastmod）、更新頻率、優先級、hreflang 多語言設定及網站地圖索引結構。",
            keywords: ["sitemap視覺化", "網站地圖分析", "XML網站地圖", "hreflang分析", "多語言SEO"],
        },
        ru: {
            title: "Визуализатор и анализ sitemap.xml",
            description:
                "Анализ файлов sitemap.xml и sitemap index: просмотр структуры URL, дат lastmod, приоритетов, частоты изменений и мультиязычных связей hreflang.",
            keywords: ["анализ sitemap.xml", "визуализатор карты сайта", "проверка hreflang", "sitemap index"],
        },
    },
    "/privacy": {
        ja: {
            title: "プライバシーポリシー",
            description:
                "BlossomsArchive Toolsのプライバシーポリシーです。ユーザーの入力データやファイルの完全クライアントサイド処理および個人情報保護に関する基本方針を掲載しています。",
            keywords: ["プライバシーポリシー", "個人情報保護方針", "セキュリティ方針"],
        },
        en: {
            title: "Privacy Policy",
            description:
                "Privacy policy for BlossomsArchive Tools: our commitment to client-side data processing, zero-upload architecture, and user privacy protection principles.",
            keywords: ["privacy policy", "data protection", "client-side privacy"],
        },
        ko: {
            title: "개인정보처리방침",
            description:
                "BlossomsArchive Tools의 개인정보처리방침입니다. 사용자의 데이터와 파일의 완전한 클라이언트 측 처리 및 개인정보 보호에 관한 기본 방침을 안내합니다.",
            keywords: ["개인정보처리방침", "프라이버시 정책", "데이터 보안"],
        },
        "zh-hans": {
            title: "隐私政策",
            description:
                "BlossomsArchive Tools 的隐私政策说明：我们承诺所有输入数据与文件均在客户端本地安全处理，绝不向远程服务器上传个人隐私信息。",
            keywords: ["隐私政策", "个人信息保护", "客户端隐私安全"],
        },
        "zh-hant": {
            title: "隱私權政策",
            description:
                "BlossomsArchive Tools 的隱私權政策說明：我們承諾所有輸入資料與檔案均在用戶端本地安全處理，絕不向遠端伺服器上傳個人隱私資訊。",
            keywords: ["隱私權政策", "個人資訊保護", "用戶端隱私安全"],
        },
        ru: {
            title: "Политика конфиденциальности",
            description:
                "Политика конфиденциальности BlossomsArchive Tools: обработка данных на стороне клиента, отсутствие загрузки файлов на сервер и защита данных.",
            keywords: ["политика конфиденциальности", "защита персональных данных", "безопасность данных"],
        },
    },
    "/credits": {
        ja: {
            title: "使用ライブラリ",
            description:
                "BlossomsArchive Toolsの開発・動作に使用しているオープンソースライブラリ（Solid.js・Tailwind CSS・DaisyUI等）とアイコンのライセンス情報一覧です。",
            keywords: ["ライセンス", "オープンソース", "クレジット", "OSS"],
        },
        en: {
            title: "Credits & Open Source Licenses",
            description:
                "Licenses and attributions for open-source software libraries, frameworks, and icons (Solid.js, Tailwind CSS, DaisyUI) powering BlossomsArchive Tools.",
            keywords: ["credits", "open source licenses", "third party licenses", "attributions"],
        },
        ko: {
            title: "오픈소스 라이선스 및 크레딧",
            description:
                "BlossomsArchive Tools의 개발 및 운영에 사용된 오픈소스 소프트웨어 라이브러리(Solid.js, Tailwind CSS, DaisyUI 등)와 아이콘의 라이선스 정보 목록입니다.",
            keywords: ["라이선스", "오픈소스", "크레딧", "저작권 정보"],
        },
        "zh-hans": {
            title: "开源许可与致谢",
            description:
                "BlossomsArchive Tools 所采用的开源软件库（Solid.js、Tailwind CSS、DaisyUI 等）以及图标资源的开源许可证信息与开发致谢列表。",
            keywords: ["开源许可", "开源软件致谢", "第三方许可", "版权声明"],
        },
        "zh-hant": {
            title: "開源授權與致謝",
            description:
                "BlossomsArchive Tools 所採用的開源軟體庫（Solid.js、Tailwind CSS、DaisyUI 等）以及圖示資源的開源授權條款資訊與開發致謝清單。",
            keywords: ["開源授權", "開源軟體致謝", "第三方授權", "版權聲明"],
        },
        "ru": {
            title: "Лицензии и благодарности",
            description:
                "Сведения о лицензиях библиотек с открытым исходным кодом (Solid.js, Tailwind CSS, DaisyUI) и иконок, используемых в BlossomsArchive Tools.",
            keywords: ["лицензии", "open source", "благодарности", "авторские права"],
        },
    },
    "/mosaic-art": {
        ja: {
            title: "モザイクアート作成",
            description:
                "お好みの完成画像と複数の構成画像から、色味の加工なしで素材本来の写真を並べた高精細モザイクアート（フォトモザイク）をブラウザ完結で安全に生成できる無料ツールです。",
            keywords: ["モザイクアート", "フォトモザイク", "モザイク写真", "モザイクアート作成", "画像生成"],
        },
        en: {
            title: "Free Photo Mosaic Art Generator",
            description:
                "Free online photomosaic generator—no signup! Combine a target photo with your tile images without color tinting, processed 100% locally in your browser.",
            keywords: ["mosaic art", "free photomosaic", "mosaic generator", "photo tile"],
        },
        ko: {
            title: "모자이크 아트 생성기",
            description:
                "목표 이미지와 여러 장의 구성 사진을 사용하여 색상 왜곡이나 보정 없이 본래의 색감 그대로 고화질 포토모자이크를 브라우저에서 안전하게 생성합니다.",
            keywords: ["모자이크 아트", "포토모자이크", "사진 모자이크", "모자이크 생성기", "이미지 도구"],
        },
        "zh-hans": {
            title: "马赛克拼图生成器",
            description:
                "使用目标图片与多张构图照片，完全不修改素材原本色彩，在浏览器端安全生成高质量照片马赛克（Photomosaic）艺术拼图。",
            keywords: ["马赛克拼图", "照片拼贴", "照片马赛克", "拼图生成器", "图像工具"],
        },
        "zh-hant": {
            title: "馬賽克拼圖生成器",
            description:
                "使用目標圖片與多張構圖照片，完全不修改素材原本色彩，在瀏覽器端安全生成高品質照片馬賽克（Photomosaic）藝術拼圖。",
            keywords: ["馬賽克拼圖", "照片拼貼", "照片馬賽克", "拼圖生成器", "圖像工具"],
        },
        ru: {
            title: "Генератор мозаики из фото",
            description:
                "Создавайте фотомозаику из целевого изображения и набора фотографий без изменения исходных цветов и оттенков прямо в браузере.",
            keywords: ["мозаика из фото", "фотомозаика", "генератор мозаики", "обработка фото"],
        },
    },
    "/ar-camera": {
        ja: {
            title: "ARカメラ・立ち絵重ね撮影",
            description:
                "カメラ映像に立ち絵などの透過画像を重ねて写真や動画を撮影できる無料Webツールです。位置やサイズの調整・縦横向き切り替えに対応。",
            keywords: ["ARカメラ", "立ち絵合成", "透過画像", "オーバーレイカメラ", "リアル影計算"],
        },
        en: {
            title: "AR Camera Character Overlay",
            description:
                "Overlay transparent character art onto your live camera feed with realistic AR ground shadows, ambient lighting, or fixed screen positioning.",
            keywords: ["AR camera", "character overlay", "transparent PNG", "realistic shadow", "photo studio"],
        },
        ko: {
            title: "AR 카메라 캐릭터 오버레이",
            description:
                "카메라 화면에 투명 배경 캐릭터 이미지를 겹쳐 촬영할 수 있는 무료 웹 도구입니다. 실제 같은 그림자를 계산하는 AR 모드와 자유 위치 고정 모드를 모두 지원합니다.",
            keywords: ["AR 카메라", "캐릭터 합성", "투명 PNG", "그림자 계산", "오버레이 카메라"],
        },
        "zh-hans": {
            title: "AR相机与立绘叠加拍摄",
            description:
                "在相机画面上叠加透明立绘图像的免费在线工具。支持物理投影阴影与环境光适配的 AR 模式，以及自由固定画面位置的叠加模式。",
            keywords: ["AR相机", "立绘合成", "透明图片", "阴影计算", "叠加拍摄"],
        },
        "zh-hant": {
            title: "AR相機與立繪疊加拍攝",
            description:
                "在相機畫面上疊加透明立繪圖像的免費線上工具。支援物理投影陰影與環境光適配的 AR 模式，以及自由固定畫面位置的疊加模式。",
            keywords: ["AR相機", "立繪合成", "透明圖片", "陰影計算", "疊加拍攝"],
        },
        ru: {
            title: "AR-камера с наложением спрайтов",
            description:
                "Наложение прозрачных изображений и персонажей на живую камеру. Режим AR с расчетом реалистичных теней на земле и режим свободной фиксации на экране.",
            keywords: ["AR камера", "наложение изображений", "прозрачный PNG", "реалистичные тени"],
        },
    },
    "/photo-composite": {
        ja: {
            title: "写真・立ち絵合成スタジオ",
            description:
                "背景写真に複数の立ち絵を後から自然に組み合わせて、1枚の写真として保存できる無料Webツールです。拡大縮小・位置調整・レイヤー重ね順の編集に対応。",
            keywords: ["写真合成", "立ち絵合成", "複数体", "被写界深度", "AI奥行き", "透過画像合成"],
        },
        en: {
            title: "Photo Character Composite Studio",
            description:
                "Composite multiple transparent character illustrations onto photos with AI depth occlusion, ambient lighting, shadows, and Depth of Field.",
            keywords: ["photo composite", "multiple characters", "transparent PNG", "depth of field", "AI depth"],
        },
        ko: {
            title: "사진 캐릭터 합성 스튜디오",
            description:
                "배경 사진에 여러 명의 투명 캐릭터 스탠딩 이미지를 자연스럽게 합성할 수 있는 무료 웹 도구입니다. AI 깊이 가림, 심도 보케, 접지 그림자, 환경광 보정을 지원합니다.",
            keywords: ["사진 합성", "다중 캐릭터", "투명 PNG", "피사계 심도", "AI 깊이"],
        },
        "zh-hans": {
            title: "照片立绘合成工作室",
            description:
                "将多张透明立绘自然合成到背景照片中的免费在线工具。支持本地 AI 深度遮挡、景深虚化、落地投影、局部环境光适配与实际身高比例调整。",
            keywords: ["照片合成", "多立绘合成", "透明图片", "景深虚化", "AI深度"],
        },
        "zh-hant": {
            title: "照片立繪合成工作室",
            description:
                "將多張透明立繪自然合成到背景照片中的免費線上工具。支援本地 AI 深度遮擋、景深虛化、落地投影、局部環境光適配與實際身高比例調整。",
            keywords: ["照片合成", "多立繪合成", "透明圖片", "景深虛化", "AI深度"],
        },
        ru: {
            title: "Студия фотокомпозиции персонажей",
            description:
                "Бесплатный веб-инструмент для естественного добавления нескольких прозрачных персонажей на готовые фотографии с поддержкой глубины ИИ, теней и боке.",
            keywords: ["фотомонтаж", "несколько персонажей", "прозрачный PNG", "глубина резкости", "ИИ глубина"],
        },
    },
    "/acrylic-edge-remover": {
        ja: {
            title: "アクリル縁消しスタジオ",
            description:
                "アクリルスタンドやアクリルフィギュアを撮影した写真から、透明なアクリルの縁・白反射・台座の継ぎ目をブラウザ上で綺麗に消去できる無料Webツール。自動検出とブラシに対応。",
            keywords: ["アクスタ", "アクリルフィギュア", "縁消し", "透明縁除去", "写真加工"],
        },
        en: {
            title: "Acrylic Stand Edge Remover",
            description:
                "Cleanly erase clear acrylic borders, edge glare, and stand seams from acrylic figure photos directly in your browser using auto detection and smart inpainting.",
            keywords: ["acrylic stand", "acrylic figure", "edge remover", "inpainting", "photo tool"],
        },
        ko: {
            title: "아크릴 스탠드 테두리 지우개",
            description:
                "아크릴 스탠드·피규어 사진에서 투명 아크릴 테두리와 빛 반사를 브라우저에서 깔끔하게 지울 수 있는 무료 웹 도구입니다.",
            keywords: ["아크릴 스탠드", "테두리 제거", "사진 보정"],
        },
        "zh-hans": {
            title: "亚克力立牌去边工作室",
            description:
                "免费在线亚克力立牌/手办去边工具，可在浏览器本地干净消除手持拍摄照片中的透明亚克力外框、反光白边与底座接缝。",
            keywords: ["亚克力立牌", "去白边", "修图工具"],
        },
        "zh-hant": {
            title: "壓克力立牌去邊工作室",
            description:
                "免費線上壓克力立牌/公仔去邊工具，可在瀏覽器本地乾淨消除手持拍攝照片中的透明壓克力外框、反光白邊與底座接縫。",
            keywords: ["壓克力立牌", "去白邊", "修圖工具"],
        },
        ru: {
            title: "Удаление контура акрила",
            description:
                "Бесплатный веб-инструмент для аккуратного удаления прозрачной акриловой рамки и бликов с фотографий акриловых фигурок прямо в браузере.",
            keywords: ["акриловый стенд", "удаление рамки", "ретушь"],
        },
    },
    "/sns-profile-maker": {
        ja: {
            title: "SNSプロフィール画像メーカー",
            description:
                "推し活・カメラ機材紹介・クリエイター・ゲーマーなどの用途別テンプレートとデザイン・カラーを選び、Misskey連携や写真・文字の差し替えでPNG出力できる無料ツールです。",
            keywords: ["SNSプロフィール画像", "推し活プロフィール", "カメラ機材紹介", "Misskey連携"],
        },
        en: {
            title: "SNS Profile Card Maker",
            description:
                "Create custom SNS profile cards for fandom, camera gear, creators, and gamers with templates, layouts, color themes, Misskey import, and PNG export.",
            keywords: ["SNS profile card", "profile maker", "Misskey", "PNG export"],
        },
        ko: {
            title: "SNS 프로필 이미지 생성기",
            description:
                "덕질, 카메라 장비 소개, 크리에이터, 게이머 등 용도별 템플릿과 디자인, 색상을 선택하고 Misskey 연동 및 사진·텍스트 편집으로 PNG를 출력하는 무료 도구입니다.",
            keywords: ["SNS 프로필", "프로필 카드", "Misskey"],
        },
        "zh-hans": {
            title: "SNS个人资料卡片生成器",
            description:
                "支持推活、相机器材介绍、创作者、游戏玩家等分类模板与多种排版配色，支持导入Misskey资料并自定义图片文字导出PNG的免费工具。",
            keywords: ["个人资料卡", "SNS卡片", "Misskey"],
        },
        "zh-hant": {
            title: "SNS個人資料卡片生成器",
            description:
                "支援推活、相機器材介紹、創作者、遊戲玩家等分類範本與多種排版配色，支援匯入Misskey資料並自訂圖片文字匯出PNG的免費工具。",
            keywords: ["個人資料卡", "SNS卡片", "Misskey"],
        },
        ru: {
            title: "Генератор профиля для соцсетей",
            description:
                "Создавайте карточки профиля для соцсетей по шаблонам с выбором дизайна, цветов, импортом из Misskey и экспортом в PNG прямо в браузере.",
            keywords: ["карточка профиля", "соцсети", "Misskey", "PNG"],
        },
    },
    "/sns-announcement-maker": {
        ja: {
            title: "SNS告知画像メーカー",
            description:
                "イベントお品書き・配信告知・新作リリース・募集案内などの用途別テンプレートとデザイン・カラーを選び、Misskey連携や画像差し替えでPNG出力できる無料ツールです。",
            keywords: ["SNS告知画像", "イベントお品書き", "配信告知", "Misskey連携"],
        },
        en: {
            title: "SNS Announcement Image Maker",
            description:
                "Create event menus, stream schedules, release announcements, and notices with templates, layouts, custom colors, Misskey import, and PNG export.",
            keywords: ["announcement maker", "event menu", "Misskey", "PNG export"],
        },
        ko: {
            title: "SNS 공지 이미지 생성기",
            description:
                "행사 인포/메뉴판, 방송 공지, 신작 출시, 모집 안내 등 용도별 템플릿과 디자인, 색상을 선택하고 Misskey 연동으로 PNG를 저장하는 무료 도구입니다.",
            keywords: ["SNS 공지", "행사 메뉴판", "Misskey"],
        },
        "zh-hans": {
            title: "SNS活动宣传图生成器",
            description:
                "支持展会摊位菜单、直播预告、新作发布、招募通知等分类模板与多种排版配色，支持导入Misskey动态并导出PNG的免费工具。",
            keywords: ["活动宣传图", "摊位菜单", "Misskey"],
        },
        "zh-hant": {
            title: "SNS活動宣傳圖生成器",
            description:
                "支援展會攤位菜單、直播預告、新作發布、招募通知等分類範本與多種排版配色，支援匯入Misskey貼文並匯出PNG的免費工具。",
            keywords: ["活動宣傳圖", "攤位菜單", "Misskey"],
        },
        ru: {
            title: "Генератор анонсов для соцсетей",
            description:
                "Создавайте афиши мероприятий, анонсы стримов, релизов и объявления по шаблонам с импортом из Misskey и экспортом в PNG.",
            keywords: ["анонс", "афиша", "Misskey", "PNG"],
        },
    },
    "/pdf-studio": {
        ja: {
            title: "PDF結合・分割・並べ替え・画像変換",
            description:
                "複数のPDFファイルの結合・ページ分割・ドラッグ並べ替え・回転・PNG/JPEG/WebP画像変換をすべてブラウザ完結で安全に行える無料Webツールです。",
            keywords: ["PDF結合", "PDF分割", "PDF並べ替え", "PDF画像変換"],
        },
        en: {
            title: "PDF Merge, Split & Image Converter",
            description:
                "Merge, split, reorder, rotate PDF pages, and convert PDF pages to PNG, JPEG, or WebP images 100% locally in your browser.",
            keywords: ["PDF merge", "PDF split", "PDF reorder", "PDF to PNG"],
        },
        ko: {
            title: "PDF 병합·분할·정렬·이미지 변환",
            description:
                "여러 PDF 파일의 병합, 페이지 분할, 드래그 정렬, 회전 및 PNG/JPEG/WebP 이미지 변환을 브라우저에서 안전하게 처리하는 무료 웹 도구입니다.",
            keywords: ["PDF 병합", "PDF 분할", "PDF 이미지 변환"],
        },
        "zh-hans": {
            title: "PDF合并・拆分・排序・转图片工具",
            description:
                "完全在浏览器本地安全完成多个PDF合并、分页拆分、拖拽排序、旋转以及PNG/JPEG/WebP图片转换的免费在线工具。",
            keywords: ["PDF合并", "PDF拆分", "PDF转图片"],
        },
        "zh-hant": {
            title: "PDF合併・拆分・排序・轉圖片工具",
            description:
                "完全在瀏覽器本地安全完成多個PDF合併、分頁拆分、拖曳排序、旋轉以及PNG/JPEG/WebP圖片轉換的免費線上工具。",
            keywords: ["PDF合併", "PDF拆分", "PDF轉圖片"],
        },
        ru: {
            title: "Объединение, разделение и PDF в PNG",
            description:
                "Объединяйте, разделяйте, меняйте порядок, поворачивайте страницы PDF и конвертируйте их в PNG, JPEG или WebP прямо в браузере.",
            keywords: ["объединить PDF", "разделить PDF", "PDF в PNG"],
        },
    },
    "/split-bill": {
        ja: {
            title: "割り勘・イベント精算ツール",
            description:
                "旅行や飲み会の立て替え分を入力すると最小送金回数で精算額を自動計算し、圧縮データをURLフラグメント(#)に保存してLINEなどでそのまま共有できる無料ツールです。",
            keywords: ["割り勘", "立て替え精算", "旅行精算", "LINE共有"],
        },
        en: {
            title: "Group Expense Splitter & Link Share",
            description:
                "Split travel or party expenses with minimum transfers and share compressed settlement details via URL hash (#) on LINE or chat.",
            keywords: ["split bill", "expense settlement", "travel split", "URL share"],
        },
        ko: {
            title: "더치페이·모임 정산 & 링크 공유",
            description:
                "여행이나 모임에서 대신 낸 비용을 입력하면 최소 송금 횟수로 정산 금액을 자동 계산하고 압축된 URL 해시(#)로 LINE 등에 공유할 수 있는 무료 도구입니다.",
            keywords: ["더치페이", "정산 계산기", "여행 정산"],
        },
        "zh-hans": {
            title: "聚会AA制分账与链接分享工具",
            description:
                "输入旅行或聚会的垫付明细，自动计算最少转账次数的分账方案，并将压缩数据写入URL井号(#)片段方便通过聊天分享。",
            keywords: ["AA分账", "旅行结算", "聚会分摊"],
        },
        "zh-hant": {
            title: "聚會AA制分帳與連結分享工具",
            description:
                "輸入旅行或聚會的墊付明細，自動計算最少轉帳次數的分帳方案，並將壓縮資料寫入URL井號(#)片段方便透過LINE分享。",
            keywords: ["AA分帳", "旅行結算", "LINE分享"],
        },
        ru: {
            title: "Разделение счетов и общих расходов",
            description:
                "Рассчитывайте минимальное количество переводов для общих трат в поездках и делитесь сжатой ссылкой с хэшем (#) в мессенджерах.",
            keywords: ["разделить счет", "общие расходы", "путешествия"],
        },
    },
    "/table-converter": {
        ja: {
            title: "CSV・JSON・Markdown表変換",
            description:
                "CSV・TSV・JSON配列・Markdownテーブルをブラウザ上で相互変換・整形できる無料ツールです。列幅揃え、JSONインデント調整、テーブルプレビュー、ファイル保存に対応しています。",
            keywords: ["CSV変換", "JSON変換", "Markdownテーブル", "表変換"],
        },
        en: {
            title: "CSV, JSON & Markdown Table Converter",
            description:
                "Convert and format CSV, TSV, JSON arrays, and Markdown tables mutually in your browser with column alignment, live preview, and file export.",
            keywords: ["CSV to JSON", "Markdown table", "table converter", "TSV"],
        },
        ko: {
            title: "CSV·JSON·Markdown 표 변환기",
            description:
                "CSV, TSV, JSON 배열과 Markdown 테이블을 브라우저에서 상호 변환하고 정렬할 수 있는 무료 도구입니다. 열 너비 맞춤 및 파일 저장을 지원합니다.",
            keywords: ["CSV 변환", "JSON 변환", "Markdown 표"],
        },
        "zh-hans": {
            title: "CSV・JSON・Markdown表格互转工具",
            description:
                "在浏览器本地实现CSV、TSV、JSON数组与Markdown表格的双向转换与格式化排版，支持列宽对齐、实时表格预览及文件导出。",
            keywords: ["CSV转JSON", "Markdown表格", "表格转换"],
        },
        "zh-hant": {
            title: "CSV・JSON・Markdown表格互轉工具",
            description:
                "在瀏覽器本地實現CSV、TSV、JSON陣列與Markdown表格的雙向轉換與格式化排版，支援欄寬對齊、即時表格預覽及檔案匯出。",
            keywords: ["CSV轉JSON", "Markdown表格", "表格轉換"],
        },
        ru: {
            title: "Таблицы CSV, JSON и Markdown",
            description:
                "Конвертируйте и форматируйте таблицы CSV, TSV, JSON и Markdown прямо в браузере с выравниванием колонок и предпросмотром.",
            keywords: ["CSV в JSON", "Markdown таблица", "конвертер таблиц"],
        },
    },
    "/text-diff": {
        ja: {
            title: "テキスト差分比較 (Diff)",
            description:
                "2つのテキストやコードの差分を行単位・文字単位ハイライトで比較できる無料Webツールです。並べて比較・統合表示・Unified Diff出力・ファイル読込に対応しています。",
            keywords: ["Diff", "テキスト比較", "差分比較", "Unified Diff"],
        },
        en: {
            title: "Text Diff Checker",
            description:
                "Compare two texts or code snippets side-by-side or unified with inline character highlights, ignore-whitespace options, and Unified Diff export.",
            keywords: ["text diff", "diff checker", "compare text", "unified diff"],
        },
        ko: {
            title: "텍스트 차이 비교 (Diff)",
            description:
                "두 텍스트나 코드의 차이를 줄 단위 및 문자 단위 하이라이트로 비교할 수 있는 무료 웹 도구입니다. 나란히 보기, 통합 보기, Unified Diff 내보내기를 지원합니다.",
            keywords: ["텍스트 비교", "Diff", "차이 비교"],
        },
        "zh-hans": {
            title: "文本差异对比工具 (Diff)",
            description:
                "在浏览器中按行与字符高亮对比两段文本或代码的差异，支持并排对比、合并视图、忽略空白大小写及Unified Diff导出。",
            keywords: ["文本对比", "Diff工具", "代码差异"],
        },
        "zh-hant": {
            title: "文字差異對比工具 (Diff)",
            description:
                "在瀏覽器中按行與字元高亮對比兩段文字或程式碼的差異，支援並排對比、合併檢視、忽略空白大小寫及Unified Diff匯出。",
            keywords: ["文字對比", "Diff工具", "程式碼差異"],
        },
        ru: {
            title: "Сравнение текста (Diff)",
            description:
                "Сравнивайте два текста или фрагмента кода построчно и посимвольно прямо в браузере с поддержкой Unified Diff и загрузки файлов.",
            keywords: ["сравнение текста", "Diff", "Unified Diff"],
        },
    },
    "/price-compare": {
        ja: {
            title: "割引・ポイント・単価比較計算機",
            description:
                "商品の割引率（%引き・円引き）・ポイント還元率・内容量（g/kg/ml/L/個）から1g・100gあたりの実質単価を自動計算し、どれが一番お得かを比較できる無料Webツールです。",
            keywords: ["割引計算", "ポイント還元", "単価比較", "1gあたり"],
        },
        en: {
            title: "Discount, Cashback & Unit Price",
            description:
                "Compare products by unit price (per g, ml, or item) after discounts, coupons, and point cashback rates to find the best value instantly.",
            keywords: ["unit price calculator", "discount calculator", "cashback", "price per gram"],
        },
        ko: {
            title: "할인율·포인트·단가 비교 계산기",
            description:
                "할인율, 쿠폰, 포인트 적립률과 용량(g/kg/ml/L/개)을 바탕으로 1g/100g당 실질 단가를 자동 계산해 가장 저렴한 상품을 비교하는 무료 웹 도구입니다.",
            keywords: ["할인 계산기", "단가 비교", "포인트 적립"],
        },
        "zh-hans": {
            title: "折扣・积分返现・单价比较计算器",
            description:
                "综合折扣率、满减优惠、积分返现与净含量（g/kg/ml/L/个），自动计算每克或每件的实际单价并直观对比哪款最划算的免费在线工具。",
            keywords: ["单价对比", "折扣计算", "积分返现"],
        },
        "zh-hant": {
            title: "折扣・點數回饋・單價比較計算機",
            description:
                "綜合折扣率、折價券、點數回饋與內容量（g/kg/ml/L/個），自動計算每克或每件的實際單價並直觀比較哪款最划算的免費線上工具。",
            keywords: ["單價比較", "折扣計算", "點數回饋"],
        },
        ru: {
            title: "Сравнение цен, скидок и кешбэка",
            description:
                "Сравнивайте товары по цене за 1 г, 1 мл или штуку с учетом скидок, купонов и кешбэка баллами, чтобы мгновенно найти самую выгодную покупку.",
            keywords: ["цена за грамм", "калькулятор скидок", "кешбэк"],
        },
    },
    "/age-era-table": {
        ja: {
            title: "年齢・和暦・西暦・干支早見表",
            description:
                "生年月日や和暦から満年齢・数え年・干支・和暦西暦変換を自動計算し、令和・平成・昭和の年齢早見表として活用できる無料Webツールです。",
            keywords: ["年齢早見表", "和暦西暦変換", "干支", "満年齢"],
        },
        en: {
            title: "Age, Japanese Era & School Years",
            description:
                "Calculate age, Japanese era (Reiwa/Heisei/Showa), zodiac sign, and Japanese school enrollment/graduation years with an interactive reference table.",
            keywords: ["Japanese era", "age table", "wareki", "zodiac", "school years"],
        },
        ko: {
            title: "나이·일본 연호·띠·학력 조견표",
            description:
                "생년월일과 일본 연호(레이와·헤이세이·쇼와)로 만나이, 세는나이, 12간지 띠, 초중고대 입학·졸업 연도를 계산하고 조견표로 확인하는 무료 도구입니다.",
            keywords: ["연호 변환", "나이 조견표", "입학 졸업 연도"],
        },
        "zh-hans": {
            title: "年龄・日本年号・生肖・学历速查表",
            description:
                "根据出生日期或日本年号（令和/平成/昭和）自动计算周岁、虚岁、生肖以及小学至大学入学毕业年份，并提供可检索的年份速查表。",
            keywords: ["日本年号", "年龄速查表", "生肖查询"],
        },
        "zh-hant": {
            title: "年齡・日本年號・生肖・學歷速查表",
            description:
                "根據出生日期或日本年號（令和/平成/昭和）自動計算實歲、虛歲、生肖以及小學至大學入學畢業年份，並提供可檢索的年份速查表。",
            keywords: ["日本年號", "年齡速查表", "生肖查詢"],
        },
        ru: {
            title: "Возраст, эры Японии и зодиак",
            description:
                "Вычисляйте возраст, японскую эру (Рэйва, Хэйсэй, Сёва), знак зодиака и годы поступления и окончания школ в Японии с удобной таблицей.",
            keywords: ["японская эра", "таблица возраста", "зодиак"],
        },
    },
    "/sns-avatar-checker": {
        ja: {
            title: "SNSアイコン・ヘッダー比率確認",
            description:
                "X・Bluesky・Misskey・Threads・Mastodon・LINEの丸型アイコン見切れやヘッダー比率（3:1 / 9:16）・アイコン重なり位置をリアルタイム確認し、推奨サイズでPNG出力できる無料ツールです。",
            keywords: ["SNSアイコン", "丸型アイコン", "ヘッダーサイズ", "比率チェッカー"],
        },
        en: {
            title: "SNS Avatar & Header Crop Checker",
            description:
                "Preview circular avatar crops and header aspect ratios (3:1, 9:16) with safe-zone overlays for X, Bluesky, Misskey, Threads, Mastodon, and LINE.",
            keywords: ["SNS avatar preview", "header ratio", "circle crop", "safe zone"],
        },
        ko: {
            title: "SNS 원형 프로필·헤더 비율 확인기",
            description:
                "X, Bluesky, Misskey, Threads, Mastodon, LINE의 원형 아이콘 잘림과 헤더 비율(3:1 / 9:16) 및 아이콘 겹침 위치를 실시간 확인하고 권장 크기로 PNG 저장할 수 있습니다.",
            keywords: ["원형 프로필", "헤더 비율", "SNS 아이콘"],
        },
        "zh-hans": {
            title: "SNS圆形头像与横幅比例预览器",
            description:
                "实时预览X、Bluesky、Misskey、Threads、Mastodon、LINE的圆形头像裁剪与横幅比例(3:1/9:16)及遮挡位置，支持按推荐尺寸导出PNG。",
            keywords: ["圆形头像预览", "横幅比例", "SNS头像"],
        },
        "zh-hant": {
            title: "SNS圓形頭像與橫幅比例預覽器",
            description:
                "即時預覽X、Bluesky、Misskey、Threads、Mastodon、LINE的圓形頭像裁切與橫幅比例(3:1/9:16)及遮擋位置，支援依建議尺寸匯出PNG。",
            keywords: ["圓形頭像預覽", "橫幅比例", "SNS頭像"],
        },
        ru: {
            title: "Проверка аватара и шапки соцсетей",
            description:
                "Проверяйте обрезку круглого аватара и соотношение сторон шапки (3:1 / 9:16) для X, Bluesky, Misskey, Threads, Mastodon и LINE с экспортом в PNG.",
            keywords: ["круглый аватар", "размер шапки", "соцсети"],
        },
    },
    "/obs-overlay": {
        ja: {
            title: "OBS配信用時計・タイマー・枠",
            description:
                "色・フォント・透過度をURLパラメータで自由にカスタマイズし、そのままOBS Studioのブラウザソースに貼って使えるサーバー不要の配信用時計・カウントダウン・コメント枠ツールです。",
            keywords: ["OBS", "ブラウザソース", "配信時計", "コメント枠"],
        },
        en: {
            title: "OBS Stream Clock, Timer & Frame",
            description:
                "Customize stream clock, countdown timer, and comment frame colors, fonts, and opacity via URL parameters for serverless OBS Browser Source.",
            keywords: ["OBS overlay", "browser source", "stream clock", "countdown"],
        },
        ko: {
            title: "OBS 방송용 시계·타이머·채팅창",
            description:
                "색상, 폰트, 투명도를 URL 파라미터로 자유롭게 커스터마이징해 OBS Studio 브라우저 소스에 바로 붙여넣어 쓰는 서버 없는 방송 오버레이 도구입니다.",
            keywords: ["OBS 오버레이", "방송 시계", "카운트다운"],
        },
        "zh-hans": {
            title: "OBS直播时钟・倒计时・评论框",
            description:
                "通过URL参数自由定制颜色、字体与透明度，无需服务器即可直接作为OBS Studio浏览器源使用的直播时钟、倒计时与评论边框工具。",
            keywords: ["OBS插件", "直播时钟", "倒计时", "评论框"],
        },
        "zh-hant": {
            title: "OBS直播時鐘・倒數計時・留言框",
            description:
                "透過URL參數自由自訂顏色、字型與透明度，無需伺服器即可直接作為OBS Studio瀏覽器來源使用的直播時鐘、倒數計時與留言邊框工具。",
            keywords: ["OBS外掛", "直播時鐘", "倒數計時", "留言框"],
        },
        ru: {
            title: "Оверлей для OBS: часы и таймер",
            description:
                "Настраивайте цвета, шрифты и прозрачность часов, таймера и рамки чата через URL-параметры для источника браузера в OBS Studio без сервера.",
            keywords: ["OBS оверлей", "часы для стрима", "таймер"],
        },
    },
    "/sns-style-analyzer": {
        ja: {
            title: "投稿スタイル・口癖・活動時間診断",
            description:
                "SNS投稿テキストやMisskey・Mastodon・Bluesky・Threadsの投稿から、投稿タイプ・口癖ランキング・24時間活動時間帯を完全ブラウザ完結で無料診断し画像保存・共有できるWebツールです。",
            keywords: ["投稿スタイル診断", "口癖診断", "活動時間帯", "SNS分析", "Misskey Bluesky"],
        },
        en: {
            title: "SNS Post Style & Habit Analyzer",
            description:
                "Analyze SNS posts from Misskey, Mastodon, or Bluesky to discover your posting style, catchphrase ranking, and 24h activity heatmap locally.",
            keywords: ["SNS style analyzer", "catchphrase analyzer", "activity hours", "Misskey Bluesky"],
        },
        ko: {
            title: "SNS 글쓰기 스타일・말버릇・활동 시간대 진단",
            description:
                "Misskey, Mastodon, Bluesky, Threads 게시물이나 텍스트 로그에서 글쓰기 스타일, 자주 쓰는 말버릇 순위, 24시간 활동 시간대를 브라우저에서 안전하게 진단하고 이미지로 공유할 수 있습니다.",
            keywords: ["SNS 스타일 진단", "말버릇 분석", "활동 시간대", "Misskey Bluesky"],
        },
        "zh-hans": {
            title: "SNS发文风格・口癖・活跃时段诊断",
            description:
                "基于Misskey、Mastodon、Bluesky、Threads帖文或文本记录，在浏览器本地免费分析你的发文风格、高频口癖排行与24小时活跃时段并导出分享卡片。",
            keywords: ["发文风格诊断", "口癖分析", "活跃时段", "SNS分析"],
        },
        "zh-hant": {
            title: "SNS發文風格・口頭禪・活躍時段診斷",
            description:
                "透過Misskey、Mastodon、Bluesky、Threads貼文或文字紀錄，在瀏覽器本機免費分析你的發文風格、高頻口頭禪排行與24小時活躍時段並匯出分享圖片。",
            keywords: ["發文風格診斷", "口頭禪分析", "活躍時段", "SNS分析"],
        },
        ru: {
            title: "Анализ стиля постов и активности SNS",
            description:
                "Анализируйте посты из Misskey, Mastodon, Bluesky и текстовые логи прямо в браузере: тип стиля, частые фразы и 24-часовую карту активности.",
            keywords: ["анализ постов", "частые фразы", "часы активности", "SNS"],
        },
    },
    "/sns-wrapped": {
        ja: {
            title: "SNS年間まとめカードメーカー",
            description:
                "Misskey・Mastodon・Blueskyと連携し、対象年（アカウント開設年〜今年）の投稿数・頻出ワード・反響投稿をブラウザ内だけで集計してSNS年間まとめ画像（PNG）を作成できるツールです。",
            keywords: ["SNS年間まとめ", "Wrapped", "振り返りカード", "Misskey Bluesky Mastodon", "年次レポート"],
        },
        en: {
            title: "SNS Year Wrapped Card Maker",
            description:
                "Connect Misskey, Mastodon, or Bluesky to aggregate posts, top words, and popular posts for any year and save a shareable SNS Wrapped PNG.",
            keywords: ["SNS Wrapped", "year in review", "annual summary card", "Misskey Bluesky Mastodon"],
        },
        ko: {
            title: "SNS 연간 결산(Wrapped) 카드 메이커",
            description:
                "Misskey, Mastodon, Bluesky 계정과 연동해 선택한 연도의 게시물 수, 자주 쓴 단어, 인기 게시물을 브라우저에서 집계하고 공유용 연간 결산 PNG 카드를 생성합니다.",
            keywords: ["SNS 연간 결산", "Wrapped 카드", "연말 정산", "Misskey Bluesky"],
        },
        "zh-hans": {
            title: "SNS年度总结(Wrapped)卡片生成器",
            description:
                "关联Misskey、Mastodon或Bluesky账号，在浏览器本地统计指定年份的发文数、高频词与热门帖文，并生成可分享的年度总结PNG卡片。",
            keywords: ["SNS年度总结", "Wrapped卡片", "年度回顾", "Misskey Bluesky"],
        },
        "zh-hant": {
            title: "SNS年度總結(Wrapped)卡片產生器",
            description:
                "連結Misskey、Mastodon或Bluesky帳號，在瀏覽器本機統計指定年份的貼文數、高頻詞與熱門貼文，並產生可分享的年度總結PNG卡片。",
            keywords: ["SNS年度總結", "Wrapped卡片", "年度回顧", "Misskey Bluesky"],
        },
        ru: {
            title: "Генератор итогов года SNS (Wrapped)",
            description:
                "Подключите Misskey, Mastodon или Bluesky, чтобы подвести итоги выбранного года прямо в браузере и сохранить карточку Wrapped в PNG.",
            keywords: ["итоги года SNS", "Wrapped", "карточка года", "Misskey Bluesky"],
        },
    },
    "/best-shots-collage": {
        ja: {
            title: "ベストショットモザイク＆カレンダー",
            description:
                "連携SNSの対象年の画像投稿やローカル写真から、年間カレンダー風レイアウトやモザイクアート・コラージュ画像を完全ブラウザ完結で生成・保存できる無料Webツールです。",
            keywords: ["ベストショット", "モザイクアート", "写真カレンダー", "コラージュ生成", "年間まとめ画像"],
        },
        en: {
            title: "Best Shots Mosaic & Calendar Maker",
            description:
                "Create annual 12-month photo calendars and mosaic collage PNGs from your connected SNS image posts or local photos for any selected year, 100% client-side.",
            keywords: ["best shots", "photo mosaic", "annual photo calendar", "collage maker"],
        },
        ko: {
            title: "베스트 샷 모자이크 & 연간 캘린더",
            description:
                "연동된 SNS의 선택한 연도 이미지 게시물이나 로컬 사진으로 12개월 사진 캘린더와 모자이크 콜라주 PNG 이미지를 브라우저에서 바로 생성하고 저장할 수 있습니다.",
            keywords: ["베스트 샷", "모자이크 아트", "사진 캘린더", "콜라주 만들기"],
        },
        "zh-hans": {
            title: "年度最佳照片拼图＆日历生成器",
            description:
                "基于关联SNS指定年份的图片帖文或本地照片，在浏览器本地一键生成12个月照片日历或马赛克拼图PNG图片。",
            keywords: ["年度最佳照片", "照片拼图", "年度日历", "马赛克拼贴"],
        },
        "zh-hant": {
            title: "年度最佳照片拼圖＆日曆產生器",
            description:
                "基於連結SNS指定年份的圖片貼文或本機照片，在瀏覽器本機一鍵產生12個月照片日曆或馬賽克拼圖PNG圖片。",
            keywords: ["年度最佳照片", "照片拼圖", "年度日曆", "馬賽克拼貼"],
        },
        ru: {
            title: "Мозаика и календарь лучших фото",
            description:
                "Создавайте годовой фотокалендарь и мозаичный коллаж в PNG из фотопостов в соцсетях или локальных снимков за выбранный год прямо в браузере.",
            keywords: ["лучшие фото", "фотокалендарь", "коллаж", "мозаика"],
        },
    },
    "/youtube-thumbnail": {
        ja: {
            title: "YouTubeサムネイル大画面確認",
            description:
                "指定したYouTube動画のURLやIDからサムネイル画像を大画面・全画面で鮮明に確認できる無料ビューア。再生時間バッジ被りや縮小時の視認性チェックにも対応しています。",
            keywords: ["YouTubeサムネイル", "サムネイル確認", "大画面プレビュー", "YouTube", "サムネチェック"],
        },
        en: {
            title: "YouTube Thumbnail Large Previewer",
            description:
                "Preview YouTube video thumbnails in large or fullscreen mode by URL or video ID, with timestamp badge overlap and mobile feed size checks.",
            keywords: ["YouTube thumbnail", "thumbnail viewer", "fullscreen preview", "visibility check"],
        },
        ko: {
            title: "YouTube 썸네일 대화면 미리보기",
            description:
                "YouTube 동영상 URL 또는 ID로 썸네일 이미지를 대화면 및 전체 화면으로 선명하게 확인하고 재생 시간 배지 겹침과 모바일 축소 가독성을 점검할 수 있습니다.",
            keywords: ["YouTube 썸네일", "썸네일 확인", "대화면 미리보기", "가독성 체크"],
        },
        "zh-hans": {
            title: "YouTube缩略图大屏预览工具",
            description:
                "通过YouTube视频URL或ID大屏或全屏高清查看缩略图，支持播放时长角标遮挡检测及移动端缩略对比预览。",
            keywords: ["YouTube缩略图", "缩略图预览", "大屏查看", "清晰度检查"],
        },
        "zh-hant": {
            title: "YouTube縮圖大螢幕預覽工具",
            description:
                "透過YouTube影片URL或ID大螢幕或全螢幕高畫質查看縮圖，支援播放時長角標遮擋檢查及手機端縮圖對比預覽。",
            keywords: ["YouTube縮圖", "縮圖預覽", "大螢幕查看", "清晰度檢查"],
        },
        ru: {
            title: "Крупный просмотр обложек YouTube",
            description:
                "Просматривайте обложки видео YouTube на большом и полном экране по ссылке или ID с проверкой перекрытия таймкода и читаемости в мобильной ленте.",
            keywords: ["обложка YouTube", "превью видео", "полноэкранный просмотр", "проверка превью"],
        },
    },
    "/healing-sound": {
        ja: {
            title: "ヒーリングサウンド生成・自然音ミキサー",
            description:
                "雨音・波・焚き火・風・せせらぎ等の自然音や528Hz・シンギングボウル・バイノーラルビートをWeb Audio APIで非周期生成し、自由にブレンドできる無料ヒーリング音ツールです。",
            keywords: ["ヒーリング音", "自然音", "環境音ミキサー", "雨音", "焚き火", "528Hz", "シンギングボウル"],
        },
        en: {
            title: "Healing Sound & Ambient Mixer",
            description:
                "Mix non-repetitive nature sounds (rain, ocean, bonfire, wind, stream), brown/pink noise, 528Hz, singing bowls, and binaural beats via Web Audio API.",
            keywords: ["healing sound", "ambient mixer", "rain sound", "singing bowl", "528Hz", "binaural beats"],
        },
        ko: {
            title: "힐링 사운드 & 자연음 믹서",
            description:
                "빗소리·파도·모닥불·바람 등 자연의 소리와 528Hz·싱잉볼·바이노럴 비트를 Web Audio API로 비주기 생성하여 자유롭게 블렌드할 수 있는 무료 힐링 사운드 도구입니다.",
            keywords: ["힐링 사운드", "자연의 소리", "백색소음", "빗소리", "싱잉볼", "528Hz"],
        },
        "zh-hans": {
            title: "治愈系自然音与环境音混音器",
            description:
                "使用 Web Audio API 在浏览器内非周期生成雨声、海浪、篝火、风声、溪流等自然音以及528Hz、颂钵与双耳节拍，支持自由混音、呼吸引导与定时关闭。",
            keywords: ["治愈声音", "白噪音", "雨声", "篝火", "颂钵", "528Hz"],
        },
        "zh-hant": {
            title: "療癒系自然音與環境音混音器",
            description:
                "使用 Web Audio API 在瀏覽器內非週期生成雨聲、海浪、營火、風聲、溪流等自然音以及528Hz、頌缽與雙耳節拍，支援自由混音、呼吸引導與定時關閉。",
            keywords: ["療癒聲音", "白噪音", "雨聲", "營火", "頌缽", "528Hz"],
        },
        ru: {
            title: "Генератор исцеляющих звуков",
            description:
                "Синтезируйте непериодические звуки природы (дождь, волны, костёр, ветер), шум, 528 Гц, поющие чаши и бинауральные ритмы через Web Audio API.",
            keywords: ["звуки природы", "исцеляющие звуки", "поющие чаши", "528 Гц", "белый шум"],
        },
    },
    "/video-editor": {
        ja: {
            title: "SNS動画エディタ・トリミング＆モザイク",
            description:
                "SNS投稿向けに動画のカット・比率変換(16:9/9:16/1:1)・余白ぼかし・モザイク隠し・ミュート・倍速・テロップや透かし入れをブラウザ完結で行える無料動画編集ツールです。",
            keywords: ["動画編集", "動画トリミング", "動画モザイク", "SNS動画", "アスペクト比変換"],
        },
        en: {
            title: "SNS Video Editor & Trimmer",
            description:
                "Trim videos, convert aspect ratios (16:9, 9:16, 1:1), add blur padding, privacy mosaic masks, captions, watermarks, and mute audio locally in your browser.",
            keywords: ["video editor", "trim video", "video mosaic", "aspect ratio", "mute video"],
        },
        ko: {
            title: "SNS 동영상 편집기 & 모자이크",
            description:
                "SNS 게시용으로 동영상 자르기, 화면 비율 변환(16:9/9:16/1:1), 여백 블러, 모자이크 가리기, 음소거, 배속, 자막 및 워터마크 삽입을 브라우저에서 안전하게 처리합니다.",
            keywords: ["동영상 편집", "동영상 자르기", "동영상 모자이크", "비율 변환", "음소거"],
        },
        "zh-hans": {
            title: "SNS视频剪辑与马赛克工具",
            description:
                "专为社交媒体打造的免费浏览器视频编辑工具，支持视频裁剪、比例转换(16:9/9:16/1:1)、背景模糊、隐私马赛克、静音、倍速及字幕水印添加。",
            keywords: ["视频剪辑", "视频裁剪", "视频马赛克", "比例转换", "静音"],
        },
        "zh-hant": {
            title: "SNS影片剪輯與馬賽克工具",
            description:
                "專為社群媒體打造的免費瀏覽器影片編輯工具，支援影片裁切、比例轉換(16:9/9:16/1:1)、背景模糊、隱私馬賽克、靜音、倍速及字幕浮水印添加。",
            keywords: ["影片剪輯", "影片裁切", "影片馬賽克", "比例轉換", "靜音"],
        },
        ru: {
            title: "Видеоредактор для соцсетей",
            description:
                "Обрезка видео, смена пропорций (16:9, 9:16, 1:1), размытие полей, мозаика, отключение звука, ускорение и водяные знаки для соцсетей прямо в браузере.",
            keywords: ["видеоредактор", "обрезка видео", "мозаика", "пропорции видео", "без звука"],
        },
    },
    "/image-padding": {
        ja: {
            title: "画像余白追加・比率調整",
            description:
                "画像の上下や左右に指定色の余白（レターボックス・ピラーボックス）を追加し、1:1や4:5・16:9・9:16などSNSや投稿先向けのアスペクト比に調整できる無料Webツールです。",
            keywords: ["画像余白", "アスペクト比調整", "レターボックス", "ピラーボックス", "SNS画像"],
        },
        en: {
            title: "Image Aspect Ratio Padding Tool",
            description:
                "Add custom color padding (letterbox or pillarbox) to top/bottom or left/right of images to match 1:1, 4:5, 16:9, or 9:16 aspect ratios in your browser.",
            keywords: ["image padding", "aspect ratio", "letterbox", "pillarbox", "canvas"],
        },
        ko: {
            title: "이미지 여백 추가 · 비율 조정",
            description:
                "이미지의 상하 또는 좌우에 원하는 색상의 여백을 추가해 1:1, 4:5, 16:9, 9:16 등 SNS 맞춤형 화면 비율로 변환할 수 있는 무료 웹 도구입니다.",
            keywords: ["이미지 여백", "화면 비율", "레터박스", "필러박스", "SNS 이미지"],
        },
        "zh-hans": {
            title: "图片留白与比例调整工具",
            description:
                "在图片上下或左右添加指定颜色留白，无需裁剪即可快速调整为 1:1、4:5、16:9、9:16 等社交媒体比例的免费浏览器工具。",
            keywords: ["图片留白", "纵横比调整", "白边", "社交媒体图片"],
        },
        "zh-hant": {
            title: "圖片留白與比例調整工具",
            description:
                "在圖片上下或左右加入指定顏色留白，無須裁切即可快速調整為 1:1、4:5、16:9、9:16 等社群媒體比例的免費瀏覽器工具。",
            keywords: ["圖片留白", "長寬比調整", "白邊", "社群圖片"],
        },
        ru: {
            title: "Добавление полей и пропорции фото",
            description:
                "Добавляйте цветные поля сверху, снизу или по бокам изображения для точной подгонки под пропорции 1:1, 4:5, 16:9 и 9:16 без обрезки.",
            keywords: ["поля фото", "соотношение сторон", "рамка", "пропорции"],
        },
    },
    "/rss-checker": {
        ja: {
            title: "RSSチェッカー・フィード検証",
            description:
                "RSS 2.0・RSS 1.0(RDF)・Atom・JSON FeedのURLやXMLを解析し、チャンネル情報・記事一覧・日付・リンク・バリデーション警告を一括チェックできる無料ツールです。",
            keywords: ["RSSチェッカー", "RSS確認", "Atom検証", "JSON Feed", "フィードチェック"],
        },
        en: {
            title: "RSS & Atom Feed Checker",
            description:
                "Inspect and validate RSS 2.0, RSS 1.0 (RDF), Atom, and JSON Feed URLs or XML/JSON source in your browser, including items, dates, and warnings.",
            keywords: ["RSS checker", "Atom validator", "JSON Feed", "feed parser", "XML"],
        },
        ko: {
            title: "RSS · Atom 피드 검사기",
            description:
                "RSS 2.0, RSS 1.0(RDF), Atom, JSON Feed URL이나 XML/JSON을 브라우저에서 분석해 채널 정보와 글 목록, 날짜, 유효성 경고를 한눈에 확인할 수 있습니다.",
            keywords: ["RSS 검사기", "Atom 검증", "JSON 피드", "피드 파서"],
        },
        "zh-hans": {
            title: "RSS / Atom 订阅源检查工具",
            description:
                "在浏览器中解析并校验 RSS 2.0、RSS 1.0 (RDF)、Atom 和 JSON Feed 的 URL 或源码，一键检查频道信息、文章列表、日期及格式警告。",
            keywords: ["RSS检查", "Atom验证", "JSON Feed", "订阅源解析"],
        },
        "zh-hant": {
            title: "RSS / Atom 訂閱源檢查工具",
            description:
                "在瀏覽器中解析並校驗 RSS 2.0、RSS 1.0 (RDF)、Atom 與 JSON Feed 的 URL 或原始碼，一鍵檢查頻道資訊、文章列表、日期與格式警告。",
            keywords: ["RSS檢查", "Atom驗證", "JSON Feed", "訂閱源解析"],
        },
        ru: {
            title: "Проверка RSS и Atom лент",
            description:
                "Анализируйте и проверяйте ленты RSS 2.0, RSS 1.0 (RDF), Atom и JSON Feed по URL или исходному коду: метаданные канала, записи, даты и ошибки валидации.",
            keywords: ["проверка RSS", "валидатор Atom", "JSON Feed", "XML лента"],
        },
    },
    "/color-palette": {
        ja: {
            title: "色見本・カラーパレット作成",
            description:
                "任意のHEX・RGB・HSLカラーコードやカラーピッカーから、明度・彩度グラデーション、補色・類似色・トライアド等の配色見本とWCAGコントラスト比を一括生成できる無料ツールです。",
            keywords: ["色見本", "カラーパレット", "カラーコード", "配色ツール", "WCAGコントラスト"],
        },
        en: {
            title: "Color Swatch & Palette Generator",
            description:
                "Create full-viewport color swatches, 50-900 shade scales, color harmonies (complementary, analogous, triadic), and WCAG contrast checks from HEX/RGB/HSL.",
            keywords: ["color swatch", "color palette", "hex picker", "WCAG contrast", "color harmony"],
        },
        ko: {
            title: "색상 견본 · 컬러 팔레트 생성기",
            description:
                "HEX, RGB, HSL 색상 코드 또는 컬러 피커로 명도·채도 그라데이션, 보색·유사색·삼각 배색 견본과 WCAG 명암비를 한 번에 생성하는 무료 도구입니다.",
            keywords: ["색상 견본", "컬러 팔레트", "배색 도구", "WCAG 명암비"],
        },
        "zh-hans": {
            title: "色卡与调色板生成器",
            description:
                "通过 HEX、RGB、HSL 颜色代码或取色器，一键生成全屏色卡、50-900 渐变色阶、互补/类似/三元配色方案及 WCAG 对比度检测的免费在线工具。",
            keywords: ["色卡", "调色板", "配色方案", "WCAG对比度"],
        },
        "zh-hant": {
            title: "色票與調色盤產生器",
            description:
                "透過 HEX、RGB、HSL 色碼或選色器，一鍵產生全螢幕色票、50-900 漸層色階、互補/類似/三元配色方案與 WCAG 對比度檢測的免費線上工具。",
            keywords: ["色票", "調色盤", "配色方案", "WCAG對比度"],
        },
        ru: {
            title: "Палитра цветов и образцы оттенков",
            description:
                "Создавайте полноэкранные образцы цвета, шкалы оттенков 50–900, цветовые гармонии и проверяйте контрастность WCAG по кодам HEX, RGB и HSL.",
            keywords: ["палитра цветов", "образцы цвета", "контраст WCAG", "цветовой круг"],
        },
    },
    "/emoji-generator": {
        ja: {
            title: "カスタム絵文字ジェネレーター",
            description:
                "テキストや画像からSlack・Misskey・Discord用のカスタム絵文字（静止画PNG/WebP・透過アニメGIF）をブラウザ完結で作成・容量チェックできる無料ツールです。",
            keywords: [
                "絵文字ジェネレーター",
                "Slack絵文字",
                "Misskey絵文字",
                "カスタム絵文字",
                "GIF絵文字",
            ],
        },
        en: {
            title: "Custom Emoji Generator",
            description:
                "Create custom static PNG/WebP and animated transparent GIF emojis for Slack, Misskey, and Discord right in your browser with size checks.",
            keywords: ["emoji generator", "slack emoji", "misskey emoji", "custom emoji", "animated gif"],
        },
        ko: {
            title: "커스텀 이모지 생성기",
            description:
                "텍스트나 이미지로 Slack, Misskey, Discord용 커스텀 이모지(PNG/WebP 및 투명 애니메이션 GIF)를 브라우저에서 바로 만들고 용량을 확인할 수 있는 무료 도구입니다.",
            keywords: ["이모지 생성기", "Slack 이모지", "Misskey 이모지", "커스텀 이모지"],
        },
        "zh-hans": {
            title: "自定义表情生成器",
            description:
                "在浏览器中纯本地通过文字或图片制作适用于 Slack、Misskey 和 Discord 的自定义静态 PNG/WebP 与透明动态 GIF 表情，并实时检测文件大小。",
            keywords: ["表情生成器", "Slack表情", "Misskey表情", "自定义GIF表情"],
        },
        "zh-hant": {
            title: "自訂表情產生器",
            description:
                "在瀏覽器中純本地透過文字或圖片製作適用於 Slack、Misskey 與 Discord 的自訂靜態 PNG/WebP 與透明動態 GIF 表情，並即時檢測檔案大小。",
            keywords: ["表情產生器", "Slack表情", "Misskey表情", "自訂GIF表情"],
        },
        ru: {
            title: "Генератор пользовательских эмодзи",
            description:
                "Создавайте пользовательские эмодзи PNG, WebP и анимированные прозрачные GIF для Slack, Misskey и Discord прямо в браузере с проверкой размера.",
            keywords: ["генератор эмодзи", "эмодзи Slack", "эмодзи Misskey", "анимированный GIF"],
        },
    },
    "/screenshot-mockup": {
        ja: {
            title: "モックアップ画像ジェネレーター",
            description:
                "スクリーンショットや画像にウィンドウ枠・ブラウザ枠・スマホ枠・グラデーション背景・立体シャドウを1タップで合成し、PNG/WebP画像として保存できる無料ツールです。",
            keywords: ["モックアップ生成", "スクリーンショット加工", "デバイス枠"],
        },
        en: {
            title: "Screenshot Mockup Generator",
            description:
                "Wrap screenshots in macOS, browser, or phone frames with gradient backgrounds and drop shadows right in your browser and export PNG or WebP.",
            keywords: ["screenshot mockup", "device frame", "screenshot beautifier"],
        },
        ko: {
            title: "스크린샷 목업 생성기",
            description:
                "스크린샷에 macOS 창, 브라우저, 스마트폰 프레임과 그라데이션 배경 및 그림자를 브라우저에서 바로 합성해 PNG/WebP로 저장할 수 있는 무료 도구입니다.",
            keywords: ["스크린샷 목업", "디바이스 프레임", "스크린샷 꾸미기"],
        },
        "zh-hans": {
            title: "截图美化与设备样机生成器",
            description:
                "一键为屏幕截图添加 macOS 窗口、浏览器或手机边框、渐变背景与立体阴影，纯浏览器本地处理并导出高清 PNG 或 WebP 图片。",
            keywords: ["截图美化", "样机生成", "设备边框"],
        },
        "zh-hant": {
            title: "截圖美化與裝置樣機產生器",
            description:
                "一鍵為螢幕截圖加上 macOS 視窗、瀏覽器或手機邊框、漸層背景與立體陰影，純瀏覽器本地處理並匯出高畫質 PNG 或 WebP 圖片。",
            keywords: ["截圖美化", "樣機產生", "裝置邊框"],
        },
        ru: {
            title: "Генератор мокапов скриншотов",
            description:
                "Оформляйте скриншоты в рамки macOS, браузера или смартфона с градиентным фоном и тенью прямо в браузере и сохраняйте в PNG или WebP.",
            keywords: ["мокап скриншота", "рамка устройства", "оформление скриншотов"],
        },
    },
    "/unit-converter": {
        ja: {
            title: "単位・紙サイズ一括変換",
            description:
                "長さ・重さ・データ容量(KB/MB/GB/KiB/MiB)・温度・面積(坪/畳)・A4/B5/L判など紙サイズ一覧をワンタップで一括換算できる無料Webツールです。",
            keywords: ["単位変換", "紙サイズ", "データ容量変換"],
        },
        en: {
            title: "Unit & Paper Size Converter",
            description:
                "Convert length, weight, data sizes (KB/MB/GB/KiB/MiB), temperature, area, and reference A4/B5/photo paper dimensions in one clean browser tool.",
            keywords: ["unit converter", "paper sizes", "data size converter"],
        },
        ko: {
            title: "단위·용지 크기 일괄 변환기",
            description:
                "길이, 무게, 데이터 용량(KB/MB/GB/KiB/MiB), 온도, 면적과 A4/B5 등 용지 규격표를 한 번에 변환하고 확인할 수 있는 무료 웹 도구입니다.",
            keywords: ["단위 변환기", "용지 크기", "데이터 용량 변환"],
        },
        "zh-hans": {
            title: "单位与纸张尺寸批量转换器",
            description:
                "一键批量换算长度、重量、数据容量（KB/MB/GB/KiB/MiB）、温度、面积及 A4/B5/照片纸张尺寸与 300dpi 像素参考的免费网页工具。",
            keywords: ["单位转换", "纸张尺寸", "容量换算"],
        },
        "zh-hant": {
            title: "單位與紙張尺寸批次轉換器",
            description:
                "一鍵批次換算長度、重量、資料容量（KB/MB/GB/KiB/MiB）、溫度、面積與 A4/B5/相片紙張尺寸及 300dpi 像素參考的免費網頁工具。",
            keywords: ["單位轉換", "紙張尺寸", "容量換算"],
        },
        ru: {
            title: "Конвертер единиц и форматов",
            description:
                "Быстрый перевод длины, веса, объёма данных (КБ/МБ/ГБ/КиБ/МиБ), температуры, площади и справочник размеров бумаги A4/B5/фото в браузере.",
            keywords: ["конвертер единиц", "форматы бумаги", "перевод величин"],
        },
    },
    "/favicon-generator": {
        ja: {
            title: "ファビコン・アイコン一括生成",
            description:
                "1枚の画像からfavicon.ico(16/32/48pxマルチサイズ)・Apple Touch Icon(180px)・PWA用アイコン(192/512px)とHTML/manifestコードをブラウザ完結で生成できる無料ツールです。",
            keywords: ["ファビコン生成", "favicon.ico", "アプリアイコン"],
        },
        en: {
            title: "Favicon & App Icon Generator",
            description:
                "Generate multi-size favicon.ico (16/32/48px), Apple Touch Icon (180px), PWA PNG icons (192/512px), and webmanifest snippets right in your browser.",
            keywords: ["favicon generator", "ico generator", "apple-touch-icon"],
        },
        ko: {
            title: "파비콘·앱 아이콘 일괄 생성기",
            description:
                "이미지 한 장으로 멀티 사이즈 favicon.ico(16/32/48px), Apple Touch Icon(180px), PWA 아이콘 및 HTML/manifest 코드를 브라우저에서 바로 생성합니다.",
            keywords: ["파비콘 생성기", "favicon.ico", "앱 아이콘"],
        },
        "zh-hans": {
            title: "Favicon 与应用图标批量生成器",
            description:
                "从一张图片纯本地生成多尺寸 favicon.ico（16/32/48px）、Apple Touch Icon（180px）、PWA 图标（192/512px）以及 HTML 与 manifest 代码。",
            keywords: ["Favicon生成", "ICO图标制作", "应用图标"],
        },
        "zh-hant": {
            title: "Favicon 與應用圖示批次產生器",
            description:
                "從一張圖片純本地產生多尺寸 favicon.ico（16/32/48px）、Apple Touch Icon（180px）、PWA 圖示（192/512px）以及 HTML 與 manifest 程式碼。",
            keywords: ["Favicon產生", "ICO圖示製作", "應用圖示"],
        },
        ru: {
            title: "Генератор фавиконок и иконок",
            description:
                "Создавайте многоразмерный favicon.ico (16/32/48px), Apple Touch Icon (180px), иконки PWA (192/512px) и код HTML/manifest прямо в браузере.",
            keywords: ["генератор favicon", "создать ico", "иконки сайта"],
        },
    },
    "/video-to-audio": {
        ja: {
            title: "動画から音声抽出 (MP3/WAV/M4A)",
            description:
                "MP4・WebM・MOVなどの動画ファイルから音声トラックを完全ブラウザ処理で抽出し、MP3・WAV・M4A・AIFFとしてダウンロードできる無料ツールです。",
            keywords: ["動画音声抽出", "MP3変換", "WAV変換", "M4A変換"],
        },
        en: {
            title: "Video to Audio Extractor (WAV)",
            description:
                "Extract audio tracks from MP4, WebM, and MOV videos directly in your browser and export lossless WAV with optional mono downmix and normalization.",
            keywords: ["video to audio", "extract wav", "audio extractor"],
        },
        ko: {
            title: "동영상 오디오 추출기 (WAV)",
            description:
                "MP4, WebM, MOV 동영상에서 오디오 트랙을 브라우저에서 바로 추출해 고음질 WAV로 저장하며 모노 변환 및 볼륨 정규화를 지원하는 무료 도구입니다.",
            keywords: ["동영상 음성 추출", "WAV 변환", "오디오 추출"],
        },
        "zh-hans": {
            title: "视频音频提取器 (WAV)",
            description:
                "在浏览器中纯本地从 MP4、WebM、MOV 等视频文件提取音轨并导出无损 WAV，支持单声道转换、音量标准化与淡入淡出效果。",
            keywords: ["视频提取音频", "WAV转换", "音频提取"],
        },
        "zh-hant": {
            title: "影片音訊擷取器 (WAV)",
            description:
                "在瀏覽器中純本地從 MP4、WebM、MOV 等影片檔案擷取音軌並匯出無損 WAV，支援單聲道轉換、音量標準化與淡入淡出效果。",
            keywords: ["影片擷取音訊", "WAV轉換", "音訊擷取"],
        },
        ru: {
            title: "Извлечение аудио из видео",
            description:
                "Извлекайте звуковую дорожку из видео MP4, WebM и MOV прямо в браузере и сохраняйте в WAV с нормализацией громкости и моно-режимом.",
            keywords: ["извлечь аудио", "видео в wav", "аудио из видео"],
        },
    },
    "/date-timezone-calculator": {
        ja: {
            title: "日数・タイムゾーン計算",
            description:
                "2つの日付の日数差・〇日後/前の加減算・世界地図や任意都市でのタイムゾーン時差変換を行える無料ツールです。",
            keywords: ["日数計算", "タイムゾーン変換", "時差計算"],
        },
        en: {
            title: "Date & Timezone Calculator",
            description:
                "Calculate day differences between dates, add or subtract days/weeks/months, and convert times across Tokyo, UTC, US, and European timezones.",
            keywords: ["date calculator", "days between dates", "timezone converter"],
        },
        ko: {
            title: "날짜·시간대 계산기",
            description:
                "두 날짜 사이의 일수 계산, 특정 날짜 전후 일수/주/개월 계산 및 서울·도쿄·UTC·미국·유럽 시간대 변환을 간편하게 수행하는 무료 도구입니다.",
            keywords: ["날짜 계산기", "일수 계산", "시간대 변환"],
        },
        "zh-hans": {
            title: "日期天数与时区转换计算器",
            description:
                "轻松计算两个日期之间的相隔天数、推算几天或几个月后的日期与星期，并一键换算东京、UTC、欧美等全球主要时区时间。",
            keywords: ["日期计算器", "天数计算", "时区转换"],
        },
        "zh-hant": {
            title: "日期天數與時區轉換計算機",
            description:
                "輕鬆計算兩個日期之間的相隔天數、推算幾天或幾個月後的日期與星期，並一鍵換算東京、UTC、歐美等全球主要時區時間。",
            keywords: ["日期計算機", "天數計算", "時區轉換"],
        },
        ru: {
            title: "Калькулятор дат и часовых поясов",
            description:
                "Рассчитывайте разницу в днях между датами, прибавляйте дни, недели и месяцы и переводите время между Токио, UTC, США и Европой.",
            keywords: ["калькулятор дат", "разница дат", "часовые пояса"],
        },
    },
    "/gif-maker": {
        ja: {
            title: "GIFアニメ作成・コマ抜きツール",
            description:
                "複数の画像や動画からアニメーションGIFを作成したり、GIFアニメから全フレームをPNG画像としてコマ抜き・分解保存できる無料ツールです。",
            keywords: ["GIF作成", "GIFコマ抜き", "GIF分解"],
        },
        en: {
            title: "GIF Maker & Frame Splitter",
            description:
                "Create animated GIFs from multiple images or split existing animated GIFs into individual PNG frames directly in your browser.",
            keywords: ["gif maker", "gif splitter", "extract gif frames"],
        },
        ko: {
            title: "GIF 애니메이션 제작·프레임 추출",
            description:
                "여러 이미지로 애니메이션 GIF를 만들거나 GIF 파일의 모든 프레임을 PNG 이미지로 분리 저장할 수 있는 무료 브라우저 도구입니다.",
            keywords: ["GIF 제작", "GIF 프레임 추출", "GIF 분해"],
        },
        "zh-hans": {
            title: "GIF动画制作与逐帧拆分工具",
            description:
                "在浏览器中将多张图片合成为GIF动图，支持调整帧间隔与循环次数，也可将GIF动画逐帧拆分为PNG图片下载保存的免费在线工具。",
            keywords: ["GIF制作", "GIF拆帧", "GIF分解"],
        },
        "zh-hant": {
            title: "GIF動畫製作與逐格拆分工具",
            description:
                "在瀏覽器中將多張圖片合成為GIF動圖，支援調整影格間隔與循環次數，也可將GIF動畫逐格拆分為PNG圖片下載保存的免費線上工具。",
            keywords: ["GIF製作", "GIF拆格", "GIF分解"],
        },
        ru: {
            title: "Создание и разбор GIF на кадры",
            description:
                "Создавайте анимированные GIF из нескольких изображений или извлекайте все кадры из GIF в формате PNG прямо в браузере.",
            keywords: ["создать gif", "разделить gif", "кадры gif"],
        },
    },
    "/signature-pad": {
        ja: {
            title: "電子署名・透過サイン画像メーカー",
            description:
                "マウスや指で書いた手書きサインを背景透過PNGとしてブラウザ完結で作成・保存できる無料ツールです。インク色や線の太さ変更、余白トリミングにも対応します。",
            keywords: ["電子署名", "透過サイン", "手書きサイン"],
        },
        en: {
            title: "Signature Pad (Transparent PNG)",
            description:
                "Draw your handwritten signature with mouse or touch and export it as a clean transparent PNG with auto-trimming in your browser.",
            keywords: ["signature pad", "transparent png signature", "handwritten sign"],
        },
        ko: {
            title: "전자 서명·투명 사인 이미지 제작",
            description:
                "마우스나 터치로 직접 그린 손글씨 사인을 투명 배경 PNG 이미지로 즉시 저장할 수 있는 무료 브라우저 도구입니다.",
            keywords: ["전자서명", "투명 사인", "서명 만들기"],
        },
        "zh-hans": {
            title: "手写电子签名与透明PNG生成",
            description:
                "在浏览器中使用鼠标或触屏手写签名，支持更换墨水颜色、线条粗细与自动裁边，并免费导出透明背景PNG签名图片。",
            keywords: ["电子签名", "手写签名", "透明PNG"],
        },
        "zh-hant": {
            title: "手寫電子簽名與透明PNG產生器",
            description:
                "在瀏覽器中使用滑鼠或觸控螢幕手寫簽名，支援更換墨水顏色、線條粗細與自動裁邊，並免費匯出透明背景PNG簽名圖片。",
            keywords: ["電子簽名", "手寫簽名", "透明PNG"],
        },
        ru: {
            title: "Генератор рукописной подписи (PNG)",
            description:
                "Нарисуйте подпись мышью или пальцем и сохраните её в PNG с прозрачным фоном и автообрезкой прямо в браузере.",
            keywords: ["электронная подпись", "подпись png", "прозрачный фон"],
        },
    },
    "/audio-device-test": {
        ja: {
            title: "マイク・スピーカー音質テスト",
            description:
                "イヤホン・ヘッドホン・スピーカーの左右(L/R)定位や低音〜高音チェック、マイクの入力レベル確認・テスト録音をブラウザ完結で行える無料ツールです。",
            keywords: ["スピーカーテスト", "イヤホン左右", "マイクテスト"],
        },
        en: {
            title: "Speaker, Headphone & Mic Tester",
            description:
                "Test left/right stereo channels, bass-to-treble tones, and microphone input levels with instant test recording right in your browser.",
            keywords: ["speaker test", "left right audio test", "mic test"],
        },
        ko: {
            title: "마이크·스피커·이어폰 음질 테스트",
            description:
                "이어폰·스피커의 좌우(L/R) 채널과 저음~고음 테스트, 마이크 입력 레벨 확인 및 테스트 녹음을 브라우저에서 바로 실행할 수 있습니다.",
            keywords: ["스피커 테스트", "이어폰 좌우", "마이크 테스트"],
        },
        "zh-hans": {
            title: "麦克风与扬声器/耳机音质测试",
            description:
                "在浏览器中一键测试耳机/音响的左右声道(L/R)、低频至高频响应，以及实时麦克风音量检测与录音回放。",
            keywords: ["扬声器测试", "耳机左右声道", "麦克风测试"],
        },
        "zh-hant": {
            title: "麥克風與喇叭/耳機音質測試",
            description:
                "在瀏覽器中一鍵測試耳機/喇叭的左右聲道(L/R)、低頻至高頻響應，以及即時麥克風音量檢測與錄音回放。",
            keywords: ["喇叭測試", "耳機左右聲道", "麥克風測試"],
        },
        ru: {
            title: "Проверка микрофона и динамиков",
            description:
                "Проверьте левый и правый каналы наушников/колонок, частоты от басов до высоких и уровень микрофона с записью прямо в браузере.",
            keywords: ["тест динамиков", "тест наушников", "тест микрофона"],
        },
    },
    "/regex-tester": {
        ja: {
            title: "正規表現テスター＆チートシート",
            description:
                "郵便番号・電話番号・メールアドレス・URLなど日本語向けプリセット付きで、正規表現の一致箇所をリアルタイムにハイライト確認できる無料開発者ツールです。",
            keywords: ["正規表現テスター", "RegExp", "チートシート"],
        },
        en: {
            title: "Regex Tester & Cheat Sheet",
            description:
                "Test regular expressions in real time with match highlighting, flags, syntax cheat sheet, and practical presets in your browser.",
            keywords: ["regex tester", "regular expression", "regex cheat sheet"],
        },
        ko: {
            title: "정규표현식 테스터 & 치트시트",
            description:
                "우편번호·전화번호·이메일·URL 등 실용 프리셋과 문법 치트시트를 통해 정규표현식 일치 결과를 실시간 하이라이트로 확인하세요.",
            keywords: ["정규표현식 테스터", "정규식 검사", "치트시트"],
        },
        "zh-hans": {
            title: "正则表达式测试与速查表",
            description:
                "内置邮箱、网址、日期、邮编与电话号码等常用正则预设与语法速查表，在浏览器中实时高亮匹配结果与分组详情。",
            keywords: ["正则表达式测试", "RegExp", "正则速查表"],
        },
        "zh-hant": {
            title: "正規表示式測試與速查表",
            description:
                "內建信箱、網址、日期、郵遞區號與電話號碼等常用正則預設與語法速查表，在瀏覽器中即時高亮匹配結果與分組詳情。",
            keywords: ["正規表示式測試", "RegExp", "正則速查表"],
        },
        ru: {
            title: "Тестер регулярных выражений (Regex)",
            description:
                "Тестируйте регулярные выражения в реальном времени с подсветкой совпадений, пресетами и шпаргалкой по синтаксису.",
            keywords: ["тестер regex", "регулярные выражения", "шпаргалка regex"],
        },
    },
    "/font-preview": {
        ja: {
            title: "フォント見比べ・文字サイズ確認",
            description:
                "游ゴシック・ヒラギノ・メイリオ・明朝・等幅など主要フォントに任意の文章を入力し、太さ・文字サイズ・行間を並べて見比べられる無料ツールです。",
            keywords: ["フォント比較", "文字サイズ", "書体見比べ"],
        },
        en: {
            title: "Font Comparison & Size Preview",
            description:
                "Compare sans-serif, serif, rounded, and monospace fonts side by side with custom text, font size, weight, and letter spacing.",
            keywords: ["font preview", "font comparison", "typography checker"],
        },
        ko: {
            title: "폰트 비교·글자 크기 미리보기",
            description:
                "원하는 문장을 입력해 고딕·명조·둥근 고딕·고정폭 등 주요 폰트의 굵기와 크기, 자간을 한눈에 비교할 수 있는 무료 도구입니다.",
            keywords: ["폰트 비교", "글꼴 미리보기", "타이포그래피"],
        },
        "zh-hans": {
            title: "字体对比与字号排版预览",
            description:
                "输入任意文本，在浏览器中实时对比黑体、宋体、圆体与等宽字体在不同字号、字重与字间距下的实际排版显示效果。",
            keywords: ["字体对比", "字号预览", "排版工具"],
        },
        "zh-hant": {
            title: "字體對比與字級排版預覽",
            description:
                "輸入任意文字，在瀏覽器中即時對比黑體、明體、圓體與等寬字體在不同字級、字重與字距下的實際排版顯示效果。",
            keywords: ["字體對比", "字級預覽", "排版工具"],
        },
        ru: {
            title: "Сравнение шрифтов и размеров текста",
            description:
                "Введите любой текст и сравните системные шрифты (без засечек, с засечками, моноширинные) по размеру, насыщенности и трекингу.",
            keywords: ["сравнение шрифтов", "превью шрифта", "типографика"],
        },
    },
    "/contrast-checker": {
        ja: {
            title: "コントラスト比・配色アクセシビリティ検証",
            description:
                "文字色と背景色のWCAG 2.1コントラスト比（AA/AAA基準）を即座に判定し、基準を満たす色へ1タップで自動補正できる無料Web制作・デザインツールです。",
            keywords: ["コントラスト比", "WCAG", "アクセシビリティ"],
        },
        en: {
            title: "WCAG Contrast Ratio Checker",
            description:
                "Check WCAG 2.1 AA and AAA color contrast ratios between foreground and background colors and auto-adjust colors in one click.",
            keywords: ["contrast checker", "wcag", "accessibility colors"],
        },
        ko: {
            title: "명암비·색상 접근성 검사기",
            description:
                "글자색과 배경색의 WCAG 2.1 명암비(AA/AAA)를 즉시 판정하고 기준을 충족하는 색상으로 원클릭 자동 보정할 수 있습니다.",
            keywords: ["명암비 검사", "WCAG", "웹 접근성"],
        },
        "zh-hans": {
            title: "WCAG 色彩对比度与无障碍检测",
            description:
                "即时检测文字色与背景色的 WCAG 2.1 对比度（AA/AAA标准），并支持一键自动微调为符合无障碍规范的清晰配色方案。",
            keywords: ["对比度检测", "WCAG", "无障碍配色"],
        },
        "zh-hant": {
            title: "WCAG 色彩對比度與無障礙檢測",
            description:
                "即時檢測文字色與背景色的 WCAG 2.1 對比度（AA/AAA標準），並支援一鍵自動微調為符合無障礙規範的清晰配色方案。",
            keywords: ["對比度檢測", "WCAG", "無障礙配色"],
        },
        ru: {
            title: "Проверка контрастности WCAG",
            description:
                "Проверьте коэффициент контрастности цветов текста и фона по стандарту WCAG 2.1 AA/AAA и автоматически подберите доступный оттенок.",
            keywords: ["контрастность", "wcag", "доступность"],
        },
    },
    "/writing-checker": {
        ja: {
            title: "文章チェック・表記ゆれ検証ツール",
            description:
                "です/ます調とだ/である調の混在、全角・半角数字の表記ゆれ、ら抜き言葉、文字数・読了時間をブラウザ内で自動チェックできる無料日本語校正ツールです。",
            keywords: ["文章校正", "表記ゆれ", "文字数チェック"],
        },
        en: {
            title: "Japanese Writing & Style Checker",
            description:
                "Check mixed polite/plain Japanese styles, full/half-width number inconsistencies, character count, and estimated reading time locally.",
            keywords: ["japanese writing checker", "style check", "character count"],
        },
        ko: {
            title: "일본어 문체·표기 흔들림 검사기",
            description:
                "일본어 문장의 경체/평체 혼용, 전각·반각 숫자 표기 흔들림, 글자 수와 읽기 예상 시간을 브라우저에서 안전하게 검사합니다.",
            keywords: ["일본어 교정", "문체 검사", "글자 수"],
        },
        "zh-hans": {
            title: "日语文章校对与文体混用检测",
            description:
                "在浏览器本地自动检查日语文本中的敬体与简体混用、全角半角数字不统一、字符数及预计阅读时间，保护草稿隐私不上传。",
            keywords: ["日语校对", "文体检测", "字数统计"],
        },
        "zh-hant": {
            title: "日語文章校對與文體混用檢測",
            description:
                "在瀏覽器本地自動檢查日語文本中的敬體與簡體混用、全形半形數字不統一、字元數及預計閱讀時間，保護草稿隱私不上傳。",
            keywords: ["日語校對", "文體檢測", "字數統計"],
        },
        ru: {
            title: "Проверка стиля японского текста",
            description:
                "Проверяйте смешение вежливого и простого стилей японского языка, разнобой цифр, число символов и время чтения прямо в браузере.",
            keywords: ["проверка текста", "японский язык", "счетчик символов"],
        },
    },
    "/screen-test": {
        ja: {
            title: "画面ドット抜け・焼き付き確認",
            description:
                "モニターやスマホ画面のドット抜け・輝点・黒点・有機ELの焼き付き・色ムラを全画面の単色（赤/緑/青/白/黒/グレー）や階調グラデで確認できる無料ツールです。",
            keywords: ["ドット抜け", "液晶テスト", "焼き付き確認"],
        },
        en: {
            title: "Dead Pixel & Screen Burn-in Test",
            description:
                "Inspect monitors and smartphone displays for dead pixels, stuck subpixels, OLED burn-in, and color uniformity with fullscreen patterns.",
            keywords: ["dead pixel test", "screen test", "oled burn-in check"],
        },
        ko: {
            title: "모니터 불량화소·번인 테스트",
            description:
                "모니터와 스마트폰 화면의 불량화소(휘점·암점), OLED 번인, 색상 균일도를 전체 화면 단색 및 그라데이션 패턴으로 확인하세요.",
            keywords: ["불량화소 테스트", "번인 확인", "모니터 체크"],
        },
        "zh-hans": {
            title: "屏幕坏点与烧屏纯色检测工具",
            description:
                "通过全屏纯色（红/绿/蓝/白/黑/灰）与渐变网格画面，一键检测显示器或手机屏幕的坏点、亮点、漏光、偏色与OLED烧屏问题。",
            keywords: ["屏幕坏点检测", "烧屏测试", "显示器测试"],
        },
        "zh-hant": {
            title: "螢幕壞點與烙印純色檢測工具",
            description:
                "透過全螢幕純色（紅/綠/藍/白/黑/灰）與漸層網格畫面，一鍵檢測顯示器或手機螢幕的壞點、亮點、漏光、偏色與OLED烙印問題。",
            keywords: ["螢幕壞點檢測", "烙印測試", "顯示器測試"],
        },
        ru: {
            title: "Тест экрана на битые пиксели",
            description:
                "Проверьте монитор или экран смартфона на битые пиксели, выгорание OLED и равномерность цвета с помощью полноэкранных заливок.",
            keywords: ["битые пиксели", "тест монитора", "проверка экрана"],
        },
    },
    "/keyboard-mouse-test": {
        ja: {
            title: "キーボード・マウス故障チェッカー",
            description:
                "キーボードの反応しないキーやチャタリング（二重入力）、同時押し数（NKRO）、マウスの各ボタン故障・ダブルクリック現象・ホイール逆流・ポーリングレートをブラウザ内で簡単に診断できる無料ツールです。",
            keywords: ["キーボードテスト", "チャタリングチェック", "マウス故障診断"],
        },
        en: {
            title: "Keyboard & Mouse Tester",
            description:
                "Test keyboard keys, chatter (double typing), NKRO rollover, mouse buttons, double-click faults, scroll wheel jitter, and polling rate locally.",
            keywords: ["keyboard test", "mouse chatter test", "double click test"],
        },
        ko: {
            title: "키보드·마우스 고장 테스터",
            description:
                "키보드 입력 불량, 채터링(이중 입력), 동시 입력(NKRO), 마우스 버튼·더블클릭 오류, 휠 역류 및 폴링레이트를 브라우저에서 바로 진단하는 무료 도구입니다.",
            keywords: ["키보드 테스트", "마우스 채터링", "더블클릭 테스트"],
        },
        "zh-hans": {
            title: "键盘与鼠标故障检测工具",
            description:
                "在浏览器中快速检测键盘失灵按键、按键连击（双击抖动）、全键无冲、鼠标各按键、双击故障、滚轮回滚及回报率（Hz）。",
            keywords: ["键盘测试", "鼠标双击测试", "滚轮检测"],
        },
        "zh-hant": {
            title: "鍵盤與滑鼠故障檢測工具",
            description:
                "在瀏覽器中快速檢測鍵盤失靈按鍵、按鍵連擊（雙擊抖動）、全鍵無衝、滑鼠各按鍵、雙擊故障、滾輪回滾及回報率（Hz）。",
            keywords: ["鍵盤測試", "滑鼠雙擊測試", "滾輪檢測"],
        },
        ru: {
            title: "Тест клавиатуры и мыши",
            description:
                "Проверьте работу клавиш клавиатуры, дребезг (дабл-клик), NKRO, кнопки мыши (включая боковые), прокрутку колеса и частоту опроса в браузере.",
            keywords: ["тест клавиатуры", "тест мыши", "дабл-клик тест"],
        },
    },
    "/fps-test": {
        ja: {
            title: "フレームレート・Hz確認テスト",
            description:
                "モニターのリフレッシュレート（60Hz / 120Hz / 144Hz / 240Hz等）を自動計測し、移動オブジェクトでフルレート・1/2・1/4の滑らかさやフレームドロップをリアルタイム比較できる無料ツールです。",
            keywords: ["フレームレート確認", "リフレッシュレート計測", "Hz確認"],
        },
        en: {
            title: "Refresh Rate & FPS Test",
            description:
                "Measure your display refresh rate (60Hz, 120Hz, 144Hz, 240Hz+) and compare motion smoothness across multi-rate lanes with frame-time graph.",
            keywords: ["refresh rate test", "fps test", "hz checker"],
        },
        ko: {
            title: "프레임레이트·Hz 주사율 테스트",
            description:
                "모니터 주사율(60Hz / 120Hz / 144Hz / 240Hz 등)을 자동 측정하고 이동 오브젝트로 풀·1/2·1/4 프레임 부드러움과 프레임 드롭을 비교하세요.",
            keywords: ["주사율 테스트", "프레임 테스트", "Hz 확인"],
        },
        "zh-hans": {
            title: "屏幕刷新率与帧率(FPS/Hz)测试",
            description:
                "自动检测显示器刷新率（60Hz/120Hz/144Hz/240Hz等），通过多轨道移动目标实时对比不同帧率流畅度与丢帧波形。",
            keywords: ["刷新率测试", "帧率测试", "Hz检测"],
        },
        "zh-hant": {
            title: "螢幕更新率與影格率(FPS/Hz)測試",
            description:
                "自動檢測顯示器更新率（60Hz/120Hz/144Hz/240Hz等），透過多軌道移動目標即時對比不同影格率流暢度與掉幀波形。",
            keywords: ["更新率測試", "影格率測試", "Hz檢測"],
        },
        ru: {
            title: "Тест частоты кадров (FPS / Hz)",
            description:
                "Измерьте частоту обновления экрана (60/120/144/240 Гц) и сравните плавность движения на нескольких дорожках с графиком времени кадра.",
            keywords: ["тест герцовки", "тест fps", "частота экрана"],
        },
    },
    "/gamepad-test": {
        ja: {
            title: "コントローラー・ゲームパッド故障診断",
            description:
                "PC・スマホに接続したゲームパッドやコントローラーのスティックドリフト（勝手な入力）、全ボタン反応、トリガー押し込み値、振動テストをブラウザ完結で診断できる無料ツールです。",
            keywords: ["コントローラーテスト", "ゲームパッド診断", "スティックドリフト"],
        },
        en: {
            title: "Gamepad & Controller Tester",
            description:
                "Test USB and Bluetooth gamepads for stick drift, button response, analog triggers, deadzone sensitivity, and vibration right in your browser.",
            keywords: ["gamepad tester", "controller test", "stick drift check"],
        },
        ko: {
            title: "게임패드·컨트롤러 고장 테스터",
            description:
                "USB/블루투스 게임패드의 스틱 쏠림(드리프트), 버튼 입력, 아날로그 트리거 압력, 진동 테스트를 브라우저에서 바로 진단하세요.",
            keywords: ["게임패드 테스트", "컨트롤러 진단", "스틱 쏠림"],
        },
        "zh-hans": {
            title: "手柄与游戏控制器故障检测",
            description:
                "无需安装软件，在浏览器中免费检测USB/蓝牙手柄的摇杆漂移、死区灵敏度、全按键响应、扳机键模拟量及马达震动功能。",
            keywords: ["手柄测试", "摇杆漂移检测", "控制器测试"],
        },
        "zh-hant": {
            title: "手把與遊戲控制器故障檢測",
            description:
                "無需安裝軟體，在瀏覽器中免費檢測USB/藍牙手把的搖桿飄移、死區靈敏度、全按鍵響應、板機鍵模擬量及馬達震動功能。",
            keywords: ["手把測試", "搖桿飄移檢測", "控制器測試"],
        },
        ru: {
            title: "Тест геймпада и контроллера",
            description:
                "Проверьте USB/Bluetooth-геймпад на дрифт стиков, отклик кнопок, аналоговые триггеры, мёртвую зону и вибрацию прямо в браузере.",
            keywords: ["тест геймпада", "дрифт стиков", "проверка контроллера"],
        },
    },
    "/salary-calculator": {
        ja: {
            title: "年収・月収 手取り計算シミュレーター",
            description:
                "額面年収から手取り年収・月収の目安、健康保険・介護保険・厚生年金・雇用保険・所得税・住民税の内訳をリアルタイムに概算シミュレーションできる無料ツールです。",
            keywords: ["手取り計算", "年収シミュレーター", "社会保険料計算"],
        },
        en: {
            title: "Japan Salary Take-Home Calculator",
            description:
                "Estimate annual and monthly take-home pay in Japan with breakdowns for health insurance, pension, employment insurance, income tax, and resident tax.",
            keywords: ["salary calculator japan", "take home pay", "tax estimator"],
        },
        ko: {
            title: "연봉·월급 실수령액 계산기 (일본)",
            description:
                "액면 연봉을 입력하면 건강보험, 후생연금, 고용보험, 소득세, 주민세 공제 후 예상 연·월 실수령액을 브라우저에서 간편하게 계산합니다.",
            keywords: ["일본 연봉 계산기", "실수령액 계산", "세금 시뮬레이터"],
        },
        "zh-hans": {
            title: "日本年薪·月薪税后收入估算器",
            description:
                "无需上传任何个人信息，在浏览器中免费估算日本税前年薪对应的健康保险、厚生年金、雇用保险、所得税、住民税及到手净收入。",
            keywords: ["日本工资计算器", "税后收入估算", "社保计算"],
        },
        "zh-hant": {
            title: "日本年薪·月薪稅後收入估算器",
            description:
                "無需上傳任何個人資訊，在瀏覽器中免費估算日本稅前年薪對應的健康保險、厚生年金、雇用保險、所得稅、住民稅及實拿淨收入。",
            keywords: ["日本薪資計算機", "稅後收入估算", "社保計算"],
        },
        ru: {
            title: "Калькулятор зарплаты в Японии",
            description:
                "Рассчитайте примерную чистую зарплату в Японии с разбивкой по медстраховке, пенсии, страховке занятости, подоходному и местному налогам.",
            keywords: ["калькулятор зарплаты япония", "чистый доход", "налоги"],
        },
    },
    "/tax-calculator": {
        ja: {
            title: "消費税（税込・税抜・軽減税率）計算機",
            description:
                "標準税率10%と軽減税率8%に対応し、税込・税抜の相互計算、端数処理（切捨/四捨五入/切上）、複数行の混在リスト一括計算をブラウザ内で即座に行える無料ツールです。",
            keywords: ["消費税計算", "税込計算", "税抜計算"],
        },
        en: {
            title: "Japan Tax Calculator (8%/10%)",
            description:
                "Calculate tax-inclusive and tax-exclusive amounts for Japan's 10% standard and 8% reduced rates with rounding options and multi-item batch totals.",
            keywords: ["consumption tax calculator", "japan tax 8% 10%", "invoice tax"],
        },
        ko: {
            title: "소비세(세금 포함·제외·8%/10%) 계산기",
            description:
                "표준세율 10%와 경감세율 8%를 지원하며 세금 포함/제외 계산, 반올림·버림·올림 설정, 여러 품목 혼합 일괄 계산을 브라우저에서 바로 수행합니다.",
            keywords: ["소비세 계산기", "일본 세금 계산", "부가세 계산"],
        },
        "zh-hans": {
            title: "日本消费税（含税·不含税·8%/10%）计算器",
            description:
                "支持日本标准税率10%与轻减税率8%，免费在浏览器中进行含税与不含税互算、舍入方式切换及多行混合税率清单批量汇总。",
            keywords: ["日本消费税计算器", "含税不含税", "轻减税率8%"],
        },
        "zh-hant": {
            title: "日本消費稅（含稅·未稅·8%/10%）計算機",
            description:
                "支援日本標準稅率10%與輕減稅率8%，免費在瀏覽器中進行含稅與未稅互算、捨入方式切換及多行混合稅率清單批次彙總。",
            keywords: ["日本消費稅計算機", "含稅未稅", "輕減稅率8%"],
        },
        ru: {
            title: "Калькулятор налога Японии (8%/10%)",
            description:
                "Рассчитывайте суммы с налогом и без налога по ставкам 10% и 8% с выбором округления и пакетным подсчётом смешанных списков товаров.",
            keywords: ["калькулятор налога япония", "ставка 8% 10%", "налог"],
        },
    },
    "/reaction-test": {
        ja: {
            title: "反応速度・クリック連打(CPS)テスト",
            description:
                "緑色に変わった瞬間の反応速度（ms計測・平均/自己ベスト）と、1秒〜30秒間のクリック連打速度（CPS）をブラウザで簡単に計測・シェアできる無料ツールです。",
            keywords: ["反応速度テスト", "CPSテスト", "クリック連打"],
        },
        en: {
            title: "Reaction Time & CPS Click Test",
            description:
                "Measure your reaction speed in milliseconds with average and best tracking, and test clicks per second (CPS) across 1s, 5s, 10s, and 30s modes.",
            keywords: ["reaction time test", "cps test", "click speed test"],
        },
        ko: {
            title: "반응속도·클릭 연타(CPS) 테스트",
            description:
                "초록색으로 바뀌는 순간의 반응속도(ms 측정·평균/최고기록)와 1초~30초 클릭 연타 속도(CPS)를 브라우저에서 바로 측정하고 공유하세요.",
            keywords: ["반응속도 테스트", "CPS 테스트", "클릭 속도"],
        },
        "zh-hans": {
            title: "反应速度与点击连点(CPS)测试工具",
            description:
                "在浏览器中免费测量看到绿色信号后的反应时间（毫秒、平均值与最佳记录），并支持1秒至30秒的每秒点击次数(CPS)连点测速。",
            keywords: ["反应速度测试", "CPS测试", "点击速度"],
        },
        "zh-hant": {
            title: "反應速度與點擊連點(CPS)測試工具",
            description:
                "在瀏覽器中免費測量看到綠色訊號後的反應時間（毫秒、平均值與最佳紀錄），並支援1秒至30秒的每秒點擊次數(CPS)連點測速。",
            keywords: ["反應速度測試", "CPS測試", "點擊速度"],
        },
        ru: {
            title: "Тест реакции и скорости кликов (CPS)",
            description:
                "Измерьте скорость реакции в миллисекундах со средним и лучшим результатом, а также проверьте число кликов в секунду (CPS) за 1–30 секунд.",
            keywords: ["тест реакции", "тест cps", "скорость кликов"],
        },
    },
    "/wage-converter": {
        ja: {
            title: "時給・日給・月給・年収 換算ツール",
            description:
                "時給・日給・月給・年収のいずれかを入力するだけで、1日の労働時間・週勤務日数・賞与月数に応じてすべて相互換算できる無料ツールです。",
            keywords: ["時給年収換算", "月給時給計算", "日給換算"],
        },
        en: {
            title: "Hourly & Annual Wage Converter",
            description:
                "Convert between hourly, daily, monthly, and annual pay based on your daily hours, workdays per week, and bonus months right in your browser.",
            keywords: ["wage converter", "hourly to annual", "salary converter"],
        },
        ko: {
            title: "시급·일급·월급·연봉 상호 환산기",
            description:
                "시급, 일급, 월급, 연봉 중 하나만 입력하면 1일 근무시간, 주 근무일수, 상여금 개월 수에 맞춰 모든 급여 단위를 즉시 상호 환산합니다.",
            keywords: ["시급 연봉 환산", "월급 시급 계산", "급여 환산기"],
        },
        "zh-hans": {
            title: "时薪·日薪·月薪·年薪相互换算工具",
            description:
                "只需输入时薪、日薪、月薪或年薪中的任意一项，即可根据每日工时、每周出勤天数和奖金月数免费实时换算所有薪资单位。",
            keywords: ["时薪年薪换算", "月薪换算", "工资计算"],
        },
        "zh-hant": {
            title: "時薪·日薪·月薪·年薪相互換算工具",
            description:
                "只需輸入時薪、日薪、月薪或年薪中的任意一項，即可根據每日工時、每週出勤天數和獎金月數免費即時換算所有薪資單位。",
            keywords: ["時薪年薪換算", "月薪換算", "薪資計算"],
        },
        ru: {
            title: "Конвертер зарплаты (час/месяц/год)",
            description:
                "Пересчитывайте почасовую, дневную, месячную и годовую оплату с учётом рабочих часов в день, дней в неделю и годовых бонусов в браузере.",
            keywords: ["конвертер зарплаты", "почасовая оплата", "расчет дохода"],
        },
    },
    "/image-compressor": {
        ja: {
            title: "画像圧縮・容量指定(KB/MB)",
            description:
                "画像を指定したファイルサイズ（KB・MB以下）に自動で圧縮・軽量化できる無料ツールです。WebP・JPEG・PNG対応、複数画像の一括処理やサイズ縮小もブラウザ完結で安全に行えます。",
            keywords: ["画像圧縮", "容量指定", "KB指定", "画像軽量化"],
        },
        en: {
            title: "Image Compressor to Target KB/MB",
            description:
                "Compress PNG, JPEG, and WebP images to an exact KB or MB target size locally in your browser. Batch compress and download as ZIP with no uploads.",
            keywords: ["image compressor", "compress image to kb", "reduce image size online", "private image compressor"],
        },
        ko: {
            title: "용량 지정 이미지 압축 (KB/MB)",
            description:
                "이미지를 지정한 파일 크기(KB/MB 이하)로 자동 압축·경량화하는 무료 브라우저 도구입니다. WebP, JPEG, PNG 및 일괄 압축을 지원합니다.",
            keywords: ["이미지 압축", "용량 지정", "이미지 용량 줄이기"],
        },
        "zh-hans": {
            title: "指定大小图片压缩工具 (KB/MB)",
            description:
                "在浏览器本地将图片自动压缩至指定文件大小（KB/MB以下）。支持WebP、JPEG、PNG、批量处理及ZIP打包下载，隐私安全无上传。",
            keywords: ["图片压缩", "指定大小压缩", "图片轻量化"],
        },
        "zh-hant": {
            title: "指定大小圖片壓縮工具 (KB/MB)",
            description:
                "在瀏覽器本地將圖片自動壓縮至指定檔案大小（KB/MB以下）。支援WebP、JPEG、PNG、批次處理及ZIP打包下載，隱私安全免上傳。",
            keywords: ["圖片壓縮", "指定大小壓縮", "圖片輕量化"],
        },
        ru: {
            title: "Сжатие фото до заданного КБ/МБ",
            description:
                "Бесплатное сжатие изображений до заданного размера (КБ/МБ) прямо в браузере. Поддержка WebP, JPEG, PNG и пакетной обработки.",
            keywords: ["сжатие изображений", "уменьшить размер фото", "сжать до кб"],
        },
    },
    "/id-photo-maker": {
        ja: {
            title: "証明写真作成・履歴書＆L判",
            description:
                "スマホやPCの写真から履歴書(30×40mm)・マイナンバー/パスポート(35×45mm)・免許証サイズを自動作成し、コンビニL判プリント用の4枚/6枚レイアウト画像もブラウザ完結で出力できる無料ツールです。",
            keywords: ["証明写真", "履歴書写真", "L判プリント"],
        },
        en: {
            title: "ID Photo & Resume Photo Maker",
            description:
                "Create 30x40mm resume photos, 35x45mm passport/ID photos, and 4-up or 6-up L-size print sheets locally in your browser with zero server uploads.",
            keywords: ["id photo maker", "passport photo", "resume photo"],
        },
        ko: {
            title: "증명사진·이력서 사진 생성기",
            description:
                "스마트폰 사진으로 이력서(30×40mm), 여권(35×45mm), 운전면허 규격 증명사진과 L판 4매/6매 인쇄용 시트를 브라우저에서 안전하게 제작하세요.",
            keywords: ["증명사진 만들기", "이력서 사진", "여권 사진"],
        },
        "zh-hans": {
            title: "证件照与简历照片生成器",
            description:
                "使用本地浏览器快速裁剪简历(30×40mm)、护照(35×45mm)、驾照尺寸证件照，并一键生成L尺寸4连/6连冲印排版图，隐私安全零上传。",
            keywords: ["证件照生成", "简历照片", "护照照片"],
        },
        "zh-hant": {
            title: "證件照與履歷照片生成器",
            description:
                "使用本地瀏覽器快速裁切履歷(30×40mm)、護照(35×45mm)、駕照尺寸證件照，並一鍵生成L尺寸4連/6連沖印排版圖，隱私安全免上傳。",
            keywords: ["證件照生成", "履歷照片", "護照照片"],
        },
        ru: {
            title: "Фото на документы и резюме",
            description:
                "Создавайте фото на резюме (30×40 мм), паспорт (35×45 мм) и листы для печати 4 или 6 кадров прямо в браузере без отправки на сервер.",
            keywords: ["фото на документы", "фото на паспорт", "резюме"],
        },
    },
    "/pdf-compressor": {
        ja: {
            title: "PDF圧縮・軽量化（無料）",
            description:
                "PDFファイルの容量をブラウザ内で安全に圧縮・軽量化できる無料ツールです。解像度(DPI)や画質プリセット、モノクロ化に対応し、サーバー送信なしでWeb提出・メール添付用にサイズを削減できます。",
            keywords: ["PDF圧縮", "PDF軽量化", "PDFサイズ削減"],
        },
        en: {
            title: "PDF Compressor & Size Reducer",
            description:
                "Compress and reduce PDF file sizes safely in your browser. Choose DPI presets, JPEG quality, or grayscale conversion with zero file uploads.",
            keywords: ["pdf compressor", "reduce pdf size", "compress pdf"],
        },
        ko: {
            title: "PDF 압축 및 용량 줄이기",
            description:
                "PDF 파일 용량을 서버 업로드 없이 브라우저에서 안전하게 압축·경량화하세요. DPI 프리셋, 화질 조절 및 흑백 변환을 지원합니다.",
            keywords: ["PDF 압축", "PDF 용량 줄이기", "PDF 경량화"],
        },
        "zh-hans": {
            title: "PDF在线压缩与瘦身工具",
            description:
                "无需上传服务器，在浏览器本地安全压缩PDF文件体积。支持DPI分辨率预设、JPEG画质调节与黑白模式，轻松满足邮件与表单大小限制。",
            keywords: ["PDF压缩", "PDF瘦身", "减小PDF体积"],
        },
        "zh-hant": {
            title: "PDF線上壓縮與瘦身工具",
            description:
                "無需上傳伺服器，在瀏覽器本地安全壓縮PDF檔案體積。支援DPI解析度預設、JPEG畫質調節與黑白模式，輕鬆滿足郵件與表單大小限制。",
            keywords: ["PDF壓縮", "PDF瘦身", "減小PDF體積"],
        },
        ru: {
            title: "Сжатие PDF-файлов онлайн",
            description:
                "Безопасно сжимайте PDF-файлы прямо в браузере без загрузки на сервер. Доступны пресеты DPI, настройка качества JPEG и монохромный режим.",
            keywords: ["сжатие pdf", "уменьшить pdf", "оптимизация pdf"],
        },
    },
    "/encoder-decoder": {
        ja: {
            title: "URLエンコード・Base64・SHA256",
            description:
                "URLエンコード・デコード、Base64（UTF-8/URL-Safe）、HTMLエスケープ、Hex、SHA-1/SHA-256/SHA-384/SHA-512ハッシュ値をブラウザ完結で一括変換・コピーできる無料開発者ツールです。",
            keywords: ["URLエンコード", "Base64変換", "SHA256"],
        },
        en: {
            title: "URL, Base64 & Hash Converter",
            description:
                "Batch convert URL encoding, UTF-8 Base64, HTML entities, Hex, and SHA-1/SHA-256/SHA-512 hashes instantaneously in your browser.",
            keywords: ["url encoder", "base64 converter", "sha256 generator"],
        },
        ko: {
            title: "URL·Base64·해시 일괄 변환기",
            description:
                "URL 인코딩/디코딩, UTF-8 Base64, HTML 이스케이프, Hex, SHA-1/256/512 해시를 브라우저에서 실시간으로 일괄 변환하고 복사하세요.",
            keywords: ["URL 인코딩", "Base64 변환", "SHA256 해시"],
        },
        "zh-hans": {
            title: "URL / Base64 / 哈希批量转换",
            description:
                "在浏览器中实时批量转换 URL 编解码、UTF-8 Base64、HTML 实体转义、十六进制及 SHA-1/256/512 哈希值，支持一键复制。",
            keywords: ["URL编码", "Base64转换", "SHA256哈希"],
        },
        "zh-hant": {
            title: "URL / Base64 / 雜湊批次轉換",
            description:
                "在瀏覽器中即時批次轉換 URL 編解碼、UTF-8 Base64、HTML 實體跳脫、十六進位及 SHA-1/256/512 雜湊值，支援一鍵複製。",
            keywords: ["URL編碼", "Base64轉換", "SHA256雜湊"],
        },
        ru: {
            title: "URL, Base64 и хеш-конвертер",
            description:
                "Мгновенное пакетное кодирование URL, Base64 (UTF-8), HTML-сущностей, Hex и вычисление хешей SHA-1/256/512 прямо в браузере.",
            keywords: ["url кодирование", "base64 конвертер", "sha256 хеш"],
        },
    },
    "/compound-calculator": {
        ja: {
            title: "複利・積立・ローン返済計算機",
            description:
                "初期元本・毎月積立額・想定年利・運用年数から複利運用の最終金額と年次推移を計算したり、借入額・金利・返済期間から毎月のローン返済額（元利均等）と総利息を即座にシミュレーションできる無料ツールです。",
            keywords: ["複利計算", "積立シミュレーション", "ローン返済計算"],
        },
        en: {
            title: "Compound Interest & Loan Calc",
            description:
                "Simulate monthly compound savings growth over time or calculate fixed-rate loan monthly payments and total interest locally in your browser.",
            keywords: ["compound interest calculator", "loan calculator", "savings growth"],
        },
        ko: {
            title: "복리·적립·대출 상환 계산기",
            description:
                "초기 원금·매월 적립액·연이율·기간으로 복리 수익을 시뮬레이션하거나 대출 원리금 균등 월 상환액과 총 이자를 즉시 계산하세요.",
            keywords: ["복리 계산기", "적금 계산기", "대출 상환 계산기"],
        },
        "zh-hans": {
            title: "复利定投及贷款还款计算器",
            description:
                "根据初始本金、每月定投额、年利率与年限模拟复利增长，或快速计算等额本息贷款的每月还款额与总利息，纯浏览器本地运行隐私安全。",
            keywords: ["复利计算器", "定投计算", "贷款计算器"],
        },
        "zh-hant": {
            title: "複利定投及貸款還款計算器",
            description:
                "根據初始本金、每月定投額、年利率與年限模擬複利增長，或快速計算等額本息貸款的每月還款額與總利息，純瀏覽器本地運行隱私安全。",
            keywords: ["複利計算機", "定投計算", "貸款計算機"],
        },
        ru: {
            title: "Калькулятор сложных процентов",
            description:
                "Рассчитайте рост накоплений со сложными процентами и ежемесячными пополнениями или ежемесячный платёж по аннуитетному кредиту онлайн.",
            keywords: ["сложные проценты", "калькулятор вкладов", "кредитный калькулятор"],
        },
    },
    "/screen-recorder": {
        ja: {
            title: "ブラウザ画面録画（透かしなし）",
            description:
                "ソフトのインストール不要でPC画面・ブラウザタブ・ウィンドウを録画し、透かしなしでMP4/WebM動画として保存できる無料ツールです。マイク音声の同時録音にも対応し、サーバー送信なしで完結します。",
            keywords: ["画面録画", "スクリーンレコーダー", "ブラウザ画面録画"],
        },
        en: {
            title: "Browser Screen Recorder",
            description:
                "Record your PC screen, window, or browser tab with optional system and mic audio directly in your browser. Zero watermarks and zero server uploads.",
            keywords: ["screen recorder", "online screen recorder", "browser recording"],
        },
        ko: {
            title: "브라우저 화면 녹화기",
            description:
                "프로그램 설치 없이 PC 화면, 창, 브라우저 탭을 워터마크 없이 MP4/WebM으로 무료 녹화하세요. 시스템 오디오 및 마이크 동시 녹음을 지원합니다.",
            keywords: ["화면 녹화", "온라인 화면 녹화", "스크린 레코더"],
        },
        "zh-hans": {
            title: "浏览器免费录屏工具",
            description:
                "无需安装任何软件，直接在浏览器中录制电脑屏幕、窗口或标签页并导出无水印 MP4/WebM 视频，支持同步录制系统声音与麦克风。",
            keywords: ["在线录屏", "浏览器录屏", "无水印录屏"],
        },
        "zh-hant": {
            title: "瀏覽器免費錄影工具",
            description:
                "無需安裝任何軟體，直接在瀏覽器中錄製電腦螢幕、視窗或分頁並匯出無浮水印 MP4/WebM 影片，支援同步錄製系統聲音與麥克風。",
            keywords: ["線上錄影", "瀏覽器錄影", "無浮水印錄影"],
        },
        ru: {
            title: "Запись экрана в браузере",
            description:
                "Бесплатная запись экрана, окна или вкладки браузера без водяных знаков и установки программ. Поддержка записи звука системы и микрофона.",
            keywords: ["запись экрана", "онлайн запись экрана", "без водяных знаков"],
        },
    },
    "/resume-builder": {
        ja: {
            title: "履歴書作成ツール（JIS規格・PDF）",
            description:
                "JIS規格準拠の履歴書をブラウザだけで作成し、そのまま印刷・PDF保存できる無料ツールです。入力内容はサーバーに送信されず、証明写真の貼り付けやJSONバックアップにも対応しています。",
            keywords: ["履歴書作成", "履歴書 PDF", "JIS規格 履歴書"],
        },
        en: {
            title: "Japanese Resume Builder (JIS / PDF)",
            description:
                "Create a JIS-standard Japanese resume directly in your browser and save it as PDF. Zero server uploads with photo attachment and JSON backup.",
            keywords: ["japanese resume builder", "rirekisho pdf", "jis resume"],
        },
        ko: {
            title: "일본어 이력서 작성기 (JIS / PDF)",
            description:
                "브라우저에서 JIS 규격 일본어 이력서를 작성하고 PDF로 저장하세요. 서버 전송 없이 증명사진 첨부 및 JSON 백업을 지원합니다.",
            keywords: ["일본어 이력서", "이력서 PDF", "무료 이력서 작성"],
        },
        "zh-hans": {
            title: "日本JIS规格简历制作工具",
            description:
                "直接在浏览器中填写日本JIS规格简历并导出保存为PDF。数据不上传服务器，支持证件照粘贴与JSON备份。",
            keywords: ["日本简历", "JIS简历", "在线简历PDF"],
        },
        "zh-hant": {
            title: "日本JIS規格履歷表製作工具",
            description:
                "直接在瀏覽器中填寫日本JIS規格履歷表並匯出儲存為PDF。資料不上傳伺服器，支援證件照貼上與JSON備份。",
            keywords: ["日本履歷表", "JIS履歷", "線上履歷PDF"],
        },
        ru: {
            title: "Конструктор резюме JIS (PDF)",
            description:
                "Создайте японское резюме стандарта JIS прямо в браузере и сохраните его в PDF без отправки данных на сервер.",
            keywords: ["японское резюме", "JIS резюме", "конструктор резюме PDF"],
        },
    },
    "/psd-converter": {
        ja: {
            title: "PSD画像変換・表情差分書き出し",
            description:
                "Photoshop形式（.psd）をブラウザだけでPNG・WebP・JPEGに変換できる無料ツールです。レイヤー表示切替や排他選択による表情差分の作成・ZIP一括書き出しに対応しています。",
            keywords: ["PSD 画像変換", "PSD 表情差分", "立ち絵 差分 書き出し"],
        },
        en: {
            title: "PSD to Image & Layer Diff Exporter",
            description:
                "Convert Photoshop (.psd) files to PNG, WebP, or JPEG directly in your browser. Toggle layers, create character expression variations, and batch export as ZIP.",
            keywords: ["psd to png", "psd viewer", "psd layer exporter"],
        },
        ko: {
            title: "PSD 이미지 변환 및 표정 차분 일괄 내보내기",
            description:
                "브라우저에서 PSD 파일을 PNG/WebP/JPEG로 변환하고 레이어 표시 전환 및 표정 차분을 ZIP으로 일괄 내보내기 할 수 있습니다.",
            keywords: ["PSD PNG 변환", "PSD 뷰어", "표정 차분 내보내기"],
        },
        "zh-hans": {
            title: "PSD转图片与表情差分批量导出",
            description:
                "直接在浏览器中将PSD文件转换为PNG/WebP/JPEG，支持图层开关与立绘表情差分ZIP批量导出，无需上传服务器。",
            keywords: ["PSD转PNG", "PSD在线查看", "表情差分批量导出"],
        },
        "zh-hant": {
            title: "PSD轉圖片與表情差分批次匯出",
            description:
                "直接在瀏覽器中將PSD檔案轉換為PNG/WebP/JPEG，支援圖層開關與立繪表情差分ZIP批次匯出，無需上傳伺服器。",
            keywords: ["PSD轉PNG", "PSD線上檢視", "表情差分批次匯出"],
        },
        ru: {
            title: "Конвертер PSD и экспорт слоёв",
            description:
                "Конвертируйте файлы Photoshop (.psd) в PNG, WebP и JPEG прямо в браузере с переключением слоёв и пакетным экспортом в ZIP.",
            keywords: ["конвертер PSD", "PSD в PNG", "экспорт слоев PSD"],
        },
    },
    "/exif-editor": {
        ja: {
            title: "Exifエディター",
            description:
                "写真のExif情報（焦点距離・35mm換算・F値・シャッター速度・ISO・カメラ/レンズ名）をテレコン×1.4 / ×2.0ワンタップや任意数値で書き換えてJPEG保存できる無料ツールです。",
            keywords: ["Exif編集", "Exifエディター", "テレコン", "焦点距離変更"],
        },
        en: {
            title: "EXIF Editor & Teleconverter Calc",
            description:
                "Edit photo EXIF metadata (focal length, F-number, shutter speed, ISO, camera/lens) with one-tap x1.4/x2.0 teleconverter scaling and save JPEG locally.",
            keywords: ["exif editor", "teleconverter exif", "edit focal length"],
        },
        ko: {
            title: "EXIF 편집기 (텔레컨버터 배율 변환)",
            description:
                "사진의 EXIF 정보(초점거리·F값·셔터속도·ISO·카메라/렌즈명)를 1.4배/2.0배 원탭 또는 임의 수치로 수정하여 JPEG로 저장할 수 있는 무료 도구입니다.",
            keywords: ["EXIF 편집", "EXIF 에디터", "텔레컨버터"],
        },
        "zh-hans": {
            title: "EXIF编辑器与增距镜倍率转换",
            description:
                "一键将照片的EXIF焦距和光圈乘以1.4x/2.0x增距镜倍率，或自由修改焦距、快门、ISO与镜头型号并无损保存JPEG。",
            keywords: ["EXIF编辑", "增距镜EXIF", "修改焦距"],
        },
        "zh-hant": {
            title: "EXIF編輯器與增距鏡倍率轉換",
            description:
                "一鍵將照片的EXIF焦距與光圈乘以1.4x/2.0x增距鏡倍率，或自由修改焦距、快門、ISO與鏡頭型號並無損儲存JPEG。",
            keywords: ["EXIF編輯", "增距鏡EXIF", "修改焦距"],
        },
        ru: {
            title: "Редактор EXIF и телеконвертер",
            description:
                "Редактируйте EXIF-данные фото (фокусное расстояние, диафрагма, выдержка, ISO, объектив) с множителем x1.4/x2.0 в браузере.",
            keywords: ["редактор exif", "телеконвертер exif", "изменить фокусное"],
        },
    },
    "/transparent-bg": {
        ja: {
            title: "透過画像・背景追加",
            description:
                "透過PNGやWebP画像に単色・グラデーション・お好みの背景画像をワンタップで付けて、PNG・JPEG・WebPとしてブラウザ完結で保存できる無料ツールです。",
            keywords: ["透過画像 背景", "PNG 背景追加", "背景色 追加"],
        },
        en: {
            title: "Add Background to Transparent PNG",
            description:
                "Add solid colors, custom gradients, or background photos (with blur) behind transparent PNG or WebP images locally in your browser and export cleanly.",
            keywords: ["add background png", "transparent png background", "png bg"],
        },
        ko: {
            title: "투명 이미지 배경 추가 도구",
            description:
                "투명 PNG/WebP 이미지 뒤에 단색, 그라데이션, 배경 사진(흐림 효과 지원)을 원클릭으로 추가하여 브라우저에서 바로 저장할 수 있습니다.",
            keywords: ["투명 PNG 배경", "배경색 추가", "이미지 배경 합성"],
        },
        "zh-hans": {
            title: "透明图片添加背景工具",
            description:
                "一键为透明PNG/WebP图片添加纯色、渐变或自定义背景照片（支持背景模糊），在浏览器本地无损导出PNG/JPEG/WebP。",
            keywords: ["透明图加背景", "PNG换背景色", "透明图片背景"],
        },
        "zh-hant": {
            title: "透明圖片新增背景工具",
            description:
                "一鍵為透明PNG/WebP圖片加上純色、漸層或自訂背景照片（支援背景模糊），在瀏覽器本地匯出PNG/JPEG/WebP。",
            keywords: ["透明圖加背景", "PNG換背景色", "透明圖片背景"],
        },
        ru: {
            title: "Добавить фон к PNG онлайн",
            description:
                "Добавляйте однотонный фон, градиент или фоновое фото (с размытием) за прозрачными PNG и WebP прямо в браузере.",
            keywords: ["фон для png", "добавить фон картинке", "прозрачный png фон"],
        },
    },
    "/image-converter": {
        ja: {
            title: "画像フォーマット一括変換 (WebP/PNG/JPEG)",
            description:
                "WebP・PNG・JPEG・GIF・SVG・BMP画像をブラウザ完結で相互に一括変換し、個別保存またはZIPでまとめてダウンロードできる無料ツールです。",
            keywords: ["WebP PNG 変換", "画像フォーマット変換", "PNG JPEG 変換", "画像一括変換"],
        },
        en: {
            title: "Batch Image Format Converter",
            description:
                "Convert WebP, PNG, JPEG, GIF, and SVG images in bulk directly in your browser. Download single files or batch-converted ZIP archives privately.",
            keywords: ["webp to png", "image format converter", "batch image converter", "png to jpg"],
        },
        ko: {
            title: "이미지 포맷 일괄 변환기 (WebP/PNG)",
            description:
                "WebP·PNG·JPEG·GIF·SVG 이미지를 서버 전송 없이 브라우저에서 일괄 변환하고 개별 또는 ZIP으로 저장할 수 있는 무료 도구입니다.",
            keywords: ["webp png 변환", "이미지 변환기", "사진 포맷 일괄 변환"],
        },
        "zh-hans": {
            title: "图片格式批量转换器 (WebP/PNG/JPG)",
            description:
                "纯本地浏览器批量将 WebP、PNG、JPEG、GIF、SVG 图片互相转换格式，支持单张导出或打包成 ZIP 压缩包下载。",
            keywords: ["WebP转PNG", "图片格式转换", "批量转换图片格式"],
        },
        "zh-hant": {
            title: "圖片格式批次轉換器 (WebP/PNG/JPG)",
            description:
                "純本地瀏覽器批次將 WebP、PNG、JPEG、GIF、SVG 圖片互相轉換格式，支援單張匯出或打包成 ZIP 壓縮檔下載。",
            keywords: ["WebP轉PNG", "圖片格式轉換", "批次轉換圖片格式"],
        },
        ru: {
            title: "Конвертер форматов фото (WebP/PNG)",
            description:
                "Пакетная конвертация WebP, PNG, JPEG, GIF и SVG прямо в браузере без загрузки на сервер. Скачивание по одному файлу или в ZIP-архиве.",
            keywords: ["конвертер webp в png", "конвертер форматов фото", "пакетная конвертация"],
        },
    },
    "/image-blur": {
        ja: {
            title: "写真モザイク・ぼかし加工",
            description:
                "画像の顔や個人情報・ナンバープレート部分をドラッグで囲んで、モザイク・ぼかし・黒塗りをブラウザ完結で安全にかけられる無料プライバシー保護ツールです。",
            keywords: ["画像 モザイク", "写真 ぼかし", "顔隠し ツール", "黒塗り マスキング"],
        },
        en: {
            title: "Photo Mosaic & Blur Redaction",
            description:
                "Hide faces, license plates, or sensitive text with mosaic pixelation, blur, or solid redaction directly in your browser without uploading files.",
            keywords: ["blur image online", "photo mosaic tool", "redact photo", "censor image"],
        },
        ko: {
            title: "사진 모자이크·블러 가리기",
            description:
                "얼굴, 번호판, 개인정보 부분을 드래그하여 모자이크·블러·검은색 가리기를 브라우저에서 안전하게 적용할 수 있는 무료 이미지 편집 도구입니다.",
            keywords: ["사진 모자이크", "이미지 블러", "개인정보 가리기"],
        },
        "zh-hans": {
            title: "图片马赛克与模糊打码工具",
            description:
                "框选图片中的人脸、车牌、二维码或隐私文字，纯本地在浏览器中添加马赛克、高斯模糊或黑条遮挡并导出保存，安全不上传。",
            keywords: ["图片打码", "照片马赛克", "图片模糊工具"],
        },
        "zh-hant": {
            title: "圖片馬賽克與模糊打碼工具",
            description:
                "框選圖片中的人臉、車牌、條碼或隱私文字，純本地在瀏覽器中新增馬賽克、高斯模糊或黑條遮擋並匯出儲存，安全不上傳。",
            keywords: ["圖片打碼", "照片馬賽克", "圖片模糊工具"],
        },
        ru: {
            title: "Мозаика и размытие на фото онлайн",
            description:
                "Скрывайте лица, номера авто и личные данные с помощью мозаики, размытия или чёрных полос прямо в браузере без отправки файлов.",
            keywords: ["мозаика на фото", "размытие части фото", "замазать фото онлайн"],
        },
    },
    "/loan-calculator": {
        ja: {
            title: "ローン返済・金利シミュレーター",
            description:
                "借入金額・金利・返済期間から毎月の返済額・総返済額・利息総額を元利均等・元金均等で即座に計算できる無料ローンシミュレーターです。",
            keywords: ["ローン計算機", "住宅ローン シミュレーション", "返済額 計算", "元利均等 元金均等"],
        },
        en: {
            title: "Loan & Mortgage Payment Calculator",
            description:
                "Calculate monthly loan payments, total repayment, total interest, and yearly balance schedules for equal payment and equal principal loans.",
            keywords: ["loan calculator", "mortgage calculator", "monthly payment calculator"],
        },
        ko: {
            title: "대출 상환·이자 계산 시뮬레이터",
            description:
                "대출 금액, 연 이자율, 상환 기간을 입력해 원리금균등·원금균등 방식의 월 상환액과 총 이자, 연도별 잔액을 즉시 계산합니다.",
            keywords: ["대출 이자 계산기", "원리금균등 계산", "상환 시뮬레이터"],
        },
        "zh-hans": {
            title: "贷款与房贷还款计算器",
            description:
                "输入贷款金额、年利率与还款期限，即时对比等额本息与等额本金下的每月月供、总还款额、总利息及逐年剩余本金明细。",
            keywords: ["房贷计算器", "贷款计算器", "等额本息等额本金"],
        },
        "zh-hant": {
            title: "貸款與房貸還款試算器",
            description:
                "輸入貸款金額、年利率與還款期限，即時比較本息平均攤還與本金平均攤還的每月月付金、總還款額、總利息及逐年剩餘本金明細。",
            keywords: ["房貸試算", "貸款計算機", "本息平均攤還"],
        },
        ru: {
            title: "Калькулятор кредита и платежей",
            description:
                "Рассчитайте ежемесячный платёж, общую переплату и график остатка долга для аннуитетных и дифференцированных кредитов онлайн.",
            keywords: ["кредитный калькулятор", "калькулятор ипотеки", "расчет платежа"],
        },
    },
    "/image-resize": {
        ja: {
            title: "画像リサイズ・一括サイズ変更",
            description:
                "PNG・JPEG・WebP画像の横幅・高さをpx指定やSNS向けプリセットで複数枚まとめてリサイズし、個別保存やZIPダウンロードできる無料ツールです。",
            keywords: ["画像 リサイズ", "画像 サイズ変更", "一括リサイズ", "px指定 リサイズ"],
        },
        en: {
            title: "Batch Image Resizer Online",
            description:
                "Resize PNG, JPEG, and WebP images by exact pixels or social media presets directly in your browser. Export single files or ZIP archives privately.",
            keywords: ["image resizer", "resize image online", "batch image resizer"],
        },
        ko: {
            title: "이미지 크기 일괄 변경 (리사이즈)",
            description:
                "PNG·JPEG·WebP 이미지의 가로·세로 픽셀 크기나 SNS 규격에 맞춰 여러 장을 한 번에 리사이즈하고 ZIP으로 저장할 수 있는 무료 도구입니다.",
            keywords: ["이미지 리사이즈", "사진 크기 줄이기", "일괄 크기 조절"],
        },
        "zh-hans": {
            title: "图片尺寸批量调整工具 (Resize)",
            description:
                "支持按像素宽高或社交媒体预设尺寸在浏览器本地批量缩放 PNG、JPEG、WebP 图片，并可单张保存或打包为 ZIP 下载。",
            keywords: ["图片尺寸调整", "批量修改图片大小", "图片缩放"],
        },
        "zh-hant": {
            title: "圖片尺寸批次調整工具 (Resize)",
            description:
                "支援依像素寬高或社群媒體預設尺寸在瀏覽器本地批次縮放 PNG、JPEG、WebP 圖片，並可單張儲存或打包為 ZIP 下載。",
            keywords: ["圖片尺寸調整", "批次修改圖片大小", "圖片縮放"],
        },
        ru: {
            title: "Изменение размера фото онлайн",
            description:
                "Меняйте размер PNG, JPEG и WebP по точным пикселям или пресетам для соцсетей прямо в браузере с пакетной выгрузкой в ZIP.",
            keywords: ["изменить размер фото", "ресайз картинок", "уменьшить размер в пикселях"],
        },
    },
    "/svg-converter": {
        ja: {
            title: "SVG → PNG / WebP 高解像度変換",
            description:
                "SVGベクター画像やSVGコードをブラウザ完結で1x〜8xの高解像度PNG・WebPへ綺麗に変換してダウンロードできる無料ツールです。",
            keywords: ["SVG PNG 変換", "SVG WebP 変換", "SVG 画像変換", "ベクター変換"],
        },
        en: {
            title: "SVG to High-Res PNG / WebP Converter",
            description:
                "Convert SVG files or raw SVG code into crisp 1x–8x transparent PNG or WebP images locally in your browser without uploading files.",
            keywords: ["svg to png", "svg to webp", "svg converter", "rasterize svg"],
        },
        ko: {
            title: "SVG → PNG / WebP 고해상도 변환기",
            description:
                "SVG 벡터 파일이나 SVG 코드를 브라우저에서 1x~8x 고해상도 투명 PNG 또는 WebP 이미지로 깔끔하게 변환하여 저장할 수 있습니다.",
            keywords: ["svg png 변환", "svg 변환기", "벡터 이미지 변환"],
        },
        "zh-hans": {
            title: "SVG 转高分辨率 PNG / WebP 工具",
            description:
                "在浏览器本地将 SVG 矢量文件或 SVG 代码无损放大 1x 至 8x，快速导出为高清透明 PNG 或 WebP 格式图片。",
            keywords: ["SVG转PNG", "SVG转WebP", "SVG高清导出"],
        },
        "zh-hant": {
            title: "SVG 轉高解析度 PNG / WebP 工具",
            description:
                "在瀏覽器本地將 SVG 向量檔案或 SVG 程式碼無損放大 1x 至 8x，快速匯出為高清透明 PNG 或 WebP 格式圖片。",
            keywords: ["SVG轉PNG", "SVG轉WebP", "SVG高清匯出"],
        },
        ru: {
            title: "Конвертер SVG в PNG и WebP (до 8x)",
            description:
                "Преобразуйте SVG-файлы и SVG-код в чёткие прозрачные PNG или WebP с масштабом от 1x до 8x прямо в браузере без отправки на сервер.",
            keywords: ["svg в png", "конвертер svg", "svg в webp"],
        },
    },
    "/invoice-maker": {
        ja: {
            title: "請求書・見積書・領収書 PDF作成",
            description:
                "インボイス制度（適格請求書・登録番号・10%/8%軽減税率別集計）に対応した請求書・見積書・領収書をブラウザだけで作成し、そのまま印刷・PDF保存できる無料ツールです。",
            keywords: ["請求書 作成 無料", "見積書 PDF", "領収書 作成", "インボイス対応 請求書"],
        },
        en: {
            title: "Invoice, Quote & Receipt PDF Maker",
            description:
                "Create professional invoices, estimates, and receipts with automatic tax calculation directly in your browser and save or print as PDF privately.",
            keywords: ["invoice maker", "free invoice generator", "receipt pdf maker"],
        },
        ko: {
            title: "청구서·견적서·영수증 PDF 제작",
            description:
                "세율별 자동 합계 계산을 지원하는 청구서·견적서·영수증을 브라우저에서 간편하게 작성하고 바로 인쇄 또는 PDF로 저장할 수 있는 무료 도구입니다.",
            keywords: ["청구서 양식", "견적서 만들기", "영수증 PDF 제작"],
        },
        "zh-hans": {
            title: "发票报价单与收据PDF生成器",
            description:
                "纯本地在浏览器中填写明细、自动计算税率与总金额，快速生成专业的发票、报价单与收据并一键打印或导出为 PDF 文档。",
            keywords: ["发票生成器", "报价单制作", "收据PDF导出"],
        },
        "zh-hant": {
            title: "發票報價單與收據PDF產生器",
            description:
                "純本地在瀏覽器中填寫明細、自動計算稅率與總金額，快速產生專業的發票、報價單與收據並一鍵列印或匯出為 PDF 文件。",
            keywords: ["發票產生器", "報價單製作", "收據PDF匯出"],
        },
        ru: {
            title: "Генератор счетов и квитанций PDF",
            description:
                "Создавайте счета, сметы и квитанции с автоматическим расчётом налога прямо в браузере и сохраняйте в PDF без отправки данных на сервер.",
            keywords: ["генератор счетов", "создать счет pdf", "квитанция онлайн"],
        },
    },
    "/cron-builder": {
        ja: {
            title: "Cron式 GUIジェネレーター",
            description:
                "毎分・毎時・毎日・曜日指定などのCron式（crontab / GitHub Actions等）をGUIで直感的に組み立て、日本語の意味と次回実行予定時刻を即座に確認・コピーできる無料ツールです。",
            keywords: ["cron 作成", "cron 式 ジェネレーター", "crontab 書き方", "cron 確認"],
        },
        en: {
            title: "Visual Cron Expression Builder",
            description:
                "Build and validate 5-field cron expressions with one-click presets, human-readable explanations, and the next 5 scheduled execution timestamps.",
            keywords: ["cron generator", "cron expression builder", "crontab helper"],
        },
        ko: {
            title: "Cron 표현식 GUI 생성기",
            description:
                "매분·매시·매일·요일 지정 Cron 표현식(crontab, GitHub Actions 등)을 GUI로 직관적으로 작성하고 다음 실행 예정 시각 5회를 즉시 확인합니다.",
            keywords: ["cron 생성기", "crontab 표현식", "크론 스케줄러"],
        },
        "zh-hans": {
            title: "Cron 表达式可视化生成器",
            description:
                "通过直观的图形界面与常用预设快速组合 5 段式 Cron 表达式（适用于 crontab 与 GitHub Actions），实时查看中文含义及未来 5 次执行时间。",
            keywords: ["cron表达式生成器", "crontab生成", "定时任务表达式"],
        },
        "zh-hant": {
            title: "Cron 表達式視覺化產生器",
            description:
                "透過直覺的圖形介面與常用預設快速組合 5 段式 Cron 表達式（適用於 crontab 與 GitHub Actions），即時查看中文含義及未來 5 次執行時間。",
            keywords: ["cron表達式產生器", "crontab產生", "排程表達式"],
        },
        ru: {
            title: "Визуальный конструктор Cron",
            description:
                "Создавайте и проверяйте 5-польные Cron-выражения для crontab и GitHub Actions с пресетами и расчётом следующих 5 дат запуска.",
            keywords: ["генератор cron", "конструктор crontab", "расписание cron"],
        },
    },
    "/markdown-editor": {
        ja: {
            title: "Markdown プレビュー＆HTML/PDF変換",
            description:
                "Markdown記法をリアルタイムでプレビューしながら、安全なHTMLコード変換・.mdファイル保存・印刷PDF書き出しができるブラウザ完結の無料エディターです。",
            keywords: ["Markdown プレビュー", "Markdown HTML 変換", "Markdown PDF", "マークダウンエディター"],
        },
        en: {
            title: "Markdown Preview & HTML Converter",
            description:
                "Write and preview Markdown in real time, copy clean escaped HTML, download .md files, or print to PDF locally in your browser without tracking.",
            keywords: ["markdown editor", "markdown preview", "markdown to html"],
        },
        ko: {
            title: "Markdown 실시간 미리보기·HTML 변환",
            description:
                "마크다운 문법을 실시간으로 미리보며 안전한 HTML 코드 복사, .md 파일 저장, 인쇄용 PDF 내보내기를 브라우저에서 바로 처리할 수 있습니다.",
            keywords: ["마크다운 에디터", "markdown 미리보기", "markdown html 변환"],
        },
        "zh-hans": {
            title: "Markdown 实时预览与 HTML 转换",
            description:
                "纯本地实时编写与预览 Markdown 文档，支持一键复制转义后的安全 HTML 代码、下载 .md 源文件及浏览器打印导出为 PDF 文件。",
            keywords: ["Markdown编辑器", "Markdown预览", "Markdown转HTML"],
        },
        "zh-hant": {
            title: "Markdown 即時預覽與 HTML 轉換",
            description:
                "純本地即時編寫與預覽 Markdown 文件，支援一鍵複製安全 HTML 程式碼、下載 .md 原始檔及瀏覽器列印匯出為 PDF 檔案。",
            keywords: ["Markdown編輯器", "Markdown預覽", "Markdown轉HTML"],
        },
        ru: {
            title: "Онлайн Markdown редактор и HTML",
            description:
                "Пишите и просматривайте Markdown в реальном времени, копируйте безопасный HTML, сохраняйте файлы .md и печатайте в PDF прямо в браузере.",
            keywords: ["markdown редактор", "markdown в html", "онлайн предпросмотр markdown"],
        },
    },
    "/color-converter": {
        ja: {
            title: "カラーコード変換 (HEX/RGB/HSL/CMYK)",
            description:
                "HEX・RGB・HSL・CMYKカラーコードをリアルタイムで相互変換し、CSSグラデーション生成とワンタップコピーができるWeb制作・デザイン向け無料ツールです。",
            keywords: ["カラーコード 変換", "HEX RGB 変換", "RGB CMYK 変換", "CSS グラデーション"],
        },
        en: {
            title: "Color Code & CSS Gradient Converter",
            description:
                "Convert HEX, RGB, HSL, and CMYK color codes in real time with one-click copy and an interactive CSS linear-gradient generator for web design.",
            keywords: ["color converter", "hex to rgb", "rgb to cmyk", "css gradient generator"],
        },
        ko: {
            title: "컬러 코드 변환 (HEX/RGB/HSL/CMYK)",
            description:
                "HEX·RGB·HSL·CMYK 색상 코드를 실시간으로 상호 변환하고 CSS 그라데이션 코드까지 원클릭으로 복사할 수 있는 웹 디자인용 무료 도구입니다.",
            keywords: ["색상 코드 변환", "hex rgb 변환", "css 그라데이션"],
        },
        "zh-hans": {
            title: "颜色代码转换器 (HEX/RGB/HSL/CMYK)",
            description:
                "实时在 HEX、RGB、HSL 与 CMYK 颜色格式之间互相转换，支持色值一键复制与可视化 CSS 线性渐变代码生成。",
            keywords: ["颜色代码转换", "HEX转RGB", "CSS渐变生成器"],
        },
        "zh-hant": {
            title: "顏色代碼轉換器 (HEX/RGB/HSL/CMYK)",
            description:
                "即時在 HEX、RGB、HSL 與 CMYK 顏色格式之間互相轉換，支援色碼一鍵複製與視覺化 CSS 線性漸層程式碼產生。",
            keywords: ["顏色代碼轉換", "HEX轉RGB", "CSS漸層產生器"],
        },
        ru: {
            title: "Конвертер цветов HEX/RGB/HSL/CMYK",
            description:
                "Мгновенный перевод цветов между форматами HEX, RGB, HSL и CMYK с копированием в один клик и генератором CSS-градиентов онлайн.",
            keywords: ["конвертер цветов", "hex в rgb", "генератор css градиента"],
        },
    },
    "/sql-formatter": {
        ja: {
            title: "SQL整形・フォーマットツール",
            description:
                "SELECT・JOIN・WHERE・GROUP BYを含むSQLクエリを見やすく自動改行・インデント整形、キーワード大文字/小文字変換、1行圧縮（Minify）できるブラウザ完結の無料ツールです。",
            keywords: ["SQL 整形", "SQL フォーマット", "SQL beautifier", "SQL 圧縮"],
        },
        en: {
            title: "Online SQL Formatter & Minifier",
            description:
                "Format, indent, uppercase keywords, or minify SQL queries directly in your browser without sending sensitive schemas or queries to any server.",
            keywords: ["sql formatter", "sql beautifier", "sql minifier", "format sql online"],
        },
        ko: {
            title: "SQL 포맷터·쿼리 정리 도구",
            description:
                "SELECT·JOIN·WHERE 등이 포함된 SQL 쿼리를 브라우저에서 서버 전송 없이 깔끔하게 자동 줄바꿈, 키워드 대소문자 변환, 한 줄 압축할 수 있습니다.",
            keywords: ["sql 포맷터", "sql 정렬", "sql 압축"],
        },
        "zh-hans": {
            title: "SQL 格式化与压缩工具",
            description:
                "纯本地在浏览器中美化排版 SELECT、JOIN、WHERE 等 SQL 查询语句，支持关键词大小写切换与单行压缩（Minify），安全不上传。",
            keywords: ["SQL格式化", "SQL美化", "SQL压缩"],
        },
        "zh-hant": {
            title: "SQL 格式化與壓縮工具",
            description:
                "純本地在瀏覽器中美化排版 SELECT、JOIN、WHERE 等 SQL 查詢語句，支援關鍵字大小寫切換與單行壓縮（Minify），安全不上傳。",
            keywords: ["SQL格式化", "SQL美化", "SQL壓縮"],
        },
        ru: {
            title: "Форматирование SQL онлайн",
            description:
                "Форматируйте и сжимайте SQL-запросы с автоматическими отступами и регистром ключевых слов прямо в браузере без отправки на сервер.",
            keywords: ["форматирование sql", "sql beautifier", "сжать sql"],
        },
    },
    "/bmi-calculator": {
        ja: {
            title: "BMI・適正体重・基礎代謝計算",
            description:
                "身長と体重・年齢を入力するだけでBMI値、肥満度判定（日本肥満学会基準）、標準体重・美容体重、基礎代謝量・消費カロリー目安を即座に計算できる無料ツールです。",
            keywords: ["BMI 計算", "適正体重 計算", "基礎代謝 計算", "肥満度 チェック"],
        },
        en: {
            title: "BMI, Ideal Weight & BMR Calculator",
            description:
                "Calculate your Body Mass Index (BMI), ideal weight target, Basal Metabolic Rate (BMR), and daily calorie expenditure privately in your browser.",
            keywords: ["bmi calculator", "bmr calculator", "ideal weight calculator"],
        },
        ko: {
            title: "BMI·적정 체중·기초대사량 계산기",
            description:
                "키, 몸무게, 나이, 성별을 입력하면 BMI 지수, 비만도 판정, 적정 체중과 기초대사량(BMR), 하루 권장 소비 칼로리를 즉시 계산해 드립니다.",
            keywords: ["bmi 계산기", "적정 체중 계산", "기초대사량 계산"],
        },
        "zh-hans": {
            title: "BMI 体质指数与基础代谢计算器",
            description:
                "输入身高、体重、年龄与性别，即时计算 BMI 体质指数、标准体重参考值、基础代谢率（BMR）以及每日热量消耗估算。",
            keywords: ["BMI计算器", "标准体重计算", "基础代谢率计算"],
        },
        "zh-hant": {
            title: "BMI 體質指數與基礎代謝試算器",
            description:
                "輸入身高、體重、年齡與性別，即時計算 BMI 體質指數、標準體重參考值、基礎代謝率（BMR）以及每日熱量消耗估算。",
            keywords: ["BMI試算", "標準體重計算", "基礎代謝率計算"],
        },
        ru: {
            title: "Калькулятор ИМТ и метаболизма",
            description:
                "Рассчитайте индекс массы тела (ИМТ), идеальный вес, базовый обмен веществ (BMR) и дневную норму калорий онлайн без регистрации.",
            keywords: ["калькулятор имт", "расчет базового обмена", "идеальный вес"],
        },
    },
    "/text-list-tools": {
        ja: {
            title: "テキスト行操作・重複削除・ソート",
            description:
                "複数行テキストの重複行削除、空行削除、五十音/ABC順ソート、連番付与、一括置換をブラウザ完結で瞬時に処理してコピーできる無料リスト整形ツールです。",
            keywords: ["重複行 削除", "テキスト ソート", "改行 整理", "一括置換 ツール"],
        },
        en: {
            title: "Text Line Sorter & Deduplicator",
            description:
                "Remove duplicate lines, strip empty lines, trim spaces, sort alphabetically or by length, add line numbers, and bulk replace text locally.",
            keywords: ["remove duplicate lines", "sort text lines", "text list cleaner"],
        },
        ko: {
            title: "텍스트 줄 정렬·중복 제거 도구",
            description:
                "여러 줄 텍스트에서 중복 줄 제거, 빈 줄 삭제, 오름/내림차순 정렬, 번호 매기기, 일괄 치환을 브라우저에서 즉시 처리하고 복사합니다.",
            keywords: ["중복 줄 제거", "텍스트 정렬", "일괄 치환 도구"],
        },
        "zh-hans": {
            title: "文本行去重、排序与批量替换工具",
            description:
                "纯本地快速去除文本列表中的重复行与空行、修剪首尾空格、按字母或长度排序、自动添加行号以及执行批量查找替换并一键复制。",
            keywords: ["文本去重", "文本行排序", "批量替换工具"],
        },
        "zh-hant": {
            title: "文字行去重、排序與批次取代工具",
            description:
                "純本地快速去除文字清單中的重複行與空行、修剪首尾空白、依字母或長度排序、自動加入行號以及執行批次尋找取代並一鍵複製。",
            keywords: ["文字去重", "文字行排序", "批次取代工具"],
        },
        ru: {
            title: "Сортировка и удаление дублей строк",
            description:
                "Удаляйте дубликаты и пустые строки, сортируйте список по алфавиту или длине, добавляйте нумерацию и выполняйте массовую замену текста онлайн.",
            keywords: ["удалить дубликаты строк", "сортировка строк онлайн", "очистка списка"],
        },
    },
    "/time-calculator": {
        ja: {
            title: "時間計算・〇〇分後／時間後",
            description:
                "現在時刻や指定した時刻から〇〇分後・〇〇時間後（または前）が何時何分か、翌日・前日の日付またぎも含めて即座に計算できる無料時間計算ツールです。",
            keywords: ["何分後 計算", "何時間後 何時", "時間計算 ツール", "時刻 足し算 引き算"],
        },
        en: {
            title: "Time Adder & Minutes Later Calc",
            description:
                "Find out what time it will be X minutes or hours from now or any custom time, including next-day or previous-day rollover calculation.",
            keywords: ["what time will it be", "minutes from now", "hours from now calculator"],
        },
        ko: {
            title: "시간 계산기·몇 분 후/몇 시간 후",
            description:
                "현재 시각 또는 지정한 시각에서 몇 분 후·몇 시간 후(또는 전)가 몇 시 몇 분인지 다음 날·전날 날짜 변경까지 포함해 즉시 계산합니다.",
            keywords: ["시간 계산기", "몇 분 후 시간", "몇 시간 후 계산"],
        },
        "zh-hans": {
            title: "时间加减计算器 (几分钟/几小时后)",
            description:
                "根据当前时间或指定时间，快速计算几分钟后、几小时后（或之前）的具体时刻，并自动显示跨天（次日/前日）与星期信息。",
            keywords: ["时间计算器", "几分钟后是几点", "几小时后时间"],
        },
        "zh-hant": {
            title: "時間加減計算機 (幾分鐘/幾小時後)",
            description:
                "根據目前時間或指定時間，快速計算幾分鐘後、幾小時後（或之前）的具體時刻，並自動顯示跨日（隔天/前一天）與星期資訊。",
            keywords: ["時間計算機", "幾分鐘後是幾點", "幾小時後時間"],
        },
        ru: {
            title: "Калькулятор времени (через N мин)",
            description:
                "Узнайте, сколько времени будет через заданное количество минут или часов от текущего или указанного времени с учётом перехода суток.",
            keywords: ["калькулятор времени", "сколько времени через", "прибавить минуты к времени"],
        },
    },
    "/work-hours-calculator": {
        ja: {
            title: "経過時間・勤務時間計算機",
            description:
                "開始時刻と終了時刻・休憩時間から実働時間（〇〇時間〇〇分・小数時間）を即座に計算できる無料ツールです。日またぎの夜勤シフトにも対応しています。",
            keywords: ["勤務時間 計算", "経過時間 計算", "実働時間 計算", "シフト 時間計算"],
        },
        en: {
            title: "Work Hours & Duration Calculator",
            description:
                "Calculate net working hours and decimal duration from start time, end time, and break minutes, including overnight shifts.",
            keywords: ["work hours calculator", "duration calculator", "shift hours"],
        },
        ko: {
            title: "근무 시간·경과 시간 계산기",
            description:
                "시작 시각, 종료 시각, 휴게 시간을 입력해 실근무 시간(시간·분 및 소수 시간)을 즉시 계산하는 무료 도구입니다.",
            keywords: ["근무시간 계산기", "경과시간 계산", "시급 시간 계산"],
        },
        "zh-hans": {
            title: "工作时间与经过时间计算器",
            description:
                "根据开始时间、结束时间和休息时间即时计算实际工时（小时分钟与小数工时）及总工作时长，支持跨天夜班班次与一键复制结果。",
            keywords: ["工时计算器", "工作时间计算", "经过时间计算"],
        },
        "zh-hant": {
            title: "工作時間與經過時間計算器",
            description:
                "根據開始時間、結束時間與休息時間即時計算實際工時（小時分鐘與小數工時）及總工作時長，支援跨日夜班班次與一鍵複製結果。",
            keywords: ["工時計算器", "工作時間計算", "經過時間計算"],
        },
        ru: {
            title: "Калькулятор рабочего времени",
            description:
                "Мгновенный расчёт отработанного времени в часах, минутах и десятичном формате с учётом перерыва и ночных смен.",
            keywords: ["калькулятор рабочего времени", "расчет отработанных часов"],
        },
    },
    "/percentage-calculator": {
        ja: {
            title: "パーセント・割合計算機",
            description:
                "「AはBの何%？」「AのB%は？」「増減率・割引・割増」「変化率」の4種類の割合・パーセント計算をワンタップで切り替えられる無料計算ツールです。",
            keywords: ["パーセント 計算", "割合 計算", "増減率 計算", "割引 計算"],
        },
        en: {
            title: "Percentage & Ratio Calculator",
            description:
                "Free percentage calculator supporting four modes: percentage of total, ratio, percentage increase/discount, and change rate.",
            keywords: ["percentage calculator", "percent change", "discount calculator"],
        },
        ko: {
            title: "퍼센트·비율 계산기",
            description:
                "비율 계산, 특정 퍼센트 값, 할인 및 할증, 증감률 등 4가지 퍼센트 계산 모드를 원탭으로 전환해 계산하는 무료 도구입니다.",
            keywords: ["퍼센트 계산기", "비율 계산", "할인율 계산"],
        },
        "zh-hans": {
            title: "百分比与比例计算器",
            description:
                "支持占总数百分比、数值的百分比、折扣与加价、变化率四种常用百分比计算模式的免费在线计算工具，一键切换预设比例。",
            keywords: ["百分比计算器", "比例计算", "折扣计算"],
        },
        "zh-hant": {
            title: "百分比與比例計算器",
            description:
                "支援佔總數百分比、數值的百分比、折扣與加價、變化率四種常用百分比計算模式的免費線上計算工具，一鍵切換預設比例。",
            keywords: ["百分比計算器", "比例計算", "折扣計算"],
        },
        ru: {
            title: "Калькулятор процентов",
            description:
                "Бесплатный онлайн-калькулятор процентов: доля от числа, процент от значения, скидка или наценка и темп изменения.",
            keywords: ["калькулятор процентов", "процент от числа", "расчет скидки"],
        },
    },
    "/sleep-calculator": {
        ja: {
            title: "睡眠時間・起床時刻シミュレーター",
            description:
                "90分の睡眠サイクルと入眠時間をもとに、すっきり起きられる就寝時刻・起床時刻を逆算・シミュレーションできる無料睡眠計算ツールです。",
            keywords: ["睡眠時間 計算", "睡眠サイクル 計算", "寝る時間 起きる時間", "起床時刻"],
        },
        en: {
            title: "Sleep Cycle & Wake Calculator",
            description:
                "Calculate optimal bedtimes and wake-up times based on 90-minute sleep cycles and fall-asleep latency.",
            keywords: ["sleep calculator", "sleep cycle calculator", "bedtime calculator"],
        },
        ko: {
            title: "수면 시간·기상 시각 계산기",
            description:
                "90분 수면 사이클과 입면 시간을 바탕으로 개운하게 일어날 수 있는 취침·기상 시각을 계산하는 무료 수면 시뮬레이터입니다.",
            keywords: ["수면 계산기", "수면 사이클", "기상 시간 계산"],
        },
        "zh-hans": {
            title: "睡眠周期与起床时间计算器",
            description:
                "基于90分钟睡眠周期与入睡时间，反推最佳入睡时间或起床时间的免费在线睡眠计算工具，帮助您每天神清气爽地醒来。",
            keywords: ["睡眠计算器", "睡眠周期", "起床时间计算"],
        },
        "zh-hant": {
            title: "睡眠週期與起床時間計算器",
            description:
                "基於90分鐘睡眠週期與入睡時間，反推最佳入睡時間或起床時間的免費線上睡眠計算工具，幫助您每天神清氣爽地醒來。",
            keywords: ["睡眠計算器", "睡眠週期", "起床時間計算"],
        },
        ru: {
            title: "Калькулятор циклов сна",
            description:
                "Рассчитайте оптимальное время отхода ко сну и пробуждения на основе 90-минутных циклов сна и времени засыпания.",
            keywords: ["калькулятор сна", "циклы сна", "время пробуждения"],
        },
    },
    "/download-time-calculator": {
        ja: {
            title: "ダウンロード時間・転送時間計算機",
            description:
                "ファイルサイズ（GB/MB）と回線速度（Mbps/Gbps/MB/s）からダウンロード・ファイル転送の所要時間を即座に計算できる無料ツールです。",
            keywords: ["ダウンロード時間 計算", "転送時間 計算", "Mbps 計算", "回線速度 時間"],
        },
        en: {
            title: "Download Time Calculator",
            description:
                "Estimate file download and transfer duration from file size (MB/GB/TB) and internet speed (Mbps/Gbps/MB/s) with speed comparison.",
            keywords: ["download time calculator", "transfer time", "bandwidth calculator"],
        },
        ko: {
            title: "다운로드·전송 시간 계산기",
            description:
                "파일 크기(MB/GB/TB)와 인터넷 속도(Mbps/Gbps/MB/s)로 다운로드 및 파일 전송 소요 시간을 즉시 계산하는 무료 도구입니다.",
            keywords: ["다운로드 시간 계산기", "전송 시간 계산", "회선 속도 계산"],
        },
        "zh-hans": {
            title: "下载时间与传输时间计算器",
            description:
                "根据文件大小（MB/GB/TB）和网络速度（Mbps/Gbps/MB/s）即时估算下载和文件传输所需时间的免费工具，附带速度对比表。",
            keywords: ["下载时间计算器", "传输时间计算", "网速计算"],
        },
        "zh-hant": {
            title: "下載時間與傳輸時間計算器",
            description:
                "根據檔案大小（MB/GB/TB）與網路速度（Mbps/Gbps/MB/s）即時估算下載與檔案傳輸所需時間的免費工具，附帶速度對比表。",
            keywords: ["下載時間計算器", "傳輸時間計算", "網速計算"],
        },
        ru: {
            title: "Калькулятор времени загрузки",
            description:
                "Рассчитайте время скачивания и передачи файлов по размеру (MB/GB/TB) и скорости соединения (Mbps/Gbps/MB/s).",
            keywords: ["калькулятор времени загрузки", "время скачивания", "скорость интернета"],
        },
    },
    "/revolving-calculator": {
        ja: {
            title: "リボ払い・分割払い 利息シミュレーター",
            description:
                "リボ払いの利用残高・実質年率・毎月の支払額から、完済まで何ヶ月かかるか、総支払額と支払利息がいくらになるかを即座に試算できる無料シミュレーターです。",
            keywords: ["リボ払い シミュレーション", "リボ払い 利息 計算", "リボ いつ終わる"],
        },
        en: {
            title: "Revolving & Installment Simulator",
            description:
                "Calculate payoff months, total payment, and total interest for revolving credit balances from APR and monthly payments.",
            keywords: ["revolving credit calculator", "interest simulator", "payoff calculator"],
        },
        ko: {
            title: "리볼빙·할부 이자 시뮬레이터",
            description:
                "리볼빙 이용 잔액, 연이율, 월 납입금을 입력해 완납까지 걸리는 개월 수와 총 이자를 즉시 계산하는 무료 시뮬레이터입니다.",
            keywords: ["리볼빙 계산기", "할부 이자 계산", "상환 시뮬레이터"],
        },
        "zh-hans": {
            title: "循环信用与分期利息计算器",
            description:
                "根据循环信用余额、年利率和每月还款额，即时估算还清所需月数、总还款额以及总利息支出的免费在线模拟计算工具。",
            keywords: ["循环利息计算器", "分期还款计算", "利息模拟器"],
        },
        "zh-hant": {
            title: "循環信用與分期利息計算器",
            description:
                "根據循環信用餘額、年利率與每月還款額，即時估算還清所需月數、總還款額以及總利息支出的免費線上模擬計算工具。",
            keywords: ["循環利息計算器", "分期還款計算", "利息模擬器"],
        },
        ru: {
            title: "Калькулятор рассрочки и револьвинга",
            description:
                "Рассчитайте срок полного погашения, общую сумму выплат и переплату по процентам при револьверном кредите.",
            keywords: ["калькулятор процентов", "расчет погашения", "кредитный симулятор"],
        },
    },
    "/dividend-calculator": {
        ja: {
            title: "配当金・目標利回り 必要資金シミュレーター",
            description:
                "「毎月〇万円の配当金を得るために必要な投資元本」や「保有資産からの年間・月間配当額」を想定利回りと税率設定から即座に計算できる無料シミュレーターです。",
            keywords: ["配当金 シミュレーション", "高配当株 必要資金", "配当利回り 計算"],
        },
        en: {
            title: "Dividend & Yield Capital Calculator",
            description:
                "Calculate the investment capital needed for your target monthly dividend or estimate annual and monthly dividends from portfolio yield.",
            keywords: ["dividend calculator", "yield capital calculator", "passive income"],
        },
        ko: {
            title: "배당금·목표 수익률 자금 계산기",
            description:
                "목표 월 배당금을 받기 위해 필요한 투자 원금과 보유 자산 기준 연간·월간 배당 수익을 세율 설정과 함께 즉시 계산하는 무료 도구입니다.",
            keywords: ["배당금 계산기", "배당 수익률", "목표 배당 원금"],
        },
        "zh-hans": {
            title: "股息与目标收益率资金计算器",
            description:
                "根据目标每月股息收入和预期股息率反推所需投资本金，或根据当前本金即时计算年度及月度股息收入的免费工具。",
            keywords: ["股息计算器", "股息率计算", "被动收入计算"],
        },
        "zh-hant": {
            title: "股息與目標殖利率資金計算器",
            description:
                "根據目標每月股息收入與預期殖利率反推所需投資本金，或根據目前本金即時計算年度及月度股息收入的免費工具。",
            keywords: ["股息計算器", "殖利率計算", "被動收入計算"],
        },
        ru: {
            title: "Калькулятор дивидендов и капитала",
            description:
                "Рассчитайте необходимый капитал для желаемого ежемесячного дивидендного дохода или оцените выплаты по доходности.",
            keywords: ["калькулятор дивидендов", "дивидендная доходность", "пассивный доход"],
        },
    },
    "/electricity-calculator": {
        ja: {
            title: "電気代・消費電力コスト計算機",
            description:
                "家電の消費電力（W）と1日の使用時間・電気料金単価（円/kWh）から、1時間・1日・1ヶ月・1年間の電気代を即座に計算できる無料電気代シミュレーターです。",
            keywords: ["電気代 計算", "ワット数 電気代", "消費電力 計算", "家電 電気代"],
        },
        en: {
            title: "Electricity Cost & Watt Calculator",
            description:
                "Estimate hourly, daily, monthly, and yearly electricity costs from appliance wattage (W), daily usage hours, and rate per kWh.",
            keywords: ["electricity cost calculator", "watt cost", "power consumption"],
        },
        ko: {
            title: "전기요금·소비전력 비용 계산기",
            description:
                "가전제품의 소비전력(W), 하루 사용 시간, 전력량 단가를 입력해 시간당·일별·월별·연간 전기요금을 즉시 계산하는 무료 도구입니다.",
            keywords: ["전기요금 계산기", "소비전력 계산", "와트 전기세"],
        },
        "zh-hans": {
            title: "电费与功耗成本计算器",
            description:
                "根据电器功率（W）、每日使用时长和电价单价，即时估算每小时、每天、每月及每年的电费开支与耗电量的免费在线工具。",
            keywords: ["电费计算器", "功耗计算", "电器电费"],
        },
        "zh-hant": {
            title: "電費與功耗成本計算器",
            description:
                "根據電器功率（W）、每日使用時長與電價單價，即時估算每小時、每天、每月及每年的電費開支與耗電量的免費線上工具。",
            keywords: ["電費計算器", "功耗計算", "電器電費"],
        },
        ru: {
            title: "Калькулятор стоимости электричества",
            description:
                "Рассчитайте почасовую, дневную, месячную и годовую стоимость электроэнергии по мощности прибора (Вт) и тарифу за кВт·ч.",
            keywords: ["калькулятор электроэнергии", "расчет стоимости света", "потребление ватт"],
        },
    },
    "/split-bill-calculator": {
        ja: {
            title: "割り勘・傾斜配分 精算計算機",
            description:
                "飲み会や旅行の合計金額を均等割り・傾斜配分（多め/普通/少なめ）で即座に計算できる無料割り勘ツールです。100円・500円単位の切り上げや精算メッセージコピーにも対応。",
            keywords: ["割り勘 計算", "傾斜 割り勘", "飲み会 精算", "幹事 割り勘"],
        },
        en: {
            title: "Split Bill & Weighted Share Tool",
            description:
                "Split group bills evenly or with weighted tiers (higher, standard, lower) and custom rounding units, with instant summary copy.",
            keywords: ["split bill calculator", "weighted bill split", "group expense"],
        },
        ko: {
            title: "더치페이·차등 정산 계산기",
            description:
                "모임이나 여행 총액을 균등 분할 또는 차등 배분(많이/보통/적게)으로 즉시 계산하고 단수 올림과 정산 메모 복사까지 지원하는 무료 도구입니다.",
            keywords: ["더치페이 계산기", "차등 정산", "회식 정산"],
        },
        "zh-hans": {
            title: "AA制与阶梯分摊聚餐计算器",
            description:
                "支持聚餐或旅行总金额的均摊与阶梯分摊（多付/标准/少付），可按指定金额单位向上取整并一键复制结算明细的免费计算器。",
            keywords: ["AA制计算器", "聚餐分摊", "阶梯分账"],
        },
        "zh-hant": {
            title: "AA制與階梯分攤聚餐計算器",
            description:
                "支援聚餐或旅行總金額的均攤與階梯分攤（多付/標準/少付），可按指定金額單位無條件進位並一鍵複製結算明細的免費計算器。",
            keywords: ["AA制計算器", "聚餐分攤", "階梯分帳"],
        },
        ru: {
            title: "Калькулятор разделения счёта",
            description:
                "Разделите общий счёт поровну или с весовыми долями (больше/обычно/меньше) и удобным округлением для быстрого расчёта.",
            keywords: ["разделить счет", "калькулятор чаевых и счета", "общий счет"],
        },
    },
    "/image-cropper": {
        ja: {
            title: "画像切り抜き・アスペクト比クロップ",
            description:
                "PNG・JPEG・WebP画像をSNSアイコン(1:1)・YouTube(16:9)・OGP(1.91:1)などの比率プリセットや自由サイズでブラウザ完結で切り抜き保存できる無料ツールです。",
            keywords: ["画像 切り抜き", "画像 トリミング", "アスペクト比 切り抜き"],
        },
        en: {
            title: "Free Online Image Cropper",
            description:
                "Crop PNG, JPEG, and WebP images online with no server uploads. Presets for 1:1, 16:9, 9:16, and exact pixel dimensions right in your browser.",
            keywords: ["free image cropper", "crop image online", "aspect ratio cropper", "no upload image crop"],
        },
        ko: {
            title: "이미지 자르기·비율 크롭 도구",
            description:
                "PNG, JPEG, WebP 이미지를 1:1, 16:9, 9:16 등 다양한 비율 프리셋이나 직접 픽셀 지정으로 브라우저에서 안전하게 자를 수 있는 무료 도구입니다.",
            keywords: ["이미지 자르기", "사진 크롭", "비율 자르기"],
        },
        "zh-hans": {
            title: "图片裁剪与比例裁切工具",
            description:
                "在浏览器本地将 PNG、JPEG 和 WebP 图片按 1:1、16:9、1.91:1、9:16 等预设比例或自定义像素尺寸快速裁剪并保存。",
            keywords: ["图片裁剪", "在线裁切", "比例裁剪"],
        },
        "zh-hant": {
            title: "圖片裁剪與比例裁切工具",
            description:
                "在瀏覽器本地將 PNG、JPEG 與 WebP 圖片依 1:1、16:9、1.91:1、9:16 等預設比例或自訂像素尺寸快速裁剪並儲存。",
            keywords: ["圖片裁剪", "線上裁切", "比例裁剪"],
        },
        ru: {
            title: "Обрезка изображений и пропорции",
            description:
                "Бесплатно обрезайте изображения PNG, JPEG и WebP в браузере по пресетам 1:1, 16:9, 9:16 или точным пиксельным координатам.",
            keywords: ["обрезка фото", "кадрирование изображения", "кроп онлайн"],
        },
    },
    "/audio-cutter": {
        ja: {
            title: "音声カット・トリミング（MP3/WAV切り出し）",
            description:
                "MP3・WAV・M4Aなどの音声ファイルの開始位置と終了位置を指定して、必要な区間だけをサーバー送信なしで切り出してWAV保存できる無料音声トリミングツールです。",
            keywords: ["音声 カット", "mp3 トリミング", "音声 切り出し"],
        },
        en: {
            title: "Free Audio Cutter & MP3 Trimmer",
            description:
                "Cut and trim MP3, WAV, and M4A audio files directly in your browser with fade-in/out and clean WAV export. 100% private with no server uploads.",
            keywords: ["free audio cutter", "mp3 trimmer online", "cut audio no upload", "browser audio trimmer"],
        },
        ko: {
            title: "오디오 자르기·트리밍 (MP3/WAV)",
            description:
                "MP3, WAV, M4A 오디오 파일의 시작과 끝 지점을 지정해 원하는 구간만 서버 업로드 없이 브라우저에서 WAV로 잘라 저장하는 무료 도구입니다.",
            keywords: ["오디오 자르기", "mp3 자르기", "음성 트리밍"],
        },
        "zh-hans": {
            title: "音频剪辑与片段裁剪 (MP3/WAV)",
            description:
                "无需上传服务器，在浏览器本地指定 MP3、WAV、M4A 音频的起止时间，快速截取所需片段并导出为无损 WAV 文件。",
            keywords: ["音频剪辑", "MP3裁剪", "在线切歌"],
        },
        "zh-hant": {
            title: "音訊剪輯與片段裁剪 (MP3/WAV)",
            description:
                "無需上傳伺服器，在瀏覽器本地指定 MP3、WAV、M4A 音訊的起訖時間，快速截取所需片段並匯出為無損 WAV 檔案。",
            keywords: ["音訊剪輯", "MP3裁剪", "線上剪輯"],
        },
        ru: {
            title: "Обрезка аудио (MP3 / WAV)",
            description:
                "Вырезайте нужные фрагменты из аудиофайлов MP3, WAV и M4A прямо в браузере и сохраняйте в WAV без загрузки на сервер.",
            keywords: ["обрезка аудио", "вырезать mp3", "аудио триммер"],
        },
    },
    "/fuel-calculator": {
        ja: {
            title: "ガソリン代・燃費・ドライブ費用計算機",
            description:
                "走行距離(km)・車の燃費(km/L)・ガソリン単価(円/L)と高速道路料金から、ガソリン代・必要給油量・ドライブ総額・1人あたり割り勘額を即座に計算できる無料ツールです。",
            keywords: ["ガソリン代 計算", "燃費 計算", "ドライブ 費用 割り勘"],
        },
        en: {
            title: "Fuel Cost & Road Trip Calculator",
            description:
                "Calculate fuel needed, total gas cost, highway tolls, and per-person split cost from trip distance, fuel efficiency, and gas price.",
            keywords: ["fuel cost calculator", "gas trip calculator", "mileage cost"],
        },
        ko: {
            title: "주유비·연비·드라이브 비용 계산기",
            description:
                "주행 거리, 차량 연비, 유가 및 통행료를 입력해 필요한 주유량, 총 주유비, 1인당 정산 금액을 즉시 계산하는 무료 도구입니다.",
            keywords: ["주유비 계산기", "연비 계산", "드라이브 비용 정산"],
        },
        "zh-hans": {
            title: "油费与油耗自驾费用计算器",
            description:
                "根据行驶里程、车辆油耗、油价及高速通行费，即时计算所需油量、油费总额以及每位同行者的分摊费用，支持一键复制结算明细。",
            keywords: ["油费计算器", "油耗计算", "自驾费用分摊"],
        },
        "zh-hant": {
            title: "油費與油耗自駕費用計算器",
            description:
                "根據行駛里程、車輛油耗、油價與高速通行費，即時計算所需油量、油費總額以及每位同行者的分攤費用，支援一鍵複製結算明細。",
            keywords: ["油費計算器", "油耗計算", "自駕費用分攤"],
        },
        ru: {
            title: "Калькулятор расхода топлива",
            description:
                "Рассчитайте необходимый объём топлива, стоимость бензина, платные дороги и долю на каждого пассажира по расстоянию и расходу.",
            keywords: ["калькулятор топлива", "расчет бензина", "стоимость поездки"],
        },
    },
    "/uuid-generator": {
        ja: {
            title: "UUID・ULID・ランダムトークン一括生成",
            description:
                "暗号学的乱数(CSPRNG)を使用してUUID v4・時系列ソート可能なUUID v7・ULID・ランダムAPIトークンを1〜100件まとめてブラウザ完結で生成できる無料開発ツールです。",
            keywords: ["uuid 生成", "ulid 生成", "uuid v7", "ランダムトークン 生成"],
        },
        en: {
            title: "UUID v4/v7, ULID & Token Generator",
            description:
                "Generate 1 to 100 cryptographically secure UUID v4, sortable UUID v7, ULID, and random API tokens offline in your browser with one-click copy.",
            keywords: ["uuid v4 generator", "uuid v7 generator", "ulid generator", "bulk token generator"],
        },
        ko: {
            title: "UUID·ULID·랜덤 토큰 일괄 생성기",
            description:
                "암호학적 난수(CSPRNG)를 사용해 UUID v4, 시간순 정렬 가능한 UUID v7, ULID, API 토큰을 최대 100개까지 즉시 생성하는 무료 개발 도구입니다.",
            keywords: ["uuid 생성기", "ulid 생성", "랜덤 토큰 생성"],
        },
        "zh-hans": {
            title: "UUID、ULID 与随机令牌批量生成器",
            description:
                "使用加密安全随机数生成器在浏览器本地批量生成 1 到 100 个 UUID v4、可排序 UUID v7、ULID 及随机 API 令牌，支持一键复制。",
            keywords: ["UUID生成器", "ULID生成", "随机令牌"],
        },
        "zh-hant": {
            title: "UUID、ULID 與隨機權杖批次產生器",
            description:
                "使用加密安全隨機數產生器在瀏覽器本地批次產生 1 到 100 個 UUID v4、可排序 UUID v7、ULID 與隨機 API 權杖，支援一鍵複製。",
            keywords: ["UUID產生器", "ULID產生", "隨機權杖"],
        },
        ru: {
            title: "Генератор UUID v4/v7, ULID и токенов",
            description:
                "Пакетная генерация от 1 до 100 криптографически стойких UUID v4, сортируемых UUID v7, ULID и случайных API-токенов в браузере.",
            keywords: ["генератор uuid", "ulid онлайн", "генератор токенов"],
        },
    },
    "/gacha-probability": {
        ja: {
            title: "ガチャ・抽選確率シミュレーター",
            description:
                "排出率(%)と試行回数（10連・100連など）から、1回以上当たる確率・0回（爆死）確率・90%/99%当たる必要回数を即座に計算できる無料確率シミュレーターです。",
            keywords: ["ガチャ 確率 計算", "抽選 確率", "n回 当たる確率"],
        },
        en: {
            title: "Gacha & Drop Rate Calculator",
            description:
                "Calculate the probability of hitting at least once, zero-hit odds, and draws needed for 50%/90%/99% confidence from drop rate.",
            keywords: ["gacha probability calculator", "drop rate odds", "pull simulator"],
        },
        ko: {
            title: "가챠·뽑기 확률 시뮬레이터",
            description:
                "배출 확률(%)과 뽑기 횟수를 입력해 1회 이상 당첨 확률, 0회 확률, 90%·99% 도달에 필요한 횟수를 즉시 계산하는 무료 도구입니다.",
            keywords: ["가챠 확률 계산기", "뽑기 확률", "시행 횟수 확률"],
        },
        "zh-hans": {
            title: "抽卡与掉率概率模拟器",
            description:
                "根据单次出货率（%）与抽取次数，即时计算至少命中一次的概率、零命中概率以及达到 50%/90%/99% 概率所需的抽数。",
            keywords: ["抽卡概率计算", "掉率计算器", "保底概率"],
        },
        "zh-hant": {
            title: "抽卡與掉率機率模擬器",
            description:
                "根據單次出貨率（%）與抽取次數，即時計算至少命中一次的機率、零命中機率以及達到 50%/90%/99% 機率所需的抽數。",
            keywords: ["抽卡機率計算", "掉率計算器", "保底機率"],
        },
        ru: {
            title: "Калькулятор шанса выпадения",
            description:
                "Рассчитайте вероятность хотя бы одного успеха, шанс провала и число попыток для 50%/90%/99% уверенности по шансу дропа.",
            keywords: ["калькулятор вероятности", "шанс выпадения", "симулятор гачи"],
        },
    },
    "/exif-remover": {
        ja: {
            title: "写真 EXIF・位置情報一括削除ツール",
            description:
                "SNS投稿前に写真(JPEG/PNG/WebP)に含まれるGPS位置情報・撮影日時・カメラ機材などのExifメタデータをブラウザ完結で一括削除し、個別またはZIPで保存できる無料ツールです。",
            keywords: ["exif 削除", "写真 位置情報 削除", "exif 一括削除"],
        },
        en: {
            title: "Batch EXIF & GPS Metadata Remover",
            description:
                "Strip GPS location, camera model, and EXIF metadata from multiple photos locally in your browser and download individually or as ZIP.",
            keywords: ["exif remover", "remove gps from photo", "strip metadata"],
        },
        ko: {
            title: "사진 EXIF·위치정보 일괄 삭제 도구",
            description:
                "SNS 업로드 전 사진의 GPS 위치 정보와 카메라 기종 등 EXIF 메타데이터를 서버 전송 없이 브라우저에서 일괄 삭제하는 무료 도구입니다.",
            keywords: ["exif 삭제", "사진 위치정보 삭제", "메타데이터 제거"],
        },
        "zh-hans": {
            title: "照片 EXIF 与位置信息批量清除工具",
            description:
                "在上传社交平台前，于浏览器本地无损批量移除照片中的 GPS 位置、拍摄时间与相机型号等 EXIF 元数据并支持打包下载。",
            keywords: ["EXIF清除", "删除照片位置", "隐私去元数据"],
        },
        "zh-hant": {
            title: "照片 EXIF 與位置資訊批次清除工具",
            description:
                "在上傳社群平台前，於瀏覽器本地無損批次移除照片中的 GPS 位置、拍攝時間與相機型號等 EXIF 中繼資料並支援打包下載。",
            keywords: ["EXIF清除", "刪除照片位置", "隱私去中繼資料"],
        },
        ru: {
            title: "Удаление EXIF и GPS-данных с фото",
            description:
                "Удалите GPS-координаты, модель камеры и метаданные EXIF сразу с нескольких фотографий в браузере без загрузки на сервер.",
            keywords: ["удалить exif", "стереть геолокацию с фото", "очистить метаданные"],
        },
    },
    "/utm-builder": {
        ja: {
            title: "UTMパラメータ生成・URL解析ビルダー",
            description:
                "Google Analytics (GA4) の計測用UTMパラメータ（utm_source / utm_medium / utm_campaign 等）付きURLをワンタッププリセットで生成・分解できる無料ツールです。",
            keywords: ["utm パラメータ 生成", "utm ビルダー", "ga4 パラメータ"],
        },
        en: {
            title: "UTM Parameter Builder & Parser",
            description:
                "Build and parse Google Analytics (GA4) tracking URLs with utm_source, utm_medium, and utm_campaign presets in one click.",
            keywords: ["utm builder", "utm parameter generator", "ga4 campaign url"],
        },
        ko: {
            title: "UTM 파라미터 생성·URL 분석 빌더",
            description:
                "GA4 추적용 UTM 파라미터(utm_source, utm_medium, utm_campaign 등)가 포함된 URL을 프리셋으로 생성하고 기존 URL을 분해하는 무료 도구입니다.",
            keywords: ["utm 빌더", "utm 파라미터 생성기", "ga4 추적 url"],
        },
        "zh-hans": {
            title: "UTM 参数生成与 URL 解析工具",
            description:
                "使用一键预设快速生成用于 Google Analytics (GA4) 的 utm_source、utm_medium 与 utm_campaign 追踪链接，并支持反向解析。",
            keywords: ["UTM生成器", "GA4追踪链接", "URL参数生成"],
        },
        "zh-hant": {
            title: "UTM 參數產生與 URL 解析工具",
            description:
                "使用一鍵預設快速產生用於 Google Analytics (GA4) 的 utm_source、utm_medium 與 utm_campaign 追蹤連結，並支援反向解析。",
            keywords: ["UTM產生器", "GA4追蹤連結", "URL參數產生"],
        },
        ru: {
            title: "Генератор и парсер UTM-меток",
            description:
                "Создавайте и разбирайте ссылки с UTM-метками (utm_source, utm_medium, utm_campaign) для аналитики GA4 в один клик.",
            keywords: ["генератор utm меток", "utm билдер", "параметры ссылки"],
        },
    },
    "/css-generator": {
        ja: {
            title: "CSS グラデーション・Box-Shadow 生成",
            description:
                "Web制作でよく使う美しいCSS linear-gradientとbox-shadowをリアルタイムプレビューしながら調整し、そのまま使えるCSSコードをワンタップコピーできる無料ツールです。",
            keywords: ["css グラデーション ジェネレーター", "box-shadow 生成", "css 生成"],
        },
        en: {
            title: "CSS Gradient & Box-Shadow Generator",
            description:
                "Create CSS linear-gradient backgrounds and box-shadow effects visually with live preview, curated presets, and instant one-click CSS code copy.",
            keywords: ["css gradient generator", "css box-shadow generator", "css background maker"],
        },
        ko: {
            title: "CSS 그라데이션·Box-Shadow 생성기",
            description:
                "CSS linear-gradient와 box-shadow 효과를 실시간 미리보기로 조절하고 바로 복사해 쓸 수 있는 웹 제작용 무료 CSS 생성기입니다.",
            keywords: ["css 그라데이션 생성기", "box-shadow 생성", "css 도구"],
        },
        "zh-hans": {
            title: "CSS 渐变与阴影代码生成器",
            description:
                "通过实时预览可视化调整 CSS linear-gradient 线性渐变与 box-shadow 阴影参数，并一键复制可用 CSS 样式代码的免费工具。",
            keywords: ["CSS渐变生成器", "box-shadow生成", "CSS在线工具"],
        },
        "zh-hant": {
            title: "CSS 漸層與陰影程式碼產生器",
            description:
                "透過即時預覽視覺化調整 CSS linear-gradient 線性漸層與 box-shadow 陰影參數，並一鍵複製可用 CSS 樣式碼的免費工具。",
            keywords: ["CSS漸層產生器", "box-shadow產生", "CSS線上工具"],
        },
        ru: {
            title: "Генератор CSS-градиентов и теней",
            description:
                "Настраивайте CSS linear-gradient и box-shadow с живым предпросмотром и копируйте готовый CSS-код в один клик.",
            keywords: ["генератор css градиента", "генератор box-shadow", "css инструмент"],
        },
    },
    "/complete-calculator": {
        ja: {
            title: "ランダムグッズ コンプ期待値計算機",
            description:
                "全何種類のランダムグッズ・ブラインド商品をコンプリートするのに必要な購入数の期待値と50%/80%/90%確率ラインを計算。1パック2個以上入りにも対応した無料ツールです。",
            keywords: ["ランダムグッズ コンプ 期待値", "コンプリート 確率 計算", "ブラインドグッズ 期待値"],
        },
        en: {
            title: "Blind-Box Complete Odds Calculator",
            description:
                "Calculate expected purchases and 50%/80%/90% completion thresholds for blind-box collectibles, including multi-item packs.",
            keywords: ["coupon collector calculator", "blind box completion", "gacha complete odds"],
        },
        ko: {
            title: "랜덤 굿즈 컴플리트 기댓값 계산기",
            description:
                "전체 종류 수와 1팩당 봉입 개수를 입력해 랜덤 굿즈를 모두 모으는 데 필요한 구매 횟수 기댓값과 90% 달성 기준을 계산하는 무료 도구입니다.",
            keywords: ["랜덤 굿즈 컴플리트", "수집 기댓값 계산기", "중복 포함 뽑기"],
        },
        "zh-hans": {
            title: "盲盒全套集齐期望购买数计算器",
            description:
                "根据总款式数与每盒内含数量（支持每包2个及以上），精确计算集齐全套随机周边所需的期望购买次数及 90% 集齐门槛。",
            keywords: ["盲盒集齐期望", "全套概率计算", "集换期望计算器"],
        },
        "zh-hant": {
            title: "盲盒全套集齊期望購買數計算器",
            description:
                "根據總款式數與每盒內含數量（支援每包2個及以上），精確計算集齊全套隨機周邊所需的期望購買次數及 90% 集齊門檻。",
            keywords: ["盲盒集齊期望", "全套機率計算", "集換期望計算器"],
        },
        ru: {
            title: "Калькулятор сбора полной коллекции",
            description:
                "Рассчитайте ожидаемое число покупок и пороги 50%/80%/90% для сбора полной коллекции случайных товаров, включая наборы по 2+ шт.",
            keywords: ["собрать коллекцию", "задача о собирателе купонов", "шанс полного набора"],
        },
    },
    "/resignation-calculator": {
        ja: {
            title: "退職日・有給消化カレンダー逆算ツール",
            description:
                "希望する退職日と有給休暇の残日数から、有給消化開始日・最終出社日・退職届提出の目安日（14日前）を土日祝日ルールに合わせて逆算できる無料ツールです。",
            keywords: ["退職日 計算", "有給消化 逆算", "最終出社日 計算"],
        },
        en: {
            title: "Resignation & Paid Leave Calculator",
            description:
                "Calculate your last working day, paid leave start date, and 14-day notice deadline backward from your target resignation date.",
            keywords: ["resignation date calculator", "paid leave calculator", "last working day"],
        },
        ko: {
            title: "퇴사일·연차 소진 역산 계산기",
            description:
                "희망 퇴사일과 남은 연차 일수를 입력해 연차 시작일, 마지막 출근일, 퇴사 통보 기준일(14일 전)을 역산해 주는 무료 도구입니다.",
            keywords: ["퇴사일 계산기", "연차 소진 계산", "마지막 출근일"],
        },
        "zh-hans": {
            title: "离职日期与年假倒推计算器",
            description:
                "根据期望离职日期与剩余年假天数，按工作日或日历日自动倒推年假开始日、最后工作日以及提前14天提交离职申请的日期。",
            keywords: ["离职日期计算", "年假倒推", "最后工作日"],
        },
        "zh-hant": {
            title: "離職日期與特休倒推計算器",
            description:
                "根據期望離職日期與剩餘特休天數，依工作日或日曆日自動倒推特休開始日、最後工作日以及提前14天提出離職申請的日期。",
            keywords: ["離職日期計算", "特休倒推", "最後工作日"],
        },
        ru: {
            title: "Калькулятор даты увольнения",
            description:
                "Рассчитайте последний рабочий день, дату начала отпуска перед увольнением и срок уведомления за 14 дней по желаемой дате ухода.",
            keywords: ["калькулятор увольнения", "расчет отпуска перед увольнением"],
        },
    },
    "/point-calculator": {
        ja: {
            title: "ポイント還元 vs 現金値引き 比較計算機",
            description:
                "「20%ポイント還元」と「18%現金値引き」のどちらがお得かを実質負担額で比較し、ポイント付与上限にぴったり到達する購入金額も即座に計算できる無料ツールです。",
            keywords: ["ポイント還元 値引き 比較", "ポイント上限 計算", "キャッシュレス 還元"],
        },
        en: {
            title: "Cashback Points vs Discount Tool",
            description:
                "Compare reward points percentage against direct cash discount to see which saves more, including maximum spend for point caps.",
            keywords: ["points vs discount", "cashback calculator", "reward cap calculator"],
        },
        ko: {
            title: "포인트 적립 vs 현금 할인 비교 계산기",
            description:
                "포인트 적립률과 즉시 현금 할인율 중 어느 쪽이 더 유리한지 실질 부담액으로 비교하고 적립 한도 도달 구매액도 계산하는 무료 도구입니다.",
            keywords: ["포인트 적립 비교", "할인 vs 적립", "적립 한도 계산"],
        },
        "zh-hans": {
            title: "积分返现与直接折扣对比计算器",
            description:
                "对比百分比积分返现与现金直接折扣的实际到手价格，并可计算刚好达到积分返现上限的最佳消费金额的免费实用工具。",
            keywords: ["积分返现对比", "折扣与返现", "返现上限计算"],
        },
        "zh-hant": {
            title: "點數回饋與現金折扣對比計算器",
            description:
                "對比百分比點數回饋與現金直接折扣的實際負擔價格，並可計算剛好達到點數回饋上限的最佳消費金額的免費實用工具。",
            keywords: ["點數回饋對比", "折扣與回饋", "回饋上限計算"],
        },
        ru: {
            title: "Сравнение кэшбэка и прямой скидки",
            description:
                "Сравните процент кэшбэка баллами с прямой денежной скидкой и узнайте максимальную сумму покупки под лимит начисления.",
            keywords: ["кэшбэк или скидка", "калькулятор кэшбэка", "сравнение скидок"],
        },
    },
    "/subscription-calculator": {
        ja: {
            title: "サブスク・固定費 年間コスト計算機",
            description:
                "月額サブスクや固定費を登録して1年間・3年間・5年間の総額を可視化し、月額払いと年額プランの割引率・損益分岐月数も比較できる無料節約シミュレーターです。",
            keywords: ["サブスク 計算", "固定費 年間", "年払い 比較"],
        },
        en: {
            title: "Subscription & Annual Cost Tracker",
            description:
                "Sum up monthly subscriptions over 1, 3, and 5 years and compare monthly billing against annual plans with break-even months.",
            keywords: ["subscription calculator", "annual plan savings", "fixed cost tracker"],
        },
        ko: {
            title: "구독료·고정비 연간 비용 계산기",
            description:
                "월간 구독 서비스와 고정 지출을 합산해 1년·3년·5년 총액을 확인하고 월간 결제 대비 연간 플랜의 할인율을 비교하는 무료 도구입니다.",
            keywords: ["구독료 계산기", "고정비 계산", "연간 결제 비교"],
        },
        "zh-hans": {
            title: "订阅与固定支出年度成本计算器",
            description:
                "汇总每月订阅服务与固定开支的 1 年、3 年与 5 年累计总额，并对比按月付费与年付方案的折扣率及回本月数。",
            keywords: ["订阅费用计算", "固定支出统计", "年付优惠对比"],
        },
        "zh-hant": {
            title: "訂閱與固定支出年度成本計算器",
            description:
                "彙總每月訂閱服務與固定開支的 1 年、3 年與 5 年累計總額，並對比按月付費與年付方案的折扣率及回本月數。",
            keywords: ["訂閱費用計算", "固定支出統計", "年付優惠對比"],
        },
        ru: {
            title: "Калькулятор подписок и трат за год",
            description:
                "Подсчитайте общую стоимость ежемесячных подписок за 1, 3 и 5 лет и сравните помесячную оплату с годовым тарифом.",
            keywords: ["калькулятор подписок", "стоимость подписок за год", "годовой тариф"],
        },
    },
    "/room-size-calculator": {
        ja: {
            title: "畳・平米(㎡)・坪 換算＆間取り計算機",
            description:
                "部屋の広さ（畳・平米㎡・坪）を江戸間・京間・不動産標準ごとに相互換算し、ベッドやデスクを置いた後の有効スペースも即座に計算できる無料引っ越しツールです。",
            keywords: ["畳 平米 換算", "坪 平米 計算", "間取り 広さ 計算"],
        },
        en: {
            title: "Tatami, Sqm & Tsubo Room Converter",
            description:
                "Convert Japanese room sizes between tatami mats (Edoma/Kyoma/Standard), square meters, and tsubo, with remaining space after furniture.",
            keywords: ["tatami to sqm", "tsubo converter", "room size calculator"],
        },
        ko: {
            title: "다다미·제곱미터(㎡)·평수 환산 계산기",
            description:
                "방 넓이(다다미·㎡·평)를 규격별로 상호 환산하고 침대나 책상 등 가구를 배치한 뒤 남는 유효 공간을 즉시 계산하는 무료 이사 도구입니다.",
            keywords: ["평수 계산기", "제곱미터 평 환산", "다다미 넓이"],
        },
        "zh-hans": {
            title: "榻榻米、平方米与坪数换算计算器",
            description:
                "支持江户间、京间与日本不动产标准下的榻榻米、平方米（㎡）及坪数互转，并可扣除床铺书桌面积估算剩余可用空间。",
            keywords: ["榻榻米换算", "平方米转坪", "房间面积计算"],
        },
        "zh-hant": {
            title: "榻榻米、平方公尺與坪數換算計算器",
            description:
                "支援江戶間、京間與日本不動產標準下的榻榻米、平方公尺（㎡）及坪數互轉，並可扣除床鋪書桌面積估算剩餘可用空間。",
            keywords: ["榻榻米換算", "平方公尺轉坪", "房間面積計算"],
        },
        ru: {
            title: "Конвертер площади: татами, м² и цубо",
            description:
                "Переводите площадь комнаты между татами, квадратными метрами и цубо с учётом свободного места после расстановки мебели.",
            keywords: ["конвертер площади", "татами в м2", "цубо в м2"],
        },
    },
    "/moving-cost-calculator": {
        ja: {
            title: "引っ越し初期費用・適正家賃計算機",
            description:
                "家賃・敷金・礼金・仲介手数料・引越し業者費用・家具家電費から新生活の初期費用総額を一括試算し、手取り月収に対する適正家賃の目安もチェックできる無料シミュレーターです。",
            keywords: ["引っ越し 初期費用 計算", "適正家賃", "賃貸 初期費用 シミュレーション"],
        },
        en: {
            title: "Moving Cost & Rent Calculator",
            description:
                "Estimate total upfront rental moving costs including deposit, key money, brokerage fee, movers, and furniture, plus check rent-to-income ratio.",
            keywords: ["moving cost calculator", "rent affordability", "rental initial cost"],
        },
        ko: {
            title: "이사 초기 비용 및 적정 월세 계산기",
            description:
                "월세, 보증금, 사례금, 중개수수료, 이사 및 가구 비용을 합산해 이사 초기 총비용과 실수령액 대비 적정 주거비 비율을 계산합니다.",
            keywords: ["이사 비용 계산기", "적정 월세", "초기 주거비"],
        },
        "zh-hans": {
            title: "搬家初期费用与合理房租计算器",
            description:
                "根据房租、押金、礼金、中介费、搬家及家具家电预算一键估算搬家总费用，并检查房租占税后月收入的比例是否合理。",
            keywords: ["搬家费用计算", "合理房租", "租房初期费用"],
        },
        "zh-hant": {
            title: "搬家初期費用與合理房租計算機",
            description:
                "根據房租、押金、禮金、仲介費、搬家及家具家電預算一鍵估算搬家總費用，並檢查房租佔實領月薪的比例是否合理。",
            keywords: ["搬家費用計算", "合理房租", "租屋初期費用"],
        },
        ru: {
            title: "Калькулятор переезда и аренды",
            description:
                "Рассчитайте общие стартовые затраты на аренду, депозит, комиссию, переезд и мебель, а также проверьте долю аренды от дохода.",
            keywords: ["калькулятор переезда", "стоимость аренды", "бюджет переезда"],
        },
    },
    "/sns-post-checker": {
        ja: {
            title: "SNS投稿文字数・ハッシュタグ整理ツール",
            description:
                "X (Twitter)・Threads・Instagram・TikTok・YouTube概要欄の文字数上限や全角半角ウェイト、ハッシュタグの重複・個数をリアルタイムで確認・整理できる無料ツールです。",
            keywords: ["X 文字数 カウント", "SNS 文字数", "ハッシュタグ 重複 削除"],
        },
        en: {
            title: "SNS Post Character & Hashtag Checker",
            description:
                "Check remaining character limits for X (Twitter), Threads, Instagram, TikTok, and YouTube, extract hashtags, and remove duplicates in one click.",
            keywords: ["x character counter", "sns post checker", "hashtag deduplicator"],
        },
        ko: {
            title: "SNS 게시물 글자 수 및 해시태그 정리기",
            description:
                "X(트위터), Threads, Instagram, TikTok, YouTube 설명란의 글자 수 제한과 해시태그 중복 여부를 실시간으로 확인하고 정리합니다.",
            keywords: ["SNS 글자수", "X 글자수", "해시태그 중복 제거"],
        },
        "zh-hans": {
            title: "SNS发帖字数与标签整理工具",
            description:
                "实时检查 X (Twitter)、Threads、Instagram、TikTok、YouTube 简介的字数上限与全半角权重，并一键提取和去重话题标签。",
            keywords: ["SNS字数统计", "X字数限制", "标签去重"],
        },
        "zh-hant": {
            title: "SNS發文字數與標籤整理工具",
            description:
                "即時檢查 X (Twitter)、Threads、Instagram、TikTok、YouTube 簡介的字數上限與全半形權重，並一鍵擷取與去除重複標籤。",
            keywords: ["SNS字數統計", "X字數限制", "標籤去重"],
        },
        ru: {
            title: "Счётчик символов для соцсетей",
            description:
                "Проверяйте лимиты символов для X (Twitter), Threads, Instagram, TikTok и YouTube, извлекайте хэштеги и удаляйте дубликаты.",
            keywords: ["счетчик символов", "лимит X", "хэштеги"],
        },
    },
    "/thumbnail-maker": {
        ja: {
            title: "被写体検出サムネイル作成ツール",
            description:
                "写真内の人物やモノをブラウザ内AIで自動検出し、文字を被写体の裏面に回り込ませて立体的なYouTube・SNSサムネイルを作成・PNG保存できる無料ツールです。",
            keywords: ["サムネイル 作成", "文字 裏 回り込み", "YouTube サムネイル メーカー"],
        },
        en: {
            title: "Text Behind Subject Thumbnail Maker",
            description:
                "Place custom-font text behind people or objects using local AI depth detection. Create 3D YouTube and social thumbnails privately in your browser.",
            keywords: ["text behind subject", "youtube thumbnail maker", "ai depth thumbnail"],
        },
        ko: {
            title: "피사체 뒤 텍스트 썸네일 제작기",
            description:
                "사진 속 인물과 사물을 브라우저 AI로 자동 감지해 텍스트를 피사체 뒤로 배치하는 입체 썸네일 제작 도구입니다.",
            keywords: ["피사체 뒤 텍스트", "썸네일 제작", "유튜브 썸네일"],
        },
        "zh-hans": {
            title: "主体后置文字缩略图制作工具",
            description:
                "使用浏览器本地AI自动识别照片中的人物或物体，将自定义字体标题置于主体背后，轻松制作立体封面缩略图。",
            keywords: ["主体后置文字", "缩略图制作", "YouTube封面"],
        },
        "zh-hant": {
            title: "主體後置文字縮圖製作工具",
            description:
                "使用瀏覽器本地AI自動偵測照片中的人物或物體，將自訂字體標題置於主體背後，輕鬆製作高畫質立體YouTube與SNS封面縮圖。",
            keywords: ["主體後置文字", "縮圖製作", "YouTube封面"],
        },
        ru: {
            title: "Текст за объектом: конструктор",
            description:
                "Определяйте людей и объекты на фото с помощью локального ИИ и размещайте текст за ними для объемных обложек YouTube.",
            keywords: ["текст за объектом", "обложка youtube", "конструктор"],
        },
    },
    "/wareki-converter": {
        ja: {
            title: "和暦・西暦・年齢・卒業年 変換ツール",
            description:
                "西暦と和暦（令和・平成・昭和・大正・明治）を相互変換し、今年の年齢・干支・小学校から大学までの入学・卒業年度一覧を履歴書作成向けに一括計算できる無料ツールです。",
            keywords: ["和暦 西暦 変換", "入学 卒業年 早見表", "履歴書 年号 計算"],
        },
        en: {
            title: "Japanese Era & Graduation Converter",
            description:
                "Convert Western years and Japanese eras (Reiwa, Heisei, Showa, Taisho, Meiji) with age, zodiac, and school graduation year timeline.",
            keywords: ["japanese era converter", "wareki to seireki", "graduation year"],
        },
        ko: {
            title: "일본 연호·서기·졸업 연도 변환기",
            description:
                "서기와 일본 연호(레이와·헤이세이·쇼와·다이쇼·메이지)를 상호 변환하고 나이·띠·학력 연표를 한 번에 계산합니다.",
            keywords: ["일본 연호 변환", "서기 연호", "졸업 연도"],
        },
        "zh-hans": {
            title: "日本年号·公历·毕业年份转换器",
            description:
                "互转公历与日本年号（令和、平成、昭和、大正、明治），并一键计算年龄、生肖与小学至大学入学毕业年份表。",
            keywords: ["日本年号转换", "公历转和历", "毕业年份"],
        },
        "zh-hant": {
            title: "日本年號·西元·畢業年份轉換器",
            description:
                "互轉西元與日本年號（令和、平成、昭和、大正、明治），並一鍵計算年齡、生肖與小學至大學入學畢業年份表。",
            keywords: ["日本年號轉換", "西元轉和曆", "畢業年份"],
        },
        ru: {
            title: "Конвертер японских эр и лет",
            description:
                "Конвертируйте григорианский год и японские эры (Рэйва, Хэйсэй, Сёва) с расчётом возраста, знака зодиака и годов выпуска.",
            keywords: ["японские эры", "конвертер лет", "возраст"],
        },
    },
    "/schedule-text": {
        ja: {
            title: "日程調整テキスト一括生成ツール",
            description:
                "直近のカレンダー日付と時間帯をタップするだけで、ビジネス敬語・カジュアル・配信コラボ向けの「◯月◯日(火) 19:00〜21:00」候補リストを一括生成・コピーできる無料ツールです。",
            keywords: ["日程調整 テンプレート", "候補日 作成", "スケジュール 調整 文面"],
        },
        en: {
            title: "Schedule Candidate Text Generator",
            description:
                "Tap upcoming dates and time slots to instantly generate and copy polite or casual meeting scheduling messages with weekdays.",
            keywords: ["schedule text generator", "meeting dates", "availability message"],
        },
        ko: {
            title: "일정 조율 메시지 일괄 생성기",
            description:
                "달력에서 날짜와 시간대를 탭해 비즈니스·캐주얼·방송 일정 조율용 후보 날짜 메시지를 즉시 생성하고 복사합니다.",
            keywords: ["일정 조율", "후보 날짜 생성", "미팅 메시지"],
        },
        "zh-hans": {
            title: "日程协调文本一键生成工具",
            description:
                "只需点击近期日历日期与时间段，即可一键生成带星期的商务敬语、休闲对话或直播联动日程协调候选文本并免费复制使用。",
            keywords: ["日程协调", "候选日期", "预约文本"],
        },
        "zh-hant": {
            title: "行程協調文字一鍵產生工具",
            description:
                "只需點擊近期日曆日期與時段，即可一鍵產生附帶星期的商務敬語、輕鬆對話或直播連動行程協調候選文字並免費複製使用。",
            keywords: ["行程協調", "候選日期", "預約文字"],
        },
        ru: {
            title: "Генератор текста для выбора даты",
            description:
                "Выбирайте ближайшие даты и время в один клик, чтобы быстро сформировать и скопировать сообщение для согласования встречи.",
            keywords: ["согласование даты", "шаблон встречи", "расписание"],
        },
    },
    "/watermark-maker": {
        ja: {
            title: "画像透かし（ウォーターマーク）一括入れ",
            description:
                "画像に「無断転載禁止」「SAMPLE」「提出専用」などの透かし文字を斜めタイルや角配置でブラウザ完結で追加し、PNG/JPEGまたはZIPで一括保存できる無料ツールです。",
            keywords: ["画像 透かし", "ウォーターマーク 一括", "無断転載禁止 透かし"],
        },
        en: {
            title: "Batch Image Watermark Maker",
            description:
                "Add diagonal tiled or corner text watermarks to multiple PNG, JPEG, and WebP images privately in your browser and download individually or as ZIP.",
            keywords: ["image watermark", "batch watermark", "add watermark online"],
        },
        ko: {
            title: "이미지 워터마크 일괄 삽입기",
            description:
                "여러 PNG·JPEG·WebP 이미지에 대각선 타일이나 모서리 텍스트 워터마크를 브라우저에서 안전하게 추가하고 ZIP으로 일괄 저장합니다.",
            keywords: ["이미지 워터마크", "워터마크 일괄", "불펌 방지"],
        },
        "zh-hans": {
            title: "图片批量加水印工具",
            description:
                "在浏览器本地为多张PNG、JPEG、WebP图片添加斜向平铺或角落文字水印，支持批量处理并打包为ZIP安全下载。",
            keywords: ["图片加水印", "批量水印", "防盗图水印"],
        },
        "zh-hant": {
            title: "圖片批次加浮水印工具",
            description:
                "在瀏覽器本機為多張PNG、JPEG、WebP圖片加上斜向平鋪或角落文字浮水印，支援批次處理並打包為ZIP安全下載。",
            keywords: ["圖片浮水印", "批次浮水印", "防盜圖浮水印"],
        },
        ru: {
            title: "Пакетное добавление водяных знаков",
            description:
                "Добавляйте текстовые водяные знаки плиткой или в угол сразу на несколько изображений локально в браузере и скачивайте ZIP-архивом.",
            keywords: ["водяной знак", "водяные знаки на фото", "защита фото"],
        },
    },
    "/pii-masker": {
        ja: {
            title: "個人情報マスク・匿名化ツール",
            description:
                "AIやチャットに文章・ログを貼り付ける前に、メールアドレス・電話番号・IPアドレス・郵便番号・URLをブラウザ内で自動検出し、安全に伏せ字・匿名化できる無料ツールです。",
            keywords: ["個人情報 マスク", "匿名化 ツール", "AI 個人情報 伏せ字"],
        },
        en: {
            title: "PII Masker & Text Anonymizer",
            description:
                "Automatically detect and mask emails, phone numbers, IP addresses, postal codes, and URLs locally in your browser before pasting into AI or chats.",
            keywords: ["pii masker", "text anonymizer", "redact personal info"],
        },
        ko: {
            title: "개인정보 마스킹·익명화 도구",
            description:
                "AI나 채팅에 붙여넣기 전 이메일·전화번호·IP 주소·우편번호·URL을 브라우저에서 자동 감지해 안전하게 가려주는 무료 익명화 도구입니다.",
            keywords: ["개인정보 마스킹", "텍스트 익명화", "AI 개인정보 보호"],
        },
        "zh-hans": {
            title: "个人信息脱敏与匿名化工具",
            description:
                "在粘贴到AI或聊天窗口前，于浏览器本地自动检测邮箱、电话、IP地址、邮编和URL并一键脱敏替换为占位符或星号。",
            keywords: ["信息脱敏", "文本匿名化", "AI隐私保护"],
        },
        "zh-hant": {
            title: "個人資訊去識別化與遮罩工具",
            description:
                "在貼到AI或聊天視窗前，於瀏覽器本機自動偵測電子郵件、電話、IP位址、郵遞區號與URL並一鍵遮罩為星號或標籤。",
            keywords: ["個資遮罩", "去識別化", "AI隱私保護"],
        },
        ru: {
            title: "Маскировка персональных данных",
            description:
                "Автоматически скрывайте email, телефоны, IP-адреса и URL локально в браузере перед отправкой текста в ИИ или чат.",
            keywords: ["маскировка данных", "анонимизация текста", "защита ПДн"],
        },
    },
    "/days-calculator": {
        ja: {
            title: "日数カウントダウン・営業日計算",
            description:
                "目標日までの残り日数や2つの日付間の総日数・週数・土日祝を除いた営業日数を即座に計算。条件URL共有にも対応した無料日数計算ツールです。",
            keywords: ["日数 計算", "あと何日 カウントダウン", "営業日 計算"],
        },
        en: {
            title: "Days Countdown & Business Days",
            description:
                "Calculate total days, weeks, and business days excluding weekends and holidays between two dates, with shareable URL links.",
            keywords: ["days calculator", "days countdown", "business days calculator"],
        },
        ko: {
            title: "날짜 디데이·영업일 계산기",
            description:
                "목표일까지 남은 일수나 두 날짜 사이의 총 일수·주수·주말과 공휴일을 제외한 영업일수를 즉시 계산하고 URL로 공유합니다.",
            keywords: ["디데이 계산기", "날짜 계산", "영업일 계산"],
        },
        "zh-hans": {
            title: "天数倒计时与工作日计算器",
            description:
                "即时计算两个日期之间的总天数、周数以及排除周末和节假日后的工作日天数，并支持通过链接分享当前计算条件。",
            keywords: ["天数计算", "倒计时", "工作日计算"],
        },
        "zh-hant": {
            title: "天數倒數與工作日計算機",
            description:
                "即時計算兩個日期之間的總天數、週數以及排除週末與國定假日後的工作日天數，並支援透過網址分享計算條件。",
            keywords: ["天數計算", "倒數計時", "工作日計算"],
        },
        ru: {
            title: "Калькулятор дней и рабочих дней",
            description:
                "Мгновенно рассчитайте количество календарных дней, недель и рабочих дней между двумя датами и поделитесь ссылкой.",
            keywords: ["калькулятор дней", "рабочие дни", "обратный отсчет"],
        },
    },
    "/color-picker": {
        ja: {
            title: "画像スポイト・配色抽出ツール",
            description:
                "手元の画像をクリックしてHEX・RGB・HSLカラーコードを瞬時に取得し、画像内の主要カラーパレットも自動抽出できる無料スポイトツールです。",
            keywords: ["画像 スポイト", "色 抽出", "カラーコード 取得"],
        },
        en: {
            title: "Image Color Picker & Extractor",
            description:
                "Click any pixel on an uploaded image to get HEX, RGB, and HSL codes and automatically extract a dominant color palette locally in your browser.",
            keywords: ["image color picker", "eyedropper online", "extract palette from image"],
        },
        ko: {
            title: "이미지 스포이드·색상 추출기",
            description:
                "이미지를 클릭해 HEX·RGB·HSL 색상 코드를 즉시 확인하고 이미지의 주요 색상 팔레트도 자동으로 추출하는 무료 스포이드 도구입니다.",
            keywords: ["이미지 색상 추출", "스포이드 도구", "컬러 코드"],
        },
        "zh-hans": {
            title: "图片取色器与主色调提取工具",
            description:
                "点击图片任意位置即可获取HEX、RGB、HSL颜色代码，并在浏览器本地自动提取图片的主要配色方案，一键复制即可使用。",
            keywords: ["图片取色器", "提取配色", "颜色代码"],
        },
        "zh-hant": {
            title: "圖片吸管取色與配色提取工具",
            description:
                "點擊圖片任意位置即可取得HEX、RGB、HSL色碼，並在瀏覽器本機自動提取圖片的主要配色方案，一鍵複製即可使用。",
            keywords: ["圖片取色器", "配色提取", "色碼查詢"],
        },
        ru: {
            title: "Пипетка и палитра из изображения",
            description:
                "Нажмите на любую точку изображения, чтобы получить HEX, RGB и HSL коды цвета и автоматически извлечь основную палитру.",
            keywords: ["пипетка цвета", "палитра из фото", "hex код цвета"],
        },
    },
    "/serp-preview": {
        ja: {
            title: "Google検索結果 (SERP) プレビュー",
            description:
                "記事タイトルとメタディスクリプションがPC・スマホのGoogle検索結果でどう表示・省略されるかをリアルタイムで確認できる無料SEOスニペットチェッカーです。",
            keywords: ["Google検索結果 プレビュー", "SERP チェッカー", "タイトル 文字数"],
        },
        en: {
            title: "Google SERP Snippet Preview Tool",
            description:
                "Preview how your page title and meta description appear in desktop and mobile Google search results and check truncation limits in real time.",
            keywords: ["serp preview", "google snippet simulator", "meta title length"],
        },
        ko: {
            title: "구글 검색결과 (SERP) 미리보기",
            description:
                "페이지 제목과 메타 설명이 PC·모바일 구글 검색 결과에서 어떻게 표시되고 생략되는지 실시간으로 확인하는 무료 SEO 스니펫 도구입니다.",
            keywords: ["구글 검색결과 미리보기", "SERP 미리보기", "메타 태그 길이"],
        },
        "zh-hans": {
            title: "Google搜索结果 (SERP) 预览工具",
            description:
                "实时预览网页标题与Meta描述在桌面端和手机端Google搜索结果中的展示效果，快速检查是否超出截断长度并一键复制标签。",
            keywords: ["SERP预览", "搜索结果预览", "SEO标题长度"],
        },
        "zh-hant": {
            title: "Google搜尋結果 (SERP) 預覽工具",
            description:
                "即時預覽網頁標題與Meta描述在桌機與手機版Google搜尋結果中的顯示效果，快速檢查是否超過截斷長度並一鍵複製標籤。",
            keywords: ["SERP預覽", "搜尋結果預覽", "SEO標題長度"],
        },
        ru: {
            title: "Предпросмотр сниппета Google (SERP)",
            description:
                "Проверяйте в реальном времени, как заголовок и meta description отображаются и обрезаются в поиске Google на ПК и смартфонах.",
            keywords: ["serp предпросмотр", "сниппет google", "длина title"],
        },
    },
    "/team-divider": {
        ja: {
            title: "チーム分け・順番シャッフルツール",
            description:
                "メンバー名を入力してワンタップで均等なチーム分けやランダムな発表順を決定できる無料ツールです。暗号学的乱数で公平にシャッフルします。",
            keywords: ["チーム分け ツール", "グループ分け ルーレット", "順番 シャッフル"],
        },
        en: {
            title: "Random Team Generator & Shuffler",
            description:
                "Split a list of names into balanced random teams or shuffle presentation order fairly in one click using browser cryptographic randomness.",
            keywords: ["team generator", "random team divider", "list shuffler"],
        },
        ko: {
            title: "팀 나누기·순서 셔플 도구",
            description:
                "참여자 이름을 입력해 원클릭으로 균등한 팀 배정이나 무작위 발표 순서를 결정할 수 있는 무료 암호학적 난수 셔플 도구입니다.",
            keywords: ["팀 나누기", "조 편성", "순서 정하기"],
        },
        "zh-hans": {
            title: "随机分组与顺序打乱工具",
            description:
                "输入成员名单即可一键均匀分配至多个小组，或使用浏览器加密随机数公平打乱发言与出场顺序并免费复制结果。",
            keywords: ["随机分组", "团队分配", "顺序打乱"],
        },
        "zh-hant": {
            title: "隨機分組與順序抽籤工具",
            description:
                "輸入成員名單即可一鍵均勻分配至多個組別，或使用瀏覽器加密隨機數公平打亂發言與出場順序並免費複製結果。",
            keywords: ["隨機分組", "團隊分配", "順序抽籤"],
        },
        ru: {
            title: "Генератор команд и порядка",
            description:
                "Разделите список участников на равные случайные команды или перемешайте порядок выступлений в один клик с криптографической случайностью.",
            keywords: ["разделить на команды", "случайный порядок", "генератор команд"],
        },
    },
    "/data-uri": {
        ja: {
            title: "画像 Base64 Data URI 変換ツール",
            description:
                "PNG・JPEG・SVG画像をHTML/CSS埋め込み用のBase64 Data URIへ相互変換し、CSSコードコピーやData URIからの画像プレビュー・保存ができる無料開発ツールです。",
            keywords: ["Data URI 変換", "画像 Base64 変換", "SVG Data URI"],
        },
        en: {
            title: "Image to Base64 Data URI Converter",
            description:
                "Convert PNG, JPEG, and SVG images to Base64 Data URIs for HTML/CSS embedding, copy snippets, or decode Data URIs back to downloadable images.",
            keywords: ["image to data uri", "base64 image converter", "svg data uri"],
        },
        ko: {
            title: "이미지 Base64 Data URI 변환기",
            description:
                "PNG·JPEG·SVG 이미지를 HTML/CSS 삽입용 Base64 Data URI로 변환하거나, Data URI 문자열을 이미지로 미리보고 저장할 수 있는 무료 도구입니다.",
            keywords: ["Data URI 변환", "이미지 Base64", "SVG Data URI"],
        },
        "zh-hans": {
            title: "图片与 Base64 Data URI 互转工具",
            description:
                "在浏览器本地将PNG、JPEG、SVG图片转换为HTML/CSS嵌入用Base64 Data URI并复制代码，或将Data URI还原为图片预览保存。",
            keywords: ["Data URI转换", "图片转Base64", "SVG Data URI"],
        },
        "zh-hant": {
            title: "圖片與 Base64 Data URI 互轉工具",
            description:
                "在瀏覽器本機將PNG、JPEG、SVG圖片轉換為HTML/CSS嵌入用Base64 Data URI並複製程式碼，或將Data URI還原為圖片預覽保存。",
            keywords: ["Data URI轉換", "圖片轉Base64", "SVG Data URI"],
        },
        ru: {
            title: "Конвертер в Base64 Data URI",
            description:
                "Преобразуйте PNG, JPEG и SVG в Base64 Data URI для HTML и CSS в один клик или декодируйте Data URI обратно в изображение для скачивания.",
            keywords: ["data uri конвертер", "картинка в base64", "svg data uri"],
        },
    },
};
export function getLocalizedRouteMeta(
    path: string,
    locale: SupportedLocale = "ja",
): LocalizedRouteMeta {
    const rawPath = path.replace(/^\/(?:en|ko|zh-hans|zh-hant|ru)(?=\/|$)/, "") || "/";
    const entry = ROUTE_TRANSLATIONS[rawPath];
    if (entry && entry[locale]) {
        return entry[locale];
    }
    if (entry && entry.ja) {
        return entry.ja;
    }
    return {
        title: "Web Tool",
        description: "Free online web tool for daily productivity.",
    };
}

