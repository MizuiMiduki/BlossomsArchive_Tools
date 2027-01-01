import { createMemo, createSignal, For, onSettled } from "solid-js";
import { SimpleToolLayout, SnsShareIconBar } from "../components/SimpleToolLayout";
import { usePageI18n } from "../i18n/index";
import { trackEvent } from "../utils/analytics";
import { playPageEntrance } from "../utils/animations";
import {
    clampMoney,
    clampPercent,
    comparePointVsDiscount,
} from "../utils/pointCalculator";
import { buildSnsShareLinks } from "../utils/snsShare";

export default function PointCalculator() {
    let containerRef: HTMLDivElement | undefined;

    const { title, description } = usePageI18n("/point-calculator", {
        defaultTitle: "ポイント還元 vs 現金値引き 比較計算機",
        defaultDescription:
            "「20%ポイント還元」と「18%現金値引き」のどちらがお得かを実質負担額で比較し、ポイント付与上限にぴったり到達する購入金額も即座に計算できる無料ツールです。",
    });

    const [priceInput, setPriceInput] = createSignal("10000");
    const [pointRateInput, setPointRateInput] = createSignal("20");
    const [discountRateInput, setDiscountRateInput] = createSignal("18");
    const [capInput, setCapInput] = createSignal("0");
    const [copied, setCopied] = createSignal(false);

    onSettled(() => {
        if (containerRef) playPageEntrance(containerRef);
    });

    const priceYen = createMemo(() => {
        const raw = priceInput().trim();
        return raw === "" ? 0 : clampMoney(Number(raw));
    });
    const pointRate = createMemo(() => {
        const raw = pointRateInput().trim();
        return raw === "" ? 0 : clampPercent(Number(raw));
    });
    const discountRate = createMemo(() => {
        const raw = discountRateInput().trim();
        return raw === "" ? 0 : clampPercent(Number(raw));
    });
    const pointCap = createMemo(() => {
        const raw = capInput().trim();
        return raw === "" ? 0 : clampMoney(Number(raw));
    });

    const result = createMemo(() =>
        comparePointVsDiscount(priceYen(), pointRate(), discountRate(), pointCap()),
    );

    const shareLinks = createMemo(() =>
        buildSnsShareLinks(`${title()} | BlossomsArchive Tools`, "/point-calculator/"),
    );

    const handleCopy = async () => {
        const r = result();
        const winner =
            r.betterOption === "point"
                ? `ポイント還元が ¥${r.savingsDiffYen.toLocaleString()} お得`
                : r.betterOption === "discount"
                  ? `現金値引きが ¥${r.savingsDiffYen.toLocaleString()} お得`
                  : "どちらも同じ実質額";
        const text = `¥${priceYen().toLocaleString()} の比較: ${pointRate()}%還元(実質 ¥${r.effectivePointPrice.toLocaleString()}) vs ${discountRate()}%値引(¥${r.discountPrice.toLocaleString()}) → ${winner}`;
        try {
            await navigator.clipboard.writeText(text);
            setCopied(true);
            trackEvent("tool_copy", { tool: "point-calculator" });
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
            toolPath="/point-calculator"
            nextActions={[
                { label: "割引・ポイント・単価比較計算機", href: "/price-compare/" },
                { label: "パーセント・割合計算機", href: "/percentage-calculator/" },
                { label: "リボ払い・分割払い 利息シミュレーター", href: "/revolving-calculator/" },
            ]}
            title={title()}
            description={description()}
            preview={
                <section class="ba-card" aria-label="ポイント還元比較結果">
                    <div class="ba-card-body ba-stack-4">
                        <div class="ba-surface-muted ba-stack-1" style={{ padding: "1.1rem", "border-radius": "var(--ba-radius-sm)" }}>
                            <div class="ba-text-xs ba-text-muted">どちらがお得？</div>
                            <div class="ba-mono ba-font-black ba-text-primary" style={{ "font-size": "1.65rem" }} data-testid="point-winner">
                                {result().betterOption === "point"
                                    ? `ポイント還元が ¥${result().savingsDiffYen.toLocaleString()} お得`
                                    : result().betterOption === "discount"
                                      ? `現金値引きが ¥${result().savingsDiffYen.toLocaleString()} お得`
                                      : "どちらも同額"}
                            </div>
                            <div class="ba-text-xs ba-text-muted ba-mono" data-testid="point-cap-spend">
                                {result().maxSpendForCapYen > 0
                                    ? `上限 ${pointCap().toLocaleString()}pt に到達する購入額: ¥${result().maxSpendForCapYen.toLocaleString()}`
                                    : `獲得ポイント: ${result().earnedPoints.toLocaleString()} pt`}
                            </div>
                        </div>

                        <div class="ba-grid-2 ba-gap-2">
                            <div class="ba-panel" style={{ padding: "0.75rem" }}>
                                <div class="ba-text-xs ba-text-muted">ポイント還元（実質）</div>
                                <div class="ba-mono ba-font-bold ba-text-sm" data-testid="point-eff">
                                    ¥{result().effectivePointPrice.toLocaleString()}
                                </div>
                            </div>
                            <div class="ba-panel" style={{ padding: "0.75rem" }}>
                                <div class="ba-text-xs ba-text-muted">現金値引き（支払額）</div>
                                <div class="ba-mono ba-font-bold ba-text-sm" data-testid="point-disc">
                                    ¥{result().discountPrice.toLocaleString()}
                                </div>
                            </div>
                        </div>

                        <div class="ba-flex ba-flex-wrap ba-gap-2 ba-items-center">
                            <button
                                type="button"
                                class="ba-btn ba-btn--primary ba-btn--sm"
                                onClick={handleCopy}
                            >
                                {copied() ? "コピーしました" : "比較結果をコピー"}
                            </button>
                            <SnsShareIconBar links={shareLinks()} />
                        </div>
                    </div>
                </section>
            }
            controls={
                <section class="ba-card" aria-label="還元・値引き条件">
                    <div class="ba-card-body ba-stack-4">
                        <div class="ba-stack-1">
                            <label class="ba-label" for="pt-price">商品価格 (円)</label>
                            <input
                                id="pt-price"
                                type="number"
                                min="0"
                                class="ba-input ba-mono"
                                value={priceInput()}
                                onInput={(e) => setPriceInput(e.currentTarget.value)}
                            />
                        </div>

                        <div class="ba-grid-2 ba-gap-2">
                            <div class="ba-stack-1">
                                <label class="ba-label" for="pt-rate">ポイント還元率 (%)</label>
                                <input
                                    id="pt-rate"
                                    type="number"
                                    min="0"
                                    max="100"
                                    step="0.5"
                                    class="ba-input ba-mono"
                                    value={pointRateInput()}
                                    onInput={(e) => setPointRateInput(e.currentTarget.value)}
                                />
                            </div>
                            <div class="ba-stack-1">
                                <label class="ba-label" for="pt-disc-rate">現金値引き率 (%)</label>
                                <input
                                    id="pt-disc-rate"
                                    type="number"
                                    min="0"
                                    max="100"
                                    step="0.5"
                                    class="ba-input ba-mono"
                                    value={discountRateInput()}
                                    onInput={(e) => setDiscountRateInput(e.currentTarget.value)}
                                />
                            </div>
                        </div>

                        <details class="ba-details">
                            <summary>詳細設定（付与上限ポイント）</summary>
                            <div class="ba-stack-2" style={{ "padding-top": "0.75rem" }}>
                                <label class="ba-label" for="pt-cap">付与上限ポイント (pt) — 0で無制限</label>
                                <input
                                    id="pt-cap"
                                    type="number"
                                    min="0"
                                    class="ba-input ba-mono"
                                    value={capInput()}
                                    onInput={(e) => setCapInput(e.currentTarget.value)}
                                />
                                <div class="ba-flex ba-flex-wrap ba-gap-1">
                                    <For each={[0, 1000, 3000, 5000, 10000]}>
                                        {(c) => (
                                            <button
                                                type="button"
                                                class={`ba-btn ba-btn--xs ${pointCap() === c ? "ba-btn--primary" : "ba-btn--outline"}`}
                                                onClick={() => setCapInput(String(c))}
                                            >
                                                {c === 0 ? "上限なし" : `${c.toLocaleString()}pt`}
                                            </button>
                                        )}
                                    </For>
                                </div>
                            </div>
                        </details>
                    </div>
                </section>
            }
        />
    );
}
