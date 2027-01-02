import { createSignal, createMemo, onSettled, For, Show } from "solid-js";
import { SimpleToolLayout, SnsShareIconBar } from "../components/SimpleToolLayout";
import { playPageEntrance } from "../utils/animations";
import { usePageI18n } from "../i18n/index";
import { buildSnsShareLinks } from "../utils/snsShare";
import {
    type CompareProductInput,
    type QuantityUnit,
    type DiscountType,
    clampNonNegative,
    calculateProductComparison,
    calculateQuickDiscount,
} from "../utils/priceCompare";

export default function PriceCompare() {
    const { title: pageTitle, description } = usePageI18n("/price-compare", {
        defaultTitle: "割引・ポイント・単価比較計算機",
        defaultDescription:
            "商品の割引率（%引き・円引き）・ポイント還元率・内容量（g/kg/ml/L/個）から1g・100gあたりの実質単価を自動計算し、どれが一番お得かを比較できる無料Webツールです。",
    });

    let containerRef: HTMLDivElement | undefined;
    let productSeq = 10;

    const [pointOnOriginal, setPointOnOriginal] = createSignal<boolean>(false);
    const [products, setProducts] = createSignal<CompareProductInput[]>([
        {
            id: "p-1",
            name: "商品A（店頭特売）",
            price: 498,
            discountType: "percent",
            discountValue: 20,
            pointRatePercent: 1,
            quantity: 450,
            unit: "g",
        },
        {
            id: "p-2",
            name: "商品B（大容量パック）",
            price: 1180,
            discountType: "yen",
            discountValue: 100,
            pointRatePercent: 10,
            quantity: 1.2,
            unit: "kg",
        },
    ]);

    // クイック割引＆ポイント計算
    const [quickPrice, setQuickPrice] = createSignal<number>(3980);
    const [quickTax, setQuickTax] = createSignal<0 | 8 | 10>(0);
    const [quickDiscount, setQuickDiscount] = createSignal<number>(20);
    const [quickCoupon, setQuickCoupon] = createSignal<number>(300);
    const [quickPointRate, setQuickPointRate] = createSignal<number>(10);

    onSettled(() => {
        if (containerRef) playPageEntrance(containerRef, ".ba-card");
    });

    const comparisonResults = createMemo(() =>
        calculateProductComparison(products(), pointOnOriginal()),
    );

    const quickResult = createMemo(() =>
        calculateQuickDiscount(
            quickPrice(),
            quickTax(),
            quickDiscount(),
            quickCoupon(),
            quickPointRate(),
        ),
    );

    const addProduct = () => {
        productSeq += 1;
        setProducts((prev) => [
            ...prev,
            {
                id: `p-${productSeq}`,
                name: `商品${String.fromCharCode(65 + (prev.length % 26))}`,
                price: 500,
                discountType: "percent",
                discountValue: 0,
                pointRatePercent: 0,
                quantity: 500,
                unit: "g",
            },
        ]);
    };

    const removeProduct = (id: string) => {
        if (products().length <= 1) return;
        setProducts((prev) => prev.filter((p) => p.id !== id));
    };

    const productIds = createMemo(() => products().map((p) => p.id));

    const updateProduct = <K extends keyof CompareProductInput>(
        id: string,
        key: K,
        value: CompareProductInput[K],
    ) => {
        setProducts((prev) =>
            prev.map((p) => (p.id === id ? { ...p, [key]: value } : p)),
        );
    };

    const cheapestResult = createMemo(
        () => comparisonResults().find((r) => r.isCheapest) ?? comparisonResults()[0],
    );

    const shareLinks = createMemo(() =>
        buildSnsShareLinks(`${pageTitle()} | BlossomsArchive Tools`, "/price-compare/"),
    );

    return (
        <SimpleToolLayout
            containerRef={(el) => {
                containerRef = el;
            }}
            toolPath="/price-compare"
            title={pageTitle()}
            description={description()}
            mobileOrder="controls-first"
            nextActions={[
                { label: "ポイント還元 vs 現金値引き比較", href: "/point-calculator/" },
                { label: "パーセント・割引計算機", href: "/percentage-calculator/" },
                { label: "割り勘・傾斜配分 精算計算機", href: "/split-bill-calculator/" },
            ]}
            preview={
                <section class="ba-card" aria-label="比較結果サマリー">
                    <div class="ba-card-body ba-stack-4">
                        <Show when={cheapestResult()}>
                            {(best) => (
                                <div class="ba-surface-muted ba-stack-1" style={{ padding: "1rem", "border-radius": "var(--ba-radius-sm)" }}>
                                    <div class="ba-flex ba-items-center ba-justify-between ba-gap-2">
                                        <span class="ba-text-xs ba-text-muted">一番お得な商品</span>
                                        <span class="ba-badge ba-badge--success">最安</span>
                                    </div>
                                    <div class="ba-font-black ba-text-primary ba-text-lg">
                                        {products().find((p) => p.id === best().id)?.name ?? "商品"}
                                    </div>
                                    <div class="ba-mono ba-font-bold ba-text-sm">
                                        単価 {best().unitPrice.toFixed(2)}円 / {best().baseUnitLabel}（実質 {best().effectivePrice.toLocaleString()}円）
                                    </div>
                                </div>
                            )}
                        </Show>

                        <div class="ba-stack-2">
                            <div class="ba-text-xs ba-font-bold ba-text-muted">クイック割引・ポイント計算結果</div>
                            <div class="ba-grid ba-grid--cols-2 ba-gap-2">
                                <div class="ba-panel ba-stack-1" style={{ padding: "0.7rem" }}>
                                    <span class="ba-text-xs ba-text-muted">お支払い金額</span>
                                    <span class="ba-text-lg ba-font-black ba-mono">
                                        {quickResult().afterDiscountPrice.toLocaleString()}円
                                    </span>
                                </div>
                                <div class="ba-panel ba-stack-1" style={{ padding: "0.7rem" }}>
                                    <span class="ba-text-xs ba-text-muted">獲得ポイント</span>
                                    <span class="ba-text-lg ba-font-black ba-text-primary ba-mono">
                                        {quickResult().earnedPoints.toLocaleString()} P
                                    </span>
                                </div>
                                <div class="ba-panel ba-stack-1" style={{ padding: "0.7rem" }}>
                                    <span class="ba-text-xs ba-text-muted">実質負担額</span>
                                    <span class="ba-text-lg ba-font-black ba-text-success ba-mono">
                                        {quickResult().effectivePrice.toLocaleString()}円
                                    </span>
                                </div>
                                <div class="ba-panel ba-stack-1" style={{ padding: "0.7rem" }}>
                                    <span class="ba-text-xs ba-text-muted">実質トータルお得率</span>
                                    <span class="ba-text-lg ba-font-black ba-mono">
                                        {quickResult().effectiveSavePercent.toFixed(1)}% OFF
                                    </span>
                                </div>
                            </div>
                        </div>

                        <div class="ba-flex ba-items-center ba-justify-between ba-gap-2">
                            <span class="ba-text-xs ba-text-muted">結果をシェア</span>
                            <SnsShareIconBar links={shareLinks()} />
                        </div>
                    </div>
                </section>
            }
            controls={
                <div class="ba-stack-4">
            {/* セクション1: 実質単価（1gあたり）比較 */}
            <section class="ba-card ba-stack-4">
                <div class="ba-flex ba-flex-wrap ba-items-center ba-justify-between ba-gap-3">
                    <h2 class="ba-title-md">1. 実質単価（1g・1ml・1個あたり）比較</h2>
                    <div class="ba-flex ba-flex-wrap ba-items-center ba-gap-3">
                        <label class="ba-flex ba-items-center ba-gap-2">
                            <input
                                type="checkbox"
                                class="ba-toggle ba-toggle--sm"
                                checked={pointOnOriginal()}
                                onChange={(e) => setPointOnOriginal(e.currentTarget.checked)}
                            />
                            <span class="ba-text-xs">割引前の価格に対してポイント還元</span>
                        </label>
                        <button
                            type="button"
                            class="ba-btn ba-btn--sm ba-btn--primary"
                            onClick={addProduct}
                        >
                            + 比較商品を追加
                        </button>
                    </div>
                </div>

                <div class="ba-grid ba-grid--cols-1 ba-grid--lg-2 ba-gap-4">
                    <For each={productIds()}>
                        {(prodId, idx) => {
                            const prod = createMemo(() =>
                                products().find((p) => p.id === prodId),
                            );
                            const res = createMemo(() =>
                                comparisonResults().find((r) => r.id === prodId),
                            );
                            return (
                                <article
                                    class="ba-panel ba-stack-3"
                                    style={{
                                        border: res()?.isCheapest
                                            ? "2px solid var(--ba-success)"
                                            : "1px solid var(--ba-border)",
                                    }}
                                >
                                    <div class="ba-flex ba-items-center ba-justify-between ba-gap-2">
                                        <div class="ba-flex ba-items-center ba-gap-2">
                                            <input
                                                type="text"
                                                class="ba-input ba-input--sm ba-font-bold"
                                                value={prod()?.name ?? ""}
                                                onInput={(e) =>
                                                    updateProduct(
                                                        prodId,
                                                        "name",
                                                        e.currentTarget.value,
                                                    )
                                                }
                                                aria-label={`商品名 ${idx() + 1}`}
                                            />
                                            <Show when={res()?.isCheapest}>
                                                <span class="ba-badge ba-badge--success">
                                                    一番お得
                                                </span>
                                            </Show>
                                        </div>
                                        <Show when={products().length > 1}>
                                            <button
                                                type="button"
                                                class="ba-btn ba-btn--xs ba-btn--ghost"
                                                onClick={() => removeProduct(prodId)}
                                                aria-label={`商品 ${idx() + 1} を削除`}
                                            >
                                                ×
                                            </button>
                                        </Show>
                                    </div>

                                    <div class="ba-grid ba-grid--cols-2 ba-gap-3">
                                        <label class="ba-field">
                                            <span class="ba-label">表示価格（円）</span>
                                            <input
                                                type="number"
                                                min="0"
                                                class="ba-input ba-input--sm"
                                                value={prod()?.price ?? 0}
                                                onInput={(e) =>
                                                    updateProduct(
                                                        prodId,
                                                        "price",
                                                        clampNonNegative(
                                                            Number.parseFloat(e.currentTarget.value),
                                                        ),
                                                    )
                                                }
                                                aria-label={`価格 ${idx() + 1}`}
                                            />
                                        </label>

                                        <label class="ba-field">
                                            <span class="ba-label">ポイント還元（%）</span>
                                            <input
                                                type="number"
                                                min="0"
                                                max="100"
                                                step="0.5"
                                                class="ba-input ba-input--sm"
                                                value={prod()?.pointRatePercent ?? 0}
                                                onInput={(e) =>
                                                    updateProduct(
                                                        prodId,
                                                        "pointRatePercent",
                                                        clampNonNegative(
                                                            Number.parseFloat(e.currentTarget.value),
                                                            100,
                                                        ),
                                                    )
                                                }
                                                aria-label={`ポイント還元率 ${idx() + 1}`}
                                            />
                                        </label>
                                    </div>

                                    <div class="ba-grid ba-grid--cols-2 ba-gap-3">
                                        <label class="ba-field">
                                            <span class="ba-label">割引</span>
                                            <div class="ba-flex ba-gap-1">
                                                <input
                                                    type="number"
                                                    min="0"
                                                    class="ba-input ba-input--sm"
                                                    value={prod()?.discountValue ?? 0}
                                                    onInput={(e) =>
                                                        updateProduct(
                                                            prodId,
                                                            "discountValue",
                                                            clampNonNegative(
                                                                Number.parseFloat(
                                                                    e.currentTarget.value,
                                                                ),
                                                            ),
                                                        )
                                                    }
                                                    aria-label={`割引値 ${idx() + 1}`}
                                                />
                                                <select
                                                    class="ba-select ba-select--sm"
                                                    style={{ "max-width": "84px" }}
                                                    value={prod()?.discountType ?? "percent"}
                                                    onChange={(e) =>
                                                        updateProduct(
                                                            prodId,
                                                            "discountType",
                                                            e.currentTarget.value as DiscountType,
                                                        )
                                                    }
                                                    aria-label={`割引種別 ${idx() + 1}`}
                                                >
                                                    <option value="percent">%引き</option>
                                                    <option value="yen">円引き</option>
                                                </select>
                                            </div>
                                        </label>

                                        <label class="ba-field">
                                            <span class="ba-label">内容量</span>
                                            <div class="ba-flex ba-gap-1">
                                                <input
                                                    type="number"
                                                    min="0.01"
                                                    step="any"
                                                    class="ba-input ba-input--sm"
                                                    value={prod()?.quantity ?? 1}
                                                    onInput={(e) =>
                                                        updateProduct(
                                                            prodId,
                                                            "quantity",
                                                            clampNonNegative(
                                                                Number.parseFloat(
                                                                    e.currentTarget.value,
                                                                ),
                                                                10_000_000,
                                                            ),
                                                        )
                                                    }
                                                    aria-label={`内容量 ${idx() + 1}`}
                                                />
                                                <select
                                                    class="ba-select ba-select--sm"
                                                    style={{ "max-width": "74px" }}
                                                    value={prod()?.unit ?? "g"}
                                                    onChange={(e) =>
                                                        updateProduct(
                                                            prodId,
                                                            "unit",
                                                            e.currentTarget.value as QuantityUnit,
                                                        )
                                                    }
                                                    aria-label={`単位 ${idx() + 1}`}
                                                >
                                                    <option value="g">g</option>
                                                    <option value="kg">kg</option>
                                                    <option value="ml">ml</option>
                                                    <option value="L">L</option>
                                                    <option value="pcs">個</option>
                                                </select>
                                            </div>
                                        </label>
                                    </div>

                                    <Show when={res()}>
                                        {(r) => (
                                            <div
                                                class="ba-flex ba-flex-wrap ba-items-center ba-justify-between ba-gap-2"
                                                style={{
                                                    padding: "0.65rem 0.85rem",
                                                    "border-radius": "0.5rem",
                                                    background: "var(--ba-surface)",
                                                    border: "1px solid var(--ba-border)",
                                                }}
                                            >
                                                <div class="ba-text-xs">
                                                    <div>
                                                        支払 {r().discountedPrice.toLocaleString()}円 /{" "}
                                                        還元 {r().earnedPoints.toLocaleString()}P
                                                    </div>
                                                    <div class="ba-font-bold">
                                                        実質 {r().effectivePrice.toLocaleString()}円
                                                        （{r().effectiveDiscountRate.toFixed(1)}% お得）
                                                    </div>
                                                </div>
                                                <div class="ba-text-right">
                                                    <div class="ba-text-lg ba-font-black ba-text-primary">
                                                        1{r().baseUnitLabel}あたり{" "}
                                                        {r().unitPrice.toFixed(2)}円
                                                    </div>
                                                    <Show when={r().baseUnitLabel !== "個"}>
                                                        <div class="ba-text-xs ba-text-muted">
                                                            100{r().baseUnitLabel}あたり{" "}
                                                            {r().per100Price.toFixed(1)}円
                                                        </div>
                                                    </Show>
                                                </div>
                                            </div>
                                        )}
                                    </Show>
                                </article>
                            );
                        }}
                    </For>
                </div>
            </section>

            {/* セクション2: 割引率・ポイント還元クイック計算 */}
            <section class="ba-card ba-stack-4">
                <h2 class="ba-title-md">2. 割引率・クーポン・ポイント還元 クイック計算</h2>

                <div class="ba-grid ba-grid--cols-1 ba-grid--sm-2 ba-grid--lg-5 ba-gap-3">
                    <label class="ba-field">
                        <span class="ba-label">元の価格（円）</span>
                        <input
                            type="number"
                            min="0"
                            class="ba-input ba-input--sm"
                            value={quickPrice()}
                            onInput={(e) =>
                                setQuickPrice(
                                    clampNonNegative(Number.parseFloat(e.currentTarget.value)),
                                )
                            }
                            aria-label="クイック計算の元価格"
                        />
                    </label>

                    <div class="ba-field">
                        <span class="ba-label">消費税</span>
                        <div class="ba-flex ba-flex-wrap ba-gap-1" role="group" aria-label="消費税率">
                            <For each={[
                                { val: 0 as const, label: "税込" },
                                { val: 8 as const, label: "税抜+8%" },
                                { val: 10 as const, label: "税抜+10%" },
                            ]}>
                                {(opt) => (
                                    <button
                                        type="button"
                                        class={`ba-btn ba-btn--xs ${quickTax() === opt.val ? "ba-btn--primary" : "ba-btn--outline"}`}
                                        onClick={() => setQuickTax(opt.val)}
                                    >
                                        {opt.label}
                                    </button>
                                )}
                            </For>
                        </div>
                    </div>

                    <label class="ba-field">
                        <span class="ba-label">割引率（%）</span>
                        <input
                            type="number"
                            min="0"
                            max="100"
                            class="ba-input ba-input--sm"
                            value={quickDiscount()}
                            onInput={(e) =>
                                setQuickDiscount(
                                    clampNonNegative(
                                        Number.parseFloat(e.currentTarget.value),
                                        100,
                                    ),
                                )
                            }
                            aria-label="クイック割引率"
                        />
                    </label>

                    <label class="ba-field">
                        <span class="ba-label">クーポン（円引き）</span>
                        <input
                            type="number"
                            min="0"
                            class="ba-input ba-input--sm"
                            value={quickCoupon()}
                            onInput={(e) =>
                                setQuickCoupon(
                                    clampNonNegative(Number.parseFloat(e.currentTarget.value)),
                                )
                            }
                            aria-label="クーポン金額"
                        />
                    </label>

                    <label class="ba-field">
                        <span class="ba-label">ポイント還元（%）</span>
                        <input
                            type="number"
                            min="0"
                            max="100"
                            step="0.5"
                            class="ba-input ba-input--sm"
                            value={quickPointRate()}
                            onInput={(e) =>
                                setQuickPointRate(
                                    clampNonNegative(
                                        Number.parseFloat(e.currentTarget.value),
                                        100,
                                    ),
                                )
                            }
                            aria-label="クイックポイント還元率"
                        />
                    </label>
                </div>

                <div class="ba-flex ba-flex-wrap ba-gap-2">
                    <For each={[10, 20, 30, 40, 50]}>
                        {(pct) => (
                            <button
                                type="button"
                                class={`ba-btn ba-btn--xs ${
                                    quickDiscount() === pct ? "ba-btn--primary" : "ba-btn--outline"
                                }`}
                                onClick={() => setQuickDiscount(pct)}
                            >
                                {pct}% OFF
                            </button>
                        )}
                    </For>
                </div>
            </section>
                </div>
            }
        />
    );
}
