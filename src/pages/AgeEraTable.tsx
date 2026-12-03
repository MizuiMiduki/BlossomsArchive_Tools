import { createSignal, createMemo, onSettled, For, Show } from "solid-js";
import AdSense from "../components/AdSense";
import BudouX from "../components/BudouX";
import ToolIcon from "../components/ToolIcon";
import { playPageEntrance } from "../utils/animations";
import { usePageI18n } from "../i18n/index";
import {
    type EraId,
    JAPANESE_ERAS,
    convertWarekiToSeireki,
    calculateAgeAndSchoolYears,
    buildAgeEraReferenceTable,
} from "../utils/ageEraTable";

function formatTodayInput(): string {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
}

function parseDateString(
    val: string,
    fallbackYear: number,
    fallbackMonth: number,
    fallbackDay: number,
): { year: number; month: number; day: number } {
    const m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(val.trim());
    if (!m) return { year: fallbackYear, month: fallbackMonth, day: fallbackDay };
    return {
        year: Number.parseInt(m[1], 10),
        month: Number.parseInt(m[2], 10),
        day: Number.parseInt(m[3], 10),
    };
}

export default function AgeEraTable() {
    const { title: pageTitle, description } = usePageI18n("/age-era-table", {
        defaultTitle: "年齢・和暦・干支・学歴早見表",
        defaultDescription:
            "生年月日や和暦から満年齢・数え年・干支・早生まれ対応の小学校〜大学入学卒業年を自動計算し、履歴書作成や西暦・和暦・年齢早見表として活用できる無料ツールです。",
    });

    let containerRef: HTMLDivElement | undefined;
    const todayStr = formatTodayInput();

    const [birthDateStr, setBirthDateStr] = createSignal<string>("2000-04-15");
    const [refDateStr, setRefDateStr] = createSignal<string>(todayStr);
    const [warekiEra, setWarekiEra] = createSignal<EraId>("heisei");
    const [warekiYear, setWarekiYear] = createSignal<number>(12);
    const [eraFilter, setEraFilter] = createSignal<"all" | EraId>("all");
    const [tableQuery, setTableQuery] = createSignal<string>("");
    const [statusMessage, setStatusMessage] = createSignal<string>("");

    onSettled(() => {
        if (containerRef) playPageEntrance(containerRef, ".ba-card");
    });

    const summary = createMemo(() => {
        const b = parseDateString(birthDateStr(), 2000, 4, 15);
        const r = parseDateString(refDateStr(), 2026, 12, 4);
        return calculateAgeAndSchoolYears(b.year, b.month, b.day, r.year, r.month, r.day);
    });

    const refYear = createMemo(
        () => parseDateString(refDateStr(), 2026, 12, 4).year,
    );

    const referenceRows = createMemo(() => {
        const all = buildAgeEraReferenceTable(refYear(), 1926);
        const ef = eraFilter();
        const q = tableQuery().trim().toLowerCase();
        return all.filter((row) => {
            if (ef !== "all" && row.eraId !== ef) return false;
            if (!q) return true;
            return (
                String(row.year).includes(q) ||
                row.wareki.toLowerCase().includes(q) ||
                row.zodiac.toLowerCase().includes(q) ||
                `${row.ageAfterBirthday}歳`.includes(q) ||
                `${row.ageBeforeBirthday}歳`.includes(q)
            );
        });
    });

    const applyWarekiToBirth = (era: EraId, yearNum: number) => {
        const safeY = Number.isFinite(yearNum) ? Math.max(1, Math.min(99, Math.floor(yearNum))) : 1;
        setWarekiEra(era);
        setWarekiYear(safeY);
        const seireki = convertWarekiToSeireki(era, safeY);
        const cur = parseDateString(birthDateStr(), 2000, 4, 15);
        const m = String(cur.month).padStart(2, "0");
        const d = String(cur.day).padStart(2, "0");
        setBirthDateStr(`${seireki}-${m}-${d}`);
    };

    const handleCopyMilestones = async () => {
        const s = summary();
        const lines = [
            `生年月日: ${s.birthYear}年${s.birthMonth}月${s.birthDay}日（${s.warekiBirth} / ${s.zodiac}）`,
            `満年齢: ${s.age}歳（数え年 ${s.kazoeAge}歳）`,
            "",
            ...s.milestones.map((m) => `${m.year}年（${m.wareki}）${m.month}月  ${m.label}`),
        ];
        try {
            if (navigator.clipboard?.writeText) {
                await navigator.clipboard.writeText(lines.join("\n"));
                setStatusMessage("学歴・年齢サマリーをコピーしました。");
            } else {
                setStatusMessage("クリップボードコピーに非対応の環境です。");
            }
        } catch {
            setStatusMessage("コピーに失敗しました。");
        }
    };

    return (
        <div ref={containerRef} class="ba-container ba-stack-6">
            <header class="ba-card ba-stack-2">
                <div class="ba-flex ba-items-center ba-gap-3">
                    <div class="ba-icon-box ba-icon-box--primary">
                        <ToolIcon name="clock" class="ba-icon-md" />
                    </div>
                    <div>
                        <h1 class="ba-title-xl">{pageTitle()}</h1>
                        <p class="ba-text-muted ba-text-sm">
                            <BudouX text={description()} />
                        </p>
                    </div>
                </div>
            </header>

            {/* 計算機 */}
            <div class="ba-grid ba-grid--cols-1 ba-grid--lg-12 ba-gap-6">
                <section class="ba-card ba-lg-col-span-5 ba-stack-4">
                    <h2 class="ba-title-md">1. 生年月日・和暦・基準日を入力</h2>

                    <label class="ba-field">
                        <span class="ba-label">生年月日（西暦）</span>
                        <input
                            type="date"
                            class="ba-input ba-input--sm"
                            value={birthDateStr()}
                            onInput={(e) => setBirthDateStr(e.currentTarget.value)}
                            aria-label="生年月日"
                        />
                    </label>

                    <div class="ba-stack-2">
                        <span class="ba-label">和暦から生年を逆引き</span>
                        <div class="ba-flex ba-gap-2">
                            <select
                                class="ba-select ba-select--sm"
                                value={warekiEra()}
                                onChange={(e) =>
                                    applyWarekiToBirth(
                                        e.currentTarget.value as EraId,
                                        warekiYear(),
                                    )
                                }
                                aria-label="元号を選択"
                            >
                                <For each={JAPANESE_ERAS}>
                                    {(era) => <option value={era.id}>{era.name}</option>}
                                </For>
                            </select>
                            <input
                                type="number"
                                min="1"
                                max="99"
                                class="ba-input ba-input--sm"
                                style={{ "max-width": "100px" }}
                                value={warekiYear()}
                                onInput={(e) =>
                                    applyWarekiToBirth(
                                        warekiEra(),
                                        Number.parseInt(e.currentTarget.value, 10),
                                    )
                                }
                                aria-label="和暦の年"
                            />
                            <span class="ba-text-sm ba-self-center">年</span>
                        </div>
                    </div>

                    <div class="ba-field">
                        <div class="ba-flex ba-items-center ba-justify-between">
                            <span class="ba-label">計算基準日</span>
                            <button
                                type="button"
                                class="ba-btn ba-btn--xs ba-btn--outline"
                                onClick={() => setRefDateStr(formatTodayInput())}
                            >
                                今日に戻す
                            </button>
                        </div>
                        <input
                            type="date"
                            class="ba-input ba-input--sm"
                            value={refDateStr()}
                            onInput={(e) => setRefDateStr(e.currentTarget.value)}
                            aria-label="計算基準日"
                        />
                    </div>

                    <div class="ba-grid ba-grid--cols-2 ba-gap-3">
                        <div class="ba-panel ba-stack-1">
                            <span class="ba-text-xs ba-text-muted">満年齢</span>
                            <span class="ba-text-xl ba-font-black ba-text-primary">
                                {summary().age}歳
                            </span>
                            <span class="ba-text-xs ba-text-muted">
                                数え年 {summary().kazoeAge}歳
                            </span>
                        </div>
                        <div class="ba-panel ba-stack-1">
                            <span class="ba-text-xs ba-text-muted">和暦・干支</span>
                            <span class="ba-text-lg ba-font-bold">{summary().warekiBirth}</span>
                            <span class="ba-text-xs ba-text-muted">{summary().zodiac}</span>
                        </div>
                    </div>

                    <p class="ba-text-xs ba-text-muted">
                        学年区分:{" "}
                        {summary().isHayaumare
                            ? "早生まれ（1月1日〜4月1日生まれ）"
                            : "通常学年（4月2日〜12月31日生まれ）"}
                        ／ 生後 {summary().daysSinceBirth.toLocaleString()}日
                    </p>
                </section>

                {/* 入学・卒業年一覧 */}
                <section class="ba-card ba-lg-col-span-7 ba-stack-4">
                    <div class="ba-flex ba-flex-wrap ba-items-center ba-justify-between ba-gap-2">
                        <h2 class="ba-title-md">2. 入学・卒業年タイムライン（履歴書用）</h2>
                        <button
                            type="button"
                            class="ba-btn ba-btn--sm ba-btn--primary"
                            onClick={() => void handleCopyMilestones()}
                        >
                            年表をコピー
                        </button>
                    </div>

                    <Show when={statusMessage()}>
                        <p class="ba-text-xs ba-font-semibold" role="status">
                            {statusMessage()}
                        </p>
                    </Show>

                    <div style={{ "overflow-x": "auto" }}>
                        <table class="ba-table ba-w-full">
                            <thead>
                                <tr>
                                    <th>西暦</th>
                                    <th>和暦</th>
                                    <th>月</th>
                                    <th>区分</th>
                                </tr>
                            </thead>
                            <tbody>
                                <For each={summary().milestones}>
                                    {(m) => (
                                        <tr>
                                            <td class="ba-font-bold">{m.year}年</td>
                                            <td>{m.wareki}</td>
                                            <td>{m.month}月</td>
                                            <td class="ba-font-semibold">{m.label}</td>
                                        </tr>
                                    )}
                                </For>
                            </tbody>
                        </table>
                    </div>
                </section>
            </div>

            {/* 早見表 */}
            <section class="ba-card ba-stack-4">
                <div class="ba-flex ba-flex-wrap ba-items-center ba-justify-between ba-gap-3">
                    <h2 class="ba-title-md">
                        3. 年齢・和暦・西暦・干支 早見表（{refYear()}年基準）
                    </h2>
                    <div class="ba-flex ba-flex-wrap ba-gap-2">
                        <For
                            each={[
                                { id: "all", label: "すべて" },
                                { id: "reiwa", label: "令和" },
                                { id: "heisei", label: "平成" },
                                { id: "showa", label: "昭和" },
                            ] as const}
                        >
                            {(item) => (
                                <button
                                    type="button"
                                    class={`ba-btn ba-btn--xs ${
                                        eraFilter() === item.id
                                            ? "ba-btn--primary"
                                            : "ba-btn--outline"
                                    }`}
                                    onClick={() => setEraFilter(item.id)}
                                    aria-pressed={eraFilter() === item.id ? "true" : "false"}
                                >
                                    {item.label}
                                </button>
                            )}
                        </For>
                        <input
                            type="text"
                            class="ba-input ba-input--sm"
                            style={{ "max-width": "210px" }}
                            placeholder="西暦・和暦・干支・年齢で検索"
                            value={tableQuery()}
                            onInput={(e) => setTableQuery(e.currentTarget.value)}
                            aria-label="早見表を検索"
                        />
                    </div>
                </div>

                <div style={{ "max-height": "420px", "overflow-y": "auto" }}>
                    <table class="ba-table ba-w-full">
                        <thead>
                            <tr>
                                <th>西暦</th>
                                <th>和暦</th>
                                <th>干支</th>
                                <th>年齢（誕生日前 / 後）</th>
                                <th>高校卒業目安</th>
                                <th>大学卒業目安</th>
                            </tr>
                        </thead>
                        <tbody>
                            <For each={referenceRows()}>
                                {(row) => (
                                    <tr>
                                        <td class="ba-font-bold">{row.year}年</td>
                                        <td>{row.wareki}</td>
                                        <td>{row.zodiac}</td>
                                        <td>
                                            {row.ageBeforeBirthday}歳 / {row.ageAfterBirthday}歳
                                        </td>
                                        <td>{row.highGradYear}年3月</td>
                                        <td>{row.univGradYear}年3月</td>
                                    </tr>
                                )}
                            </For>
                        </tbody>
                    </table>
                </div>
            </section>

            <AdSense />
        </div>
    );
}
