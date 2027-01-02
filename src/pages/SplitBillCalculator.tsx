import { createMemo, createSignal, For, onSettled, Show } from "solid-js";
import { SimpleToolLayout, SnsShareIconBar } from "../components/SimpleToolLayout";
import { usePageI18n } from "../i18n/index";
import { trackEvent } from "../utils/analytics";
import { playPageEntrance } from "../utils/animations";
import { buildSnsShareLinks } from "../utils/snsShare";
import {
    buildToolShareUrl,
    getCurrentSearchParams,
    readQueryEnum,
    readQueryNumberString,
} from "../utils/urlState";
import {
    calculateSplitBill,
    clampAmount,
    clampCount,
    type RoundingUnit,
} from "../utils/splitBillCalculator";

export default function SplitBillCalculator() {
    let containerRef: HTMLDivElement | undefined;

    const { title, description } = usePageI18n("/split-bill-calculator", {
        defaultTitle: "割り勘・傾斜配分 精算計算機",
        defaultDescription:
            "飲み会や旅行の合計金額を均等割り・傾斜配分（多め/普通/少なめ）で即座に計算できる無料割り勘ツールです。100円・500円単位の切り上げや精算メッセージコピーにも対応。",
    });

    const initialParams = getCurrentSearchParams();
    const [totalInput, setTotalInput] = createSignal(
        readQueryNumberString(initialParams, "total", "24000", 0, 100000000),
    );
    const [highInput, setHighInput] = createSignal(
        readQueryNumberString(initialParams, "high", "1", 0, 1000),
    );
    const [normalInput, setNormalInput] = createSignal(
        readQueryNumberString(initialParams, "normal", "3", 0, 1000),
    );
    const [lowInput, setLowInput] = createSignal(
        readQueryNumberString(initialParams, "low", "1", 0, 1000),
    );
    const [rounding, setRounding] = createSignal<RoundingUnit>(
        Number(readQueryEnum(initialParams, "round", ["1", "10", "100", "500", "1000"] as const, "100")) as RoundingUnit,
    );
    const [copied, setCopied] = createSignal(false);
    const [urlCopied, setUrlCopied] = createSignal(false);

    onSettled(() => {
        if (containerRef) playPageEntrance(containerRef);
    });

    const totalYen = createMemo(() => {
        const raw = totalInput().trim();
        return raw === "" ? 0 : clampAmount(Number(raw));
    });
    const highCount = createMemo(() => {
        const raw = highInput().trim();
        return raw === "" ? 0 : clampCount(Number(raw));
    });
    const normalCount = createMemo(() => {
        const raw = normalInput().trim();
        return raw === "" ? 0 : clampCount(Number(raw));
    });
    const lowCount = createMemo(() => {
        const raw = lowInput().trim();
        return raw === "" ? 0 : clampCount(Number(raw));
    });

    const result = createMemo(() =>
        calculateSplitBill(
            totalYen(),
            highCount(),
            normalCount(),
            lowCount(),
            rounding(),
        ),
    );

    const shareLinks = createMemo(() =>
        buildSnsShareLinks(`${title()} | BlossomsArchive Tools`, "/split-bill-calculator/"),
    );

    const handleCopy = async () => {
        const r = result();
        const lines = [`合計 ¥${totalYen().toLocaleString()}（${r.totalPeople}人）`];
        if (highCount() > 0) lines.push(`多め (${highCount()}人): ¥${r.highPerPerson.toLocaleString()} /人`);
        if (normalCount() > 0) lines.push(`普通 (${normalCount()}人): ¥${r.normalPerPerson.toLocaleString()} /人`);
        if (lowCount() > 0) lines.push(`少なめ (${lowCount()}人): ¥${r.lowPerPerson.toLocaleString()} /人`);
        lines.push(`回収合計: ¥${r.collectedTotal.toLocaleString()}（差額 ${r.diffAmount >= 0 ? "+" : ""}${r.diffAmount.toLocaleString()}円）`);
        try {
            await navigator.clipboard.writeText(lines.join("\n"));
            setCopied(true);
            trackEvent("tool_copy", { tool: "split-bill-calculator" });
            window.setTimeout(() => setCopied(false), 1800);
        } catch {
            // ignore clipboard errors
        }
    };

    const handleCopyShareUrl = async () => {
        const shareUrl = buildToolShareUrl("/split-bill-calculator/", {
            total: totalYen(),
            high: highCount(),
            normal: normalCount(),
            low: lowCount(),
            round: rounding(),
        });
        try {
            await navigator.clipboard.writeText(shareUrl);
            setUrlCopied(true);
            trackEvent("tool_share_url_copy", { tool: "split-bill-calculator" });
            window.setTimeout(() => setUrlCopied(false), 1800);
        } catch {
            // ignore clipboard errors
        }
    };

    return (
        <SimpleToolLayout
            containerRef={(el) => {
                containerRef = el;
            }}
            toolPath="/split-bill-calculator"
            nextActions={[
                { label: "パーセント・割合計算機", href: "/percentage-calculator/" },
                { label: "割引・ポイント・単価比較計算機", href: "/price-compare/" },
                { label: "電卓ツール", href: "/calculator/" },
            ]}
            title={title()}
            description={description()}
            preview={
                <section class="ba-card" aria-label="割り勘計算結果">
                    <div class="ba-card-body ba-stack-4">
                        <div class="ba-surface-muted ba-stack-1" style={{ padding: "1.1rem", "border-radius": "var(--ba-radius-sm)" }}>
                            <div class="ba-text-xs ba-text-muted">基本（普通）1人あたり</div>
                            <div class="ba-mono ba-font-black ba-text-primary" style={{ "font-size": "2rem" }} data-testid="split-normal">
                                ¥{result().normalPerPerson.toLocaleString()}
                            </div>
                            <div class="ba-text-xs ba-text-muted ba-mono" data-testid="split-collected">
                                回収合計: ¥{result().collectedTotal.toLocaleString()}（差額 {result().diffAmount >= 0 ? "+" : ""}{result().diffAmount.toLocaleString()}円）
                            </div>
                        </div>

                        <div class="ba-grid-2 ba-gap-2">
                            <Show when={highCount() > 0}>
                                <div class="ba-panel" style={{ padding: "0.75rem" }}>
                                    <div class="ba-text-xs ba-text-muted">多め（{highCount()}人）</div>
                                    <div class="ba-mono ba-font-bold ba-text-sm" data-testid="split-high">
                                        ¥{result().highPerPerson.toLocaleString()}
                                    </div>
                                </div>
                            </Show>
                            <Show when={lowCount() > 0}>
                                <div class="ba-panel" style={{ padding: "0.75rem" }}>
                                    <div class="ba-text-xs ba-text-muted">少なめ（{lowCount()}人）</div>
                                    <div class="ba-mono ba-font-bold ba-text-sm" data-testid="split-low">
                                        ¥{result().lowPerPerson.toLocaleString()}
                                    </div>
                                </div>
                            </Show>
                        </div>

                        <div class="ba-flex ba-flex-wrap ba-gap-2 ba-items-center">
                            <button
                                type="button"
                                class="ba-btn ba-btn--primary ba-btn--sm"
                                onClick={handleCopy}
                            >
                                {copied() ? "コピーしました" : "精算メモをコピー"}
                            </button>
                            <button
                                type="button"
                                class="ba-btn ba-btn--outline ba-btn--sm"
                                onClick={handleCopyShareUrl}
                            >
                                {urlCopied() ? "URLコピー済" : "条件URLをコピー"}
                            </button>
                            <SnsShareIconBar links={shareLinks()} />
                        </div>
                    </div>
                </section>
            }
            controls={
                <section class="ba-card" aria-label="金額と人数設定">
                    <div class="ba-card-body ba-stack-4">
                        <div class="ba-stack-1">
                            <label class="ba-label" for="split-total">
                                合計金額 (円)
                            </label>
                            <input
                                id="split-total"
                                type="number"
                                min="0"
                                step="100"
                                class="ba-input ba-mono"
                                value={totalInput()}
                                onInput={(e) => setTotalInput(e.currentTarget.value)}
                            />
                        </div>

                        <div class="ba-grid-3 ba-gap-2">
                            <div class="ba-stack-1">
                                <label class="ba-label" for="split-cnt-high">多め (人)</label>
                                <input
                                    id="split-cnt-high"
                                    type="number"
                                    min="0"
                                    class="ba-input ba-mono"
                                    value={highInput()}
                                    onInput={(e) => setHighInput(e.currentTarget.value)}
                                />
                            </div>
                            <div class="ba-stack-1">
                                <label class="ba-label" for="split-cnt-normal">普通 (人)</label>
                                <input
                                    id="split-cnt-normal"
                                    type="number"
                                    min="0"
                                    class="ba-input ba-mono"
                                    value={normalInput()}
                                    onInput={(e) => setNormalInput(e.currentTarget.value)}
                                />
                            </div>
                            <div class="ba-stack-1">
                                <label class="ba-label" for="split-cnt-low">少なめ (人)</label>
                                <input
                                    id="split-cnt-low"
                                    type="number"
                                    min="0"
                                    class="ba-input ba-mono"
                                    value={lowInput()}
                                    onInput={(e) => setLowInput(e.currentTarget.value)}
                                />
                            </div>
                        </div>

                        <div class="ba-stack-1">
                            <span class="ba-label">端数切り上げ単位</span>
                            <div class="ba-flex ba-flex-wrap ba-gap-1">
                                <For each={[
                                    { label: "1円", val: 1 as RoundingUnit },
                                    { label: "10円", val: 10 as RoundingUnit },
                                    { label: "100円", val: 100 as RoundingUnit },
                                    { label: "500円", val: 500 as RoundingUnit },
                                    { label: "1000円", val: 1000 as RoundingUnit },
                                ]}>
                                    {(u) => (
                                        <button
                                            type="button"
                                            class={`ba-btn ba-btn--xs ${rounding() === u.val ? "ba-btn--primary" : "ba-btn--outline"}`}
                                            onClick={() => setRounding(u.val)}
                                        >
                                            {u.label}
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
