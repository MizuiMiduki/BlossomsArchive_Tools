import { createMemo, createSignal, For, onSettled } from "solid-js";
import { SimpleToolLayout, SnsShareIconBar } from "../components/SimpleToolLayout";
import { usePageI18n } from "../i18n/index";
import { trackEvent } from "../utils/analytics";
import { playPageEntrance } from "../utils/animations";
import { calculateDaysBetween } from "../utils/daysCalculator";
import { buildSnsShareLinks } from "../utils/snsShare";
import {
    buildToolShareUrl,
    getCurrentSearchParams,
    readQueryEnum,
} from "../utils/urlState";

function getTodayIso(): string {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
}

function addDaysIso(baseIso: string, addDays: number): string {
    const [y, m, d] = baseIso.split("-").map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d + addDays));
    return dt.toISOString().slice(0, 10);
}

function readDateParam(params: URLSearchParams, key: string, fallback: string): string {
    const v = params.get(key);
    return v && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : fallback;
}

export default function DaysCalculator() {
    let containerRef: HTMLDivElement | undefined;
    const today = getTodayIso();
    const initialParams = getCurrentSearchParams();

    const { title, description } = usePageI18n("/days-calculator", {
        defaultTitle: "日数カウントダウン・営業日計算",
        defaultDescription:
            "目標日までの残り日数や2つの日付間の総日数・週数・土日祝を除いた営業日数を即座に計算。条件URL共有にも対応した無料日数計算ツールです。",
    });

    const [startDate, setStartDate] = createSignal(
        readDateParam(initialParams, "start", today),
    );
    const [endDate, setEndDate] = createSignal(
        readDateParam(initialParams, "end", addDaysIso(today, 30)),
    );
    const [labelText, setLabelText] = createSignal(
        readQueryEnum(initialParams, "preset", ["", "exam", "trip", "deadline"] as const, ""),
    );
    const [copied, setCopied] = createSignal(false);
    const [urlCopied, setUrlCopied] = createSignal(false);

    onSettled(() => {
        if (containerRef) playPageEntrance(containerRef);
    });

    const result = createMemo(() => calculateDaysBetween(startDate(), endDate()));

    const handleCopy = async () => {
        const r = result();
        if (!r.valid) return;
        const text = `${startDate()} 〜 ${endDate()} → 総日数 ${r.absDays}日（${r.weeks}週と${r.remainingDays}日 / 平日・営業日 ${r.businessDays}日）`;
        try {
            await navigator.clipboard.writeText(text);
            setCopied(true);
            trackEvent("tool_copy", { tool: "days-calculator" });
            window.setTimeout(() => setCopied(false), 1800);
        } catch {
            // ignore
        }
    };

    const handleCopyShareUrl = async () => {
        const shareUrl = buildToolShareUrl("/days-calculator/", {
            start: startDate(),
            end: endDate(),
            preset: labelText() || undefined,
        });
        try {
            await navigator.clipboard.writeText(shareUrl);
            setUrlCopied(true);
            trackEvent("tool_share_url_copy", { tool: "days-calculator" });
            window.setTimeout(() => setUrlCopied(false), 1800);
        } catch {
            // ignore
        }
    };

    const shareLinks = createMemo(() =>
        buildSnsShareLinks(
            `${startDate()}〜${endDate()}は${result().absDays}日（営業日${result().businessDays}日）！ | ${title()}`,
            "/days-calculator/",
        ),
    );

    return (
        <SimpleToolLayout
            containerRef={(el) => {
                containerRef = el;
            }}
            toolPath="/days-calculator"
            title={title()}
            description={description()}
            mobileOrder="controls-first"
            nextActions={[
                { label: "年齢・和暦・西暦早見表", href: "/age-era-table/" },
                { label: "日時・タイムゾーン変換", href: "/date-timezone-calculator/" },
                { label: "時間・時刻計算機", href: "/time-calculator/" },
            ]}
            preview={
                <section class="ba-card" aria-label="日数計算結果">
                    <div class="ba-card-body ba-stack-4">
                        <div class="ba-surface-muted ba-stack-1" style={{ padding: "1.1rem", "border-radius": "var(--ba-radius-sm)" }}>
                            <div class="ba-text-xs ba-text-muted">
                                {result().direction === "future"
                                    ? "目標日まであと"
                                    : result().direction === "past"
                                      ? "経過日数"
                                      : "同じ日付です"}
                            </div>
                            <div class="ba-mono ba-font-black ba-text-primary" style={{ "font-size": "2rem" }} data-testid="days-total">
                                {result().absDays.toLocaleString()} 日
                            </div>
                            <div class="ba-text-xs ba-text-muted ba-mono">
                                {result().weeks}週間 と {result().remainingDays}日
                            </div>
                        </div>

                        <div class="ba-grid-2 ba-gap-3">
                            <div class="ba-panel" style={{ padding: "0.75rem" }}>
                                <div class="ba-text-xs ba-text-muted">営業日（土日祝除く）</div>
                                <div class="ba-mono ba-font-bold ba-text-base" data-testid="days-business">
                                    {result().businessDays.toLocaleString()} 日
                                </div>
                            </div>
                            <div class="ba-panel" style={{ padding: "0.75rem" }}>
                                <div class="ba-text-xs ba-text-muted">土日・祝日</div>
                                <div class="ba-mono ba-font-bold ba-text-base">
                                    {result().weekendOrHolidayDays.toLocaleString()} 日
                                </div>
                            </div>
                        </div>

                        <div class="ba-flex ba-flex-wrap ba-gap-2 ba-items-center">
                            <button
                                type="button"
                                class="ba-btn ba-btn--primary ba-btn--sm"
                                onClick={() => void handleCopy()}
                            >
                                {copied() ? "コピーしました" : "結果をコピー"}
                            </button>
                            <button
                                type="button"
                                class="ba-btn ba-btn--outline ba-btn--sm"
                                onClick={() => void handleCopyShareUrl()}
                            >
                                {urlCopied() ? "URLコピー済" : "条件URLをコピー"}
                            </button>
                            <SnsShareIconBar links={shareLinks()} />
                        </div>
                    </div>
                </section>
            }
            controls={
                <section class="ba-card" aria-label="日付設定">
                    <div class="ba-card-body ba-stack-4">
                        <div class="ba-field">
                            <div class="ba-flex ba-items-center ba-justify-between">
                                <label class="ba-label" for="days-start">開始日（基準日）</label>
                                <button
                                    type="button"
                                    class="ba-btn ba-btn--ghost ba-btn--xs"
                                    onClick={() => setStartDate(today)}
                                >
                                    今日に戻す
                                </button>
                            </div>
                            <input
                                id="days-start"
                                type="date"
                                class="ba-input ba-mono"
                                value={startDate()}
                                onInput={(e) => setStartDate(e.currentTarget.value)}
                            />
                        </div>

                        <div class="ba-field">
                            <label class="ba-label" for="days-end">終了日（目標日）</label>
                            <input
                                id="days-end"
                                type="date"
                                class="ba-input ba-mono"
                                value={endDate()}
                                onInput={(e) => setEndDate(e.currentTarget.value)}
                            />
                            <div class="ba-flex ba-flex-wrap ba-gap-1" style={{ "margin-top": "0.35rem" }}>
                                <For each={[7, 14, 30, 90, 180, 365]}>
                                    {(d) => (
                                        <button
                                            type="button"
                                            class="ba-btn ba-btn--xs ba-btn--outline"
                                            onClick={() => {
                                                setEndDate(addDaysIso(startDate(), d));
                                                setLabelText("");
                                            }}
                                        >
                                            +{d}日
                                        </button>
                                    )}
                                </For>
                            </div>
                        </div>
                    </div>
                </section>
            }
        />
    );
}
