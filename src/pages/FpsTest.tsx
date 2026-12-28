import { For, createEffect, createMemo, createSignal, onSettled } from "solid-js";
import { SimpleToolLayout, SnsShareIconBar } from "../components/SimpleToolLayout";
import { usePageI18n } from "../i18n/index";
import { playPageEntrance } from "../utils/animations";
import { buildSnsShareLinks } from "../utils/snsShare";
import { loadToolPref, saveToolPref } from "../utils/toolPrefs";
import {
    FPS_SPEED_PRESETS,
    clampLaneFps,
    clampSpeedPxPerSec,
    computeFpsStats,
    computeLanePositionPx,
    type FpsSampleStats,
} from "../utils/fpsTest";

type CompareMode = "ratio" | "fixed";
type BgTheme = "dark" | "light" | "grid";
type TargetShape = "sakura" | "bar" | "plane";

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

    const savedPref = loadToolPref("fps_test", {
        speedPxPerSec: 480,
        compareMode: "ratio" as CompareMode,
        bgTheme: "dark" as BgTheme,
        targetShape: "sakura" as TargetShape,
        customFpsList: [] as number[],
    });
    const initialCustomFps = Array.isArray(savedPref.customFpsList)
        ? Array.from(
              new Set(
                  savedPref.customFpsList
                      .map((n) => clampLaneFps(Number(n)))
                      .filter((n): n is number => n !== null),
              ),
          ).slice(0, 6)
        : [];

    const [isPaused, setIsPaused] = createSignal(false);
    const [speedPxPerSec, setSpeedPxPerSec] = createSignal(clampSpeedPxPerSec(savedPref.speedPxPerSec));
    const [compareMode, setCompareMode] = createSignal<CompareMode>(
        savedPref.compareMode === "fixed" ? "fixed" : "ratio",
    );
    const [bgTheme, setBgTheme] = createSignal<BgTheme>(
        savedPref.bgTheme === "light" || savedPref.bgTheme === "grid" ? savedPref.bgTheme : "dark",
    );
    const [targetShape, setTargetShape] = createSignal<TargetShape>(
        savedPref.targetShape === "bar" || savedPref.targetShape === "plane"
            ? savedPref.targetShape
            : "sakura",
    );
    const [customFpsList, setCustomFpsList] = createSignal<number[]>(initialCustomFps);
    const [customFpsInput, setCustomFpsInput] = createSignal("90");
    const [customFpsError, setCustomFpsError] = createSignal("");

    createEffect(
        () => ({
            speedPxPerSec: speedPxPerSec(),
            compareMode: compareMode(),
            bgTheme: bgTheme(),
            targetShape: targetShape(),
            customFpsList: customFpsList(),
        }),
        (prefs) => {
            saveToolPref("fps_test", prefs);
        },
    );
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

    const shareLinks = createMemo(() => {
        const currentStats = stats();
        const text =
            currentStats.currentFps > 0
                ? `モニターのリフレッシュレート計測結果：${currentStats.detectedHz}Hz（平均 ${currentStats.currentFps.toFixed(1)}fps）！ #BlossomsArchiveTools`
                : `${title()} | BlossomsArchive Tools`;
        return buildSnsShareLinks(text, "/fps-test/");
    });

    const addCustomFps = () => {
        const parsed = clampLaneFps(Number(customFpsInput()));
        if (parsed === null) {
            setCustomFpsError("1〜360 の整数を入力してください。");
            return;
        }
        const current = customFpsList();
        if (current.includes(parsed)) {
            setCustomFpsError(`${parsed} fps はすでに追加されています。`);
            return;
        }
        if (current.length >= 6) {
            setCustomFpsError("カスタムレーンは最大6件まで追加できます。");
            return;
        }
        setCustomFpsError("");
        setCustomFpsList([...current, parsed]);
    };

    const removeCustomFps = (fps: number) => {
        setCustomFpsList((prev) => prev.filter((item) => item !== fps));
        setCustomFpsError("");
    };

    const lanes = createMemo(() => {
        const hz = stats().detectedHz || 60;
        const base =
            compareMode() === "fixed"
                ? [
                      { id: "fixed-60", label: "60 fps", fps: 60 },
                      { id: "fixed-30", label: "30 fps", fps: 30 },
                      { id: "fixed-15", label: "15 fps", fps: 15 },
                  ]
                : [
                      { id: "full", label: `${hz} fps (フル)`, fps: hz },
                      { id: "half", label: `${Math.max(1, Math.round(hz / 2))} fps (1/2)`, fps: Math.max(1, hz / 2) },
                      { id: "quarter", label: `${Math.max(1, Math.round(hz / 4))} fps (1/4)`, fps: Math.max(1, hz / 4) },
                  ];
        const extras = customFpsList().map((fps) => ({
            id: `custom-${fps}`,
            label: `${fps} fps (カスタム)`,
            fps,
        }));
        return [...base, ...extras];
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
            widePreview
            nextActionsLabel="関連診断ツール:"
            nextActions={[
                { label: "画面ドット抜け・焼き付き確認", href: "/screen-test/" },
                { label: "キーボード・マウス故障チェッカー", href: "/keyboard-mouse-test/" },
                { label: "マイク・スピーカー音質テスト", href: "/audio-device-test/" },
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
                                    const paletteDark = ["#f472b6", "#60a5fa", "#fbbf24", "#34d399", "#c084fc", "#fb923c"];
                                    const paletteLight = ["#db2777", "#2563eb", "#d97706", "#059669", "#7c3aed", "#ea580c"];
                                    const accentColor = () => {
                                        const pal = bgTheme() === "light" ? paletteLight : paletteDark;
                                        return pal[idx() % pal.length];
                                    };
                                    const rulerColor = () =>
                                        bgTheme() === "light"
                                            ? "rgba(15,23,42,0.14)"
                                            : "rgba(248,250,252,0.14)";
                                    return (
                                        <div
                                            style={{
                                                position: "relative",
                                                height: "78px",
                                                "border-bottom":
                                                    idx() < lanes().length - 1
                                                        ? "1px solid rgba(148,163,184,0.28)"
                                                        : "none",
                                                "background-image": `repeating-linear-gradient(to right, ${rulerColor()} 0, ${rulerColor()} 1px, transparent 1px, transparent 48px)`,
                                                "background-size": "48px 10px",
                                                "background-position": "bottom left",
                                                "background-repeat": "repeat-x",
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
                                                    transform: `translate3d(${xPx()}px, -42%, 0)`,
                                                    "will-change": "transform",
                                                }}
                                            >
                                                {targetShape() === "sakura" ? (
                                                    <svg width="42" height="42" viewBox="0 0 42 42" fill="none">
                                                        <g transform="translate(21 21)">
                                                            <path d="M0 -4 C-6 -12, -5 -18, 0 -16 C5 -18, 6 -12, 0 -4 Z" fill={accentColor()} />
                                                            <path d="M0 -4 C-6 -12, -5 -18, 0 -16 C5 -18, 6 -12, 0 -4 Z" fill={accentColor()} transform="rotate(72)" />
                                                            <path d="M0 -4 C-6 -12, -5 -18, 0 -16 C5 -18, 6 -12, 0 -4 Z" fill={accentColor()} transform="rotate(144)" />
                                                            <path d="M0 -4 C-6 -12, -5 -18, 0 -16 C5 -18, 6 -12, 0 -4 Z" fill={accentColor()} transform="rotate(216)" />
                                                            <path d="M0 -4 C-6 -12, -5 -18, 0 -16 C5 -18, 6 -12, 0 -4 Z" fill={accentColor()} transform="rotate(288)" />
                                                            <circle cx="0" cy="0" r="3.6" fill={bgTheme() === "light" ? "#ffffff" : "#0f172a"} />
                                                        </g>
                                                    </svg>
                                                ) : targetShape() === "bar" ? (
                                                    <svg width="46" height="40" viewBox="0 0 46 40" fill="none">
                                                        <rect x="2" y="4" width="6" height="32" rx="1.5" fill={accentColor()} />
                                                        <rect x="13" y="4" width="3" height="32" rx="1" fill={accentColor()} fill-opacity="0.8" />
                                                        <rect x="21" y="4" width="12" height="32" rx="2" fill={bgTheme() === "light" ? "#0f172a" : "#f8fafc"} />
                                                        <line x1="27" y1="4" x2="27" y2="36" stroke={accentColor()} stroke-width="2" />
                                                        <rect x="38" y="4" width="6" height="32" rx="1.5" fill={accentColor()} />
                                                    </svg>
                                                ) : (
                                                    <svg width="48" height="34" viewBox="0 0 48 34" fill="none">
                                                        <path d="M4 17 L44 5 L28 29 L21 19 L4 17 Z" fill={accentColor()} />
                                                        <path d="M21 19 L44 5 L25 22 L21 19 Z" fill={bgTheme() === "light" ? "#ffffff" : "#0f172a"} fill-opacity="0.45" />
                                                        <path d="M21 19 L28 29 L25 22 Z" fill={bgTheme() === "light" ? "#0f172a" : "#f8fafc"} fill-opacity="0.35" />
                                                    </svg>
                                                )}
                                            </div>
                                        </div>
                                    );
                                }}
                            </For>
                        </div>

                        {/* フレームタイム波形グラフ */}
                        <div class="ba-stack-1">
                            <div class="ba-flex ba-flex-wrap ba-items-center ba-justify-between ba-text-xs ba-text-muted ba-mono" style={{ gap: "0.2rem 0.75rem" }}>
                                <span style={{ "white-space": "nowrap" }}>フレーム時間波形 (0–40ms)</span>
                                <span style={{ "white-space": "nowrap" }}>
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

                        <SnsShareIconBar links={shareLinks()} />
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
                            <label for="custom-fps-input" class="ba-text-xs ba-font-bold ba-text-muted">
                                カスタムFPSを追加 (1〜360)
                            </label>
                            <div style={{ display: "flex", gap: "0.4rem" }}>
                                <input
                                    id="custom-fps-input"
                                    type="number"
                                    min={1}
                                    max={360}
                                    value={customFpsInput()}
                                    onInput={(e) => {
                                        setCustomFpsInput(e.currentTarget.value);
                                        if (customFpsError()) setCustomFpsError("");
                                    }}
                                    onKeyDown={(e) => {
                                        if (e.key === "Enter") {
                                            e.preventDefault();
                                            addCustomFps();
                                        }
                                    }}
                                    class="ba-input ba-mono"
                                    style={{ flex: "1 1 0%", "min-width": "0" }}
                                    placeholder="例: 90"
                                />
                                <button
                                    type="button"
                                    class="ba-btn ba-btn--primary ba-btn--sm"
                                    onClick={addCustomFps}
                                >
                                    追加
                                </button>
                            </div>
                            {customFpsError() && (
                                <div role="alert" class="ba-text-xs" style={{ color: "var(--ba-danger)" }}>
                                    {customFpsError()}
                                </div>
                            )}
                            {customFpsList().length > 0 && (
                                <div style={{ display: "flex", "flex-wrap": "wrap", gap: "0.35rem" }}>
                                    <For each={customFpsList()}>
                                        {(fps) => (
                                            <button
                                                type="button"
                                                class="ba-btn ba-btn--xs ba-btn--outline ba-mono"
                                                aria-label={`${fps} fps を削除`}
                                                onClick={() => removeCustomFps(fps)}
                                            >
                                                {fps} fps ×
                                            </button>
                                        )}
                                    </For>
                                </div>
                            )}
                        </div>

                        <div class="ba-stack-2">
                            <span class="ba-text-xs ba-font-bold ba-text-muted">移動マーカー</span>
                            <div style={{ display: "grid", "grid-template-columns": "repeat(3, minmax(0, 1fr))", gap: "0.4rem" }}>
                                <button
                                    type="button"
                                    class={`ba-btn ba-btn--xs ${targetShape() === "sakura" ? "ba-btn--primary" : "ba-btn--outline"}`}
                                    onClick={() => setTargetShape("sakura")}
                                >
                                    桜
                                </button>
                                <button
                                    type="button"
                                    class={`ba-btn ba-btn--xs ${targetShape() === "bar" ? "ba-btn--primary" : "ba-btn--outline"}`}
                                    onClick={() => setTargetShape("bar")}
                                >
                                    バー
                                </button>
                                <button
                                    type="button"
                                    class={`ba-btn ba-btn--xs ${targetShape() === "plane" ? "ba-btn--primary" : "ba-btn--outline"}`}
                                    onClick={() => setTargetShape("plane")}
                                >
                                    紙飛行機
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
