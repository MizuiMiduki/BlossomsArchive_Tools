import { createSignal, createMemo, onSettled, Show, For } from "solid-js";
import AdSense from "../components/AdSense";
import BudouX from "../components/BudouX";
import ToolIcon from "../components/ToolIcon";
import { delayedCall, playPageEntrance, animatePop } from "../utils/animations";
import { playNotificationSound, playClockTickSound, initAudio } from "../utils/sound";
import { usePageI18n } from "../i18n/index";
import {
    type AmidakujiData,
    type TeamGroup,
    buildWheelSegments,
    pickRouletteWinner,
    generateAmidakuji,
    traceAmidakujiPolyline,
    divideIntoTeams,
    formatTeamsSummary,
} from "../utils/lotteryModes";

export type LotteryToolMode = "lottery" | "wheel" | "amidakuji" | "teams";

interface HistoryItem {
    id: number;
    time: string;
    items: string[];
}

export type LotteryAnimationMode = "none" | "roulette" | "countdown";

export default function Lottery() {
    const { title, description } = usePageI18n("/lottery", {
        defaultTitle: "抽選・ランダム選定ツール",
        defaultDescription:
            "テキストエリアに入力された複数の候補から、システム（CSPRNG）によってランダムに項目を抽出します。ブラウザ内のフロントエンド処理により一括選定を行い、ネットワーク通信なしで挙動が完結します。",
    });
    const getInitialVolume = (): number => {
        if (typeof window === "undefined") return 50;
        try {
            const raw = localStorage.getItem("ba_lottery_sound_volume");
            if (raw !== null) {
                const saved = Number(raw);
                if (Number.isFinite(saved) && saved >= 0 && saved <= 100) return Math.floor(saved);
            }
        } catch {}
        return 50;
    };

    const [inputText, setInputText] = createSignal("");
    const [results, setResults] = createSignal<string[]>([]);
    const [drawCount, setDrawCount] = createSignal(1);
    const [removeOnDraw, setRemoveOnDraw] = createSignal(false);
    const [animationMode, setAnimationMode] = createSignal<LotteryAnimationMode>("none");
    const [soundVolume, setSoundVolume] = createSignal(getInitialVolume());
    const [isAnimating, setIsAnimating] = createSignal(false);
    const [rouletteCandidate, setRouletteCandidate] = createSignal("");
    const [countdownNumber, setCountdownNumber] = createSignal<number | null>(null);
    const [copied, setCopied] = createSignal(false);
    const [shared, setShared] = createSignal(false);
    const [history, setHistory] = createSignal<HistoryItem[]>([]);

    // 拡張モード（ルーレット・あみだくじ・チーム分け）
    const [toolMode, setToolMode] = createSignal<LotteryToolMode>("lottery");
    const [wheelRotation, setWheelRotation] = createSignal<number>(0);
    const [wheelWinner, setWheelWinner] = createSignal<string>("");
    const [isSpinningWheel, setIsSpinningWheel] = createSignal<boolean>(false);
    const [amidaGoalsText, setAmidaGoalsText] = createSignal<string>("");
    const [amidaData, setAmidaData] = createSignal<AmidakujiData | null>(null);
    const [activeAmidaCol, setActiveAmidaCol] = createSignal<number | null>(null);
    const [revealAllAmida, setRevealAllAmida] = createSignal<boolean>(false);
    const [teamCount, setTeamCount] = createSignal<number>(2);
    const [teamGroups, setTeamGroups] = createSignal<TeamGroup[]>([]);
    const [teamCopied, setTeamCopied] = createSignal<boolean>(false);

    const parsedItems = createMemo(() =>
        inputText()
            .split("\n")
            .map((item) => item.trim())
            .filter((item) => item !== ""),
    );

    const wheelSegments = createMemo(() => buildWheelSegments(parsedItems()));

    let containerRef: HTMLDivElement | undefined;
    let drawButtonRef: HTMLButtonElement | undefined;
    let animationTimers: number[] = [];
    let pendingDrawAction: (() => void) | null = null;

    const handleVolumeChange = (vol: number) => {
        const clamped = Math.max(0, Math.min(100, Math.floor(vol)));
        setSoundVolume(clamped);
        try {
            localStorage.setItem("ba_lottery_sound_volume", String(clamped));
        } catch {}
    };

    const clearAllTimers = () => {
        animationTimers.forEach((t) => window.clearTimeout(t));
        animationTimers = [];
    };

    onSettled(() => {
        if (containerRef) playPageEntrance(containerRef, ".ba-card");
        return () => {
            clearAllTimers();
        };
    });

    const finishDraw = (selectedResults: string[], remainingItems: string[]) => {
        clearAllTimers();
        pendingDrawAction = null;
        setIsAnimating(false);
        setCountdownNumber(null);
        setRouletteCandidate("");
        setResults(selectedResults);
        setCopied(false);
        setShared(false);

        const now = new Date();
        const timeStr = `${now.getHours().toString().padStart(2, "0")}:${now.getMinutes().toString().padStart(2, "0")}:${now.getSeconds().toString().padStart(2, "0")}`;

        setHistory((prev) => [
            { id: Date.now(), time: timeStr, items: selectedResults },
            ...prev,
        ]);

        if (removeOnDraw()) {
            setInputText(remainingItems.join("\n"));
        }
    };

    const skipAnimation = () => {
        if (pendingDrawAction) {
            pendingDrawAction();
        }
    };

    const startLottery = () => {
        if (isAnimating()) return;
        if (drawButtonRef) animatePop(drawButtonRef);

        let items = inputText()
            .split("\n")
            .map((item) => item.trim())
            .filter((item) => item !== "");

        if (items.length === 0) {
            setResults(["抽選対象を入力してください"]);
            return;
        }

        const rawDrawCount = drawCount();
        const currentDrawCount = Number.isFinite(rawDrawCount)
            ? Math.max(1, Math.floor(rawDrawCount))
            : 1;
        const selectedResults: string[] = [];
        const loops = Math.min(currentDrawCount, items.length);
        const randomArray = new Uint32Array(loops);
        window.crypto.getRandomValues(randomArray);

        // 抽選アイテムのインデックス選定
        const clonedItems = [...items];
        for (let i = 0; i < loops; i++) {
            const randomIndex = randomArray[i] % clonedItems.length;
            const selectedItem = clonedItems[randomIndex];
            selectedResults.push(selectedItem);

            if (removeOnDraw()) {
                clonedItems.splice(randomIndex, 1);
            }
        }

        const remainingItems = clonedItems;
        const mode = animationMode();

        // 演出なし（デフォルト: 即時決定）
        if (mode === "none") {
            finishDraw(selectedResults, remainingItems);
            return;
        }

        // 音声コンテキストの初期化
        initAudio();
        clearAllTimers();
        setIsAnimating(true);

        const volRatio = soundVolume() / 100;

        const doFinish = () => {
            if (volRatio > 0) {
                playNotificationSound({ soundType: "chime", volume: 0.8 * volRatio });
            }
            finishDraw(selectedResults, remainingItems);
        };
        pendingDrawAction = doFinish;

        // ドキドキ演出: ルーレットモード
        if (mode === "roulette") {
            // 徐々に減速するタイミングステップ（ミリ秒）
            const steps = [
                50, 50, 50, 50, 50, 60, 60, 70, 80, 100, 120, 150, 190, 240, 310, 400
            ];
            let elapsed = 0;

            steps.forEach((delay, idx) => {
                elapsed += delay;
                const timerId = window.setTimeout(() => {
                    // ランダムな候補を表示
                    const randIdx = Math.floor(Math.random() * items.length);
                    setRouletteCandidate(items[randIdx]);
                    if (volRatio > 0) {
                        playClockTickSound(idx % 2 === 0, 0.45 * volRatio);
                    }

                    // 最後のステップで確定
                    if (idx === steps.length - 1) {
                        const finalTimer = window.setTimeout(() => {
                            doFinish();
                        }, 300);
                        animationTimers.push(finalTimer);
                    }
                }, elapsed);
                animationTimers.push(timerId);
            });
            return;
        }

        // ドキドキ演出: カウントダウンモード (3, 2, 1)
        if (mode === "countdown") {
            setCountdownNumber(3);
            if (volRatio > 0) {
                playClockTickSound(true, 0.6 * volRatio);
            }

            const t1 = window.setTimeout(() => {
                setCountdownNumber(2);
                if (volRatio > 0) {
                    playClockTickSound(false, 0.6 * volRatio);
                }
            }, 700);

            const t2 = window.setTimeout(() => {
                setCountdownNumber(1);
                if (volRatio > 0) {
                    playClockTickSound(true, 0.6 * volRatio);
                }
            }, 1400);

            const t3 = window.setTimeout(() => {
                doFinish();
            }, 2100);

            animationTimers.push(t1, t2, t3);
        }
    };

    const copyResults = async () => {
        if (results().length === 0 || results()[0].startsWith("抽選対象"))
            return;
        try {
            const copyText = results()
                .map((r, i) => `結果 ${i + 1}: ${r}`)
                .join("\n");
            await navigator.clipboard.writeText(copyText);
            setCopied(true);
            delayedCall(2, () => setCopied(false));
        } catch (err) {
            console.error("Copy failed:", err);
        }
    };

    const shareResults = async () => {
        if (results().length === 0 || results()[0].startsWith("抽選対象"))
            return;

        const shareText = results()
            .map((r, i) => `結果 ${i + 1}: ${r}`)
            .join("\n");

        if (navigator.share) {
            try {
                await navigator.share({
                    title: "抽選結果",
                    text: shareText,
                });
                setShared(true);
                delayedCall(2, () => setShared(false));
            } catch (err) {
                console.error("Share failed:", err);
            }
        } else {
            try {
                await navigator.clipboard.writeText(shareText);
                setShared(true);
                delayedCall(2, () => setShared(false));
            } catch (err) {
                console.error("Clipboard fallback failed:", err);
            }
        }
    };

    const resetAll = () => {
        setInputText("");
        setResults([]);
        setDrawCount(1);
        setRemoveOnDraw(false);
        setCopied(false);
        setShared(false);
    };

    const clearHistory = () => {
        setHistory([]);
    };

    const spinVisualWheel = () => {
        const items = parsedItems();
        if (items.length === 0 || isSpinningWheel()) return;
        const { winner, nextRotationDeg } = pickRouletteWinner(items, wheelRotation());
        const volRatio = soundVolume() / 100;
        if (volRatio > 0) {
            initAudio();
            const tickOffsets = [90, 200, 330, 480, 660, 870, 1120, 1420, 1780, 2200, 2680];
            for (const ms of tickOffsets) {
                const tickTimer = window.setTimeout(() => {
                    playClockTickSound(ms > 2000, 0.45 * volRatio);
                }, ms);
                animationTimers.push(tickTimer);
            }
        }
        setIsSpinningWheel(true);
        setWheelWinner("");
        setWheelRotation(nextRotationDeg);
        const t = window.setTimeout(() => {
            setIsSpinningWheel(false);
            setWheelWinner(winner);
            if (volRatio > 0) {
                playNotificationSound({ volume: 0.65 * volRatio });
            }
        }, 3100);
        animationTimers.push(t);
    };

    const removeWinnerFromList = (target: string) => {
        const next = parsedItems().filter((item, idx, arr) => {
            const firstIdx = arr.indexOf(target);
            return idx !== firstIdx;
        });
        setInputText(next.join("\n"));
        setWheelWinner("");
    };

    const buildAmidakujiBoard = () => {
        const items = parsedItems();
        if (items.length < 2) return;
        const customGoals = amidaGoalsText()
            .split("\n")
            .map((g) => g.trim())
            .filter((g) => g !== "");
        const data = generateAmidakuji(
            items,
            customGoals.length >= items.length ? customGoals : undefined,
        );
        setAmidaData(data);
        setActiveAmidaCol(0);
        setRevealAllAmida(false);
    };

    const runTeamDivision = () => {
        const items = parsedItems();
        if (items.length < 2) return;
        setTeamGroups(divideIntoTeams(items, teamCount()));
        setTeamCopied(false);
    };

    const copyTeamSummary = async () => {
        if (teamGroups().length === 0) return;
        try {
            if (navigator.clipboard?.writeText) {
                await navigator.clipboard.writeText(formatTeamsSummary(teamGroups()));
                setTeamCopied(true);
            }
        } catch {}
    };

    return (
        <div ref={containerRef} class="ba-page ba-page--wide">
            {/* メインツールカード：左右スプリット（2カラム） */}
            <div class="ba-card ba-stack-6">
                {/* ヘッダーセクション */}
                <div style={{ "padding-bottom": "1.25rem", "border-bottom": "1px solid var(--ba-border)" }}>
                    <h1 class="ba-title">
                        <BudouX text={title()} />
                    </h1>
                    <BudouX
                        as="p"
                        class="ba-text-xs ba-text-muted"
                        style={{ "margin-top": "0.5rem", "margin-bottom": 0, "font-weight": 600, "line-height": 1.6 }}
                        text={description()}
                    />
                    <div class="ba-mode-tabs" style={{ "margin-top": "1rem" }}>
                        <For
                            each={[
                                { id: "lottery", label: "公平抽選" },
                                { id: "wheel", label: "ルーレット" },
                                { id: "amidakuji", label: "あみだくじ" },
                                { id: "teams", label: "チーム分け" },
                            ] as const}
                        >
                            {(m) => (
                                <button
                                    type="button"
                                    class={`ba-btn ba-btn--sm ${
                                        toolMode() === m.id ? "ba-btn--primary" : "ba-btn--outline"
                                    }`}
                                    onClick={() => setToolMode(m.id)}
                                    aria-pressed={toolMode() === m.id ? "true" : "false"}
                                >
                                    {m.label}
                                </button>
                            )}
                        </For>
                    </div>
                </div>

                {/* グリッドレイアウト */}
                <div class="ba-flex ba-flex-wrap ba-gap-6" style={{ "align-items": "stretch" }}>
                    {/* 左側：入力とコントロール */}
                    <div class="ba-panel ba-stack-4 ba-min-w-0" style={{ flex: "5 1 18rem", padding: "1.25rem" }}>
                        <div class="ba-field">
                            <label for="lottery-items-input" class="ba-label">
                                <span>抽選対象のリスト入力</span>
                            </label>
                            <p class="ba-text-muted" style={{ "font-size": "0.6875rem", "font-weight": 600, margin: 0 }}>
                                ※1行につき1つの項目（名前、番号など）を入力してください。
                            </p>
                            <textarea
                                id="lottery-items-input"
                                value={inputText()}
                                aria-label="抽選対象のリスト入力"
                                onInput={(e) => setInputText(e.currentTarget.value)}
                                class="ba-textarea"
                                style={{ height: "9.5rem" }}
                                placeholder="項目 A&#10;項目 B&#10;項目 C"
                            />
                        </div>

                        {/* 条件パラメータ設定（公平抽選モードのみ） */}
                        <Show when={toolMode() === "lottery"}>
                        <div class="ba-grid-2" style={{ "padding-top": "1rem", "border-top": "1px solid var(--ba-border)" }}>
                            <div class="ba-field">
                                <label for="lottery-draw-count" class="ba-label ba-text-muted">
                                    <span>同時選定数</span>
                                </label>
                                <select
                                    id="lottery-draw-count"
                                    value={drawCount()}
                                    aria-label="同時選定数"
                                    onChange={(e) => {
                                        const v = Number(e.currentTarget.value);
                                        if (Number.isFinite(v) && v >= 1) {
                                            setDrawCount(Math.floor(v));
                                        }
                                    }}
                                    class="ba-select ba-select--sm ba-font-bold"
                                >
                                    <option value="1">1 個</option>
                                    <option value="2">2 個</option>
                                    <option value="3">3 個</option>
                                    <option value="5">5 個</option>
                                    <option value="10">10 個</option>
                                </select>
                            </div>

                            <div class="ba-field">
                                <label for="lottery-animation-mode" class="ba-label ba-text-muted">
                                    <span>抽選演出</span>
                                </label>
                                <select
                                    id="lottery-animation-mode"
                                    value={animationMode()}
                                    aria-label="抽選演出"
                                    onChange={(e) =>
                                        setAnimationMode(e.currentTarget.value as LotteryAnimationMode)
                                    }
                                    class="ba-select ba-select--sm ba-font-bold"
                                >
                                    <option value="none">演出なし（即時）</option>
                                    <option value="roulette">ドキドキ演出（ルーレット）</option>
                                    <option value="countdown">カウントダウン演出（3秒）</option>
                                </select>
                            </div>
                        </div>

                        <div style={{ "padding-top": "0.75rem", "border-top": "1px solid var(--ba-border)" }}>
                            <label
                                class="ba-flex ba-items-center ba-gap-3"
                                style={{
                                    cursor: "pointer",
                                    padding: "0.65rem 0.75rem",
                                    "border-radius": "var(--ba-radius-sm)",
                                    border: "1.5px solid var(--ba-border-strong)",
                                    "background-color": "var(--ba-surface)",
                                }}
                            >
                                <input
                                    type="checkbox"
                                    aria-label="当選時にリストから除外"
                                    checked={removeOnDraw()}
                                    onChange={(e) => setRemoveOnDraw(e.currentTarget.checked)}
                                    class="ba-checkbox"
                                />
                                <span class="ba-font-bold ba-text-xs">当選時にリストから除外</span>
                            </label>
                        </div>

                        {/* 演出用音量コントロール */}
                        <Show when={animationMode() !== "none"}>
                            <div class="ba-stack-1" style={{ "padding-top": "0.75rem", "border-top": "1px solid var(--ba-border)" }}>
                                <div class="ba-flex ba-justify-between ba-items-center ba-text-xs ba-text-muted">
                                    <label for="lottery-sound-volume" class="ba-font-bold">
                                        演出音量
                                    </label>
                                    <div class="ba-flex ba-items-center ba-gap-2">
                                        <button
                                            type="button"
                                            class="ba-btn ba-btn--ghost ba-btn--xs ba-text-primary"
                                            onClick={() => handleVolumeChange(soundVolume() === 0 ? 50 : 0)}
                                        >
                                            {soundVolume() === 0 ? "ミュート解除" : "ミュート"}
                                        </button>
                                        <span class="ba-mono ba-text-xs ba-font-bold ba-text-right" style={{ width: "2.5rem", "font-variant-numeric": "tabular-nums" }}>
                                            {soundVolume()}%
                                        </span>
                                    </div>
                                </div>
                                <input
                                    id="lottery-sound-volume"
                                    type="range"
                                    min="0"
                                    max="100"
                                    step="5"
                                    value={soundVolume()}
                                    aria-label="演出音量"
                                    onInput={(e) => {
                                        const v = Number(e.currentTarget.value);
                                        if (Number.isFinite(v)) {
                                            handleVolumeChange(v);
                                        }
                                    }}
                                    class="ba-range ba-w-full"
                                />
                            </div>
                        </Show>

                        {/* アクションボタン */}
                        <div class="ba-flex ba-gap-3" style={{ "padding-top": "1rem", "border-top": "1px solid var(--ba-border)" }}>
                            <button
                                ref={drawButtonRef}
                                type="button"
                                onClick={startLottery}
                                disabled={isAnimating()}
                                class="ba-btn ba-btn--primary ba-flex-1 ba-font-black"
                                style={{ height: "3rem" }}
                            >
                                <Show when={isAnimating()} fallback="抽選を実行">
                                    <span class="ba-spinner" />
                                    抽選中...
                                </Show>
                            </button>
                            <button
                                type="button"
                                onClick={resetAll}
                                disabled={isAnimating()}
                                class="ba-btn ba-btn--outline"
                                style={{ height: "3rem" }}
                            >
                                クリア
                            </button>
                        </div>
                        </Show>
                    </div>

                    {/* 右側：モード別メインエリア */}
                    <div class="ba-flex-col ba-gap-4 ba-justify-between ba-min-w-0" style={{ flex: "7 1 20rem" }}>
                        <Show when={toolMode() === "lottery"}>
                        {/* 演出中画面 */}
                        <Show when={isAnimating()}>
                            <div
                                class="ba-panel ba-flex-col ba-items-center ba-justify-center ba-gap-4"
                                style={{
                                    border: "2px solid var(--ba-primary)",
                                    padding: "1.5rem",
                                    "min-height": "280px",
                                }}
                            >
                                <div
                                    class="ba-flex ba-items-center ba-justify-between ba-w-full"
                                    style={{ "padding-bottom": "0.75rem", "border-bottom": "1px solid var(--ba-border)" }}
                                >
                                    <div class="ba-flex ba-items-center ba-gap-2">
                                        <span class="ba-badge ba-badge--primary">抽選中</span>
                                        <span class="ba-text-xs ba-text-muted ba-font-bold">
                                            結果を選定しています...
                                        </span>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={skipAnimation}
                                        class="ba-btn ba-btn--ghost ba-btn--xs ba-text-primary"
                                    >
                                        演出をスキップ
                                    </button>
                                </div>

                                {/* ルーレットモード */}
                                <Show when={animationMode() === "roulette"}>
                                    <div class="ba-flex-col ba-items-center ba-justify-center ba-w-full ba-gap-2" style={{ "margin-block": "1rem" }}>
                                        <span class="ba-text-xs ba-text-muted ba-font-bold" style={{ "letter-spacing": "0.08em" }}>
                                            ROULETTE
                                        </span>
                                        <div
                                            class="ba-font-black ba-text-primary ba-text-center ba-truncate"
                                            style={{
                                                "font-size": "clamp(1.25rem, 3vw, 1.875rem)",
                                                padding: "1rem 1.5rem",
                                                "background-color": "var(--ba-surface)",
                                                border: "2px solid var(--ba-primary)",
                                                "border-radius": "var(--ba-radius)",
                                                "min-width": "240px",
                                                "max-width": "100%",
                                            }}
                                        >
                                            {rouletteCandidate() || "..."}
                                        </div>
                                    </div>
                                </Show>

                                {/* カウントダウンモード */}
                                <Show when={animationMode() === "countdown"}>
                                    <div class="ba-flex-col ba-items-center ba-justify-center ba-gap-2" style={{ "margin-block": "1rem" }}>
                                        <span class="ba-text-xs ba-text-muted ba-font-bold" style={{ "letter-spacing": "0.08em" }}>
                                            COUNTDOWN
                                        </span>
                                        <div class="ba-font-black ba-text-primary" style={{ "font-size": "4rem", "line-height": 1 }}>
                                            {countdownNumber() ?? "3"}
                                        </div>
                                    </div>
                                </Show>

                                <div class="ba-text-muted" style={{ "font-size": "0.6875rem", "font-weight": 600 }}>
                                    ※ 暗号学的乱数（CSPRNG）による厳正な抽選を行っています
                                </div>
                            </div>
                        </Show>

                        {/* 確定結果 */}
                        <Show when={!isAnimating() && results().length > 0}>
                            <div class="ba-panel ba-stack-4" style={{ padding: "1.25rem" }}>
                                <div
                                    class="ba-flex ba-flex-wrap ba-justify-between ba-items-center ba-gap-2"
                                    style={{ "padding-bottom": "0.625rem", "border-bottom": "1px solid var(--ba-border)" }}
                                >
                                    <span class="ba-text-xs ba-font-black ba-text-muted" style={{ "letter-spacing": "0.05em" }}>
                                        選定結果
                                    </span>
                                    <Show when={!results()[0].startsWith("抽選対象")}>
                                        <div class="ba-flex ba-gap-2">
                                            <button
                                                type="button"
                                                onClick={copyResults}
                                                class={`ba-btn ba-btn--xs ${copied() ? "ba-btn--success" : "ba-btn--primary"}`}
                                            >
                                                {copied() ? "コピー完了" : "クリップボードにコピー"}
                                            </button>
                                            <button
                                                type="button"
                                                onClick={shareResults}
                                                class="ba-btn ba-btn--xs ba-btn--outline"
                                            >
                                                {shared() ? "共有完了" : "共有 / 出力"}
                                            </button>
                                        </div>
                                    </Show>
                                </div>

                                {/* 当選アイテム */}
                                <div class="ba-grid-2">
                                    <For each={results()}>
                                        {(res) => (
                                            <div
                                                class="ba-text-center"
                                                style={{
                                                    "background-color": "var(--ba-surface)",
                                                    border: "2px solid var(--ba-primary)",
                                                    "border-radius": "var(--ba-radius)",
                                                    padding: "1rem",
                                                    "box-shadow": "var(--ba-shadow-xs)",
                                                }}
                                            >
                                                <div class="ba-text-primary ba-font-black" style={{ "font-size": "0.6875rem", "letter-spacing": "0.06em", "margin-bottom": "0.25rem" }}>
                                                    当選
                                                </div>
                                                <h3 class="ba-text-base ba-font-black ba-truncate" style={{ margin: 0, "user-select": "all" }}>
                                                    {res}
                                                </h3>
                                            </div>
                                        )}
                                    </For>
                                </div>
                            </div>
                        </Show>

                        {/* 履歴セクション */}
                        <Show when={history().length > 0}>
                            <div class="ba-panel ba-stack-3" style={{ padding: "1.25rem" }}>
                                <div
                                    class="ba-flex ba-justify-between ba-items-center"
                                    style={{ "padding-bottom": "0.5rem", "border-bottom": "1px solid var(--ba-border)" }}
                                >
                                    <span class="ba-text-xs ba-font-black ba-text-muted">実行ログ</span>
                                    <button
                                        type="button"
                                        onClick={clearHistory}
                                        class="ba-btn ba-btn--ghost ba-btn--xs ba-text-danger"
                                    >
                                        ログを消去
                                    </button>
                                </div>
                                <div class="ba-stack-2 ba-scroll-y" style={{ "max-height": "14rem", "padding-right": "0.25rem" }}>
                                    <For each={history()}>
                                        {(hist) => (
                                            <div
                                                class="ba-flex ba-items-start ba-gap-3 ba-text-xs"
                                                style={{
                                                    padding: "0.75rem",
                                                    "background-color": "var(--ba-surface)",
                                                    border: "1px solid var(--ba-border)",
                                                    "border-radius": "var(--ba-radius-sm)",
                                                }}
                                            >
                                                <span class="ba-mono ba-text-muted ba-shrink-0" style={{ "font-weight": 600 }}>
                                                    [{hist.time}]
                                                </span>
                                                <div class="ba-flex ba-flex-wrap ba-gap-1 ba-flex-1">
                                                    <For each={hist.items}>
                                                        {(item) => (
                                                            <span class="ba-badge ba-badge--neutral" style={{ "user-select": "all" }}>
                                                                {item}
                                                            </span>
                                                        )}
                                                    </For>
                                                </div>
                                            </div>
                                        )}
                                    </For>
                                </div>
                            </div>
                        </Show>

                        {/* 初期表示（未実行時） */}
                        <Show when={!isAnimating() && results().length === 0 && history().length === 0}>
                            <div
                                class="ba-flex-1 ba-flex-col ba-items-center ba-justify-center ba-text-center ba-gap-3 ba-text-muted"
                                style={{
                                    border: "2px dashed var(--ba-border-strong)",
                                    "background-color": "var(--ba-surface-2)",
                                    "border-radius": "var(--ba-radius-lg)",
                                    padding: "2rem",
                                    "min-height": "250px",
                                }}
                            >
                                <ToolIcon name="shuffle" class="ba-icon-xl" />
                                <p class="ba-text-xs ba-font-bold" style={{ margin: 0 }}>
                                    データ入力後、「抽選を実行」を押すと結果がここに表示されます。
                                </p>
                            </div>
                        </Show>
                        </Show>

                {/* ルーレットモード */}
                <Show when={toolMode() === "wheel"}>
                    <section class="ba-panel ba-stack-4" style={{ padding: "1.25rem" }}>
                        <div class="ba-flex ba-flex-wrap ba-items-center ba-justify-between ba-gap-2">
                            <h2 class="ba-title-md">ビジュアル・ルーレット</h2>
                            <button
                                type="button"
                                class="ba-btn ba-btn--primary ba-btn--sm"
                                disabled={parsedItems().length === 0 || isSpinningWheel()}
                                onClick={spinVisualWheel}
                            >
                                {isSpinningWheel() ? "回転中..." : "ルーレットを回す"}
                            </button>
                        </div>

                        <Show
                            when={parsedItems().length > 0}
                            fallback={
                                <p class="ba-text-sm ba-text-muted">
                                    左のリストに候補を1つ以上入力してください。
                                </p>
                            }
                        >
                            <div class="ba-flex-col ba-items-center ba-gap-4">
                                <div
                                    style={{
                                        position: "relative",
                                        width: "min(360px, 100%)",
                                        "aspect-ratio": "1 / 1",
                                        display: "flex",
                                        "align-items": "center",
                                        "justify-content": "center",
                                    }}
                                >
                                    {/* 上部ピン */}
                                    <div
                                        aria-hidden="true"
                                        style={{
                                            position: "absolute",
                                            top: "-6px",
                                            left: "50%",
                                            transform: "translateX(-50%)",
                                            "z-index": "6",
                                            width: "0",
                                            height: "0",
                                            "border-left": "14px solid transparent",
                                            "border-right": "14px solid transparent",
                                            "border-top": "26px solid #ef4444",
                                            filter: "drop-shadow(0 2px 4px rgba(0,0,0,0.35))",
                                        }}
                                    />
                                    {/* 外枠リム */}
                                    <div
                                        style={{
                                            width: "100%",
                                            height: "100%",
                                            "border-radius": "9999px",
                                            padding: "10px",
                                            background: "linear-gradient(145deg, #1e293b, #0f172a)",
                                            "box-shadow": "0 12px 30px rgba(0,0,0,0.28), inset 0 0 0 3px #f59e0b",
                                        }}
                                    >
                                        <svg
                                            viewBox="0 0 320 320"
                                            style={{
                                                width: "100%",
                                                height: "100%",
                                                "border-radius": "9999px",
                                                transform: `rotate(${wheelRotation()}deg)`,
                                                transition: isSpinningWheel()
                                                    ? "transform 3s cubic-bezier(0.12, 0.85, 0.18, 1)"
                                                    : "none",
                                            }}
                                            aria-label="ルーレット盤面"
                                        >
                                            <For each={wheelSegments()}>
                                                {(seg) => (
                                                    <g>
                                                        <path
                                                            d={seg.pathData}
                                                            fill={seg.color}
                                                            stroke="#ffffff"
                                                            stroke-width="2"
                                                        />
                                                        <text
                                                            x={seg.labelX}
                                                            y={seg.labelY}
                                                            fill="#ffffff"
                                                            font-size="12"
                                                            font-weight="700"
                                                            text-anchor="middle"
                                                            dominant-baseline="middle"
                                                            transform={`rotate(${seg.labelAngle}, ${seg.labelX}, ${seg.labelY})`}
                                                        >
                                                            {seg.label.slice(0, 10)}
                                                        </text>
                                                    </g>
                                                )}
                                            </For>
                                        </svg>
                                    </div>
                                    {/* 中央SPINボタン */}
                                    <button
                                        type="button"
                                        onClick={spinVisualWheel}
                                        disabled={parsedItems().length === 0 || isSpinningWheel()}
                                        aria-label="中央ボタンでルーレットを回す"
                                        style={{
                                            position: "absolute",
                                            width: "68px",
                                            height: "68px",
                                            "border-radius": "9999px",
                                            border: "4px solid #ffffff",
                                            background: isSpinningWheel() ? "#475569" : "#ef4444",
                                            color: "#ffffff",
                                            "font-weight": "900",
                                            "font-size": "0.875rem",
                                            "letter-spacing": "0.08em",
                                            cursor: isSpinningWheel() ? "wait" : "pointer",
                                            "box-shadow": "0 4px 14px rgba(0,0,0,0.35)",
                                            "z-index": "5",
                                        }}
                                    >
                                        {isSpinningWheel() ? "..." : "SPIN"}
                                    </button>
                                </div>

                                <Show when={wheelWinner()}>
                                    <div
                                        class="ba-card ba-text-center"
                                        style={{
                                            width: "100%",
                                            "max-width": "360px",
                                            padding: "1rem",
                                            border: "2px solid var(--ba-primary)",
                                        }}
                                        role="status"
                                    >
                                        <div class="ba-text-xs ba-font-bold ba-text-primary">
                                            当選結果
                                        </div>
                                        <div style={{ "font-size": "1.5rem", "font-weight": "900", margin: "0.25rem 0 0.75rem" }}>
                                            {wheelWinner()}
                                        </div>
                                        <button
                                            type="button"
                                            class="ba-btn ba-btn--outline ba-btn--xs"
                                            onClick={() => removeWinnerFromList(wheelWinner())}
                                        >
                                            この項目をリストから除外
                                        </button>
                                    </div>
                                </Show>
                            </div>
                        </Show>
                    </section>
                </Show>

                {/* あみだくじモード */}
                <Show when={toolMode() === "amidakuji"}>
                    <section class="ba-panel ba-stack-4" style={{ padding: "1.25rem" }}>
                        <div class="ba-flex ba-flex-wrap ba-items-center ba-justify-between ba-gap-2">
                            <h2 class="ba-title-md">あみだくじメーカー（最大12名）</h2>
                            <div class="ba-flex ba-gap-2">
                                <button
                                    type="button"
                                    class="ba-btn ba-btn--primary ba-btn--sm"
                                    disabled={parsedItems().length < 2}
                                    onClick={buildAmidakujiBoard}
                                >
                                    あみだくじを作成
                                </button>
                                <Show when={amidaData()}>
                                    <button
                                        type="button"
                                        class="ba-btn ba-btn--outline ba-btn--sm"
                                        onClick={() => setRevealAllAmida((v) => !v)}
                                    >
                                        {revealAllAmida() ? "全員一覧を隠す" : "全員の結果を表示"}
                                    </button>
                                </Show>
                            </div>
                        </div>

                        <label class="ba-field">
                            <span class="ba-label">ゴール（賞品・役割）リスト（任意・1行1項目）</span>
                            <textarea
                                class="ba-textarea"
                                rows={2}
                                placeholder="空欄の場合は「★ 当たり」「結果 2」などが自動設定されます"
                                value={amidaGoalsText()}
                                onInput={(e) => setAmidaGoalsText(e.currentTarget.value)}
                                aria-label="あみだくじゴールリスト"
                            />
                        </label>

                        <Show when={amidaData()}>
                            {(() => {
                                const svgW = 560;
                                const svgH = 260;
                                const n = () => (amidaData()?.participants ?? []).length;
                                const colX = (c: number) =>
                                    n() > 1 ? 36 + (c * (svgW - 72)) / (n() - 1) : svgW / 2;
                                const rowY = (r: number) =>
                                    34 + ((r + 1) * (svgH - 68)) / ((amidaData()?.rows ?? 1) + 1);

                                return (
                                    <div class="ba-stack-3">
                                        <div class="ba-flex ba-flex-wrap ba-gap-2">
                                            <For each={amidaData()?.participants ?? []}>
                                                {(name, idx) => (
                                                    <button
                                                        type="button"
                                                        class={`ba-btn ba-btn--xs ${
                                                            activeAmidaCol() === idx()
                                                                ? "ba-btn--primary"
                                                                : "ba-btn--outline"
                                                        }`}
                                                        onClick={() => setActiveAmidaCol(idx())}
                                                    >
                                                        {name} のルート
                                                    </button>
                                                )}
                                            </For>
                                        </div>

                                        <div style={{ "overflow-x": "auto" }}>
                                            <svg
                                                viewBox={`0 0 ${svgW} ${svgH}`}
                                                style={{ width: "100%", "max-width": "640px", height: "auto" }}
                                                aria-label="あみだくじ盤面"
                                            >
                                                <For each={amidaData()?.participants ?? []}>
                                                    {(name, idx) => (
                                                        <g>
                                                            <text
                                                                x={colX(idx())}
                                                                y={18}
                                                                text-anchor="middle"
                                                                font-size="11"
                                                                font-weight="700"
                                                                fill="currentColor"
                                                            >
                                                                {name.slice(0, 6)}
                                                            </text>
                                                            <line
                                                                x1={colX(idx())}
                                                                y1={34}
                                                                x2={colX(idx())}
                                                                y2={svgH - 34}
                                                                stroke="currentColor"
                                                                stroke-opacity="0.4"
                                                                stroke-width="2"
                                                            />
                                                        </g>
                                                    )}
                                                </For>
                                                <For each={amidaData()?.rungs ?? []}>
                                                    {(rg) => (
                                                        <line
                                                            x1={colX(rg.col)}
                                                            y1={rowY(rg.row)}
                                                            x2={colX(rg.col + 1)}
                                                            y2={rowY(rg.row)}
                                                            stroke="currentColor"
                                                            stroke-opacity="0.55"
                                                            stroke-width="2.5"
                                                        />
                                                    )}
                                                </For>
                                                <Show when={activeAmidaCol() !== null && amidaData()}>
                                                    <polyline
                                                        points={traceAmidakujiPolyline(
                                                            activeAmidaCol()!,
                                                            amidaData()!,
                                                            svgW,
                                                            svgH,
                                                        )}
                                                        fill="none"
                                                        stroke="#e11d74"
                                                        stroke-width="4"
                                                        stroke-linecap="round"
                                                        stroke-linejoin="round"
                                                    />
                                                </Show>
                                                <For each={amidaData()?.goals ?? []}>
                                                    {(goal, idx) => (
                                                        <text
                                                            x={colX(idx())}
                                                            y={svgH - 12}
                                                            text-anchor="middle"
                                                            font-size="11"
                                                            font-weight="700"
                                                            fill="currentColor"
                                                        >
                                                            {goal.slice(0, 8)}
                                                        </text>
                                                    )}
                                                </For>
                                            </svg>
                                        </div>

                                        <Show when={activeAmidaCol() !== null && amidaData()}>
                                            <p class="ba-text-sm ba-font-bold">
                                                {amidaData()?.participants[activeAmidaCol()!]} →{" "}
                                                {amidaData()?.goals[amidaData()!.mapping[activeAmidaCol()!]]}
                                            </p>
                                        </Show>

                                        <Show when={revealAllAmida() && amidaData()}>
                                            <div class="ba-grid ba-grid--cols-2 ba-grid--sm-3 ba-gap-2">
                                                <For each={amidaData()?.participants ?? []}>
                                                    {(name, idx) => (
                                                        <div class="ba-badge ba-badge--neutral">
                                                            {name} → {amidaData()?.goals[amidaData()!.mapping[idx()]]}
                                                        </div>
                                                    )}
                                                </For>
                                            </div>
                                        </Show>
                                    </div>
                                );
                            })()}
                        </Show>
                    </section>
                </Show>

                {/* チーム分けモード */}
                <Show when={toolMode() === "teams"}>
                    <section class="ba-panel ba-stack-4" style={{ padding: "1.25rem" }}>
                        <div class="ba-flex ba-flex-wrap ba-items-center ba-justify-between ba-gap-3">
                            <h2 class="ba-title-md">ランダム・チーム分けメーカー</h2>
                            <div class="ba-flex ba-items-center ba-gap-2">
                                <label class="ba-flex ba-items-center ba-gap-2">
                                    <span class="ba-text-xs ba-font-bold">チーム数</span>
                                    <select
                                        class="ba-select ba-select--sm"
                                        value={String(teamCount())}
                                        onChange={(e) =>
                                            setTeamCount(Number.parseInt(e.currentTarget.value, 10))
                                        }
                                        aria-label="チーム数"
                                    >
                                        <For each={[2, 3, 4, 5, 6, 8, 10]}>
                                            {(n) => <option value={String(n)}>{n}チーム</option>}
                                        </For>
                                    </select>
                                </label>
                                <button
                                    type="button"
                                    class="ba-btn ba-btn--primary ba-btn--sm"
                                    disabled={parsedItems().length < 2}
                                    onClick={runTeamDivision}
                                >
                                    チーム分けを実行
                                </button>
                                <Show when={teamGroups().length > 0}>
                                    <button
                                        type="button"
                                        class="ba-btn ba-btn--outline ba-btn--sm"
                                        onClick={() => void copyTeamSummary()}
                                    >
                                        {teamCopied() ? "コピー完了" : "チーム結果をコピー"}
                                    </button>
                                </Show>
                            </div>
                        </div>

                        <Show when={teamGroups().length > 0}>
                            <div class="ba-grid ba-grid--cols-1 ba-grid--sm-2 ba-grid--lg-3 ba-gap-3">
                                <For each={teamGroups()}>
                                    {(team) => (
                                        <div
                                            class="ba-card ba-stack-2"
                                            style={{ padding: "0.85rem" }}
                                        >
                                            <h3 class="ba-title-sm">
                                                {team.name}（{team.members.length}名）
                                            </h3>
                                            <div class="ba-flex ba-flex-wrap ba-gap-1">
                                                <For each={team.members}>
                                                    {(m) => (
                                                        <span class="ba-badge ba-badge--neutral">
                                                            {m}
                                                        </span>
                                                    )}
                                                </For>
                                            </div>
                                        </div>
                                    )}
                                </For>
                            </div>
                        </Show>
                    </section>
                </Show>
                    </div>
                </div>
            </div>

            {/* 技術仕様 ＆ 学術的なQ&Aセクション */}
            <div class="ba-grid-2">
                {/* アルゴリズム仕様 */}
                <div class="ba-card ba-flex-col ba-justify-between ba-gap-6">
                    <div class="ba-stack-4">
                        <h2
                            class="ba-section-title ba-text-base"
                            style={{ "padding-bottom": "0.75rem", "border-bottom": "1px solid var(--ba-border)" }}
                        >
                            抽選アルゴリズムおよび実行スペック
                        </h2>
                        <div class="ba-stack-3 ba-text-xs ba-text-muted" style={{ "line-height": 1.65 }}>
                            <p style={{ margin: 0 }}>
                                本システムは、JavaScriptの一般的な <code>Math.random()</code> ではなく、Web Cryptography API に準拠した{" "}
                                <strong><code>window.crypto.getRandomValues</code></strong>{" "}
                                から高精度なシードを生成してランダム抽選を行っています。
                            </p>
                            <p style={{ margin: 0 }}>
                                これにより、入力された要素数（インデックス番号）に対して数学的に偏りのない確率空間から選定結果を出力します。
                            </p>
                            <p style={{ margin: 0 }}>
                                処理はすべてローカル環境（クライアントサイド）のメモリ上で行われ、入力されたデータ自体がブラウザの外へ漏出または送信されることは構造上ありません。
                            </p>
                        </div>
                    </div>
                    <div class="ba-text-xs ba-text-muted" style={{ "padding-top": "1rem", "border-top": "1px solid var(--ba-border)" }}>
                        ※データ保護方針等の規定については、当サイトの
                        <a href="/privacy" class="ba-text-primary ba-font-bold ba-underline" style={{ "margin-left": "0.25rem" }}>
                            プライバシーポリシー
                        </a>
                        に準拠しています。
                    </div>
                </div>

                {/* 抽選技術の解説（FAQ） */}
                <div class="ba-card ba-stack-4">
                    <h2
                        class="ba-section-title ba-text-base"
                        style={{ "padding-bottom": "0.75rem", "border-bottom": "1px solid var(--ba-border)" }}
                    >
                        ランダム選定に関する基本要件（FAQ）
                    </h2>

                    <div class="ba-stack-2">
                        <details class="ba-accordion">
                            <summary>Q. Math.randomとCrypto APIの乱数はどう違いますか？</summary>
                            <div class="ba-accordion-body">
                                標準の <code>Math.random()</code> はブラウザエンジンごとの実装（V8の場合はxorshift128+等）に依存し、暗号的に安全ではない擬似乱数を生成するため、一部のゲーム等で偏りが生じる懸念があります。<code>window.crypto.getRandomValues</code> は OS レベルの環境ノイズをソースにした暗号学的疑似乱数生成器（CSPRNG）であり、偏りやパターンの偏向が極限まで抑えられています。
                            </div>
                        </details>

                        <details class="ba-accordion">
                            <summary>Q. 大量データの抽選時のパフォーマンスや上限は？</summary>
                            <div class="ba-accordion-body">
                                本システムはクライアントのブラウザのCPUおよびメモリ上で直接動作します。数千件規模のリスト入力であっても、サーバーAPI通信のボトルネックが発生しないため、ミリ秒単位での結果出力が可能です。
                            </div>
                        </details>

                        <details class="ba-accordion">
                            <summary>Q. 当選済みデータの除外アルゴリズムについて</summary>
                            <div class="ba-accordion-body">
                                「一度引いたものは消す」を有効にすると、抽出処理の終了後、入力した元の配列データから該当するインデックスを自動で <code>splice</code> して削除し、テキストエリアの値を書き換える同期処理を行います。
                            </div>
                        </details>
                    </div>
                </div>
            </div>

            <AdSense />
            <AdSense />
        </div>
    );
 }
