import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
    getPageMetadata,
    getPageJsonLd,
    routes,
    DEFAULT_OG_IMAGE,
    SITE_FAVICON,
    SITE_LOGO,
    SITE_TITLE,
    SITE_URL,
    PUBLISHER_NAME,
} from "../src/routes";
import {
    ALL_LOCALES,
    DEFAULT_LOCALE,
    SUPPORTED_LOCALES,
    getPathWithLocale,
    getHreflangLinks,
    getUiTranslations,
    registerAllRouteTranslations,
} from "../src/i18n/index";
import { ROUTE_TRANSLATIONS } from "../src/i18n/routeTranslations";

registerAllRouteTranslations(ROUTE_TRANSLATIONS);

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const distDirectory = path.resolve(scriptDirectory, "../dist");
const assetsDirectory = path.join(distDirectory, "assets");
const templatePath = path.join(distDirectory, "index.html");
const criticalCssPath = path.resolve(scriptDirectory, "../src/styles/critical.css");
const template = fs.readFileSync(templatePath, "utf8");

/**
 * CSSコメントを文字単位走査で安全に除去し、余白を圧縮する（CodeQL準拠・単一パス正規表現不使用）
 */
function minifyCssSafely(rawCss: string): string {
    let out = "";
    let i = 0;
    while (i < rawCss.length) {
        if (rawCss[i] === "/" && rawCss[i + 1] === "*") {
            const end = rawCss.indexOf("*/", i + 2);
            if (end === -1) break;
            i = end + 2;
            continue;
        }
        out += rawCss[i];
        i++;
    }
    return out
        .replace(/\r?\n/g, " ")
        .replace(/\s+/g, " ")
        .replace(/\s*([{:;,}])\s*/g, "$1")
        .replace(/;}/g, "}")
        .trim();
}

/**
 * HTML内の既存 <link rel="modulepreload" ...> タグを文字単位走査で安全に除去する（CodeQL準拠・単一パス正規表現不使用）
 */
function removeModulePreloadTags(rawHtml: string): string {
    let out = "";
    let i = 0;
    const target = '<link rel="modulepreload"';
    while (i < rawHtml.length) {
        if (rawHtml.slice(i, i + target.length) === target) {
            const end = rawHtml.indexOf(">", i + target.length);
            if (end === -1) break;
            i = end + 1;
            while (
                i < rawHtml.length &&
                (rawHtml[i] === "\r" || rawHtml[i] === "\n" || rawHtml[i] === " " || rawHtml[i] === "\t")
            ) {
                i++;
            }
            continue;
        }
        out += rawHtml[i];
        i++;
    }
    return out;
}

const assetFiles = fs.existsSync(assetsDirectory)
    ? fs.readdirSync(assetsDirectory)
    : [];

const mainCssFile = assetFiles.find(
    (file) => file.startsWith("index-") && file.endsWith(".css"),
);

const mainJsFile = assetFiles.find(
    (file) => file.startsWith("index-") && file.endsWith(".js"),
);
const runtimeJsFile = assetFiles.find(
    (file) => file.startsWith("rolldown-runtime-") && file.endsWith(".js"),
);
const budouxJsFile = assetFiles.find(
    (file) => file.startsWith("BudouX-") && file.endsWith(".js"),
);

let baseTemplate = removeModulePreloadTags(template);

// src/styles/critical.css を全ルートHTMLの <style id="ba-tools-critical-css"> へ自動共通インライン埋め込み
if (fs.existsSync(criticalCssPath)) {
    const minifiedCritical = minifyCssSafely(fs.readFileSync(criticalCssPath, "utf8"));
    const styleStart = '<style id="ba-tools-critical-css">';
    const styleEnd = "</style>";
    const startIdx = baseTemplate.indexOf(styleStart);
    if (startIdx !== -1) {
        const endIdx = baseTemplate.indexOf(styleEnd, startIdx + styleStart.length);
        if (endIdx !== -1) {
            baseTemplate =
                baseTemplate.slice(0, startIdx) +
                `${styleStart}${minifiedCritical}${styleEnd}` +
                baseTemplate.slice(endIdx + styleEnd.length);
        }
    }
}

if (mainCssFile) {
    const originalLinkVariants = [
        `<link rel="stylesheet" crossorigin href="/assets/${mainCssFile}">`,
        `<link rel="stylesheet" href="/assets/${mainCssFile}">`,
    ];
    const asyncCssMarkup = `<link rel="stylesheet" href="/assets/${mainCssFile}" media="print" onload="this.media='all'" />\n  <noscript><link rel="stylesheet" href="/assets/${mainCssFile}"></noscript>`;
    for (const variant of originalLinkVariants) {
        if (baseTemplate.includes(variant)) {
            const index = baseTemplate.indexOf(variant);
            baseTemplate =
                baseTemplate.slice(0, index) +
                asyncCssMarkup +
                baseTemplate.slice(index + variant.length);
            break;
        }
    }
}

if (mainJsFile) {
    const scriptTagVariants = [
        `<script type="module" crossorigin src="/assets/${mainJsFile}"></script>`,
        `<script type="module" src="/assets/${mainJsFile}"></script>`,
    ];
    for (const variant of scriptTagVariants) {
        if (baseTemplate.includes(variant)) {
            const index = baseTemplate.indexOf(variant);
            baseTemplate =
                baseTemplate.slice(0, index) +
                baseTemplate.slice(index + variant.length);
            const bodyCloseTag = "</body>";
            const bodyIndex = baseTemplate.indexOf(bodyCloseTag);
            if (bodyIndex !== -1) {
                baseTemplate =
                    baseTemplate.slice(0, bodyIndex) +
                    `  ${variant}\n` +
                    baseTemplate.slice(bodyIndex);
            }
            break;
        }
    }
}

const ROUTE_CHUNK_PREFIX: Record<string, string> = {
    "/": "Home",
    "/calculator": "Calculator",
    "/qr_code": "QrGenerator",
    "/password-generator": "PasswordGenerator",
    "/lottery": "Lottery",
    "/image-editor": "ImageEditor",
    "/video-compressor": "VideoCompressor",
    "/charset-converter": "CharsetConverter",
    "/access-info": "AccessInfo",
    "/ogp-checker": "OgpChecker",
    "/seo-checker": "SeoChecker",
    "/exif-frame": "ExifFrameGenerator",
    "/exif-editor": "ExifEditor",
    "/transparent-bg": "TransparentBg",
    "/timer": "TimerStopwatch",
    "/privacy": "PrivacyPolicy",
    "/credits": "Credits",
    "/hyperfocal": "Hyperfocal",
    "/headphone-driveability": "HeadphoneDriveability",
    "/text-converter": "TextConverter",
    "/exposure-calculator": "ExposureCalculator",
    "/timelapse-calculator": "TimelapseCalculator",
    "/bpm-calculator": "BpmCalculator",
    "/json-formatter": "JsonFormatter",
    "/word-counter": "WordCounter",
    "/tier-maker": "TierMaker",
    "/sitemap-visualizer": "SitemapVisualizer",
    "/mosaic-art": "MosaicArt",
    "/ar-camera": "ArCameraOverlay",
    "/photo-composite": "PhotoComposite",
    "/sns-profile-maker": "SnsProfileMaker",
    "/sns-announcement-maker": "SnsAnnouncementMaker",
    "/pdf-studio": "PdfStudio",
    "/split-bill": "SplitBill",
    "/table-converter": "TableConverter",
    "/text-diff": "TextDiff",
    "/price-compare": "PriceCompare",
    "/age-era-table": "AgeEraTable",
    "/sns-avatar-checker": "SnsAvatarChecker",
    "/obs-overlay": "ObsOverlay",
    "/sns-style-analyzer": "SnsStyleAnalyzer",
    "/sns-wrapped": "SnsWrapped",
    "/best-shots-collage": "BestShotsCollage",
    "/youtube-thumbnail": "YouTubeThumbnailViewer",
    "/healing-sound": "HealingSound",
    "/video-editor": "VideoEditor",
    "/image-padding": "ImagePadding",
    "/rss-checker": "RssChecker",
    "/color-palette": "ColorPalette",
    "/emoji-generator": "EmojiGenerator",
    "/screenshot-mockup": "ScreenshotMockup",
    "/unit-converter": "UnitConverter",
    "/favicon-generator": "FaviconGenerator",
    "/video-to-audio": "VideoToAudio",
    "/date-timezone-calculator": "DateTimezoneCalculator",
    "/gif-maker": "GifMaker",
    "/signature-pad": "SignaturePad",
    "/audio-device-test": "AudioDeviceTest",
    "/regex-tester": "RegexTester",
    "/font-preview": "FontPreview",
    "/contrast-checker": "ContrastChecker",
    "/screen-test": "ScreenTest",
    "/image-compressor": "ImageCompressor",
    "/id-photo-maker": "IdPhotoMaker",
    "/pdf-compressor": "PdfCompressor",
    "/encoder-decoder": "EncoderDecoder",
    "/compound-calculator": "CompoundCalculator",
    "/screen-recorder": "ScreenRecorder",
    "/resume-builder": "ResumeBuilder",
    "/psd-converter": "PsdConverter",
    "/keyboard-mouse-test": "KeyboardMouseTest",
    "/fps-test": "FpsTest",
    "/gamepad-test": "GamepadTest",
    "/salary-calculator": "SalaryCalculator",
    "/tax-calculator": "TaxCalculator",
    "/reaction-test": "ReactionTest",
    "/wage-converter": "WageConverter",
    "/image-converter": "ImageConverter",
    "/image-blur": "ImageBlur",
    "/loan-calculator": "LoanCalculator",
    "/image-resize": "ImageResize",
    "/svg-converter": "SvgConverter",
    "/invoice-maker": "InvoiceMaker",
    "/cron-builder": "CronBuilder",
    "/markdown-editor": "MarkdownEditor",
    "/color-converter": "ColorConverter",
    "/sql-formatter": "SqlFormatter",
    "/bmi-calculator": "BmiCalculator",
    "/text-list-tools": "TextListTools",
    "/time-calculator": "TimeCalculator",
    "/work-hours-calculator": "WorkHoursCalculator",
    "/percentage-calculator": "PercentageCalculator",
    "/sleep-calculator": "SleepCalculator",
    "/download-time-calculator": "DownloadTimeCalculator",
    "/revolving-calculator": "RevolvingCalculator",
    "/dividend-calculator": "DividendCalculator",
    "/electricity-calculator": "ElectricityCalculator",
    "/split-bill-calculator": "SplitBillCalculator",
    "/image-cropper": "ImageCropper",
    "/audio-cutter": "AudioCutter",
    "/fuel-calculator": "FuelCalculator",
    "/uuid-generator": "UuidGenerator",
    "/gacha-probability": "GachaProbability",
    "/exif-remover": "ExifRemover",
    "/utm-builder": "UtmBuilder",
    "/css-generator": "CssGenerator",
    "/complete-calculator": "CompCompleteCalculator",
    "/resignation-calculator": "ResignationCalculator",
    "/point-calculator": "PointCalculator",
    "/subscription-calculator": "SubscriptionCalculator",
    "/room-size-calculator": "RoomSizeCalculator",
    "/moving-cost-calculator": "MovingCostCalculator",
    "/sns-post-checker": "SnsPostChecker",
    "/thumbnail-maker": "ThumbnailMaker",
    "/wareki-converter": "WarekiConverter",
    "/schedule-text": "ScheduleText",
    "/watermark-maker": "WatermarkMaker",
    "/pii-masker": "PiiMasker",
    "/days-calculator": "DaysCalculator",
    "/color-picker": "ColorPicker",
    "/serp-preview": "SerpPreview",
    "/team-divider": "TeamDivider",
    "/data-uri": "DataUriConverter",
};

function findRouteChunk(routePath: string): string | undefined {
    const prefix = ROUTE_CHUNK_PREFIX[routePath];
    if (!prefix) return undefined;
    return assetFiles.find(
        (file) => file.startsWith(`${prefix}-`) && file.endsWith(".js"),
    );
}

/**
 * 静的 ESM import (`from"./..."`, `from "./..."`, `import"./..."`, `import "./..."`) を
 * 正規表現を使わず文字走査で再帰収集し、3段ウォーターフォール (Network dependency tree) を1往復へ平坦化する。
 * 動的 import(`import("./...")`) は括弧を持つため対象外となり、遅延ロード資産は先読みしない。
 */
const directStaticImportsCache = new Map<string, string[]>();

function scanDirectStaticChunkImports(chunkFile: string): string[] {
    const cached = directStaticImportsCache.get(chunkFile);
    if (cached) return cached;
    const fullPath = path.join(assetsDirectory, chunkFile);
    if (!fs.existsSync(fullPath)) {
        directStaticImportsCache.set(chunkFile, []);
        return [];
    }
    const source = fs.readFileSync(fullPath, "utf8");
    const found: string[] = [];
    const markers = ['from"./', 'from "./', 'import"./', 'import "./'];
    for (const marker of markers) {
        let pos = 0;
        while (true) {
            const idx = source.indexOf(marker, pos);
            if (idx === -1) break;
            const start = idx + marker.length;
            const end = source.indexOf('"', start);
            if (end === -1) break;
            const dep = source.slice(start, end);
            if (dep.endsWith(".js") && !dep.includes("/") && !found.includes(dep)) {
                found.push(dep);
            }
            pos = end + 1;
        }
    }
    directStaticImportsCache.set(chunkFile, found);
    return found;
}

function collectStaticChunkPreloads(entryChunks: Array<string | undefined>): string[] {
    const visited: string[] = [];
    const queue: string[] = [];
    for (const entry of entryChunks) {
        if (entry && !queue.includes(entry)) queue.push(entry);
    }
    while (queue.length > 0) {
        const current = queue.shift()!;
        if (visited.includes(current)) continue;
        if (!fs.existsSync(path.join(assetsDirectory, current))) continue;
        visited.push(current);
        for (const dep of scanDirectStaticChunkImports(current)) {
            if (!visited.includes(dep) && !queue.includes(dep)) {
                queue.push(dep);
            }
        }
    }
    return visited;
}

function escapeAttribute(value: string): string {
    return value.replace(/[&<>"']/g, (character) => {
        const entities: Record<string, string> = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;",
        };
        return entities[character];
    });
}

const SEO_START_MARKER = "<!-- BA_TOOLS_SEO_START -->";
const SEO_END_MARKER = "<!-- BA_TOOLS_SEO_END -->";

/**
 * テンプレート内の開始〜終了マーカー間（マーカー自身を含む）を正規表現を使わず置換する
 */
function replaceBetweenMarkers(
    source: string,
    startMarker: string,
    endMarker: string,
    replacement: string,
): string {
    const startIndex = source.indexOf(startMarker);
    const endIndex = source.indexOf(endMarker);
    if (startIndex === -1 || endIndex === -1 || endIndex < startIndex) {
        throw new Error(
            `Required template markers not found: ${startMarker} ... ${endMarker}`,
        );
    }
    return (
        source.slice(0, startIndex) +
        replacement +
        source.slice(endIndex + endMarker.length)
    );
}

/**
 * 固定文字列の最初の出現位置を正規表現を使わず置換する
 */
function replaceExact(
    source: string,
    target: string,
    replacement: string,
): string {
    const index = source.indexOf(target);
    if (index === -1) {
        throw new Error(`Required template target not found: ${target}`);
    }
    return (
        source.slice(0, index) +
        replacement +
        source.slice(index + target.length)
    );
}

let totalGeneratedPages = 0;

const withTrailingSlashUrl = (url: string): string => (url.endsWith("/") ? url : `${url}/`);

for (const route of routes) {
    const routeChunk = findRouteChunk(route.path);
    const hreflangLinks = getHreflangLinks(route.path, SITE_URL);
    const isNoindex = route.path === "/404";

    for (const locale of ALL_LOCALES) {
        const metadata = getPageMetadata(route.path, locale);
        const canonicalUrl = withTrailingSlashUrl(metadata.url);
        const jsonLd = getPageJsonLd(route.path, locale);

        const tags = [
            `<title>${escapeAttribute(metadata.title)}</title>`,
            `<meta name="description" content="${escapeAttribute(metadata.description)}" />`,
            `<link rel="canonical" href="${escapeAttribute(canonicalUrl)}" />`,
            ...hreflangLinks.map(
                (l) => `<link rel="alternate" hreflang="${l.lang}" href="${escapeAttribute(withTrailingSlashUrl(l.href))}" />`,
            ),
            '<link rel="sitemap" type="application/xml" title="Sitemap" href="https://tools.blossomsarchive.com/sitemap.xml" />',
            '<link rel="alternate" type="text/plain" href="https://tools.blossomsarchive.com/llms.txt" title="LLMs Text" />',
            '<link rel="alternate" type="text/plain" href="https://tools.blossomsarchive.com/llms-full.txt" title="LLMs Full Documentation" />',
            '<link rel="ard" type="application/ai-catalog+json" href="https://tools.blossomsarchive.com/.well-known/ard.json" />',
            '<meta name="theme-color" content="#4f46e5" />',
            isNoindex
                ? '<meta name="robots" content="noindex, nofollow" />'
                : '<meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1" />',
            '<meta name="format-detection" content="telephone=no" />',
            `<meta name="author" content="${escapeAttribute(PUBLISHER_NAME)}" />`,
            metadata.keywords && metadata.keywords.length > 0
                ? `<meta name="keywords" content="${escapeAttribute(metadata.keywords.join(", "))}" />`
                : "",
            `<link rel="icon" href="${escapeAttribute(SITE_FAVICON)}" />`,
            `<link rel="apple-touch-icon" href="${escapeAttribute(SITE_LOGO)}" />`,
            '<link rel="manifest" href="/manifest.webmanifest" />',
            '<meta property="og:type" content="website" />',
            `<meta property="og:site_name" content="${escapeAttribute(SITE_TITLE)}" />`,
            `<meta property="og:locale" content="${escapeAttribute(metadata.ogLocale)}" />`,
            `<meta property="og:title" content="${escapeAttribute(metadata.title)}" />`,
            `<meta property="og:description" content="${escapeAttribute(metadata.description)}" />`,
            `<meta property="og:url" content="${escapeAttribute(canonicalUrl)}" />`,
            `<meta property="og:image" content="${escapeAttribute(DEFAULT_OG_IMAGE)}" />`,
            '<meta property="og:image:width" content="192" />',
            '<meta property="og:image:height" content="192" />',
            `<meta property="og:image:alt" content="${escapeAttribute(metadata.title)}" />`,
            '<meta name="twitter:card" content="summary" />',
            `<meta name="twitter:title" content="${escapeAttribute(metadata.title)}" />`,
            `<meta name="twitter:description" content="${escapeAttribute(metadata.description)}" />`,
            `<meta name="twitter:image" content="${escapeAttribute(DEFAULT_OG_IMAGE)}" />`,
        ]
            .filter(Boolean)
            .join("\n  ");

        let withSeo = replaceBetweenMarkers(
            baseTemplate,
            SEO_START_MARKER,
            SEO_END_MARKER,
            tags,
        );

        // 各言語ごとの <html lang="..."> を設定
        withSeo = replaceExact(
            withSeo,
            '<html lang="ja">',
            `<html lang="${escapeAttribute(metadata.langTag)}">`,
        );

        const suffix = " | BlossomsArchive Tools";
        const cleanTitle = metadata.title.endsWith(suffix)
            ? metadata.title.slice(0, -suffix.length)
            : metadata.title;

        const initialShell = `<div id="root"><div style="min-height:100dvh;display:flex;flex-direction:column;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif"><header style="height:4rem;border-bottom:1px solid rgba(128,128,128,0.2);display:flex;align-items:center;padding:0 1rem;gap:0.75rem"><span style="font-weight:800;font-size:1.125rem">BlossomsArchive Tools</span></header><main style="flex:1;max-width:64rem;width:100%;margin:0 auto;padding:1.5rem 1rem"><h1 class="ba-sr-only">${escapeAttribute(metadata.title)}</h1><div style="background:rgba(128,128,128,0.08);border:1px solid rgba(128,128,128,0.15);border-radius:1rem;padding:1.5rem;display:flex;flex-direction:column;gap:1rem"><h2 style="font-size:1.75rem;font-weight:800;margin:0;line-height:1.35;contain:layout style">${escapeAttribute(cleanTitle)}</h2><p style="font-size:1rem;opacity:0.95;margin:0;line-height:1.75;contain:layout style">${escapeAttribute(metadata.description)}</p><div style="height:140px;background:rgba(128,128,128,0.05);border-radius:0.75rem;border:1px dashed rgba(128,128,128,0.2)"></div></div></main></div></div>`;

        let html = replaceExact(
            withSeo,
            '<div id="root"></div>',
            initialShell,
        );

        // FCP/LCP最優先化: メインバンドル・ランタイム・該当ページ専用チャンク＋静的ESM依存サブチャンクを並列先読みしウォーターフォールを解消
        const preloadChunks = collectStaticChunkPreloads([
            runtimeJsFile,
            mainJsFile,
            routeChunk,
        ]);
        const modulePreloadList = preloadChunks.map(
            (chunk) => `<link rel="modulepreload" crossorigin href="/assets/${escapeAttribute(chunk)}" />`,
        );

        const jsonLdTag = `<script type="application/ld+json" id="ba-tools-global-jsonld">${JSON.stringify(jsonLd)}</script>`;

        if (modulePreloadList.length > 0) {
            const preloadMarkup = `  ${modulePreloadList.join("\n  ")}\n`;
            const scriptMarker = `<script type="module"`;
            const scriptIndex = html.indexOf(scriptMarker);
            if (scriptIndex !== -1) {
                html =
                    html.slice(0, scriptIndex) +
                    preloadMarkup +
                    html.slice(scriptIndex);
            }
        }

        // JSON-LD構造化データはメインJSの実行開始を一切妨げないよう、</body>直前に配置
        const bodyCloseMarker = "</body>";
        const bodyCloseIndex = html.indexOf(bodyCloseMarker);
        if (bodyCloseIndex !== -1) {
            html =
                html.slice(0, bodyCloseIndex) +
                `  ${jsonLdTag}\n` +
                html.slice(bodyCloseIndex);
        }

        const localizedPath = getPathWithLocale(route.path, locale);
        const outputDirectory =
            localizedPath === "/"
                ? distDirectory
                : path.join(distDirectory, localizedPath.replace(/^\/+/, ""));

        fs.mkdirSync(outputDirectory, { recursive: true });
        fs.writeFileSync(path.join(outputDirectory, "index.html"), html);
        totalGeneratedPages++;
    }
}

console.log(`Generated ${totalGeneratedPages} route HTML pages across 6 languages with full SEO, modulepreload, H1 & JSON-LD`);

// 専用 404.html を生成（index.html で上書きされないソフト404対策）
const notFoundHtml = `<!doctype html>
<html lang="ja">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>ページが見つかりません | ${escapeAttribute(SITE_TITLE)}</title>
  <meta name="robots" content="noindex, nofollow" />
  <link rel="icon" type="image/png" sizes="32x32" href="/icon-32.png" />
  <style>
    body{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;background:#fff;color:#1f2937;margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;padding:1.5rem}
    .card{max-width:480px;text-align:center;border:1px solid #e5e7eb;border-radius:16px;padding:2rem}
    h1{font-size:1.5rem;margin:0 0 .75rem}
    p{color:#4b5563;line-height:1.6;margin:0 0 1.25rem}
    a{display:inline-block;padding:.65rem 1.25rem;border-radius:10px;background:#be185d;color:#fff;text-decoration:none;font-weight:700;margin:.25rem}
    a.sub{background:#f3f4f6;color:#111827}
  </style>
</head>
<body>
  <main class="card">
    <h1>404 — ページが見つかりません</h1>
    <p>指定されたURLは移動または削除された可能性があります。トップページからツール一覧をご利用ください。</p>
    <div>
      <a href="/">ツール一覧へ戻る</a>
      <a class="sub" href="https://blossomsarchive.com/" rel="noopener noreferrer">ブログ</a>
      <a class="sub" href="https://games.blossomsarchive.com/" rel="noopener noreferrer">Games</a>
    </div>
  </main>
</body>
</html>
`;
fs.writeFileSync(path.join(distDirectory, "404.html"), notFoundHtml);
console.log("Generated dedicated dist/404.html (noindex, nofollow)");
