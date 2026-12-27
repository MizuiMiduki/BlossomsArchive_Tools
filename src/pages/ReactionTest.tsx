import { For, Show, createMemo, createSignal, onSettled } from "solid-js";
import { SimpleToolLayout, SnsShareIconBar } from "../components/SimpleToolLayout";
import { usePageI18n } from "../i18n/index";
import { playPageEntrance } from "../utils/animations";
import { buildSnsShareLinks } from "../utils/snsShare";
import {
    computeCps,
    computeReactionStats,
    getRandomWaitDelayMs,
    getReactionRating,
} from "../utils/reactionTest";

type ReactionPhase = "idle" | "waiting" | "ready" | "early" | "result";
type CpsPhase = "idle" | "running" | "done";

export default function ReactionTest() {
    const { title, description } = usePageI18n("/reaction-test", {
        defaultTitle: "反応速度・クリック連打(CPS)テスト",
        defaultDescription:
            "緑色に変わった瞬間の反応速度（ms計測・平均/自己ベスト）と、1秒〜30秒間のクリック連打速度（CPS）をブラウザで簡単に計測・シェアできる無料ツールです。",
    });

    let containerRef: HTMLDivElement | undefined;
    let waitTimer: ReturnType<typeof setTimeout> | undefined;
    let cpsTimer: ReturnType<typeof setInterval> | undefined;
    let readyAtMs = 0;
    let cpsStartedAtMs = 0;

    const [activeTab, setActiveTab] = createSignal<"reaction" | "cps">("reaction");

    // 反応速度
    const [rPhase, setRPhase] = createSignal<ReactionPhase>("idle");
    const [lastMs, setLastMs] = createSignal<number | null>(null);
    const [historyMs, setHistoryMs] = createSignal<number[]>([]);

    // CPS
    const [cpsDuration, setCpsDuration] = createSignal<number>(5);
    const [cpsPhase, setCpsPhase] = createSignal<CpsPhase>("idle");
    const [cpsClicks, setCpsClicks] = createSignal<number>(0);
    const [cpsRemaining, setCpsRemaining] = createSignal<number>(5);
    const [cpsBest, setCpsBest] = createSignal<number>(0);

    const reactionStats = createMemo(() => computeReactionStats(historyMs()));
    const currentCps = createMemo(() =>
        cpsPhase() === "done"
            ? computeCps(cpsClicks(), cpsDuration())
            : computeCps(cpsClicks(), Math.max(0.1, cpsDuration() - cpsRemaining())),
    );

    const shareLinks = createMemo(() => {
        const text =
            activeTab() === "reaction" && reactionStats().bestMs !== null
                ? `反応速度ベスト ${reactionStats().bestMs}ms（${getReactionRating(reactionStats().bestMs!)}）！ #BlossomsArchiveTools`
                : activeTab() === "cps" && cpsBest() > 0
                  ? `クリック連打速度ベスト ${cpsBest()} CPS！ #BlossomsArchiveTools`
                  : `${title()} | BlossomsArchive Tools`;
        return buildSnsShareLinks(text, "/reaction-test/");
    });

    onSettled(() => {
        if (containerRef) playPageEntrance(containerRef, ".ba-card");
        return () => {
            if (waitTimer) clearTimeout(waitTimer);
            if (cpsTimer) clearInterval(cpsTimer);
        };
    });

    const startReactionRound = () => {
        if (waitTimer) clearTimeout(waitTimer);
        setRPhase("waiting");
        const delay = getRandomWaitDelayMs(1500, 4000);
        waitTimer = setTimeout(() => {
            readyAtMs = performance.now();
            setRPhase("ready");
        }, delay);
    };

    const handleReactionPadClick = () => {
        const phase = rPhase();
        if (phase === "idle" || phase === "early" || phase === "result") {
            startReactionRound();
            return;
        }
        if (phase === "waiting") {
            if (waitTimer) clearTimeout(waitTimer);
            setRPhase("early");
            return;
        }
        if (phase === "ready") {
            const elapsed = Math.max(1, Math.round(performance.now() - readyAtMs));
            setLastMs(elapsed);
            setHistoryMs((prev) => [elapsed, ...prev.slice(0, 9)]);
            setRPhase("result");
        }
    };

    const startCps = () => {
        if (cpsTimer) clearInterval(cpsTimer);
        const dur = cpsDuration();
        cpsStartedAtMs = performance.now();
        setCpsClicks(1);
        setCpsRemaining(dur);
        setCpsPhase("running");

        cpsTimer = setInterval(() => {
            const elapsedSec = (performance.now() - cpsStartedAtMs) / 1000;
            const rem = Math.max(0, dur - elapsedSec);
            setCpsRemaining(Math.round(rem * 10) / 10);
            if (rem <= 0) {
                if (cpsTimer) clearInterval(cpsTimer);
                setCpsPhase("done");
                const finalCps = computeCps(cpsClicks(), dur);
                if (finalCps > cpsBest()) setCpsBest(finalCps);
            }
        }, 50);
    };

    const handleCpsPadClick = () => {
        if (cpsPhase() === "running") {
            setCpsClicks((c) => c + 1);
            return;
        }
        if (cpsPhase() === "idle") {
            startCps();
        }
    };

    const resetCps = () => {
        if (cpsTimer) clearInterval(cpsTimer);
        setCpsPhase("idle");
        setCpsClicks(0);
        setCpsRemaining(cpsDuration());
    };

    const reactionPadStyle = createMemo(() => {
        const phase = rPhase();
        let bg = "var(--ba-surface-2)";
        let fg = "var(--ba-text)";
        if (phase === "waiting") {
            bg = "#991b1b";
            fg = "#ffffff";
        } else if (phase === "ready") {
            bg = "#15803d";
            fg = "#ffffff";
        } else if (phase === "early") {
            bg = "#92400e";
            fg = "#ffffff";
        } else if (phase === "result") {
            bg = "var(--ba-primary-soft)";
            fg = "var(--ba-primary-soft-fg)";
        }
        return {
            "min-height": "220px",
            width: "100%",
            "border-radius": "var(--ba-radius-lg)",
            border: "2px solid var(--ba-border-strong)",
            "background-color": bg,
            color: fg,
            display: "flex",
            "flex-direction": "column" as const,
            "align-items": "center",
            "justify-content": "center",
            gap: "0.5rem",
            padding: "1.5rem",
            cursor: "pointer",
            "user-select": "none" as const,
            "text-align": "center" as const,
        };
    });

    return (
        <SimpleToolLayout
            widePreview
            mobileOrder="preview-first"
            containerRef={(el) => {
                containerRef = el;
            }}
            title={title()}
            description={description()}
            toolPath="/reaction-test"
            nextActionsLabel="関連診断ツール:"
            nextActions={[
                { label: "キーボード・マウス故障チェッカー", href: "/keyboard-mouse-test/" },
                { label: "フレームレート・Hz確認テスト", href: "/fps-test/" },
                { label: "コントローラー・ゲームパッド故障診断", href: "/gamepad-test/" },
            ]}
            preview={
                <section class="ba-card" aria-label="テストエリア">
                    <div class="ba-card-body ba-stack-4">
                        <div class="ba-tabs ba-w-full" style={{ display: "grid", "grid-template-columns": "repeat(2, minmax(0, 1fr))" }}>
                            <button
                                type="button"
                                class={`ba-tab ${activeTab() === "reaction" ? "is-active" : ""}`}
                                onClick={() => setActiveTab("reaction")}
                            >
                                反応速度 (ms)
                            </button>
                            <button
                                type="button"
                                class={`ba-tab ${activeTab() === "cps" ? "is-active" : ""}`}
                                onClick={() => setActiveTab("cps")}
                            >
                                クリック連打 (CPS)
                            </button>
                        </div>

                        <Show when={activeTab() === "reaction"}>
                            <button
                                type="button"
                                onClick={handleReactionPadClick}
                                style={reactionPadStyle()}
                                aria-live="polite"
                            >
                                <Show when={rPhase() === "idle"}>
                                    <span class="ba-font-black" style={{ "font-size": "1.25rem" }}>クリックしてスタート</span>
                                    <span class="ba-text-xs" style={{ opacity: 0.85 }}>緑色に変わったらすぐクリック／タップ</span>
                                </Show>
                                <Show when={rPhase() === "waiting"}>
                                    <span class="ba-font-black" style={{ "font-size": "1.35rem" }}>待ってください...</span>
                                    <span class="ba-text-xs" style={{ opacity: 0.9 }}>緑色になるまで押さないでください</span>
                                </Show>
                                <Show when={rPhase() === "ready"}>
                                    <span class="ba-font-black" style={{ "font-size": "1.6rem" }}>今すぐクリック！</span>
                                </Show>
                                <Show when={rPhase() === "early"}>
                                    <span class="ba-font-black" style={{ "font-size": "1.35rem" }}>フライング！</span>
                                    <span class="ba-text-xs" style={{ opacity: 0.9 }}>もう一度クリックして再挑戦</span>
                                </Show>
                                <Show when={rPhase() === "result"}>
                                    <span class="ba-mono ba-font-black" style={{ "font-size": "2rem" }}>
                                        {lastMs()} ms
                                    </span>
                                    <span class="ba-text-sm ba-font-bold">
                                        {getReactionRating(lastMs() ?? 0)}（クリックでもう1回）
                                    </span>
                                </Show>
                            </button>
                        </Show>

                        <Show when={activeTab() === "cps"}>
                            <button
                                type="button"
                                onClick={handleCpsPadClick}
                                style={{
                                    "min-height": "220px",
                                    width: "100%",
                                    "border-radius": "var(--ba-radius-lg)",
                                    border: "2px solid var(--ba-border-strong)",
                                    "background-color":
                                        cpsPhase() === "running"
                                            ? "var(--ba-primary-soft)"
                                            : "var(--ba-surface-2)",
                                    color: "var(--ba-text)",
                                    display: "flex",
                                    "flex-direction": "column" as const,
                                    "align-items": "center",
                                    "justify-content": "center",
                                    gap: "0.5rem",
                                    cursor: cpsPhase() === "done" ? "default" : "pointer",
                                    "user-select": "none",
                                }}
                                aria-live="polite"
                            >
                                <span class="ba-mono ba-font-black" style={{ "font-size": "2.25rem", color: "var(--ba-primary)" }}>
                                    {cpsClicks()} 回
                                </span>
                                <span class="ba-mono ba-text-sm ba-font-bold">
                                    {cpsPhase() === "idle"
                                        ? `クリックして ${cpsDuration()}秒計測スタート`
                                        : cpsPhase() === "running"
                                          ? `残り ${cpsRemaining().toFixed(1)}秒 / ${currentCps()} CPS`
                                          : `結果: ${computeCps(cpsClicks(), cpsDuration())} CPS`}
                                </span>
                            </button>
                        </Show>

                        <SnsShareIconBar links={shareLinks()} />
                    </div>
                </section>
            }
            controls={
                <section class="ba-card" aria-label="スコアと設定">
                    <div class="ba-card-body ba-stack-4">
                        <Show when={activeTab() === "reaction"}>
                            <h2 class="ba-text-sm ba-font-semibold" style={{ margin: 0 }}>
                                反応速度スコア
                            </h2>
                            <div style={{ display: "grid", "grid-template-columns": "repeat(2, minmax(0, 1fr))", gap: "0.5rem" }}>
                                <div class="ba-panel ba-text-center" style={{ padding: "0.65rem" }}>
                                    <div class="ba-text-xs ba-text-muted">自己ベスト</div>
                                    <div class="ba-mono ba-font-bold ba-text-base">
                                        {reactionStats().bestMs !== null ? `${reactionStats().bestMs} ms` : "--"}
                                    </div>
                                </div>
                                <div class="ba-panel ba-text-center" style={{ padding: "0.65rem" }}>
                                    <div class="ba-text-xs ba-text-muted">平均</div>
                                    <div class="ba-mono ba-font-bold ba-text-base">
                                        {reactionStats().averageMs !== null ? `${reactionStats().averageMs} ms` : "--"}
                                    </div>
                                </div>
                            </div>
                            <Show when={historyMs().length > 0}>
                                <div class="ba-flex ba-flex-wrap" style={{ gap: "0.35rem" }}>
                                    <For each={historyMs().slice(0, 6)}>
                                        {(ms) => (
                                            <span class="ba-badge ba-badge--neutral ba-mono">{ms}ms</span>
                                        )}
                                    </For>
                                </div>
                            </Show>
                            <button
                                type="button"
                                class="ba-btn ba-btn--outline ba-w-full"
                                onClick={() => {
                                    if (waitTimer) clearTimeout(waitTimer);
                                    setRPhase("idle");
                                    setLastMs(null);
                                    setHistoryMs([]);
                                }}
                            >
                                記録をリセット
                            </button>
                        </Show>

                        <Show when={activeTab() === "cps"}>
                            <h2 class="ba-text-sm ba-font-semibold" style={{ margin: 0 }}>
                                連打テスト設定
                            </h2>
                            <div style={{ display: "grid", "grid-template-columns": "repeat(2, minmax(0, 1fr))", gap: "0.4rem" }}>
                                {[1, 5, 10, 30].map((sec) => (
                                    <button
                                        type="button"
                                        class={`ba-btn ba-btn--sm ba-mono ${cpsDuration() === sec ? "ba-btn--primary" : "ba-btn--outline"}`}
                                        onClick={() => {
                                            setCpsDuration(sec);
                                            resetCps();
                                        }}
                                    >
                                        {sec}秒
                                    </button>
                                ))}
                            </div>
                            <div class="ba-panel ba-text-center" style={{ padding: "0.65rem" }}>
                                <div class="ba-text-xs ba-text-muted">自己ベスト CPS</div>
                                <div class="ba-mono ba-font-bold ba-text-base">{cpsBest()} CPS</div>
                            </div>
                            <button
                                type="button"
                                class="ba-btn ba-btn--primary ba-w-full"
                                onClick={resetCps}
                            >
                                もう1回挑戦する
                            </button>
                        </Show>
                    </div>
                </section>
            }
        />
    );
}
