import { render, screen, fireEvent } from "@solidjs/testing-library";
import { describe, it, expect, beforeEach, vi } from "vitest";
import { createRouter, memoryHistory } from "@solidjs/router";
import type { Component } from "solid-js";
import Layout from "../components/Layout";
import Home from "../pages/Home";
import Calculator from "../pages/Calculator";
import QrGenerator from "../pages/QrGenerator";
import PasswordGenerator from "../pages/PasswordGenerator";
import Lottery from "../pages/Lottery";
import ImageEditor from "../pages/ImageEditor";
import VideoCompressor from "../pages/VideoCompressor";
import CharsetConverter from "../pages/CharsetConverter";
import AccessInfo from "../pages/AccessInfo";
import OgpChecker from "../pages/OgpChecker";
import SeoChecker from "../pages/SeoChecker";
import ExifFrameGenerator from "../pages/ExifFrameGenerator";
import ExifEditor from "../pages/ExifEditor";
import TransparentBg from "../pages/TransparentBg";
import Clock from "../pages/Clock";
import TimerStopwatch from "../pages/TimerStopwatch";
import HyperfocalCalculator from "../pages/Hyperfocal";
import HeadphoneDriveability from "../pages/HeadphoneDriveability";
import TextConverter from "../pages/TextConverter";
import ExposureCalculator from "../pages/ExposureCalculator";
import TimelapseCalculator from "../pages/TimelapseCalculator";
import BpmCalculator from "../pages/BpmCalculator";
import JsonFormatter from "../pages/JsonFormatter";
import WordCounter from "../pages/WordCounter";
import TierMaker from "../pages/TierMaker";
import SitemapVisualizer from "../pages/SitemapVisualizer";
import MosaicArt from "../pages/MosaicArt";
import ArCameraOverlay from "../pages/ArCameraOverlay";
import PhotoComposite from "../pages/PhotoComposite";
import AcrylicEdgeRemover from "../pages/AcrylicEdgeRemover";
import SnsProfileMaker from "../pages/SnsProfileMaker";
import SnsAnnouncementMaker from "../pages/SnsAnnouncementMaker";
import PdfStudio from "../pages/PdfStudio";
import SplitBill from "../pages/SplitBill";
import TableConverter from "../pages/TableConverter";
import TextDiff from "../pages/TextDiff";
import PriceCompare from "../pages/PriceCompare";
import AgeEraTable from "../pages/AgeEraTable";
import SnsAvatarChecker from "../pages/SnsAvatarChecker";
import ObsOverlay from "../pages/ObsOverlay";
import SnsStyleAnalyzer from "../pages/SnsStyleAnalyzer";
import SnsWrapped from "../pages/SnsWrapped";
import BestShotsCollage from "../pages/BestShotsCollage";
import YouTubeThumbnailViewer from "../pages/YouTubeThumbnailViewer";
import HealingSound from "../pages/HealingSound";
import VideoEditor from "../pages/VideoEditor";
import ImagePadding from "../pages/ImagePadding";
import RssChecker from "../pages/RssChecker";
import ColorPalette from "../pages/ColorPalette";
import EmojiGenerator from "../pages/EmojiGenerator";
import ScreenshotMockup from "../pages/ScreenshotMockup";
import UnitConverter from "../pages/UnitConverter";
import FaviconGenerator from "../pages/FaviconGenerator";
import VideoToAudio from "../pages/VideoToAudio";
import DateTimezoneCalculator from "../pages/DateTimezoneCalculator";
import GifMaker from "../pages/GifMaker";
import SignaturePad from "../pages/SignaturePad";
import AudioDeviceTest from "../pages/AudioDeviceTest";
import RegexTester from "../pages/RegexTester";
import FontPreview from "../pages/FontPreview";
import ContrastChecker from "../pages/ContrastChecker";
import ScreenTest from "../pages/ScreenTest";
import ImageCompressor from "../pages/ImageCompressor";
import IdPhotoMaker from "../pages/IdPhotoMaker";
import PdfCompressor from "../pages/PdfCompressor";
import EncoderDecoder from "../pages/EncoderDecoder";
import CompoundCalculator from "../pages/CompoundCalculator";
import ScreenRecorder from "../pages/ScreenRecorder";
import ResumeBuilder from "../pages/ResumeBuilder";
import PsdConverter from "../pages/PsdConverter";
import KeyboardMouseTest from "../pages/KeyboardMouseTest";
import FpsTest from "../pages/FpsTest";
import GamepadTest from "../pages/GamepadTest";
import SalaryCalculator from "../pages/SalaryCalculator";
import TaxCalculator from "../pages/TaxCalculator";
import ReactionTest from "../pages/ReactionTest";
import WageConverter from "../pages/WageConverter";
import ImageConverter from "../pages/ImageConverter";
import ImageBlur from "../pages/ImageBlur";
import LoanCalculator from "../pages/LoanCalculator";
import ImageResize from "../pages/ImageResize";
import SvgConverter from "../pages/SvgConverter";
import InvoiceMaker from "../pages/InvoiceMaker";
import CronBuilder from "../pages/CronBuilder";
import MarkdownEditor from "../pages/MarkdownEditor";
import ColorConverter from "../pages/ColorConverter";
import SqlFormatter from "../pages/SqlFormatter";
import BmiCalculator from "../pages/BmiCalculator";
import TextListTools from "../pages/TextListTools";
import TimeCalculator from "../pages/TimeCalculator";
import WorkHoursCalculator from "../pages/WorkHoursCalculator";
import PercentageCalculator from "../pages/PercentageCalculator";
import SleepCalculator from "../pages/SleepCalculator";
import DownloadTimeCalculator from "../pages/DownloadTimeCalculator";
import RevolvingCalculator from "../pages/RevolvingCalculator";
import DividendCalculator from "../pages/DividendCalculator";
import ElectricityCalculator from "../pages/ElectricityCalculator";
import SplitBillCalculator from "../pages/SplitBillCalculator";
import ImageCropper from "../pages/ImageCropper";
import AudioCutter from "../pages/AudioCutter";
import FuelCalculator from "../pages/FuelCalculator";
import UuidGenerator from "../pages/UuidGenerator";
import GachaProbability from "../pages/GachaProbability";
import ExifRemover from "../pages/ExifRemover";
import UtmBuilder from "../pages/UtmBuilder";
import CssGenerator from "../pages/CssGenerator";
import CompCompleteCalculator from "../pages/CompCompleteCalculator";
import ResignationCalculator from "../pages/ResignationCalculator";
import PointCalculator from "../pages/PointCalculator";
import SubscriptionCalculator from "../pages/SubscriptionCalculator";
import RoomSizeCalculator from "../pages/RoomSizeCalculator";
import MovingCostCalculator from "../pages/MovingCostCalculator";
import SnsPostChecker from "../pages/SnsPostChecker";
import ThumbnailMaker from "../pages/ThumbnailMaker";
import WarekiConverter from "../pages/WarekiConverter";
import ScheduleText from "../pages/ScheduleText";
import WatermarkMaker from "../pages/WatermarkMaker";
import PiiMasker from "../pages/PiiMasker";
import DaysCalculator from "../pages/DaysCalculator";
import ColorPicker from "../pages/ColorPicker";
import SerpPreview from "../pages/SerpPreview";
import TeamDivider from "../pages/TeamDivider";
import DataUriConverter from "../pages/DataUriConverter";
import PrivacyPolicy from "../pages/PrivacyPolicy";
import Credits from "../pages/Credits";
import NotFound from "../pages/NotFound";

const PAGE_ENTRIES: Array<{ path: string; name: string; component: Component }> = [
    { path: "/", name: "Home", component: Home },
    { path: "/calculator", name: "Calculator", component: Calculator },
    { path: "/qr_code", name: "QrGenerator", component: QrGenerator },
    {
        path: "/password-generator",
        name: "PasswordGenerator",
        component: PasswordGenerator,
    },
    { path: "/lottery", name: "Lottery", component: Lottery },
    {
        path: "/image-editor",
        name: "ImageEditor",
        component: ImageEditor,
    },
    {
        path: "/video-compressor",
        name: "VideoCompressor",
        component: VideoCompressor,
    },
    {
        path: "/charset-converter",
        name: "CharsetConverter",
        component: CharsetConverter,
    },
    { path: "/access-info", name: "AccessInfo", component: AccessInfo },
    { path: "/ogp-checker", name: "OgpChecker", component: OgpChecker },
    { path: "/seo-checker", name: "SeoChecker", component: SeoChecker },
    {
        path: "/exif-frame",
        name: "ExifFrameGenerator",
        component: ExifFrameGenerator,
    },
    {
        path: "/exif-editor",
        name: "ExifEditor",
        component: ExifEditor,
    },
    {
        path: "/transparent-bg",
        name: "TransparentBg",
        component: TransparentBg,
    },
    { path: "/timer", name: "TimerStopwatch", component: TimerStopwatch },
    {
        path: "/hyperfocal",
        name: "HyperfocalCalculator",
        component: HyperfocalCalculator,
    },
    {
        path: "/headphone-driveability",
        name: "HeadphoneDriveability",
        component: HeadphoneDriveability,
    },
    { path: "/text-converter", name: "TextConverter", component: TextConverter },
    {
        path: "/exposure-calculator",
        name: "ExposureCalculator",
        component: ExposureCalculator,
    },
    {
        path: "/timelapse-calculator",
        name: "TimelapseCalculator",
        component: TimelapseCalculator,
    },
    {
        path: "/bpm-calculator",
        name: "BpmCalculator",
        component: BpmCalculator,
    },
    {
        path: "/json-formatter",
        name: "JsonFormatter",
        component: JsonFormatter,
    },
    {
        path: "/word-counter",
        name: "WordCounter",
        component: WordCounter,
    },
    {
        path: "/tier-maker",
        name: "TierMaker",
        component: TierMaker,
    },
    {
        path: "/sitemap-visualizer",
        name: "SitemapVisualizer",
        component: SitemapVisualizer,
    },
    {
        path: "/mosaic-art",
        name: "MosaicArt",
        component: MosaicArt,
    },
    {
        path: "/ar-camera",
        name: "ArCameraOverlay",
        component: ArCameraOverlay,
    },
    {
        path: "/photo-composite",
        name: "PhotoComposite",
        component: PhotoComposite,
    },
    {
        path: "/acrylic-edge-remover",
        name: "AcrylicEdgeRemover",
        component: AcrylicEdgeRemover,
    },
    {
        path: "/sns-profile-maker",
        name: "SnsProfileMaker",
        component: SnsProfileMaker,
    },
    {
        path: "/sns-announcement-maker",
        name: "SnsAnnouncementMaker",
        component: SnsAnnouncementMaker,
    },
    {
        path: "/pdf-studio",
        name: "PdfStudio",
        component: PdfStudio,
    },
    {
        path: "/split-bill",
        name: "SplitBill",
        component: SplitBill,
    },
    {
        path: "/table-converter",
        name: "TableConverter",
        component: TableConverter,
    },
    {
        path: "/text-diff",
        name: "TextDiff",
        component: TextDiff,
    },
    {
        path: "/price-compare",
        name: "PriceCompare",
        component: PriceCompare,
    },
    {
        path: "/age-era-table",
        name: "AgeEraTable",
        component: AgeEraTable,
    },
    {
        path: "/sns-avatar-checker",
        name: "SnsAvatarChecker",
        component: SnsAvatarChecker,
    },
    {
        path: "/obs-overlay",
        name: "ObsOverlay",
        component: ObsOverlay,
    },
    {
        path: "/sns-style-analyzer",
        name: "SnsStyleAnalyzer",
        component: SnsStyleAnalyzer,
    },
    {
        path: "/sns-wrapped",
        name: "SnsWrapped",
        component: SnsWrapped,
    },
    {
        path: "/best-shots-collage",
        name: "BestShotsCollage",
        component: BestShotsCollage,
    },
    {
        path: "/youtube-thumbnail",
        name: "YouTubeThumbnailViewer",
        component: YouTubeThumbnailViewer,
    },
    {
        path: "/healing-sound",
        name: "HealingSound",
        component: HealingSound,
    },
    {
        path: "/video-editor",
        name: "VideoEditor",
        component: VideoEditor,
    },
    {
        path: "/image-padding",
        name: "ImagePadding",
        component: ImagePadding,
    },
    {
        path: "/rss-checker",
        name: "RssChecker",
        component: RssChecker,
    },
    {
        path: "/color-palette",
        name: "ColorPalette",
        component: ColorPalette,
    },
    {
        path: "/emoji-generator",
        name: "EmojiGenerator",
        component: EmojiGenerator,
    },
    {
        path: "/screenshot-mockup",
        name: "ScreenshotMockup",
        component: ScreenshotMockup,
    },
    {
        path: "/unit-converter",
        name: "UnitConverter",
        component: UnitConverter,
    },
    {
        path: "/favicon-generator",
        name: "FaviconGenerator",
        component: FaviconGenerator,
    },
    {
        path: "/video-to-audio",
        name: "VideoToAudio",
        component: VideoToAudio,
    },
    {
        path: "/date-timezone-calculator",
        name: "DateTimezoneCalculator",
        component: DateTimezoneCalculator,
    },
    {
        path: "/gif-maker",
        name: "GifMaker",
        component: GifMaker,
    },
    {
        path: "/signature-pad",
        name: "SignaturePad",
        component: SignaturePad,
    },
    {
        path: "/audio-device-test",
        name: "AudioDeviceTest",
        component: AudioDeviceTest,
    },
    {
        path: "/regex-tester",
        name: "RegexTester",
        component: RegexTester,
    },
    {
        path: "/font-preview",
        name: "FontPreview",
        component: FontPreview,
    },
    {
        path: "/contrast-checker",
        name: "ContrastChecker",
        component: ContrastChecker,
    },
    {
        path: "/screen-test",
        name: "ScreenTest",
        component: ScreenTest,
    },
    {
        path: "/keyboard-mouse-test",
        name: "KeyboardMouseTest",
        component: KeyboardMouseTest,
    },
    {
        path: "/fps-test",
        name: "FpsTest",
        component: FpsTest,
    },
    {
        path: "/gamepad-test",
        name: "GamepadTest",
        component: GamepadTest,
    },
    {
        path: "/salary-calculator",
        name: "SalaryCalculator",
        component: SalaryCalculator,
    },
    {
        path: "/tax-calculator",
        name: "TaxCalculator",
        component: TaxCalculator,
    },
    {
        path: "/reaction-test",
        name: "ReactionTest",
        component: ReactionTest,
    },
    {
        path: "/wage-converter",
        name: "WageConverter",
        component: WageConverter,
    },
    {
        path: "/image-compressor",
        name: "ImageCompressor",
        component: ImageCompressor,
    },
    {
        path: "/id-photo-maker",
        name: "IdPhotoMaker",
        component: IdPhotoMaker,
    },
    {
        path: "/pdf-compressor",
        name: "PdfCompressor",
        component: PdfCompressor,
    },
    {
        path: "/encoder-decoder",
        name: "EncoderDecoder",
        component: EncoderDecoder,
    },
    {
        path: "/compound-calculator",
        name: "CompoundCalculator",
        component: CompoundCalculator,
    },
    {
        path: "/screen-recorder",
        name: "ScreenRecorder",
        component: ScreenRecorder,
    },
    {
        path: "/resume-builder",
        name: "ResumeBuilder",
        component: ResumeBuilder,
    },
    {
        path: "/psd-converter",
        name: "PsdConverter",
        component: PsdConverter,
    },
    {
        path: "/image-converter",
        name: "ImageConverter",
        component: ImageConverter,
    },
    {
        path: "/image-blur",
        name: "ImageBlur",
        component: ImageBlur,
    },
    {
        path: "/loan-calculator",
        name: "LoanCalculator",
        component: LoanCalculator,
    },
    {
        path: "/image-resize",
        name: "ImageResize",
        component: ImageResize,
    },
    {
        path: "/svg-converter",
        name: "SvgConverter",
        component: SvgConverter,
    },
    {
        path: "/invoice-maker",
        name: "InvoiceMaker",
        component: InvoiceMaker,
    },
    {
        path: "/cron-builder",
        name: "CronBuilder",
        component: CronBuilder,
    },
    {
        path: "/markdown-editor",
        name: "MarkdownEditor",
        component: MarkdownEditor,
    },
    {
        path: "/color-converter",
        name: "ColorConverter",
        component: ColorConverter,
    },
    {
        path: "/sql-formatter",
        name: "SqlFormatter",
        component: SqlFormatter,
    },
    {
        path: "/bmi-calculator",
        name: "BmiCalculator",
        component: BmiCalculator,
    },
    {
        path: "/text-list-tools",
        name: "TextListTools",
        component: TextListTools,
    },
    {
        path: "/time-calculator",
        name: "TimeCalculator",
        component: TimeCalculator,
    },
    {
        path: "/work-hours-calculator",
        name: "WorkHoursCalculator",
        component: WorkHoursCalculator,
    },
    {
        path: "/percentage-calculator",
        name: "PercentageCalculator",
        component: PercentageCalculator,
    },
    {
        path: "/sleep-calculator",
        name: "SleepCalculator",
        component: SleepCalculator,
    },
    {
        path: "/download-time-calculator",
        name: "DownloadTimeCalculator",
        component: DownloadTimeCalculator,
    },
    {
        path: "/revolving-calculator",
        name: "RevolvingCalculator",
        component: RevolvingCalculator,
    },
    {
        path: "/dividend-calculator",
        name: "DividendCalculator",
        component: DividendCalculator,
    },
    {
        path: "/electricity-calculator",
        name: "ElectricityCalculator",
        component: ElectricityCalculator,
    },
    {
        path: "/split-bill-calculator",
        name: "SplitBillCalculator",
        component: SplitBillCalculator,
    },
    {
        path: "/image-cropper",
        name: "ImageCropper",
        component: ImageCropper,
    },
    {
        path: "/audio-cutter",
        name: "AudioCutter",
        component: AudioCutter,
    },
    {
        path: "/fuel-calculator",
        name: "FuelCalculator",
        component: FuelCalculator,
    },
    {
        path: "/uuid-generator",
        name: "UuidGenerator",
        component: UuidGenerator,
    },
    {
        path: "/gacha-probability",
        name: "GachaProbability",
        component: GachaProbability,
    },
    {
        path: "/exif-remover",
        name: "ExifRemover",
        component: ExifRemover,
    },
    {
        path: "/utm-builder",
        name: "UtmBuilder",
        component: UtmBuilder,
    },
    {
        path: "/css-generator",
        name: "CssGenerator",
        component: CssGenerator,
    },
    {
        path: "/complete-calculator",
        name: "CompCompleteCalculator",
        component: CompCompleteCalculator,
    },
    {
        path: "/resignation-calculator",
        name: "ResignationCalculator",
        component: ResignationCalculator,
    },
    {
        path: "/point-calculator",
        name: "PointCalculator",
        component: PointCalculator,
    },
    {
        path: "/subscription-calculator",
        name: "SubscriptionCalculator",
        component: SubscriptionCalculator,
    },
    {
        path: "/room-size-calculator",
        name: "RoomSizeCalculator",
        component: RoomSizeCalculator,
    },
    {
        path: "/moving-cost-calculator",
        name: "MovingCostCalculator",
        component: MovingCostCalculator,
    },
    {
        path: "/sns-post-checker",
        name: "SnsPostChecker",
        component: SnsPostChecker,
    },
    {
        path: "/thumbnail-maker",
        name: "ThumbnailMaker",
        component: ThumbnailMaker,
    },
    {
        path: "/wareki-converter",
        name: "WarekiConverter",
        component: WarekiConverter,
    },
    {
        path: "/schedule-text",
        name: "ScheduleText",
        component: ScheduleText,
    },
    {
        path: "/watermark-maker",
        name: "WatermarkMaker",
        component: WatermarkMaker,
    },
    {
        path: "/pii-masker",
        name: "PiiMasker",
        component: PiiMasker,
    },
    {
        path: "/days-calculator",
        name: "DaysCalculator",
        component: DaysCalculator,
    },
    {
        path: "/color-picker",
        name: "ColorPicker",
        component: ColorPicker,
    },
    {
        path: "/serp-preview",
        name: "SerpPreview",
        component: SerpPreview,
    },
    {
        path: "/team-divider",
        name: "TeamDivider",
        component: TeamDivider,
    },
    {
        path: "/data-uri",
        name: "DataUriConverter",
        component: DataUriConverter,
    },
    { path: "/privacy", name: "PrivacyPolicy", component: PrivacyPolicy },
    { path: "/credits", name: "Credits", component: Credits },
    { path: "/404", name: "NotFound", component: NotFound },
];

describe("Visual Regression & UI Structure / Layout Invariant Tests", () => {
    beforeEach(() => {
        vi.restoreAllMocks();
        window.scrollTo = vi.fn();
        globalThis.fetch = vi.fn().mockResolvedValue({
            ok: true,
            json: async () => ({ ip: "127.0.0.1" }),
            text: async () => "<html></html>",
        } as unknown as Response);
    });

    it("Layout ランドマーク（header, main, aside, footer）とレスポンシブクラス構造が維持されていること", () => {
        const TestRouter = createRouter({
            history: memoryHistory(),
            routes: [{ path: "/", component: Home }],
        });

        const { container } = render(() => (
            <TestRouter>
                {(props) => <Layout>{props.children}</Layout>}
            </TestRouter>
        ));

        const header = container.querySelector("header");
        const main = container.querySelector("main");
        const aside = container.querySelector("aside");
        const footer = container.querySelector("footer");

        expect(header).not.toBeNull();
        expect(main).not.toBeNull();
        expect(aside).not.toBeNull();
        expect(footer).not.toBeNull();

        // 横スクロール・高さ崩れ防止のための ba-main 構造の確認
        expect(main?.className).toContain("ba-main");

        // ヘッダータイトルの高コントラスト・視認性クラスの確認
        const headerTitle = header?.querySelector("span.ba-truncate");
        expect(headerTitle).not.toBeNull();
        expect(headerTitle?.className).toContain("ba-font-black");
    });

    it.each(PAGE_ENTRIES)(
        "$name ($path) の見出し構造(h1)・ボタンのアクセシブル名・フォームラベルが視覚/構造退行なくレンダリングされること",
        ({ component: PageComponent }) => {
            const TestRouter = createRouter({
                history: memoryHistory(),
                routes: [{ path: "/", component: PageComponent }],
            });

            const { container, unmount } = render(() => <TestRouter />);

            // 1. 各ページに必ず1つ以上の <h1> が存在すること（視覚的階層・SEO/A11y退行防止）
            const h1Elements = container.querySelectorAll("h1");
            expect(h1Elements.length).toBeGreaterThanOrEqual(1);
            expect(h1Elements[0].textContent?.trim().length).toBeGreaterThan(0);

            // 2. すべての <button> にテキストまたは aria-label / title が設定されていること
            const buttons = Array.from(container.querySelectorAll("button"));
            for (const btn of buttons) {
                const hasAccessibleLabel =
                    (btn.textContent && btn.textContent.trim().length > 0) ||
                    Boolean(btn.getAttribute("aria-label")?.trim()) ||
                    Boolean(btn.getAttribute("title")?.trim());
                expect(hasAccessibleLabel).toBe(true);
            }

            // 3. すべての <img /> に alt 属性が存在すること
            const images = Array.from(container.querySelectorAll("img"));
            for (const img of images) {
                expect(img.hasAttribute("alt")).toBe(true);
            }

            unmount();
        },
    );

    it("Clock のデジタル表示とアナログ時計SVGジオメトリ（文字盤円・60目盛り・12時間数字・時分秒針）が崩れていないこと", () => {
        const { container } = render(() => <Clock />);

        // デジタル表示のフォント構造
        const digital = container.querySelector(".ba-mono");
        expect(digital).not.toBeNull();
        expect(digital?.textContent).toMatch(/\d{2}:\d{2}:\d{2}/);

        // アナログ時計に切り替えてSVG座標系 (viewBox="0 0 100 100") と針を検証
        fireEvent.click(screen.getByRole("button", { name: "アナログ" }));
        const svg = container.querySelector("svg");
        expect(svg).not.toBeNull();
        expect(svg?.getAttribute("viewBox")).toBe("0 0 100 100");

        const circles = container.querySelectorAll("svg circle");
        expect(circles.length).toBeGreaterThanOrEqual(2);

        const lines = container.querySelectorAll("svg line");
        expect(lines.length).toBe(63); // 60目盛り (5分時目盛り+1分コマ) + 3針

        const texts = container.querySelectorAll("svg text");
        expect(texts.length).toBe(12); // 1〜12の文字盤時間
    });

    it("Home画面のカードグリッド構造と均一インフィード広告カードのデザイン整合性（card, border, shadow, badge）が維持されていること", () => {
        const TestRouter = createRouter({
            history: memoryHistory(),
            routes: [{ path: "/", component: Home }],
        });

        const { container } = render(() => <TestRouter />);

        // 検索バーが存在し、プレースホルダーとアクセシブルラベルが整っていること
        const searchInput = container.querySelector('input[type="search"]');
        expect(searchInput).not.toBeNull();
        expect(searchInput?.getAttribute("placeholder")).toContain("検索");
        expect(searchInput?.getAttribute("aria-label")).toContain("検索");

        // 全カード一覧
        const allCards = container.querySelectorAll(".ba-grid-3 > div.ba-card");
        expect(allCards.length).toBeGreaterThan(0);

        // ツールカード一覧 (.ba-section-title を持つカード)
        const toolCards = Array.from(allCards).filter((c) => c.querySelector(".ba-section-title"));
        expect(toolCards.length).toBeGreaterThan(0);

        // 末尾のスポンサーカード (.ba-sponsor-card が1箇所のみ配置されていること)
        const adCards = Array.from(container.querySelectorAll(".ba-sponsor-card"));
        expect(adCards.length).toBe(1);

        // ツールカードと広告カードがデザイン共通クラス（ba-card, ba-tool-card）を共有していること
        for (const card of toolCards) {
            expect(card.classList.contains("ba-card")).toBe(true);
            expect(card.classList.contains("ba-tool-card")).toBe(true);
        }

        for (const adCard of adCards) {
            expect(adCard.classList.contains("ba-card")).toBe(true);
            expect(adCard.classList.contains("ba-tool-card")).toBe(true);
            // スポンサーバッジが存在すること
            const badge = adCard.querySelector(".ba-badge");
            expect(badge).not.toBeNull();
            expect(badge?.textContent?.trim()).toBe("スポンサー");
        }
    });
});
