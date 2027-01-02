import { createMemo, createSignal, For, onSettled } from "solid-js";
import { SimpleToolLayout, SnsShareIconBar } from "../components/SimpleToolLayout";
import { usePageI18n } from "../i18n/index";
import { trackEvent } from "../utils/analytics";
import { playPageEntrance } from "../utils/animations";
import {
    calculateGachaProbability,
    clampCopies,
    clampDraws,
    clampRatePercent,
} from "../utils/gachaProbability";
import { buildSnsShareLinks } from "../utils/snsShare";
import {
    buildToolShareUrl,
    getCurrentSearchParams,
    readQueryNumberString,
} from "../utils/urlState";

export default function GachaProbability() {
    let containerRef: HTMLDivElement | undefined;

    const { title, description } = usePageI18n("/gacha-probability", {
        defaultTitle: "ガチャ・抽選確率シミュレーター",
        defaultDescription:
            "排出率(%)と試行回数（10連・100連など）から、1回以上当たる確率・0回（爆死）確率・90%/99%当たる必要回数を即座に計算できる無料確率シミュレーターです。",
    });

    const initialParams = getCurrentSearchParams();
    const [rateInput, setRateInput] = createSignal(
        readQueryNumberString(initialParams, "rate", "1", 0, 100),
    );
    const [drawsInput, setDrawsInput] = createSignal(
        readQueryNumberString(initialParams, "draws", "100", 1, 100000),
    );
    const [copiesInput, setCopiesInput] = createSignal(
        readQueryNumberString(initialParams, "copies", "1", 1, 1000),
    );
    const [copied, setCopied] = createSignal(false);
    const [urlCopied, setUrlCopied] = createSignal(false);

    onSettled(() => {
        if (containerRef) playPageEntrance(containerRef);
    });

    const rate = createMemo(() => {
        const raw = rateInput().trim();
        return raw === "" ? 0 : clampRatePercent(Number(raw));
    });
    const draws = createMemo(() => {
        const raw = drawsInput().trim();
        return raw === "" ? 0 : clampDraws(Number(raw));
    });
    const copies = createMemo(() => {
        const raw = copiesInput().trim();
        return raw === "" ? 1 : clampCopies(Number(raw));
    });

    const result = createMemo(() =>
        calculateGachaProbability(rate(), draws(), copies()),
    );

    const shareLinks = createMemo(() => {
        const r = result();
        return buildSnsShareLinks(
            `排出率${rate()}%を${draws()}回引くと${copies()}枚以上当たる確率は${r.atLeastTargetPercent.toFixed(1)}%！ | ${title()}`,
            "/gacha-probability/",
        );
    });

    const handleCopy = async () => {
        const r = result();
        const text = `排出率 ${rate()}% × ${draws()}回 (目標 ${copies()}枚以上) → 当たる確率 ${r.atLeastTargetPercent.toFixed(2)}% / 0回確率 ${r.zeroHitPercent.toFixed(2)}% / 90%ライン ${r.drawsFor90Percent}回`;
        try {
            await navigator.clipboard.writeText(text);
            setCopied(true);
            trackEvent("tool_copy", { tool: "gacha-probability" });
            window.setTimeout(() => setCopied(false), 1800);
        } catch {
            // ignore clipboard errors
        }
    };

    const handleCopyShareUrl = async () => {
        const shareUrl = buildToolShareUrl("/gacha-probability/", {
            rate: rate(),
            draws: draws(),
            copies: copies(),
        });
        try {
            await navigator.clipboard.writeText(shareUrl);
            setUrlCopied(true);
            trackEvent("tool_share_url_copy", { tool: "gacha-probability" });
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
            toolPath="/gacha-probability"
            nextActions={[
                { label: "パーセント・割合計算機", href: "/percentage-calculator/" },
                { label: "抽選・ルーレットツール", href: "/lottery/" },
                { label: "電卓ツール", href: "/calculator/" },
            ]}
            title={title()}
            description={description()}
            preview={
                <section class="ba-card" aria-label="確率シミュレーション結果">
                    <div class="ba-card-body ba-stack-4">
                        <div class="ba-surface-muted ba-stack-1" style={{ padding: "1.1rem", "border-radius": "var(--ba-radius-sm)" }}>
                            <div class="ba-text-xs ba-text-muted">{copies()}回以上当たる確率</div>
                            <div class="ba-mono ba-font-black ba-text-primary" style={{ "font-size": "2rem" }} data-testid="gacha-hit">
                                {result().atLeastTargetPercent.toFixed(2)}%
                            </div>
                            <div class="ba-text-xs ba-text-muted ba-mono" data-testid="gacha-zero">
                                1回も当たらない確率: {result().zeroHitPercent.toFixed(2)}%（期待値 {result().expectedHits.toFixed(2)}回）
                            </div>
                        </div>

                        <div class="ba-grid-3 ba-gap-2">
                            <div class="ba-panel" style={{ padding: "0.7rem" }}>
                                <div class="ba-text-xs ba-text-muted">50%ライン</div>
                                <div class="ba-mono ba-font-bold ba-text-sm">{result().drawsFor50Percent}回</div>
                            </div>
                            <div class="ba-panel" style={{ padding: "0.7rem" }}>
                                <div class="ba-text-xs ba-text-muted">90%ライン</div>
                                <div class="ba-mono ba-font-bold ba-text-sm">{result().drawsFor90Percent}回</div>
                            </div>
                            <div class="ba-panel" style={{ padding: "0.7rem" }}>
                                <div class="ba-text-xs ba-text-muted">99%ライン</div>
                                <div class="ba-mono ba-font-bold ba-text-sm">{result().drawsFor99Percent}回</div>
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
                <section class="ba-card" aria-label="確率・回数設定">
                    <div class="ba-card-body ba-stack-4">
                        <div class="ba-stack-1">
                            <label class="ba-label" for="gacha-rate">1回あたりの排出率 (%)</label>
                            <input
                                id="gacha-rate"
                                type="number"
                                min="0"
                                max="100"
                                step="0.01"
                                class="ba-input ba-mono"
                                value={rateInput()}
                                onInput={(e) => setRateInput(e.currentTarget.value)}
                            />
                            <div class="ba-flex ba-flex-wrap ba-gap-1">
                                <For each={[0.5, 0.7, 1, 3, 6]}>
                                    {(r) => (
                                        <button
                                            type="button"
                                            class={`ba-btn ba-btn--xs ${rate() === r ? "ba-btn--primary" : "ba-btn--outline"}`}
                                            onClick={() => setRateInput(String(r))}
                                        >
                                            {r}%
                                        </button>
                                    )}
                                </For>
                            </div>
                        </div>

                        <div class="ba-stack-1">
                            <label class="ba-label" for="gacha-draws">引く回数 (回)</label>
                            <input
                                id="gacha-draws"
                                type="number"
                                min="0"
                                max="100000"
                                class="ba-input ba-mono"
                                value={drawsInput()}
                                onInput={(e) => setDrawsInput(e.currentTarget.value)}
                            />
                            <div class="ba-flex ba-flex-wrap ba-gap-1">
                                <For each={[10, 50, 100, 200, 300]}>
                                    {(d) => (
                                        <button
                                            type="button"
                                            class={`ba-btn ba-btn--xs ${draws() === d ? "ba-btn--primary" : "ba-btn--outline"}`}
                                            onClick={() => setDrawsInput(String(d))}
                                        >
                                            {d}連
                                        </button>
                                    )}
                                </For>
                            </div>
                        </div>

                        <details class="ba-details">
                            <summary>詳細設定（目標獲得数）</summary>
                            <div class="ba-stack-2" style={{ "padding-top": "0.75rem" }}>
                                <label class="ba-label" for="gacha-copies">目標回数（〇回以上当たる確率）</label>
                                <input
                                    id="gacha-copies"
                                    type="number"
                                    min="1"
                                    max="20"
                                    class="ba-input ba-mono"
                                    value={copiesInput()}
                                    onInput={(e) => setCopiesInput(e.currentTarget.value)}
                                />
                            </div>
                        </details>
                    </div>
                </section>
            }
        />
    );
}
