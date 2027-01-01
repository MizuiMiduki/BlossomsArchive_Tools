import { createMemo, createSignal, For, onSettled } from "solid-js";
import { SimpleToolLayout, SnsShareIconBar } from "../components/SimpleToolLayout";
import { usePageI18n } from "../i18n/index";
import { trackEvent } from "../utils/analytics";
import { playPageEntrance } from "../utils/animations";
import { buildSnsShareLinks } from "../utils/snsShare";
import {
    calculateSubscriptionSummary,
    clampSubMoney,
    compareMonthlyVsAnnualPlan,
    type SubscriptionItem,
} from "../utils/subscriptionCalculator";

export default function SubscriptionCalculator() {
    let containerRef: HTMLDivElement | undefined;

    const { title, description } = usePageI18n("/subscription-calculator", {
        defaultTitle: "サブスク・固定費 年間コスト計算機",
        defaultDescription:
            "月額サブスクや固定費を登録して1年間・3年間・5年間の総額を可視化し、月額払いと年額プランの割引率・損益分岐月数も比較できる無料節約シミュレーターです。",
    });

    const [items, setItems] = createSignal<SubscriptionItem[]>([
        { id: "1", name: "動画配信", monthlyYen: 1490 },
        { id: "2", name: "音楽サブスク", monthlyYen: 1080 },
        { id: "3", name: "クラウド容量", monthlyYen: 400 },
    ]);
    const [newName, setNewName] = createSignal("");
    const [newPrice, setNewPrice] = createSignal("");
    const [planMonthlyInput, setPlanMonthlyInput] = createSignal("1000");
    const [planAnnualInput, setPlanAnnualInput] = createSignal("9800");
    const [copied, setCopied] = createSignal(false);

    onSettled(() => {
        if (containerRef) playPageEntrance(containerRef);
    });

    const summary = createMemo(() => calculateSubscriptionSummary(items()));

    const planComparison = createMemo(() => {
        const m = planMonthlyInput().trim() === "" ? 0 : clampSubMoney(Number(planMonthlyInput()));
        const a = planAnnualInput().trim() === "" ? 0 : clampSubMoney(Number(planAnnualInput()));
        return compareMonthlyVsAnnualPlan(m, a);
    });

    const shareLinks = createMemo(() =>
        buildSnsShareLinks(`${title()} | BlossomsArchive Tools`, "/subscription-calculator/"),
    );

    const handleAddItem = () => {
        const name = newName().trim() || `サービス ${items().length + 1}`;
        const price = newPrice().trim() === "" ? 0 : clampSubMoney(Number(newPrice()));
        setItems((prev) => [
            ...prev,
            { id: String(Date.now()), name, monthlyYen: price },
        ]);
        setNewName("");
        setNewPrice("");
    };

    const handleRemove = (id: string) => {
        setItems((prev) => prev.filter((it) => it.id !== id));
    };

    const handleCopy = async () => {
        const s = summary();
        const lines = items().map((it) => `- ${it.name}: ¥${it.monthlyYen.toLocaleString()}/月`);
        lines.push(`月額合計: ¥${s.monthlyTotal.toLocaleString()} / 年間: ¥${s.yearlyTotal.toLocaleString()} / 5年間: ¥${s.fiveYearTotal.toLocaleString()}`);
        try {
            await navigator.clipboard.writeText(lines.join("\n"));
            setCopied(true);
            trackEvent("tool_copy", { tool: "subscription-calculator" });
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
            toolPath="/subscription-calculator"
            nextActions={[
                { label: "ポイント還元 vs 現金値引き比較", href: "/point-calculator/" },
                { label: "電気代・消費電力コスト計算機", href: "/electricity-calculator/" },
                { label: "複利・積立・ローン返済計算機", href: "/compound-calculator/" },
            ]}
            title={title()}
            description={description()}
            preview={
                <section class="ba-card" aria-label="サブスク年間コスト結果">
                    <div class="ba-card-body ba-stack-4">
                        <div class="ba-surface-muted ba-stack-1" style={{ padding: "1.1rem", "border-radius": "var(--ba-radius-sm)" }}>
                            <div class="ba-text-xs ba-text-muted">年間の固定費合計</div>
                            <div class="ba-mono ba-font-black ba-text-primary" style={{ "font-size": "2rem" }} data-testid="sub-yearly">
                                ¥{summary().yearlyTotal.toLocaleString()}
                            </div>
                            <div class="ba-text-xs ba-text-muted ba-mono" data-testid="sub-monthly">
                                月額合計: ¥{summary().monthlyTotal.toLocaleString()} / 5年間: ¥{summary().fiveYearTotal.toLocaleString()}
                            </div>
                        </div>

                        <div class="ba-panel ba-stack-1" style={{ padding: "0.8rem" }}>
                            <div class="ba-text-xs ba-text-muted">年払い切替シミュレーション</div>
                            <div class="ba-mono ba-font-bold ba-text-sm" data-testid="sub-plan-diff">
                                年間節約: ¥{planComparison().yearlySavings.toLocaleString()}（{planComparison().discountPercent.toFixed(1)}% OFF / {planComparison().breakEvenMonths}ヶ月以上で元が取れる）
                            </div>
                        </div>

                        <div class="ba-flex ba-flex-wrap ba-gap-2 ba-items-center">
                            <button
                                type="button"
                                class="ba-btn ba-btn--primary ba-btn--sm"
                                onClick={handleCopy}
                            >
                                {copied() ? "コピーしました" : "内訳をコピー"}
                            </button>
                            <SnsShareIconBar links={shareLinks()} />
                        </div>
                    </div>
                </section>
            }
            controls={
                <section class="ba-card" aria-label="サブスク一覧と年払い設定">
                    <div class="ba-card-body ba-stack-4">
                        <div class="ba-stack-2">
                            <span class="ba-label">登録中の固定費・サブスク</span>
                            <For each={items()}>
                                {(item) => (
                                    <div class="ba-panel ba-flex ba-justify-between ba-items-center ba-gap-2" style={{ padding: "0.5rem 0.75rem" }}>
                                        <span class="ba-text-xs ba-font-bold">{item.name}</span>
                                        <div class="ba-flex ba-items-center ba-gap-2">
                                            <span class="ba-mono ba-text-xs">¥{item.monthlyYen.toLocaleString()}/月</span>
                                            <button
                                                type="button"
                                                class="ba-btn ba-btn--xs ba-btn--outline"
                                                aria-label={`${item.name}を削除`}
                                                onClick={() => handleRemove(item.id)}
                                            >
                                                削除
                                            </button>
                                        </div>
                                    </div>
                                )}
                            </For>
                        </div>

                        <div class="ba-grid-3 ba-gap-2">
                            <input
                                type="text"
                                aria-label="新規サービス名"
                                placeholder="サービス名"
                                class="ba-input"
                                value={newName()}
                                onInput={(e) => setNewName(e.currentTarget.value)}
                            />
                            <input
                                type="number"
                                aria-label="月額料金 (円)"
                                placeholder="月額 (円)"
                                min="0"
                                class="ba-input ba-mono"
                                value={newPrice()}
                                onInput={(e) => setNewPrice(e.currentTarget.value)}
                            />
                            <button
                                type="button"
                                class="ba-btn ba-btn--primary ba-btn--sm"
                                onClick={handleAddItem}
                            >
                                追加
                            </button>
                        </div>

                        <details class="ba-details">
                            <summary>詳細（月額 vs 年額プラン比較）</summary>
                            <div class="ba-grid-2 ba-gap-2" style={{ "padding-top": "0.75rem" }}>
                                <div class="ba-stack-1">
                                    <label class="ba-label" for="sub-plan-m">月額プラン (円)</label>
                                    <input
                                        id="sub-plan-m"
                                        type="number"
                                        min="0"
                                        class="ba-input ba-mono"
                                        value={planMonthlyInput()}
                                        onInput={(e) => setPlanMonthlyInput(e.currentTarget.value)}
                                    />
                                </div>
                                <div class="ba-stack-1">
                                    <label class="ba-label" for="sub-plan-a">年額プラン (円)</label>
                                    <input
                                        id="sub-plan-a"
                                        type="number"
                                        min="0"
                                        class="ba-input ba-mono"
                                        value={planAnnualInput()}
                                        onInput={(e) => setPlanAnnualInput(e.currentTarget.value)}
                                    />
                                </div>
                            </div>
                        </details>
                    </div>
                </section>
            }
        />
    );
}
