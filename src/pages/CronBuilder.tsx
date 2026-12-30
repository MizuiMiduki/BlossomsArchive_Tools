import { createMemo, createSignal, For, onSettled, Show } from "solid-js";
import { SimpleToolLayout, SnsShareIconBar } from "../components/SimpleToolLayout";
import { usePageI18n } from "../i18n/index";
import { trackEvent } from "../utils/analytics";
import { playPageEntrance } from "../utils/animations";
import {
    computeNextCronRuns,
    CRON_PRESETS,
    describeCronExpression,
    parseCronParts,
} from "../utils/cronBuilder";
import { buildSnsShareLinks } from "../utils/snsShare";

export default function CronBuilder() {
    let containerRef: HTMLDivElement | undefined;

    const { title, description } = usePageI18n("/cron-builder", {
        defaultTitle: "Cron式 GUIジェネレーター",
        defaultDescription:
            "毎分・毎時・毎日・曜日指定などのCron式（crontab / GitHub Actions等）をGUIで直感的に組み立て、日本語の意味と次回実行予定時刻を即座に確認・コピーできる無料ツールです。",
    });

    const [minute, setMinute] = createSignal("0");
    const [hour, setHour] = createSignal("9");
    const [dayOfMonth, setDayOfMonth] = createSignal("*");
    const [month, setMonth] = createSignal("*");
    const [dayOfWeek, setDayOfWeek] = createSignal("1-5");
    const [copied, setCopied] = createSignal(false);

    onSettled(() => {
        if (containerRef) playPageEntrance(containerRef);
    });

    const expression = createMemo(
        () => `${minute().trim() || "*"} ${hour().trim() || "*"} ${dayOfMonth().trim() || "*"} ${month().trim() || "*"} ${dayOfWeek().trim() || "*"}`,
    );
    const isValid = createMemo(() => parseCronParts(expression()) !== null);
    const meaning = createMemo(() => describeCronExpression(expression()));
    const nextRuns = createMemo(() => computeNextCronRuns(expression(), new Date(), 5));

    const shareLinks = createMemo(() =>
        buildSnsShareLinks(`${title()} | BlossomsArchive Tools`, "/cron-builder/"),
    );

    const applyExpression = (expr: string) => {
        const parts = expr.trim().split(/\s+/);
        if (parts.length !== 5) return;
        setMinute(parts[0]);
        setHour(parts[1]);
        setDayOfMonth(parts[2]);
        setMonth(parts[3]);
        setDayOfWeek(parts[4]);
    };

    const handleCopy = async () => {
        try {
            await navigator.clipboard.writeText(expression());
            setCopied(true);
            trackEvent("tool_copy", { tool: "cron-builder" });
            window.setTimeout(() => setCopied(false), 2000);
        } catch {
            // ignore clipboard errors
        }
    };

    return (
        <SimpleToolLayout
            containerRef={(el) => {
                containerRef = el;
            }}
            toolPath="/cron-builder"
            nextActions={[
                { label: "正規表現テスター", href: "/regex-tester/" },
                { label: "日時・タイムゾーン計算", href: "/date-timezone-calculator/" },
                { label: "JSON整形・検証", href: "/json-formatter/" },
            ]}
            title={title()}
            description={description()}
            preview={
                <section class="ba-card" aria-label="生成されたCron式と次回実行時刻">
                    <div class="ba-card-body ba-stack-4">
                        <div class="ba-surface-muted ba-stack-2" style={{ padding: "1rem", "border-radius": "var(--ba-radius-sm)" }}>
                            <div class="ba-text-xs ba-text-muted">生成された Cron 式</div>
                            <div class="ba-mono ba-font-black ba-text-primary" style={{ "font-size": "1.65rem" }} data-testid="cron-expression">
                                {expression()}
                            </div>
                            <div class="ba-text-xs ba-font-semibold" data-testid="cron-meaning">
                                {meaning()}
                            </div>
                        </div>

                        <button
                            type="button"
                            class="ba-btn ba-btn--primary ba-w-full"
                            disabled={!isValid()}
                            onClick={() => void handleCopy()}
                        >
                            {copied() ? "コピーしました" : "Cron式をコピー"}
                        </button>

                        <Show when={nextRuns().length > 0}>
                            <div class="ba-stack-2">
                                <div class="ba-text-xs ba-font-bold ba-text-muted">次回実行予定（直近5回）</div>
                                <ul class="ba-stack-1" style={{ margin: 0, "padding-left": "1.1rem" }}>
                                    <For each={nextRuns()}>
                                        {(d) => (
                                            <li class="ba-mono ba-text-xs">
                                                {d.toLocaleString("ja-JP", {
                                                    year: "numeric",
                                                    month: "2-digit",
                                                    day: "2-digit",
                                                    hour: "2-digit",
                                                    minute: "2-digit",
                                                    weekday: "short",
                                                })}
                                            </li>
                                        )}
                                    </For>
                                </ul>
                            </div>
                        </Show>

                        <SnsShareIconBar links={shareLinks()} />
                    </div>
                </section>
            }
            controls={
                <section class="ba-card" aria-label="Cronスケジュール設定">
                    <div class="ba-card-body ba-stack-4">
                        <div class="ba-stack-2">
                            <h2 class="ba-text-sm ba-font-semibold" style={{ margin: 0 }}>
                                よく使うプリセット
                            </h2>
                            <div class="ba-flex ba-flex-wrap ba-gap-1.5">
                                <For each={CRON_PRESETS}>
                                    {(preset) => (
                                        <button
                                            type="button"
                                            class={`ba-btn ba-btn--xs ${expression() === preset.expression ? "ba-btn--primary" : "ba-btn--outline"}`}
                                            onClick={() => applyExpression(preset.expression)}
                                        >
                                            {preset.label}
                                        </button>
                                    )}
                                </For>
                            </div>
                        </div>

                        <div class="ba-grid-2 ba-gap-3">
                            <div class="ba-stack-1">
                                <label for="cron-min" class="ba-text-xs ba-font-semibold">分 (0-59)</label>
                                <input id="cron-min" type="text" class="ba-input ba-input--sm ba-mono" value={minute()} onInput={(e) => setMinute(e.currentTarget.value)} />
                                <div class="ba-flex ba-gap-1">
                                    <button type="button" class="ba-btn ba-btn--xs ba-btn--outline" onClick={() => setMinute("*")}>*</button>
                                    <button type="button" class="ba-btn ba-btn--xs ba-btn--outline" onClick={() => setMinute("*/5")}>*/5</button>
                                    <button type="button" class="ba-btn ba-btn--xs ba-btn--outline" onClick={() => setMinute("0")}>0</button>
                                </div>
                            </div>
                            <div class="ba-stack-1">
                                <label for="cron-hour" class="ba-text-xs ba-font-semibold">時 (0-23)</label>
                                <input id="cron-hour" type="text" class="ba-input ba-input--sm ba-mono" value={hour()} onInput={(e) => setHour(e.currentTarget.value)} />
                                <div class="ba-flex ba-gap-1">
                                    <button type="button" class="ba-btn ba-btn--xs ba-btn--outline" onClick={() => setHour("*")}>*</button>
                                    <button type="button" class="ba-btn ba-btn--xs ba-btn--outline" onClick={() => setHour("0")}>0時</button>
                                    <button type="button" class="ba-btn ba-btn--xs ba-btn--outline" onClick={() => setHour("9")}>9時</button>
                                    <button type="button" class="ba-btn ba-btn--xs ba-btn--outline" onClick={() => setHour("18")}>18時</button>
                                </div>
                            </div>
                            <div class="ba-stack-1">
                                <label for="cron-dom" class="ba-text-xs ba-font-semibold">日 (1-31)</label>
                                <input id="cron-dom" type="text" class="ba-input ba-input--sm ba-mono" value={dayOfMonth()} onInput={(e) => setDayOfMonth(e.currentTarget.value)} />
                                <div class="ba-flex ba-gap-1">
                                    <button type="button" class="ba-btn ba-btn--xs ba-btn--outline" onClick={() => setDayOfMonth("*")}>毎日</button>
                                    <button type="button" class="ba-btn ba-btn--xs ba-btn--outline" onClick={() => setDayOfMonth("1")}>1日</button>
                                </div>
                            </div>
                            <div class="ba-stack-1">
                                <label for="cron-mon" class="ba-text-xs ba-font-semibold">月 (1-12)</label>
                                <input id="cron-mon" type="text" class="ba-input ba-input--sm ba-mono" value={month()} onInput={(e) => setMonth(e.currentTarget.value)} />
                                <div class="ba-flex ba-gap-1">
                                    <button type="button" class="ba-btn ba-btn--xs ba-btn--outline" onClick={() => setMonth("*")}>毎月</button>
                                </div>
                            </div>
                        </div>

                        <div class="ba-stack-1">
                            <label for="cron-dow" class="ba-text-xs ba-font-semibold">曜日 (0=日 〜 6=土)</label>
                            <input id="cron-dow" type="text" class="ba-input ba-input--sm ba-mono" value={dayOfWeek()} onInput={(e) => setDayOfWeek(e.currentTarget.value)} />
                            <div class="ba-flex ba-flex-wrap ba-gap-1">
                                <button type="button" class="ba-btn ba-btn--xs ba-btn--outline" onClick={() => setDayOfWeek("*")}>すべて (*)</button>
                                <button type="button" class="ba-btn ba-btn--xs ba-btn--outline" onClick={() => setDayOfWeek("1-5")}>平日 (1-5)</button>
                                <button type="button" class="ba-btn ba-btn--xs ba-btn--outline" onClick={() => setDayOfWeek("0,6")}>週末 (0,6)</button>
                                <button type="button" class="ba-btn ba-btn--xs ba-btn--outline" onClick={() => setDayOfWeek("1")}>月曜 (1)</button>
                            </div>
                        </div>
                    </div>
                </section>
            }
        />
    );
}
