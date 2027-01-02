import { createEffect, createMemo, createSignal, For, onSettled } from "solid-js";
import { SimpleToolLayout, SnsShareIconBar } from "../components/SimpleToolLayout";
import { usePageI18n } from "../i18n/index";
import { trackEvent } from "../utils/analytics";
import { playPageEntrance } from "../utils/animations";
import { buildSnsShareLinks } from "../utils/snsShare";
import {
    calculateEducationTimeline,
    clampYear,
    convertWarekiToSeireki,
    formatSeirekiToWareki,
    getEto,
    JAPANESE_ERAS,
    type JapaneseEra,
} from "../utils/warekiConverter";

const WAREKI_STORAGE_KEY = "ba_wareki_converter_year_v1";

function loadSavedYear(): number {
    try {
        const raw = localStorage.getItem(WAREKI_STORAGE_KEY);
        const num = Number(raw);
        return raw && Number.isFinite(num) ? clampYear(num) : 2000;
    } catch {
        return 2000;
    }
}

export default function WarekiConverter() {
    let containerRef: HTMLDivElement | undefined;

    const { title, description } = usePageI18n("/wareki-converter", {
        defaultTitle: "和暦・西暦・年齢・卒業年 変換ツール",
        defaultDescription:
            "西暦と和暦（令和・平成・昭和・大正・明治）を相互変換し、今年の年齢・干支・小学校から大学までの入学・卒業年度一覧を履歴書作成向けに一括計算できる無料ツールです。",
    });

    const currentYear = new Date().getFullYear();
    const [seirekiYear, setSeirekiYear] = createSignal(loadSavedYear());
    const [selectedEra, setSelectedEra] = createSignal<JapaneseEra>("heisei");
    const [eraYearInput, setEraYearInput] = createSignal("12");
    const [isEarlyBorn, setIsEarlyBorn] = createSignal(false);
    const [copied, setCopied] = createSignal(false);

    onSettled(() => {
        if (containerRef) playPageEntrance(containerRef);
    });

    createEffect(
        () => seirekiYear(),
        (yr) => {
            try {
                localStorage.setItem(WAREKI_STORAGE_KEY, String(yr));
            } catch {
                // ignore storage error
            }
        },
    );

    const warekiText = createMemo(() => formatSeirekiToWareki(seirekiYear()));
    const etoText = createMemo(() => getEto(seirekiYear()));
    const ageThisYear = createMemo(() => Math.max(0, currentYear - seirekiYear()));
    const timeline = createMemo(() => calculateEducationTimeline(seirekiYear(), isEarlyBorn()));
    const shareLinks = createMemo(() =>
        buildSnsShareLinks(
            `西暦${seirekiYear()}年は${warekiText()}（${etoText()}年） | ${title()}`,
            "/wareki-converter/",
        ),
    );

    const handleSeirekiChange = (raw: string) => {
        const y = clampYear(Number(raw));
        setSeirekiYear(y);
    };

    const handleApplyEra = (eraId: JapaneseEra, rawEraYear: string) => {
        setSelectedEra(eraId);
        setEraYearInput(rawEraYear);
        const converted = convertWarekiToSeireki(eraId, Number(rawEraYear));
        setSeirekiYear(converted);
    };

    const handleCopy = async () => {
        const lines = [
            `西暦${seirekiYear()}年（${warekiText()}・${etoText()}年） / 今年${ageThisYear()}歳`,
            ...timeline().map((m) => `${m.label}: ${m.year}年（${m.wareki}）`),
        ];
        try {
            await navigator.clipboard.writeText(lines.join("\n"));
            setCopied(true);
            trackEvent("tool_copy", { tool: "wareki-converter" });
            window.setTimeout(() => setCopied(false), 1800);
        } catch {
            // ignore clipboard error
        }
    };

    return (
        <SimpleToolLayout
            containerRef={(el) => {
                containerRef = el;
            }}
            toolPath="/wareki-converter"
            nextActions={[
                { label: "履歴書PDFメーカー", href: "/resume-builder/" },
                { label: "退職日・有給消化逆算", href: "/resignation-calculator/" },
                { label: "日付・時差計算機", href: "/date-timezone/" },
            ]}
            title={title()}
            description={description()}
            preview={
                <section class="ba-card" aria-label="変換結果と入学卒業年一覧">
                    <div class="ba-card-body ba-stack-4">
                        <div class="ba-hero-box">
                            <div class="ba-text-xs ba-font-semibold" style={{ color: "var(--ba-text-muted)" }}>
                                西暦 {seirekiYear()}年 の和暦・年齢
                            </div>
                            <output class="ba-text-3xl ba-font-bold ba-text-primary">
                                {warekiText()}（{etoText()}年）
                            </output>
                            <div class="ba-text-xs" style={{ color: "var(--ba-text-muted)" }}>
                                {currentYear}年時点で満 {ageThisYear()} 歳（誕生日前は {Math.max(0, ageThisYear() - 1)} 歳）
                            </div>
                        </div>

                        <div class="ba-stack-2">
                            <div class="ba-text-xs ba-font-bold">入学・卒業年度 早見表（履歴書用）</div>
                            <dl
                                style={{
                                    display: "grid",
                                    "grid-template-columns": "1fr auto",
                                    gap: "0.4rem 1rem",
                                    margin: 0,
                                    "font-size": "0.8125rem",
                                }}
                            >
                                <For each={timeline()}>
                                    {(row) => (
                                        <>
                                            <dt style={{ color: "var(--ba-text-muted)" }}>{row.label}</dt>
                                            <dd class="ba-font-bold ba-text-right" style={{ margin: 0, "font-variant-numeric": "tabular-nums" }}>
                                                {row.year}年（{row.wareki}）
                                            </dd>
                                        </>
                                    )}
                                </For>
                            </dl>
                        </div>

                        <div class="ba-flex ba-flex-wrap ba-items-center ba-justify-between ba-gap-2">
                            <button type="button" class="ba-btn ba-btn--sm ba-btn--primary" onClick={handleCopy}>
                                {copied() ? "コピーしました" : "学歴年表をコピー"}
                            </button>
                            <SnsShareIconBar links={shareLinks()} />
                        </div>
                    </div>
                </section>
            }
            controls={
                <section class="ba-card" aria-label="生年・元号入力">
                    <div class="ba-card-body ba-stack-4">
                        <label class="ba-field">
                            <span class="ba-label">西暦（年）</span>
                            <input
                                type="number"
                                class="ba-input"
                                min="1868"
                                max="2100"
                                aria-label="西暦（年）"
                                value={seirekiYear()}
                                onInput={(e) => handleSeirekiChange(e.currentTarget.value)}
                            />
                        </label>

                        <div class="ba-stack-2">
                            <div class="ba-text-xs ba-font-bold">和暦から逆算</div>
                            <div class="ba-flex ba-flex-wrap ba-gap-1.5" role="group" aria-label="元号選択">
                                <For each={JAPANESE_ERAS}>
                                    {(era) => (
                                        <button
                                            type="button"
                                            class={`ba-btn ba-btn--xs ${selectedEra() === era.id ? "ba-btn--primary" : "ba-btn--outline"}`}
                                            onClick={() => handleApplyEra(era.id, eraYearInput())}
                                        >
                                            {era.label}
                                        </button>
                                    )}
                                </For>
                            </div>
                            <label class="ba-field">
                                <span class="ba-label">元号の年数（例: 元年=1）</span>
                                <input
                                    type="number"
                                    class="ba-input"
                                    min="1"
                                    max="80"
                                    aria-label="元号の年数"
                                    value={eraYearInput()}
                                    onInput={(e) => handleApplyEra(selectedEra(), e.currentTarget.value)}
                                />
                            </label>
                        </div>

                        <div class="ba-flex ba-flex-wrap ba-gap-1.5" role="group" aria-label="生まれ月区分">
                            <button
                                type="button"
                                class={`ba-btn ba-btn--xs ${!isEarlyBorn() ? "ba-btn--primary" : "ba-btn--outline"}`}
                                onClick={() => setIsEarlyBorn(false)}
                            >
                                4月2日〜12月31日生まれ
                            </button>
                            <button
                                type="button"
                                class={`ba-btn ba-btn--xs ${isEarlyBorn() ? "ba-btn--primary" : "ba-btn--outline"}`}
                                onClick={() => setIsEarlyBorn(true)}
                            >
                                早生まれ（1月1日〜4月1日）
                            </button>
                        </div>
                    </div>
                </section>
            }
        />
    );
}
