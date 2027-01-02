// src/App.tsx
import { lazy, onSettled } from "solid-js";
import { createRouter, useNavigate } from "@solidjs/router";

function RedirectTo(props: { to: string }) {
    const navigate = useNavigate();
    onSettled(() => {
        navigate(props.to, { replace: true });
    });
    return null;
}
import Layout from "./components/Layout";
import { ALL_LOCALES, DEFAULT_LOCALE, SUPPORTED_LOCALES } from "./i18n/index";

const Home = lazy(() => import("./pages/Home"));
const Calculator = lazy(() => import("./pages/Calculator"));
const QrGenerator = lazy(() => import("./pages/QrGenerator"));
const PasswordGenerator = lazy(() => import("./pages/PasswordGenerator"));
const Lottery = lazy(() => import("./pages/Lottery"));
const ImageEditor = lazy(() => import("./pages/ImageEditor"));
const VideoCompressor = lazy(() => import("./pages/VideoCompressor"));
const CharsetConverter = lazy(() => import("./pages/CharsetConverter"));
const AccessInfo = lazy(() => import("./pages/AccessInfo"));
const OgpChecker = lazy(() => import("./pages/OgpChecker"));
const SeoChecker = lazy(() => import("./pages/SeoChecker"));
const ExifFrameGenerator = lazy(() => import("./pages/ExifFrameGenerator"));
const ExifEditor = lazy(() => import("./pages/ExifEditor"));
const TransparentBg = lazy(() => import("./pages/TransparentBg"));
const TimerStopwatch = lazy(() => import("./pages/TimerStopwatch"));
const PrivacyPolicy = lazy(() => import("./pages/PrivacyPolicy"));
const Credits = lazy(() => import("./pages/Credits"));
const HyperfocalCalculator = lazy(() => import("./pages/Hyperfocal"));
const HeadphoneDriveability = lazy(() => import("./pages/HeadphoneDriveability"));
const TextConverter = lazy(() => import("./pages/TextConverter"));
const ExposureCalculator = lazy(() => import("./pages/ExposureCalculator"));
const TimelapseCalculator = lazy(() => import("./pages/TimelapseCalculator"));
const BpmCalculator = lazy(() => import("./pages/BpmCalculator"));
const JsonFormatter = lazy(() => import("./pages/JsonFormatter"));
const WordCounter = lazy(() => import("./pages/WordCounter"));
const TierMaker = lazy(() => import("./pages/TierMaker"));
const SitemapVisualizer = lazy(() => import("./pages/SitemapVisualizer"));
const MosaicArt = lazy(() => import("./pages/MosaicArt"));
const ArCameraOverlay = lazy(() => import("./pages/ArCameraOverlay"));
const PhotoComposite = lazy(() => import("./pages/PhotoComposite"));
const SnsProfileMaker = lazy(() => import("./pages/SnsProfileMaker"));
const SnsAnnouncementMaker = lazy(() => import("./pages/SnsAnnouncementMaker"));
const PdfStudio = lazy(() => import("./pages/PdfStudio"));
const SplitBill = lazy(() => import("./pages/SplitBill"));
const TableConverter = lazy(() => import("./pages/TableConverter"));
const TextDiff = lazy(() => import("./pages/TextDiff"));
const PriceCompare = lazy(() => import("./pages/PriceCompare"));
const AgeEraTable = lazy(() => import("./pages/AgeEraTable"));
const SnsAvatarChecker = lazy(() => import("./pages/SnsAvatarChecker"));
const ObsOverlay = lazy(() => import("./pages/ObsOverlay"));
const SnsStyleAnalyzer = lazy(() => import("./pages/SnsStyleAnalyzer"));
const SnsWrapped = lazy(() => import("./pages/SnsWrapped"));
const BestShotsCollage = lazy(() => import("./pages/BestShotsCollage"));
const YouTubeThumbnailViewer = lazy(() => import("./pages/YouTubeThumbnailViewer"));
const HealingSound = lazy(() => import("./pages/HealingSound"));
const VideoEditor = lazy(() => import("./pages/VideoEditor"));
const ImagePadding = lazy(() => import("./pages/ImagePadding"));
const RssChecker = lazy(() => import("./pages/RssChecker"));
const ColorPalette = lazy(() => import("./pages/ColorPalette"));
const EmojiGenerator = lazy(() => import("./pages/EmojiGenerator"));
const ScreenshotMockup = lazy(() => import("./pages/ScreenshotMockup"));
const UnitConverter = lazy(() => import("./pages/UnitConverter"));
const FaviconGenerator = lazy(() => import("./pages/FaviconGenerator"));
const VideoToAudio = lazy(() => import("./pages/VideoToAudio"));
const DateTimezoneCalculator = lazy(() => import("./pages/DateTimezoneCalculator"));
const GifMaker = lazy(() => import("./pages/GifMaker"));
const SignaturePad = lazy(() => import("./pages/SignaturePad"));
const AudioDeviceTest = lazy(() => import("./pages/AudioDeviceTest"));
const RegexTester = lazy(() => import("./pages/RegexTester"));
const FontPreview = lazy(() => import("./pages/FontPreview"));
const ContrastChecker = lazy(() => import("./pages/ContrastChecker"));
const ScreenTest = lazy(() => import("./pages/ScreenTest"));
const ImageCompressor = lazy(() => import("./pages/ImageCompressor"));
const IdPhotoMaker = lazy(() => import("./pages/IdPhotoMaker"));
const PdfCompressor = lazy(() => import("./pages/PdfCompressor"));
const EncoderDecoder = lazy(() => import("./pages/EncoderDecoder"));
const CompoundCalculator = lazy(() => import("./pages/CompoundCalculator"));
const ScreenRecorder = lazy(() => import("./pages/ScreenRecorder"));
const ResumeBuilder = lazy(() => import("./pages/ResumeBuilder"));
const PsdConverter = lazy(() => import("./pages/PsdConverter"));
const KeyboardMouseTest = lazy(() => import("./pages/KeyboardMouseTest"));
const FpsTest = lazy(() => import("./pages/FpsTest"));
const GamepadTest = lazy(() => import("./pages/GamepadTest"));
const SalaryCalculator = lazy(() => import("./pages/SalaryCalculator"));
const TaxCalculator = lazy(() => import("./pages/TaxCalculator"));
const ReactionTest = lazy(() => import("./pages/ReactionTest"));
const WageConverter = lazy(() => import("./pages/WageConverter"));
const ImageConverter = lazy(() => import("./pages/ImageConverter"));
const ImageBlur = lazy(() => import("./pages/ImageBlur"));
const LoanCalculator = lazy(() => import("./pages/LoanCalculator"));
const ImageResize = lazy(() => import("./pages/ImageResize"));
const SvgConverter = lazy(() => import("./pages/SvgConverter"));
const InvoiceMaker = lazy(() => import("./pages/InvoiceMaker"));
const CronBuilder = lazy(() => import("./pages/CronBuilder"));
const MarkdownEditor = lazy(() => import("./pages/MarkdownEditor"));
const ColorConverter = lazy(() => import("./pages/ColorConverter"));
const SqlFormatter = lazy(() => import("./pages/SqlFormatter"));
const BmiCalculator = lazy(() => import("./pages/BmiCalculator"));
const TextListTools = lazy(() => import("./pages/TextListTools"));
const TimeCalculator = lazy(() => import("./pages/TimeCalculator"));
const WorkHoursCalculator = lazy(() => import("./pages/WorkHoursCalculator"));
const PercentageCalculator = lazy(() => import("./pages/PercentageCalculator"));
const SleepCalculator = lazy(() => import("./pages/SleepCalculator"));
const DownloadTimeCalculator = lazy(() => import("./pages/DownloadTimeCalculator"));
const RevolvingCalculator = lazy(() => import("./pages/RevolvingCalculator"));
const DividendCalculator = lazy(() => import("./pages/DividendCalculator"));
const ElectricityCalculator = lazy(() => import("./pages/ElectricityCalculator"));
const SplitBillCalculator = lazy(() => import("./pages/SplitBillCalculator"));
const ImageCropper = lazy(() => import("./pages/ImageCropper"));
const AudioCutter = lazy(() => import("./pages/AudioCutter"));
const FuelCalculator = lazy(() => import("./pages/FuelCalculator"));
const UuidGenerator = lazy(() => import("./pages/UuidGenerator"));
const GachaProbability = lazy(() => import("./pages/GachaProbability"));
const ExifRemover = lazy(() => import("./pages/ExifRemover"));
const UtmBuilder = lazy(() => import("./pages/UtmBuilder"));
const CssGenerator = lazy(() => import("./pages/CssGenerator"));
const CompCompleteCalculator = lazy(() => import("./pages/CompCompleteCalculator"));
const ResignationCalculator = lazy(() => import("./pages/ResignationCalculator"));
const PointCalculator = lazy(() => import("./pages/PointCalculator"));
const SubscriptionCalculator = lazy(() => import("./pages/SubscriptionCalculator"));
const RoomSizeCalculator = lazy(() => import("./pages/RoomSizeCalculator"));
const MovingCostCalculator = lazy(() => import("./pages/MovingCostCalculator"));
const SnsPostChecker = lazy(() => import("./pages/SnsPostChecker"));
const ThumbnailMaker = lazy(() => import("./pages/ThumbnailMaker"));
const WarekiConverter = lazy(() => import("./pages/WarekiConverter"));
const ScheduleText = lazy(() => import("./pages/ScheduleText"));
const WatermarkMaker = lazy(() => import("./pages/WatermarkMaker"));
const PiiMasker = lazy(() => import("./pages/PiiMasker"));
const DaysCalculator = lazy(() => import("./pages/DaysCalculator"));
const ColorPicker = lazy(() => import("./pages/ColorPicker"));
const SerpPreview = lazy(() => import("./pages/SerpPreview"));
const TeamDivider = lazy(() => import("./pages/TeamDivider"));
const DataUriConverter = lazy(() => import("./pages/DataUriConverter"));
const NotFound = lazy(() => import("./pages/NotFound"));

const baseRoutes = [
    { path: "/", component: Home },
    { path: "/calculator", component: Calculator },
    { path: "/qr_code", component: QrGenerator },
    { path: "/password-generator", component: PasswordGenerator },
    { path: "/lottery", component: Lottery },
    { path: "/image_conversion", component: () => <RedirectTo to="/image-compressor/" /> },
    { path: "/image-editor", component: ImageEditor },
    { path: "/video-compressor", component: VideoCompressor },
    { path: "/charset-converter", component: CharsetConverter },
    { path: "/access-info", component: AccessInfo },
    { path: "/ogp-checker", component: OgpChecker },
    { path: "/seo-checker", component: SeoChecker },
    { path: "/exif-frame", component: ExifFrameGenerator },
    { path: "/exif-editor", component: ExifEditor },
    { path: "/transparent-bg", component: TransparentBg },
    { path: "/clock", component: () => <RedirectTo to="/timer/" /> },
    { path: "/timer", component: TimerStopwatch },
    { path: "/privacy", component: PrivacyPolicy },
    { path: "/credits", component: Credits },
    { path: "/hyperfocal", component: HyperfocalCalculator },
    { path: "/headphone-driveability", component: HeadphoneDriveability },
    { path: "/text-converter", component: TextConverter },
    { path: "/exposure-calculator", component: ExposureCalculator },
    { path: "/timelapse-calculator", component: TimelapseCalculator },
    { path: "/bpm-calculator", component: BpmCalculator },
    { path: "/json-formatter", component: JsonFormatter },
    { path: "/word-counter", component: WordCounter },
    { path: "/tier-maker", component: TierMaker },
    { path: "/json-ld-viewer", component: () => <RedirectTo to="/seo-checker/" /> },
    { path: "/sitemap-visualizer", component: SitemapVisualizer },
    { path: "/mosaic-art", component: MosaicArt },
    { path: "/ar-camera", component: ArCameraOverlay },
    { path: "/photo-composite", component: PhotoComposite },
    { path: "/sns-profile-maker", component: SnsProfileMaker },
    { path: "/sns-announcement-maker", component: SnsAnnouncementMaker },
    { path: "/pdf-studio", component: PdfStudio },
    { path: "/split-bill", component: SplitBill },
    { path: "/table-converter", component: TableConverter },
    { path: "/text-diff", component: TextDiff },
    { path: "/price-compare", component: PriceCompare },
    { path: "/age-era-table", component: AgeEraTable },
    { path: "/sns-avatar-checker", component: SnsAvatarChecker },
    { path: "/obs-overlay", component: ObsOverlay },
    { path: "/sns-style-analyzer", component: SnsStyleAnalyzer },
    { path: "/sns-wrapped", component: SnsWrapped },
    { path: "/best-shots-collage", component: BestShotsCollage },
    { path: "/youtube-thumbnail", component: YouTubeThumbnailViewer },
    { path: "/healing-sound", component: HealingSound },
    { path: "/video-editor", component: VideoEditor },
    { path: "/image-padding", component: ImagePadding },
    { path: "/rss-checker", component: RssChecker },
    { path: "/color-palette", component: ColorPalette },
    { path: "/emoji-generator", component: EmojiGenerator },
    { path: "/screenshot-mockup", component: ScreenshotMockup },
    { path: "/unit-converter", component: UnitConverter },
    { path: "/favicon-generator", component: FaviconGenerator },
    { path: "/video-to-audio", component: VideoToAudio },
    { path: "/date-timezone-calculator", component: DateTimezoneCalculator },
    { path: "/gif-maker", component: GifMaker },
    { path: "/signature-pad", component: SignaturePad },
    { path: "/audio-device-test", component: AudioDeviceTest },
    { path: "/regex-tester", component: RegexTester },
    { path: "/font-preview", component: FontPreview },
    { path: "/contrast-checker", component: ContrastChecker },
    { path: "/writing-checker", component: () => <RedirectTo to="/word-counter/" /> },
    { path: "/screen-test", component: ScreenTest },
    { path: "/image-compressor", component: ImageCompressor },
    { path: "/id-photo-maker", component: IdPhotoMaker },
    { path: "/pdf-compressor", component: PdfCompressor },
    { path: "/encoder-decoder", component: EncoderDecoder },
    { path: "/compound-calculator", component: CompoundCalculator },
    { path: "/screen-recorder", component: ScreenRecorder },
    { path: "/resume-builder", component: ResumeBuilder },
    { path: "/psd-converter", component: PsdConverter },
    { path: "/keyboard-mouse-test", component: KeyboardMouseTest },
    { path: "/fps-test", component: FpsTest },
    { path: "/gamepad-test", component: GamepadTest },
    { path: "/salary-calculator", component: SalaryCalculator },
    { path: "/tax-calculator", component: TaxCalculator },
    { path: "/reaction-test", component: ReactionTest },
    { path: "/wage-converter", component: WageConverter },
    { path: "/image-converter", component: ImageConverter },
    { path: "/image-blur", component: ImageBlur },
    { path: "/loan-calculator", component: LoanCalculator },
    { path: "/image-resize", component: ImageResize },
    { path: "/svg-converter", component: SvgConverter },
    { path: "/invoice-maker", component: InvoiceMaker },
    { path: "/cron-builder", component: CronBuilder },
    { path: "/markdown-editor", component: MarkdownEditor },
    { path: "/color-converter", component: ColorConverter },
    { path: "/sql-formatter", component: SqlFormatter },
    { path: "/bmi-calculator", component: BmiCalculator },
    { path: "/text-list-tools", component: TextListTools },
    { path: "/time-calculator", component: TimeCalculator },
    { path: "/work-hours-calculator", component: WorkHoursCalculator },
    { path: "/percentage-calculator", component: PercentageCalculator },
    { path: "/sleep-calculator", component: SleepCalculator },
    { path: "/download-time-calculator", component: DownloadTimeCalculator },
    { path: "/revolving-calculator", component: RevolvingCalculator },
    { path: "/dividend-calculator", component: DividendCalculator },
    { path: "/electricity-calculator", component: ElectricityCalculator },
    { path: "/split-bill-calculator", component: SplitBillCalculator },
    { path: "/image-cropper", component: ImageCropper },
    { path: "/audio-cutter", component: AudioCutter },
    { path: "/fuel-calculator", component: FuelCalculator },
    { path: "/uuid-generator", component: UuidGenerator },
    { path: "/gacha-probability", component: GachaProbability },
    { path: "/exif-remover", component: ExifRemover },
    { path: "/utm-builder", component: UtmBuilder },
    { path: "/css-generator", component: CssGenerator },
    { path: "/complete-calculator", component: CompCompleteCalculator },
    { path: "/resignation-calculator", component: ResignationCalculator },
    { path: "/point-calculator", component: PointCalculator },
    { path: "/subscription-calculator", component: SubscriptionCalculator },
    { path: "/room-size-calculator", component: RoomSizeCalculator },
    { path: "/moving-cost-calculator", component: MovingCostCalculator },
    { path: "/sns-post-checker", component: SnsPostChecker },
    { path: "/thumbnail-maker", component: ThumbnailMaker },
    { path: "/wareki-converter", component: WarekiConverter },
    { path: "/schedule-text", component: ScheduleText },
    { path: "/watermark-maker", component: WatermarkMaker },
    { path: "/pii-masker", component: PiiMasker },
    { path: "/days-calculator", component: DaysCalculator },
    { path: "/color-picker", component: ColorPicker },
    { path: "/serp-preview", component: SerpPreview },
    { path: "/team-divider", component: TeamDivider },
    { path: "/data-uri", component: DataUriConverter },
];

const allRoutes = [...baseRoutes];
for (const loc of ALL_LOCALES) {
    if (loc === DEFAULT_LOCALE) continue;
    const prefix = SUPPORTED_LOCALES[loc].prefix;
    for (const route of baseRoutes) {
        const localizedPath = route.path === "/" ? prefix : `${prefix}${route.path}`;
        allRoutes.push({
            path: localizedPath,
            component: route.component,
        });
    }
}
allRoutes.push({ path: "*", component: NotFound });

export const Router = createRouter({
    routes: allRoutes,
});

function App() {
    return (
        <Router>
            {(props) => <Layout>{props.children}</Layout>}
        </Router>
    );
}

export default App;
