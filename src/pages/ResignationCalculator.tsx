import { createMemo, createSignal, For, onSettled, Show } from "solid-js";
import { SimpleToolLayout, SnsShareIconBar } from "../components/SimpleToolLayout";
import { usePageI18n } from "../i18n/index";
import { trackEvent } from "../utils/analytics";
import { playPageEntrance } from "../utils/animations";
import {
    calculateResignationSchedule,
    clampPaidLeaveDays,
} from "../utils/resignationCalculator";
import { buildSnsShareLinks } from "../utils/snsShare";

export default function ResignationCalculator() {
    let containerRef: HTMLDivElement | undefined;

    const { title, description } = usePageI18n("/resignation-calculator", {
        defaultTitle: "退職日・有給消化カレンダー逆算ツール",
        defaultDescription:
            "希望する退職日と有給休暇の残日数から、有給消化開始日・最終出社日・退職届提出の目安日（14日前）を土日祝日ルールに合わせて逆算できる無料ツールです。",
    });

    const [resignationDate, setResignationDate] = createSignal("2027-03-31");
    const [leaveInput, setLeaveInput] = createSignal("20");
    const [businessDaysOnly, setBusinessDaysOnly] = createSignal(true);
    const [copied, setCopied] = createSignal(false);

    onSettled(() => {
        if (containerRef) playPageEntrance(containerRef);
    });

    const leaveDays = createMemo(() => {
        const raw = leaveInput().trim();
        return raw === "" ? 0 : clampPaidLeaveDays(Number(raw));
    });

    const result = createMemo(() =>
        calculateResignationSchedule(
            resignationDate(),
            leaveDays(),
            businessDaysOnly(),
        ),
    );

    const shareLinks = createMemo(() =>
        buildSnsShareLinks(`${title()} | BlossomsArchive Tools`, "/resignation-calculator/"),
    );

    const handleCopy = async () => {
        const r = result();
        if (!r.valid) return;
        const text = `退職日: ${r.resignationDate} / 有給 ${r.paidLeaveDays}日消化\n最終出社日: ${r.lastWorkDate}\n有給消化開始: ${r.leaveStartDate}\n退職届目安(14日前): ${r.noticeDeadlineDate}`;
        try {
            await navigator.clipboard.writeText(text);
            setCopied(true);
            trackEvent("tool_copy", { tool: "resignation-calculator" });
            window.setTimeout(() => setCopied(false), 1800);
        } catch {
            // ignore clipboard errors
        }
    };

    return (
        <SimpleToolLayout
            containerRef={(el) => {
                containerRef = el;
            }}
            toolPath="/resignation-calculator"
            nextActions={[
                { label: "年収・月収 手取り計算シミュレーター", href: "/salary-calculator/" },
                { label: "日数・タイムゾーン計算", href: "/date-timezone-calculator/" },
                { label: "履歴書作成ツール", href: "/resume-builder/" },
            ]}
            title={title()}
            description={description()}
            preview={
                <section class="ba-card" aria-label="退職スケジュール逆算結果">
                    <div class="ba-card-body ba-stack-4">
                        <Show
                            when={result().valid}
                            fallback={
                                <div role="alert" class="ba-alert ba-alert--error">
                                    有効な退職希望日を選択してください。
                                </div>
                            }
                        >
                            <div class="ba-surface-muted ba-stack-1" style={{ padding: "1.1rem", "border-radius": "var(--ba-radius-sm)" }}>
                                <div class="ba-text-xs ba-text-muted">最終出社日（この日までに出社・引き継ぎ）</div>
                                <div class="ba-mono ba-font-black ba-text-primary" style={{ "font-size": "1.9rem" }} data-testid="resign-last-work">
                                    {result().lastWorkDate}
                                </div>
                                <div class="ba-text-xs ba-text-muted ba-mono" data-testid="resign-leave-start">
                                    有給消化開始日: {result().leaveStartDate}（{result().paidLeaveDays}日分）
                                </div>
                            </div>

                            <div class="ba-grid-2 ba-gap-2">
                                <div class="ba-panel" style={{ padding: "0.75rem" }}>
                                    <div class="ba-text-xs ba-text-muted">退職日</div>
                                    <div class="ba-mono ba-font-bold ba-text-sm">{result().resignationDate}</div>
                                </div>
                                <div class="ba-panel" style={{ padding: "0.75rem" }}>
                                    <div class="ba-text-xs ba-text-muted">退職申し出目安（14日前）</div>
                                    <div class="ba-mono ba-font-bold ba-text-sm">{result().noticeDeadlineDate}</div>
                                </div>
                            </div>
                        </Show>

                        <div class="ba-flex ba-flex-wrap ba-gap-2 ba-items-center">
                            <button
                                type="button"
                                class="ba-btn ba-btn--primary ba-btn--sm"
                                onClick={handleCopy}
                            >
                                {copied() ? "コピーしました" : "スケジュールをコピー"}
                            </button>
                            <SnsShareIconBar links={shareLinks()} />
                        </div>
                    </div>
                </section>
            }
            controls={
                <section class="ba-card" aria-label="退職条件設定">
                    <div class="ba-card-body ba-stack-4">
                        <div class="ba-stack-1">
                            <label class="ba-label" for="resign-date">希望する退職日</label>
                            <input
                                id="resign-date"
                                type="date"
                                class="ba-input ba-mono"
                                value={resignationDate()}
                                onInput={(e) => setResignationDate(e.currentTarget.value)}
                            />
                        </div>

                        <div class="ba-stack-1">
                            <label class="ba-label" for="resign-leave">残っている有給休暇 (日)</label>
                            <input
                                id="resign-leave"
                                type="number"
                                min="0"
                                max="80"
                                class="ba-input ba-mono"
                                value={leaveInput()}
                                onInput={(e) => setLeaveInput(e.currentTarget.value)}
                            />
                            <div class="ba-flex ba-flex-wrap ba-gap-1">
                                <For each={[0, 5, 10, 15, 20, 40]}>
                                    {(d) => (
                                        <button
                                            type="button"
                                            class={`ba-btn ba-btn--xs ${leaveDays() === d ? "ba-btn--primary" : "ba-btn--outline"}`}
                                            onClick={() => setLeaveInput(String(d))}
                                        >
                                            {d}日
                                        </button>
                                    )}
                                </For>
                            </div>
                        </div>

                        <div class="ba-stack-1">
                            <span class="ba-label">有給消化のカウント方式</span>
                            <div class="ba-grid-2 ba-gap-2">
                                <button
                                    type="button"
                                    class={`ba-btn ba-btn--sm ${businessDaysOnly() ? "ba-btn--primary" : "ba-btn--outline"}`}
                                    onClick={() => setBusinessDaysOnly(true)}
                                >
                                    営業日のみ（土日除く）
                                </button>
                                <button
                                    type="button"
                                    class={`ba-btn ba-btn--sm ${!businessDaysOnly() ? "ba-btn--primary" : "ba-btn--outline"}`}
                                    onClick={() => setBusinessDaysOnly(false)}
                                >
                                    カレンダー日（シフト等）
                                </button>
                            </div>
                        </div>
                    </div>
                </section>
            }
        />
    );
}
