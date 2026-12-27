import { For, createMemo, createSignal, onSettled } from "solid-js";
import { SimpleToolLayout } from "../components/SimpleToolLayout";
import { usePageI18n } from "../i18n/index";
import { playPageEntrance } from "../utils/animations";
import {
    SCREEN_TEST_PATTERNS,
    getNextScreenPatternIndex,
} from "../utils/screenTest";

export default function ScreenTest() {
    const { title, description } = usePageI18n("/screen-test", {
        defaultTitle: "画面ドット抜け・焼き付き確認",
        defaultDescription:
            "モニターやスマホ画面のドット抜け・輝点・黒点・有機ELの焼き付き・色ムラを全画面の単色（赤/緑/青/白/黒/グレー）や階調グラデで確認できる無料ツールです。",
    });

    let containerRef: HTMLDivElement | undefined;
    let screenBoxRef: HTMLDivElement | undefined;
    const [patternIndex, setPatternIndex] = createSignal(0);

    const activePattern = createMemo(
        () => SCREEN_TEST_PATTERNS[patternIndex()] ?? SCREEN_TEST_PATTERNS[0],
    );

    const handleKeyDown = (e: KeyboardEvent) => {
        if (e.key === "ArrowRight") {
            setPatternIndex((i) => getNextScreenPatternIndex(i, 1));
        } else if (e.key === "ArrowLeft") {
            setPatternIndex((i) => getNextScreenPatternIndex(i, -1));
        }
    };

    onSettled(() => {
        if (containerRef) playPageEntrance(containerRef, ".ba-card");
        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    });

    const toggleFullscreen = async () => {
        if (!screenBoxRef) return;
        try {
            if (document.fullscreenElement) {
                await document.exitFullscreen();
            } else if (typeof screenBoxRef.requestFullscreen === "function") {
                await screenBoxRef.requestFullscreen();
            }
        } catch {
            // ignore fullscreen rejection in unsupported environments
        }
    };

    return (
        <SimpleToolLayout
            containerRef={(el) => {
                containerRef = el;
            }}
            toolPath="/screen-test"
            nextActionsLabel="関連診断ツール:"
            nextActions={[
                { label: "フレームレート・Hz確認テスト", href: "/fps-test/" },
                { label: "キーボード・マウス故障チェッカー", href: "/keyboard-mouse-test/" },
                { label: "マイク・スピーカー音質テスト", href: "/audio-device-test/" },
            ]}
            title={title()}
            description={description()}
            preview={
                <section class="ba-card" aria-label="画面テストプレビュー">
                    <div class="ba-card-body" style={{ display: "flex", "flex-direction": "column", gap: "0.9rem" }}>
                        <div class="ba-flex ba-items-center ba-justify-between ba-gap-2">
                            <h2 class="ba-text-base ba-font-semibold">{activePattern().label}</h2>
                            <button
                                type="button"
                                class="ba-btn ba-btn--primary ba-btn--sm"
                                onClick={() => void toggleFullscreen()}
                            >
                                全画面で表示
                            </button>
                        </div>

                        <div
                            ref={screenBoxRef}
                            role="region"
                            aria-label="画面テスト表示パネル"
                            onClick={() => setPatternIndex((i) => getNextScreenPatternIndex(i, 1))}
                            style={{
                                width: "100%",
                                height: "280px",
                                "border-radius": "var(--ba-radius)",
                                border: "1px solid var(--ba-border-strong)",
                                background: activePattern().bgCss,
                                cursor: "pointer",
                            }}
                        />

                        <div class="ba-flex ba-items-center ba-justify-between ba-gap-2 ba-text-xs">
                            <span style={{ color: "var(--ba-text-muted)" }}>
                                {activePattern().note}（パネルをタップまたは左右キーで切替）
                            </span>
                            <button
                                type="button"
                                class="ba-btn ba-btn--xs ba-btn--outline"
                                onClick={() => setPatternIndex((i) => getNextScreenPatternIndex(i, 1))}
                            >
                                次のパターン
                            </button>
                        </div>
                    </div>
                </section>
            }
            controls={
                <section class="ba-card" aria-label="テストパターン選択">
                    <div class="ba-card-body" style={{ display: "flex", "flex-direction": "column", gap: "1rem" }}>
                        <div class="ba-stack-2">
                            <div class="ba-text-xs ba-font-bold">テストパターン</div>
                            <div class="ba-grid-cols-2 ba-gap-2" role="group" aria-label="表示パターン">
                                <For each={SCREEN_TEST_PATTERNS}>
                                    {(p, idx) => (
                                        <button
                                            type="button"
                                            class={`ba-btn ba-btn--sm ${
                                                patternIndex() === idx() ? "ba-btn--primary" : "ba-btn--outline"
                                            }`}
                                            onClick={() => setPatternIndex(idx())}
                                        >
                                            {p.label}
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
