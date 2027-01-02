import { createMemo, createSignal, For, onSettled } from "solid-js";
import { SimpleToolLayout, SnsShareIconBar } from "../components/SimpleToolLayout";
import { usePageI18n } from "../i18n/index";
import { trackEvent } from "../utils/analytics";
import { playPageEntrance } from "../utils/animations";
import {
    calculateCompComplete,
    clampPerPack,
    clampTotalTypes,
    clampUnitPrice,
    type PackMode,
} from "../utils/compCompleteCalculator";
import { buildSnsShareLinks } from "../utils/snsShare";
import {
    buildToolShareUrl,
    getCurrentSearchParams,
    readQueryEnum,
    readQueryNumberString,
} from "../utils/urlState";

export default function CompCompleteCalculator() {
    let containerRef: HTMLDivElement | undefined;

    const { title, description } = usePageI18n("/complete-calculator", {
        defaultTitle: "ランダムグッズ コンプ期待値計算機",
        defaultDescription:
            "全何種類のランダムグッズ・ブラインド商品をコンプリートするのに必要な購入数の期待値と50%/80%/90%確率ラインを計算。1パック2個以上入りにも対応した無料ツールです。",
    });

    const initialParams = getCurrentSearchParams();
    const [typesInput, setTypesInput] = createSignal(
        readQueryNumberString(initialParams, "types", "10", 1, 200),
    );
    const [perPackInput, setPerPackInput] = createSignal(
        readQueryNumberString(initialParams, "pack", "1", 1, 50),
    );
    const [priceInput, setPriceInput] = createSignal(
        readQueryNumberString(initialParams, "price", "500", 0, 1000000),
    );
    const [packMode, setPackMode] = createSignal<PackMode>(
        readQueryEnum(
            initialParams,
            "mode",
            ["distinct-in-pack", "independent"] as const,
            "distinct-in-pack",
        ),
    );
    const [copied, setCopied] = createSignal(false);
    const [urlCopied, setUrlCopied] = createSignal(false);

    onSettled(() => {
        if (containerRef) playPageEntrance(containerRef);
    });

    const totalTypes = createMemo(() => {
        const raw = typesInput().trim();
        return raw === "" ? 1 : clampTotalTypes(Number(raw));
    });
    const perPack = createMemo(() => {
        const raw = perPackInput().trim();
        return raw === "" ? 1 : clampPerPack(Number(raw), totalTypes(), packMode());
    });
    const unitPrice = createMemo(() => {
        const raw = priceInput().trim();
        return raw === "" ? 0 : clampUnitPrice(Number(raw));
    });

    const result = createMemo(() =>
        calculateCompComplete(totalTypes(), perPack(), unitPrice(), packMode()),
    );

    const shareLinks = createMemo(() => {
        const r = result();
        return buildSnsShareLinks(
            `全${totalTypes()}種（1個${perPack()}入り）コンプ期待値は${r.expectedPacks.toFixed(1)}個！ | ${title()}`,
            "/complete-calculator/",
        );
    });

    const handleCopy = async () => {
        const r = result();
        const text = `全${totalTypes()}種 (1個あたり${perPack()}個入り / ¥${unitPrice()}) → コンプ期待値 ${r.expectedPacks.toFixed(1)}個 (¥${r.expectedCostYen.toLocaleString()}) / 90%コンプ目安 ${r.packsFor90Percent}個 (¥${r.costFor90PercentYen.toLocaleString()})`;
        try {
            await navigator.clipboard.writeText(text);
            setCopied(true);
            trackEvent("tool_copy", { tool: "complete-calculator" });
            window.setTimeout(() => setCopied(false), 1800);
        } catch {
            // ignore clipboard errors
        }
    };

    const handleCopyShareUrl = async () => {
        const shareUrl = buildToolShareUrl("/complete-calculator/", {
            types: totalTypes(),
            pack: perPack(),
            price: unitPrice(),
            mode: packMode(),
        });
        try {
            await navigator.clipboard.writeText(shareUrl);
            setUrlCopied(true);
            trackEvent("tool_share_url_copy", { tool: "complete-calculator" });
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
            toolPath="/complete-calculator"
            nextActions={[
                { label: "ガチャ・抽選確率シミュレーター", href: "/gacha-probability/" },
                { label: "パーセント・割合計算機", href: "/percentage-calculator/" },
                { label: "割り勘・傾斜配分 精算計算機", href: "/split-bill-calculator/" },
            ]}
            title={title()}
            description={description()}
            preview={
                <section class="ba-card" aria-label="コンプ期待値計算結果">
                    <div class="ba-card-body ba-stack-4">
                        <div class="ba-surface-muted ba-stack-1" style={{ padding: "1.1rem", "border-radius": "var(--ba-radius-sm)" }}>
                            <div class="ba-text-xs ba-text-muted">コンプリート購入数の期待値</div>
                            <div class="ba-mono ba-font-black ba-text-primary" style={{ "font-size": "2rem" }} data-testid="comp-expected">
                                約 {result().expectedPacks.toFixed(1)} 個
                            </div>
                            <div class="ba-text-xs ba-text-muted ba-mono" data-testid="comp-cost">
                                期待金額: ¥{result().expectedCostYen.toLocaleString()}（封入総数 {result().expectedItems.toFixed(1)} 個分）
                            </div>
                        </div>

                        <div class="ba-grid-3 ba-gap-2">
                            <div class="ba-panel" style={{ padding: "0.7rem" }}>
                                <div class="ba-text-xs ba-text-muted">50%コンプ</div>
                                <div class="ba-mono ba-font-bold ba-text-sm">{result().packsFor50Percent}個</div>
                            </div>
                            <div class="ba-panel" style={{ padding: "0.7rem" }}>
                                <div class="ba-text-xs ba-text-muted">80%コンプ</div>
                                <div class="ba-mono ba-font-bold ba-text-sm">{result().packsFor80Percent}個</div>
                            </div>
                            <div class="ba-panel" style={{ padding: "0.7rem" }}>
                                <div class="ba-text-xs ba-text-muted">90%コンプ</div>
                                <div class="ba-mono ba-font-bold ba-text-sm" data-testid="comp-90">
                                    {result().packsFor90Percent}個
                                </div>
                            </div>
                        </div>

                        <div class="ba-flex ba-flex-wrap ba-gap-2 ba-items-center">
                            <button
                                type="button"
                                class="ba-btn ba-btn--primary ba-btn--sm"
                                onClick={handleCopy}
                            >
                                {copied() ? "コピーしました" : "結果をコピー"}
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
                <section class="ba-card" aria-label="グッズ条件設定">
                    <div class="ba-card-body ba-stack-4">
                        <div class="ba-stack-1">
                            <label class="ba-label" for="comp-types">全種類数 (種)</label>
                            <input
                                id="comp-types"
                                type="number"
                                min="1"
                                max="200"
                                class="ba-input ba-mono"
                                value={typesInput()}
                                onInput={(e) => setTypesInput(e.currentTarget.value)}
                            />
                            <div class="ba-flex ba-flex-wrap ba-gap-1">
                                <For each={[5, 8, 10, 12, 20, 30]}>
                                    {(n) => (
                                        <button
                                            type="button"
                                            class={`ba-btn ba-btn--xs ${totalTypes() === n ? "ba-btn--primary" : "ba-btn--outline"}`}
                                            onClick={() => setTypesInput(String(n))}
                                        >
                                            {n}種
                                        </button>
                                    )}
                                </For>
                            </div>
                        </div>

                        <div class="ba-stack-1">
                            <label class="ba-label" for="comp-per-pack">1購入あたりの封入数 (個)</label>
                            <input
                                id="comp-per-pack"
                                type="number"
                                min="1"
                                max="200"
                                class="ba-input ba-mono"
                                value={perPackInput()}
                                onInput={(e) => setPerPackInput(e.currentTarget.value)}
                            />
                            <div class="ba-flex ba-flex-wrap ba-gap-1">
                                <For each={[1, 2, 3, 5, 10]}>
                                    {(k) => (
                                        <button
                                            type="button"
                                            class={`ba-btn ba-btn--xs ${perPack() === k ? "ba-btn--primary" : "ba-btn--outline"}`}
                                            onClick={() => setPerPackInput(String(k))}
                                        >
                                            {k}個入り
                                        </button>
                                    )}
                                </For>
                            </div>
                        </div>

                        <details class="ba-details">
                            <summary>詳細設定（1個単価・パック内重複ルール）</summary>
                            <div class="ba-stack-3" style={{ "padding-top": "0.75rem" }}>
                                <div class="ba-stack-1">
                                    <label class="ba-label" for="comp-price">1購入あたりの価格 (円)</label>
                                    <input
                                        id="comp-price"
                                        type="number"
                                        min="0"
                                        step="10"
                                        class="ba-input ba-mono"
                                        value={priceInput()}
                                        onInput={(e) => setPriceInput(e.currentTarget.value)}
                                    />
                                </div>
                                <div class="ba-stack-1">
                                    <span class="ba-label">2個以上入り時のパック内重複</span>
                                    <div class="ba-grid-2 ba-gap-2">
                                        <button
                                            type="button"
                                            class={`ba-btn ba-btn--xs ${packMode() === "distinct-in-pack" ? "ba-btn--primary" : "ba-btn--outline"}`}
                                            onClick={() => setPackMode("distinct-in-pack")}
                                        >
                                            同パック内は被らない
                                        </button>
                                        <button
                                            type="button"
                                            class={`ba-btn ba-btn--xs ${packMode() === "independent" ? "ba-btn--primary" : "ba-btn--outline"}`}
                                            onClick={() => setPackMode("independent")}
                                        >
                                            同パック内も被る
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </details>
                    </div>
                </section>
            }
        />
    );
}
