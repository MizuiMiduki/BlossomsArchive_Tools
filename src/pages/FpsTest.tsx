import { For, createMemo, createSignal, onSettled } from "solid-js";
import { SimpleToolLayout } from "../components/SimpleToolLayout";
import { usePageI18n } from "../i18n/index";
import { playPageEntrance } from "../utils/animations";
import {
    FPS_SPEED_PRESETS,
    clampSpeedPxPerSec,
    computeFpsStats,
    computeLanePositionPx,
    type FpsSampleStats,
} from "../utils/fpsTest";

type CompareMode = "ratio" | "fixed";
type BgTheme = "dark" | "light" | "grid";

export default function FpsTest() {
    const { title, description } = usePageI18n("/fps-test", {
        defaultTitle: "フレームレート・Hz確認テスト",
        defaultDescription:
            "モニターのリフレッシュレート（60Hz / 120Hz / 144Hz / 240Hz等）を自動計測し、移動オブジェクトでフルレート・1/2・1/4の滑らかさやフレームドロップをリアルタイム比較できる無料ツールです。",
    });

    let containerRef: HTMLDivElement | undefined;
    let stageRef: HTMLDivElement | undefined;
    let graphCanvasRef: HTMLCanvasElement | undefined;
    let rafId = 0;
    let lastTs = 0;
    let startTs = 0;
    let deltas: number[] = [];
    let droppedAcc = 0;
    let frameCounter = 0;

    const [isPaused, setIsPaused] = createSignal(false);
    const [speedPxPerSec, setSpeedPxPerSec] = createSignal(480);
    const [compareMode, setCompareMode] = createSignal<CompareMode>("ratio");
    const [bgTheme, setBgTheme] = createSignal<BgTheme>("dark");
    const [elapsedSec, setElapsedSec] = createSignal(0);
    const [trackWidth, setTrackWidth] = createSignal(640);
    const [stats, setStats] = createSignal<FpsSampleStats>({
        currentFps: 0,
        avgFrameMs: 0,
        minFrameMs: 0,
        maxFrameMs: 0,
        detectedHz: 60,
        droppedFrames: 0,
    });

    const lanes = createMemo(() => {
        const hz = stats().detectedHz || 60;
        if (compareMode() === "fixed") {
            return [
                { id: "fixed-60", label: "60 fps", fps: 60 },
                { id: "fixed-30", label: "30 fps", fps: 30 },
                { id: "fixed-15", label: "15 fps", fps: 15 },
            ];
        }
        return [
            { id: "full", label: `${hz} fps (フル)`, fps: hz },
            { id: "half", label: `${Math.max(1, Math.round(hz / 2))} fps (1/2)`, fps: Math.max(1, hz / 2) },
            { id: "quarter", label: `${Math.max(1, Math.round(hz / 4))} fps (1/4)`, fps: Math.max(1, hz / 4) },
        ];
    });

    const drawGraph = () => {
        const canvas = graphCanvasRef;
        if (!canvas) return;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;

        const w = canvas.width;
        const h = canvas.height;
        ctx.clearRect(0, 0, w, h);

        // Background
        ctx.fillStyle = bgTheme() === "light" ? "#f8fafc" : "#0f172a";
        ctx.fillRect(0, 0, w, h);

        // Reference lines (16.67ms = 60Hz, 8.33ms = 120Hz)
        const maxMs = 40;
        ctx.strokeStyle = bgTheme() === "light" ? "rgba(15,23,42,0.18)" : "rgba(255,255,255,0.16)";
        ctx.lineWidth = 1;
        for (const refMs of [8.33, 16.67, 33.33]) {
            const y = h - (refMs / maxMs) * h;
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.lineTo(w, y);
            ctx.stroke();
        }

        if (deltas.length < 2) return;
        ctx.strokeStyle = bgTheme() === "light" ? "#4338ca" : "#818cf8";
        ctx.lineWidth = 2;
        ctx.beginPath();
        const stepX = w / Math.max(1, 89);
        const startIdx = Math.max(0, deltas.length - 90);
        for (let i = startIdx; i < deltas.length; i++) {
            const x = (i - startIdx) * stepX;
            const val = Math.min(maxMs, Math.max(0, deltas[i]));
            const y = h - (val / maxMs) * h;
            if (i === startIdx) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
        }
        ctx.stroke();
    };

    const resetStats = () => {
        deltas = [];
        droppedAcc = 0;
        frameCounter = 0;
        setStats({
            currentFps: 0,
            avgFrameMs: 0,
            minFrameMs: 0,
            maxFrameMs: 0,
            detectedHz: 60,
            droppedFrames: 0,
        });
        drawGraph();
    };

    const toggleFullscreen = () => {
        const el = stageRef;
        if (!el) return;
        if (document.fullscreenElement) {
            void document.exitFullscreen?.().catch(() => {});
        } else if (typeof el.requestFullscreen === "function") {
            void el.requestFullscreen().catch(() => {});
        }
    };

    onSettled(() => {
        if (containerRef) playPageEntrance(containerRef, ".ba-card");

        const updateWidth = () => {
            if (stageRef) {
                const measured = stageRef.clientWidth;
                if (Number.isFinite(measured) && measured > 120) {
                    setTrackWidth(measured);
                }
            }
        };
        updateWidth();
        window.addEventListener("resize", updateWidth);

        const tick = (now: number) => {
            if (!startTs) startTs = now;
            if (!isPaused()) {
                if (lastTs > 0) {
                    const dt = now - lastTs;
                    if (Number.isFinite(dt) && dt > 0 && dt < 2000) {
                        deltas.push(dt);
                        if (deltas.length > 90) deltas.shift();
                        const next = computeFpsStats(deltas, droppedAcc);
                        droppedAcc = next.droppedFrames;
                        frameCounter++;
                        // UI更新を6フレームごとに間引き、計測そのものへの負荷を最小化
                        if (frameCounter % 6 === 0) {
                            setStats(next);
                            drawGraph();
                        }
                    }
                }
                setElapsedSec((now - startTs) / 1000);
            }
            lastTs = now;
            rafId = window.requestAnimationFrame(tick);
        };

        rafId = window.requestAnimationFrame(tick);

        return () => {
            window.removeEventListener("resize", updateWidth);
            if (rafId) window.cancelAnimationFrame(rafId);
        };
    });

    const stageBgStyle = createMemo(() => {
        const t = bgTheme();
        if (t === "light") {
            return {
                "background-color": "#f1f5f9",
                color: "#0f172a",
                "border-color": "var(--ba-border-strong)",
            };
        }
        if (t === "grid") {
            return {
                "background-color": "#0f172a",
                "background-image":
                    "linear-gradient(to right, rgba(255,255,255,0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.08) 1px, transparent 1px)",
                "background-size": "32px 32px",
                color: "#f8fafc",
                "border-color": "#334155",
            };
        }
        return {
            "background-color": "#0b1120",
            color: "#f8fafc",
            "border-color": "#334155",
        };
    });

    return (
        <SimpleToolLayout
            mobileOrder="preview-first"
            containerRef={(el) => {
                containerRef = el;
            }}
            title={title()}
            description={description()}
            toolPath="/fps-test"
            nextActions={[
                { label: "画面ドット抜け・焼き付き確認", href: "/screen-test/" },
                { label: "キーボード・マウス故障チェッカー", href: "/keyboard-mouse-test/" },
            ]}
            preview={
                <section class="ba-card" aria-label="フレームレート比較ステージ">
                    <div class="ba-card-body ba-stack-4">
                        {/* 主要メトリクス */}
                        <div style={{ display: "grid", "grid-template-columns": "repeat(3, minmax(0, 1fr))", gap: "0.5rem" }}>
                            <div class="ba-panel ba-text-center" style={{ padding: "0.65rem" }}>
                                <div class="ba-text-xs ba-text-muted">実測 FPS</div>
                                <div class="ba-mono ba-font-black ba-text-lg" style={{ color: "var(--ba-primary)" }}>
                                    {stats().currentFps > 0 ? stats().currentFps.toFixed(1) : "--"}
                                </div>
                            </div>
                            <div class="ba-panel ba-text-center" style={{ padding: "0.65rem" }}>
                                <div class="ba-text-xs ba-text-muted">推定 Hz</div>
                                <div class="ba-mono ba-font-black ba-text-lg">
                                    {stats().currentFps > 0 ? `${stats().detectedHz} Hz` : "--"}
                                </div>
                            </div>
                            <div class="ba-panel ba-text-center" style={{ padding: "0.65rem" }}>
                                <div class="ba-text-xs ba-text-muted">ドロップ</div>
                                <div
                                    class="ba-mono ba-font-black ba-text-lg"
                                    style={{
                                        color: stats().droppedFrames > 0 ? "var(--ba-danger)" : "inherit",
                                    }}
                                >
                                    {stats().droppedFrames}
                                </div>
                            </div>
                        </div>

                        {/* 移動比較レーン */}
                        <div
                            ref={stageRef}
                            style={{
                                ...stageBgStyle(),
                                border: `1px solid ${stageBgStyle()["border-color"]}`,
                                "border-radius": "var(--ba-radius)",
                                overflow: "hidden",
                                display: "flex",
                                "flex-direction": "column",
                            }}
                        >
                            <For each={lanes()}>
                                {(lane, idx) => {
                                    const xPx = () =>
                                        computeLanePositionPx(
                                            elapsedSec(),
                                            speedPxPerSec(),
                                            lane.fps,
                                            Math.max(120, trackWidth()),
                                        );
                                    const gliderColor = () =>
                                        idx() === 0
                                            ? "#38bdf8"
                                            : idx() === 1
                                              ? "#fbbf24"
                                              : "#f87171";
                                    return (
                                        <div
                                            style={{
                                                position: "relative",
                                                height: "76px",
                                                "border-bottom":
                                                    idx() < lanes().length - 1
                                                        ? "1px solid rgba(148,163,184,0.28)"
                                                        : "none",
                                                overflow: "hidden",
                                                display: "flex",
                                                "align-items": "center",
                                            }}
                                        >
                                            <span
                                                class="ba-mono ba-text-xs ba-font-bold"
                                                style={{
                                                    position: "absolute",
                                                    top: "6px",
                                                    left: "10px",
                                                    opacity: 0.9,
                                                    "z-index": 2,
                                                }}
                                            >
                                                {lane.label}
                                            </span>
                                            <div
                                                aria-hidden="true"
                                                style={{
                                                    position: "absolute",
                                                    left: 0,
                                                    top: "50%",
                                                    transform: `translate3d(${xPx()}px, -40%, 0)`,
                                                    "will-change": "transform",
                                                }}
                                            >
                                                <svg width="56" height="32" viewBox="0 0 56 32" fill="none">
                                                    <ellipse cx="28" cy="21" rx="22" ry="7" fill={gliderColor()} />
                                                    <path d="M16 19 C16 8, 40 8, 40 19 Z" fill="#e0f2fe" fill-opacity="0.9" />
                                                    <circle cx="15" cy="21" r="2.2" fill="#0f172a" />
                                                    <circle cx="28" cy="22" r="2.2" fill="#0f172a" />
                                                    <circle cx="41" cy="21" r="2.2" fill="#0f172a" />
                                                </svg>
                                            </div>
                                        </div>
                                    );
                                }}
                            </For>
                        </div>

                        {/* フレームタイム波形グラフ */}
                        <div class="ba-stack-1">
                            <div class="ba-flex ba-items-center ba-justify-between ba-text-xs ba-text-muted ba-mono">
                                <span>フレーム時間波形 (0–40ms)</span>
                                <span>
                                    平均 {stats().avgFrameMs.toFixed(2)}ms (最小 {stats().minFrameMs.toFixed(1)} / 最大 {stats().maxFrameMs.toFixed(1)})
                                </span>
                            </div>
                            <canvas
                                ref={graphCanvasRef}
                                width={640}
                                height={80}
                                style={{
                                    width: "100%",
                                    height: "80px",
                                    "border-radius": "var(--ba-radius-sm)",
                                    border: "1px solid var(--ba-border)",
                                }}
                                aria-label="フレーム時間の推移グラフ"
                            />
                        </div>
                    </div>
                </section>
            }
            controls={
                <section class="ba-card" aria-label="計測設定">
                    <div class="ba-card-body ba-stack-4">
                        <div class="ba-stack-2">
                            <h2 class="ba-text-sm ba-font-semibold" style={{ margin: 0 }}>
                                移動速度
                            </h2>
                            <div style={{ display: "grid", "grid-template-columns": "repeat(2, minmax(0, 1fr))", gap: "0.4rem" }}>
                                <For each={FPS_SPEED_PRESETS}>
                                    {(preset) => (
                                        <button
                                            type="button"
                                            class={`ba-btn ba-btn--sm ${speedPxPerSec() === preset.pxPerSec ? "ba-btn--primary" : "ba-btn--outline"}`}
                                            onClick={() => setSpeedPxPerSec(preset.pxPerSec)}
                                        >
                                            {preset.label}
                                        </button>
                                    )}
                                </For>
                            </div>
                        </div>

                        <div class="ba-stack-2">
                            <span class="ba-text-xs ba-font-bold ba-text-muted">比較レーン</span>
                            <div style={{ display: "grid", "grid-template-columns": "repeat(2, minmax(0, 1fr))", gap: "0.4rem" }}>
                                <button
                                    type="button"
                                    class={`ba-btn ba-btn--sm ${compareMode() === "ratio" ? "ba-btn--primary" : "ba-btn--outline"}`}
                                    onClick={() => setCompareMode("ratio")}
                                >
                                    比率 (1/2・1/4)
                                </button>
                                <button
                                    type="button"
                                    class={`ba-btn ba-btn--sm ${compareMode() === "fixed" ? "ba-btn--primary" : "ba-btn--outline"}`}
                                    onClick={() => setCompareMode("fixed")}
                                >
                                    固定 (60/30/15)
                                </button>
                            </div>
                        </div>

                        <div class="ba-stack-2">
                            <span class="ba-text-xs ba-font-bold ba-text-muted">背景テーマ</span>
                            <div style={{ display: "grid", "grid-template-columns": "repeat(3, minmax(0, 1fr))", gap: "0.4rem" }}>
                                <button
                                    type="button"
                                    class={`ba-btn ba-btn--xs ${bgTheme() === "dark" ? "ba-btn--primary" : "ba-btn--outline"}`}
                                    onClick={() => setBgTheme("dark")}
                                >
                                    ダーク
                                </button>
                                <button
                                    type="button"
                                    class={`ba-btn ba-btn--xs ${bgTheme() === "grid" ? "ba-btn--primary" : "ba-btn--outline"}`}
                                    onClick={() => setBgTheme("grid")}
                                >
                                    グリッド
                                </button>
                                <button
                                    type="button"
                                    class={`ba-btn ba-btn--xs ${bgTheme() === "light" ? "ba-btn--primary" : "ba-btn--outline"}`}
                                    onClick={() => setBgTheme("light")}
                                >
                                    ライト
                                </button>
                            </div>
                        </div>

                        <details class="ba-details">
                            <summary class="ba-text-xs ba-font-bold">詳細設定（カスタム速度）</summary>
                            <div class="ba-stack-2" style={{ "margin-top": "0.6rem" }}>
                                <label for="fps-speed-range" class="ba-text-xs ba-text-muted">
                                    速度: <strong class="ba-mono">{speedPxPerSec()} px/s</strong>
                                </label>
                                <input
                                    id="fps-speed-range"
                                    type="range"
                                    min={60}
                                    max={2400}
                                    step={60}
                                    value={speedPxPerSec()}
                                    onInput={(e) => {
                                        const v = Number(e.currentTarget.value);
                                        if (Number.isFinite(v)) {
                                            setSpeedPxPerSec(clampSpeedPxPerSec(v));
                                        }
                                    }}
                                />
                            </div>
                        </details>

                        <div style={{ display: "flex", "flex-direction": "column", gap: "0.5rem" }}>
                            <button
                                type="button"
                                class="ba-btn ba-btn--primary ba-w-full"
                                onClick={() => setIsPaused((p) => !p)}
                            >
                                {isPaused() ? "計測を再開" : "一時停止"}
                            </button>
                            <div style={{ display: "grid", "grid-template-columns": "repeat(2, minmax(0, 1fr))", gap: "0.4rem" }}>
                                <button
                                    type="button"
                                    class="ba-btn ba-btn--outline ba-btn--sm"
                                    onClick={toggleFullscreen}
                                >
                                    全画面表示
                                </button>
                                <button
                                    type="button"
                                    class="ba-btn ba-btn--outline ba-btn--sm"
                                    onClick={resetStats}
                                >
                                    計測リセット
                                </button>
                            </div>
                        </div>
                    </div>
                </section>
            }
        />
    );
}
