import { createMemo, createSignal, For, onSettled } from "solid-js";
import { SimpleToolLayout, SnsShareIconBar } from "../components/SimpleToolLayout";
import { usePageI18n } from "../i18n/index";
import { playPageEntrance } from "../utils/animations";
import {
    calcPercentChangeApply,
    calcPercentDiff,
    calcPercentOf,
    calcRatioPercent,
} from "../utils/percentageCalculator";
import { buildSnsShareLinks } from "../utils/snsShare";

export default function PercentageCalculator() {
    let containerRef: HTMLDivElement | undefined;

    const { title, description } = usePageI18n("/percentage-calculator", {
        defaultTitle: "パーセント・割合計算機",
        defaultDescription:
            "「AはBの何%？」「AのB%はいくら？」「〇%増・〇%引き」「変化率（増減%）」の4種類の割合・パーセント計算を1画面で同時に即算出できる無料計算ツールです。",
    });

    const [m1Part, setM1Part] = createSignal("25");
    const [m1Whole, setM1Whole] = createSignal("200");

    const [m2Base, setM2Base] = createSignal("10000");
    const [m2Pct, setM2Pct] = createSignal("15");

    const [m3Base, setM3Base] = createSignal("5000");
    const [m3Pct, setM3Pct] = createSignal("20");
    const [m3Decrease, setM3Decrease] = createSignal(true);

    const [m4From, setM4From] = createSignal("1000");
    const [m4To, setM4To] = createSignal("1250");

    onSettled(() => {
        if (containerRef) playPageEntrance(containerRef);
    });

    const numOf = (s: string) => {
        const t = s.trim();
        if (t === "") return 0;
        const n = Number(t);
        return Number.isFinite(n) ? n : 0;
    };

    const res1 = createMemo(() => calcRatioPercent(numOf(m1Part()), numOf(m1Whole())));
    const res2 = createMemo(() => calcPercentOf(numOf(m2Base()), numOf(m2Pct())));
    const res3 = createMemo(() => calcPercentChangeApply(numOf(m3Base()), numOf(m3Pct()), m3Decrease()));
    const res4 = createMemo(() => calcPercentDiff(numOf(m4From()), numOf(m4To())));

    const shareLinks = createMemo(() =>
        buildSnsShareLinks(`${title()} | BlossomsArchive Tools`, "/percentage-calculator/"),
    );

    return (
        <SimpleToolLayout
            containerRef={(el) => {
                containerRef = el;
            }}
            toolPath="/percentage-calculator"
            nextActions={[
                { label: "消費税・割引計算機", href: "/tax-calculator/" },
                { label: "価格・単価比較", href: "/price-compare/" },
                { label: "電卓ツール", href: "/calculator/" },
            ]}
            title={title()}
            description={description()}
            preview={
                <section class="ba-card" aria-label="パーセント計算結果まとめ">
                    <div class="ba-card-body ba-stack-3">
                        <div class="ba-surface-muted ba-flex ba-justify-between ba-items-center" style={{ padding: "0.75rem", "border-radius": "var(--ba-radius-sm)" }}>
                            <span class="ba-text-xs ba-text-muted">① {numOf(m1Part())} は {numOf(m1Whole())} の何%？</span>
                            <span class="ba-mono ba-font-black ba-text-primary ba-text-lg" data-testid="pct-res-1">{res1()}%</span>
                        </div>
                        <div class="ba-surface-muted ba-flex ba-justify-between ba-items-center" style={{ padding: "0.75rem", "border-radius": "var(--ba-radius-sm)" }}>
                            <span class="ba-text-xs ba-text-muted">② {numOf(m2Base()).toLocaleString()} の {numOf(m2Pct())}%</span>
                            <span class="ba-mono ba-font-black ba-text-primary ba-text-lg" data-testid="pct-res-2">{res2().toLocaleString()}</span>
                        </div>
                        <div class="ba-surface-muted ba-flex ba-justify-between ba-items-center" style={{ padding: "0.75rem", "border-radius": "var(--ba-radius-sm)" }}>
                            <span class="ba-text-xs ba-text-muted">③ {numOf(m3Base()).toLocaleString()} の {numOf(m3Pct())}%{m3Decrease() ? "引き" : "増"}</span>
                            <span class="ba-mono ba-font-black ba-text-primary ba-text-lg" data-testid="pct-res-3">{res3().toLocaleString()}</span>
                        </div>
                        <div class="ba-surface-muted ba-flex ba-justify-between ba-items-center" style={{ padding: "0.75rem", "border-radius": "var(--ba-radius-sm)" }}>
                            <span class="ba-text-xs ba-text-muted">④ {numOf(m4From()).toLocaleString()} → {numOf(m4To()).toLocaleString()} の変化率</span>
                            <span class="ba-mono ba-font-black ba-text-primary ba-text-lg" data-testid="pct-res-4">
                                {res4() >= 0 ? `+${res4()}%` : `${res4()}%`}
                            </span>
                        </div>
                        <SnsShareIconBar links={shareLinks()} />
                    </div>
                </section>
            }
            controls={
                <section class="ba-card" aria-label="4パターン入力">
                    <div class="ba-card-body ba-stack-4">
                        <div class="ba-stack-1">
                            <div class="ba-text-xs ba-font-bold">① AはBの何%？</div>
                            <div class="ba-grid-2 ba-gap-2">
                                <input type="number" aria-label="① A" class="ba-input ba-input--sm" value={m1Part()} onInput={(e) => setM1Part(e.currentTarget.value)} />
                                <input type="number" aria-label="① B" class="ba-input ba-input--sm" value={m1Whole()} onInput={(e) => setM1Whole(e.currentTarget.value)} />
                            </div>
                        </div>
                        <div class="ba-stack-1">
                            <div class="ba-text-xs ba-font-bold">② AのB%はいくら？</div>
                            <div class="ba-grid-2 ba-gap-2">
                                <input type="number" aria-label="② 元の数" class="ba-input ba-input--sm" value={m2Base()} onInput={(e) => setM2Base(e.currentTarget.value)} />
                                <input type="number" aria-label="② 割合(%)" class="ba-input ba-input--sm" value={m2Pct()} onInput={(e) => setM2Pct(e.currentTarget.value)} />
                            </div>
                        </div>
                        <div class="ba-stack-1">
                            <div class="ba-flex ba-justify-between ba-items-center">
                                <span class="ba-text-xs ba-font-bold">③ 〇%引き / 〇%増</span>
                                <div class="ba-flex ba-gap-1">
                                    <button type="button" class={`ba-btn ba-btn--xs ${m3Decrease() ? "ba-btn--primary" : "ba-btn--outline"}`} onClick={() => setM3Decrease(true)}>引き (-)</button>
                                    <button type="button" class={`ba-btn ba-btn--xs ${!m3Decrease() ? "ba-btn--primary" : "ba-btn--outline"}`} onClick={() => setM3Decrease(false)}>増 (+)</button>
                                </div>
                            </div>
                            <div class="ba-grid-2 ba-gap-2">
                                <input type="number" aria-label="③ 元の価格・数" class="ba-input ba-input--sm" value={m3Base()} onInput={(e) => setM3Base(e.currentTarget.value)} />
                                <input type="number" aria-label="③ 増減率(%)" class="ba-input ba-input--sm" value={m3Pct()} onInput={(e) => setM3Pct(e.currentTarget.value)} />
                            </div>
                            <div class="ba-flex ba-flex-wrap ba-gap-1">
                                <For each={[10, 20, 30, 50]}>
                                    {(p) => (
                                        <button type="button" class="ba-btn ba-btn--xs ba-btn--outline" onClick={() => setM3Pct(String(p))}>
                                            {p}%
                                        </button>
                                    )}
                                </For>
                            </div>
                        </div>
                        <div class="ba-stack-1">
                            <div class="ba-text-xs ba-font-bold">④ A→Bの増減率(%)</div>
                            <div class="ba-grid-2 ba-gap-2">
                                <input type="number" aria-label="④ 変化前" class="ba-input ba-input--sm" value={m4From()} onInput={(e) => setM4From(e.currentTarget.value)} />
                                <input type="number" aria-label="④ 変化後" class="ba-input ba-input--sm" value={m4To()} onInput={(e) => setM4To(e.currentTarget.value)} />
                            </div>
                        </div>
                    </div>
                </section>
            }
        />
    );
}
