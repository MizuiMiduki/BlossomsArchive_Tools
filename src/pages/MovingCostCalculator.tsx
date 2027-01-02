import { createMemo, createSignal, For, onSettled, Show } from "solid-js";
import { SimpleToolLayout, SnsShareIconBar } from "../components/SimpleToolLayout";
import { usePageI18n } from "../i18n/index";
import { trackEvent } from "../utils/analytics";
import { playPageEntrance } from "../utils/animations";
import { calculateMovingCost, clampMovingAmount } from "../utils/movingCostCalculator";
import { buildSnsShareLinks } from "../utils/snsShare";

const RENT_PRESETS = [50000, 70000, 90000, 120000, 150000];
const MONTH_OPTIONS = [0, 1, 2];
const BROKERAGE_OPTIONS = [
    { label: "0円", months: 0 },
    { label: "半月分+税", months: 0.55 },
    { label: "1ヶ月分+税", months: 1.1 },
];

export default function MovingCostCalculator() {
    let containerRef: HTMLDivElement | undefined;

    const { title, description } = usePageI18n("/moving-cost-calculator", {
        defaultTitle: "引っ越し初期費用・適正家賃計算機",
        defaultDescription:
            "家賃・敷金・礼金・仲介手数料・引越し業者費用・家具家電費から新生活の初期費用総額を一括試算し、手取り月収に対する適正家賃の目安もチェックできる無料シミュレーターです。",
    });

    const [rentInput, setRentInput] = createSignal("80000");
    const [managementFeeInput, setManagementFeeInput] = createSignal("5000");
    const [depositMonths, setDepositMonths] = createSignal(1);
    const [keyMoneyMonths, setKeyMoneyMonths] = createSignal(1);
    const [brokerageMonths, setBrokerageMonths] = createSignal(1.1);
    const [advanceRentMonths, setAdvanceRentMonths] = createSignal(1);
    const [otherInitialInput, setOtherInitialInput] = createSignal("45000");
    const [movingFeeInput, setMovingFeeInput] = createSignal("60000");
    const [furnitureInput, setFurnitureInput] = createSignal("100000");
    const [takeHomeInput, setTakeHomeInput] = createSignal("280000");
    const [copied, setCopied] = createSignal(false);

    onSettled(() => {
        if (containerRef) playPageEntrance(containerRef);
    });

    const parseMoney = (raw: string) => {
        const t = raw.trim();
        return t === "" ? 0 : clampMovingAmount(Number(t));
    };

    const result = createMemo(() =>
        calculateMovingCost({
            rent: parseMoney(rentInput()),
            managementFee: parseMoney(managementFeeInput()),
            depositMonths: depositMonths(),
            keyMoneyMonths: keyMoneyMonths(),
            brokerageMonths: brokerageMonths(),
            advanceRentMonths: advanceRentMonths(),
            otherInitialFee: parseMoney(otherInitialInput()),
            movingCompanyFee: parseMoney(movingFeeInput()),
            furnitureBudget: parseMoney(furnitureInput()),
            monthlyTakeHome: parseMoney(takeHomeInput()),
        }),
    );

    const shareLinks = createMemo(() => {
        const r = result();
        return buildSnsShareLinks(
            `引っ越し初期費用目安: ${r.totalCost.toLocaleString()}円（家賃${parseMoney(rentInput()).toLocaleString()}円） | ${title()}`,
            "/moving-cost-calculator/",
        );
    });

    const judgmentLabel = createMemo(() => {
        const j = result().rentJudgment;
        if (j === "comfortable") return "余裕あり（手取りの25%以下）";
        if (j === "appropriate") return "適正範囲（手取りの30%以下）";
        if (j === "high") return "やや高め（手取りの30%超）";
        return "手取り入力で判定";
    });

    const handleCopy = async () => {
        const r = result();
        const text = `引っ越し初期費用総額: ${r.totalCost.toLocaleString()}円（うち賃貸契約初期費用: ${r.contractTotal.toLocaleString()}円 / 毎月住居費: ${r.monthlyHousing.toLocaleString()}円）`;
        try {
            await navigator.clipboard.writeText(text);
            setCopied(true);
            trackEvent("tool_copy", { tool: "moving-cost-calculator" });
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
            toolPath="/moving-cost-calculator"
            nextActions={[
                { label: "畳・平米・坪 換算", href: "/room-size-calculator/" },
                { label: "電気代コスト計算機", href: "/electricity-calculator/" },
                { label: "手取り・給与計算機", href: "/salary-calculator/" },
            ]}
            title={title()}
            description={description()}
            preview={
                <section class="ba-card" aria-label="計算結果">
                    <div class="ba-card-body ba-stack-4">
                        <div class="ba-hero-box">
                            <div class="ba-text-xs ba-font-semibold" style={{ color: "var(--ba-text-muted)" }}>
                                引っ越し初期費用 総額目安
                            </div>
                            <output
                                class="ba-text-3xl ba-font-bold ba-text-primary"
                                style={{ "font-variant-numeric": "tabular-nums" }}
                            >
                                {result().totalCost.toLocaleString()} 円
                            </output>
                            <div class="ba-text-xs" style={{ color: "var(--ba-text-muted)" }}>
                                賃貸契約のみ: {result().contractTotal.toLocaleString()} 円 ／ 毎月住居費: {result().monthlyHousing.toLocaleString()} 円
                            </div>
                        </div>

                        <Show when={parseMoney(takeHomeInput()) > 0}>
                            <div
                                class="ba-flex ba-flex-wrap ba-items-center ba-justify-between ba-gap-2"
                                style={{
                                    padding: "0.65rem 0.85rem",
                                    "border-radius": "var(--ba-radius-sm)",
                                    "background-color": "var(--ba-surface-2)",
                                    border: "1px solid var(--ba-border)",
                                }}
                            >
                                <span class="ba-text-xs ba-font-bold">
                                    手取りに対する住居費比率: {result().rentRatioPercent.toFixed(1)}%
                                </span>
                                <span class={`ba-badge ${result().rentJudgment === "high" ? "ba-badge--neutral" : "ba-badge--primary"}`}>
                                    {judgmentLabel()}
                                </span>
                            </div>
                        </Show>

                        <dl
                            style={{
                                display: "grid",
                                "grid-template-columns": "1fr auto",
                                gap: "0.45rem 1rem",
                                margin: 0,
                                "font-size": "0.8125rem",
                            }}
                        >
                            <For each={result().breakdown}>
                                {(item) => (
                                    <>
                                        <dt style={{ color: "var(--ba-text-muted)" }}>{item.label}</dt>
                                        <dd class="ba-font-bold ba-text-right" style={{ margin: 0, "font-variant-numeric": "tabular-nums" }}>
                                            {item.amount.toLocaleString()} 円
                                        </dd>
                                    </>
                                )}
                            </For>
                        </dl>

                        <div class="ba-flex ba-flex-wrap ba-items-center ba-justify-between ba-gap-2">
                            <button type="button" class="ba-btn ba-btn--sm ba-btn--primary" onClick={handleCopy}>
                                {copied() ? "コピーしました" : "試算結果をコピー"}
                            </button>
                            <SnsShareIconBar links={shareLinks()} />
                        </div>
                    </div>
                </section>
            }
            controls={
                <section class="ba-card" aria-label="条件入力">
                    <div class="ba-card-body ba-stack-4">
                        <div class="ba-stack-2">
                            <div class="ba-text-xs ba-font-bold">家賃（円）</div>
                            <div class="ba-flex ba-flex-wrap ba-gap-1.5" role="group" aria-label="家賃プリセット">
                                <For each={RENT_PRESETS}>
                                    {(val) => (
                                        <button
                                            type="button"
                                            class={`ba-btn ba-btn--xs ${parseMoney(rentInput()) === val ? "ba-btn--primary" : "ba-btn--outline"}`}
                                            onClick={() => setRentInput(String(val))}
                                        >
                                            {(val / 10000).toFixed(0)}万円
                                        </button>
                                    )}
                                </For>
                            </div>
                            <input
                                type="number"
                                class="ba-input"
                                min="0"
                                step="1000"
                                aria-label="家賃（円）"
                                value={rentInput()}
                                onInput={(e) => setRentInput(e.currentTarget.value)}
                            />
                        </div>

                        <div class="ba-grid-2">
                            <div class="ba-stack-1">
                                <div class="ba-text-xs ba-font-bold">敷金</div>
                                <div class="ba-flex ba-flex-wrap ba-gap-1" role="group" aria-label="敷金月数">
                                    <For each={MONTH_OPTIONS}>
                                        {(m) => (
                                            <button
                                                type="button"
                                                class={`ba-btn ba-btn--xs ${depositMonths() === m ? "ba-btn--primary" : "ba-btn--outline"}`}
                                                onClick={() => setDepositMonths(m)}
                                            >
                                                {m}ヶ月
                                            </button>
                                        )}
                                    </For>
                                </div>
                            </div>
                            <div class="ba-stack-1">
                                <div class="ba-text-xs ba-font-bold">礼金</div>
                                <div class="ba-flex ba-flex-wrap ba-gap-1" role="group" aria-label="礼金月数">
                                    <For each={MONTH_OPTIONS}>
                                        {(m) => (
                                            <button
                                                type="button"
                                                class={`ba-btn ba-btn--xs ${keyMoneyMonths() === m ? "ba-btn--primary" : "ba-btn--outline"}`}
                                                onClick={() => setKeyMoneyMonths(m)}
                                            >
                                                {m}ヶ月
                                            </button>
                                        )}
                                    </For>
                                </div>
                            </div>
                        </div>

                        <div class="ba-stack-1">
                            <div class="ba-text-xs ba-font-bold">仲介手数料</div>
                            <div class="ba-flex ba-flex-wrap ba-gap-1.5" role="group" aria-label="仲介手数料">
                                <For each={BROKERAGE_OPTIONS}>
                                    {(opt) => (
                                        <button
                                            type="button"
                                            class={`ba-btn ba-btn--xs ${brokerageMonths() === opt.months ? "ba-btn--primary" : "ba-btn--outline"}`}
                                            onClick={() => setBrokerageMonths(opt.months)}
                                        >
                                            {opt.label}
                                        </button>
                                    )}
                                </For>
                            </div>
                        </div>

                        <div class="ba-grid-2">
                            <label class="ba-field">
                                <span class="ba-label">引越し業者費用（円）</span>
                                <input
                                    type="number"
                                    class="ba-input"
                                    min="0"
                                    step="5000"
                                    aria-label="引越し業者費用（円）"
                                    value={movingFeeInput()}
                                    onInput={(e) => setMovingFeeInput(e.currentTarget.value)}
                                />
                            </label>
                            <label class="ba-field">
                                <span class="ba-label">家具・家電費（円）</span>
                                <input
                                    type="number"
                                    class="ba-input"
                                    min="0"
                                    step="5000"
                                    aria-label="家具・家電費（円）"
                                    value={furnitureInput()}
                                    onInput={(e) => setFurnitureInput(e.currentTarget.value)}
                                />
                            </label>
                        </div>

                        <details class="ba-details">
                            <summary>詳細設定（管理費・手取り月収・前家賃・諸費用）</summary>
                            <div class="ba-grid-2" style={{ "margin-top": "0.75rem" }}>
                                <label class="ba-field">
                                    <span class="ba-label">管理費・共益費（円）</span>
                                    <input
                                        type="number"
                                        class="ba-input"
                                        min="0"
                                        step="500"
                                        aria-label="管理費・共益費（円）"
                                        value={managementFeeInput()}
                                        onInput={(e) => setManagementFeeInput(e.currentTarget.value)}
                                    />
                                </label>
                                <label class="ba-field">
                                    <span class="ba-label">手取り月収（円）</span>
                                    <input
                                        type="number"
                                        class="ba-input"
                                        min="0"
                                        step="10000"
                                        aria-label="手取り月収（円）"
                                        value={takeHomeInput()}
                                        onInput={(e) => setTakeHomeInput(e.currentTarget.value)}
                                    />
                                </label>
                                <label class="ba-field">
                                    <span class="ba-label">火災保険・鍵交換等（円）</span>
                                    <input
                                        type="number"
                                        class="ba-input"
                                        min="0"
                                        step="5000"
                                        aria-label="火災保険・鍵交換等（円）"
                                        value={otherInitialInput()}
                                        onInput={(e) => setOtherInitialInput(e.currentTarget.value)}
                                    />
                                </label>
                                <label class="ba-field">
                                    <span class="ba-label">前家賃（ヶ月）</span>
                                    <input
                                        type="number"
                                        class="ba-input"
                                        min="0"
                                        max="6"
                                        step="0.5"
                                        aria-label="前家賃（ヶ月）"
                                        value={advanceRentMonths()}
                                        onInput={(e) => {
                                            const v = Number(e.currentTarget.value);
                                            setAdvanceRentMonths(Number.isFinite(v) ? Math.max(0, Math.min(6, v)) : 1);
                                        }}
                                    />
                                </label>
                            </div>
                        </details>
                    </div>
                </section>
            }
        />
    );
}
