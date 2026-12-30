// src/pages/Clock.tsx
import { createSignal, onSettled, Switch, Match, For, createEffect, Show } from "solid-js";
import AdSense from "../components/AdSense";
import { playPageEntrance } from "../utils/animations";
import ToolIcon from "../components/ToolIcon";
import { initAudio, playClockTickSound } from "../utils/sound";
import { usePageI18n } from "../i18n/index";

// 文字盤の1〜12時の数字位置（半径35.5）
const CLOCK_HOURS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((h) => {
    const rad = (h * 30 * Math.PI) / 180;
    const r = 35.5;
    return {
        hour: h,
        x: Number((50 + r * Math.sin(rad)).toFixed(2)),
        y: Number((50 - r * Math.cos(rad)).toFixed(2)),
    };
});

// 文字盤の60分割目盛り（5分ごとの時目盛り＋1分ごとの分のコマ）
const CLOCK_TICKS = Array.from({ length: 60 }, (_, i) => ({
    i,
    isHour: i % 5 === 0,
    angle: i * 6,
}));

const WORLD_CITIES = [
    { label: "東京 (JST)", timeZone: "Asia/Tokyo" },
    { label: "ソウル (KST)", timeZone: "Asia/Seoul" },
    { label: "ロンドン (GMT/BST)", timeZone: "Europe/London" },
    { label: "ニューヨーク (EST/EDT)", timeZone: "America/New_York" },
] as const;

function formatCityTime(date: Date, timeZone: string): string {
    try {
        return new Intl.DateTimeFormat("ja-JP", {
            timeZone,
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
            hour12: false,
        }).format(date);
    } catch {
        return "--:--:--";
    }
}

export default function Clock(props: { embedded?: boolean } = {}) {
    const { title, description } = usePageI18n("/clock", {
        defaultTitle: "リアルタイム時計",
        defaultDescription: "高精度なデジタル表示と滑らかなアナログ時計でリアルタイムに時刻を確認できます。",
    });
    const getInitialMode = (): "digital" | "analog" => {
        if (typeof window === "undefined") return "digital";
        try {
            const saved = localStorage.getItem("ba_clock_mode");
            if (saved === "analog" || saved === "digital") return saved;
        } catch {}
        return "digital";
    };

    const [time, setTime] = createSignal(new Date());
    const [mode, setMode] = createSignal<"digital" | "analog">(getInitialMode());
    const [soundEnabled, setSoundEnabled] = createSignal(false);
    const [soundVolume, setSoundVolume] = createSignal(100);
    const [isFullscreen, setIsFullscreen] = createSignal(false);
    let containerRef: HTMLDivElement | undefined;
    let stageRef: HTMLDivElement | undefined;

    // 初期角度の計算
    const initialDate = new Date();
    const initialSec = initialDate.getSeconds() * 6;
    const initialMin = initialDate.getMinutes() * 6 + initialDate.getSeconds() * 0.1;
    const initialHour = (initialDate.getHours() % 12) * 30 + initialDate.getMinutes() * 0.5;

    const [secAngle, setSecAngle] = createSignal(initialSec);
    const [minAngle, setMinAngle] = createSignal(initialMin);
    const [hourAngle, setHourAngle] = createSignal(initialHour);

    let continuousSecAngle = initialSec;
    let isFirstTick = true;

    const updateAnalogHands = (now: Date) => {
        setSecAngle(continuousSecAngle);
        setMinAngle(now.getMinutes() * 6 + now.getSeconds() * 0.1);
        setHourAngle((now.getHours() % 12) * 30 + now.getMinutes() * 0.5);
    };

    onSettled(() => {
        // localStorage からモード・秒針音の設定を復元
        try {
            const savedMode = localStorage.getItem("ba_clock_mode");
            if (savedMode === "analog" || savedMode === "digital") {
                setMode(savedMode);
            }
            const savedEnabled = localStorage.getItem("ba_clock_sound_enabled");
            if (savedEnabled === "true") {
                setSoundEnabled(true);
            }
            const savedVol = Number(localStorage.getItem("ba_clock_sound_volume"));
            if (Number.isFinite(savedVol) && savedVol >= 0 && savedVol <= 100) {
                setSoundVolume(savedVol);
            }
        } catch {}

        // 時計のタイマー処理 (1秒ごとに更新しメインスレッド負荷を最小化)
        let lastSec = -1;
        const tick = () => {
            const current = new Date();
            const currentSec = current.getSeconds();
            if (currentSec !== lastSec) {
                lastSec = currentSec;
                setTime(current);

                // アナログ時計の秒針用連続角度（0秒通過時の逆回転防止）
                if (!isFirstTick && currentSec === 0) {
                    continuousSecAngle += 6;
                } else {
                    const baseRounds = Math.floor(continuousSecAngle / 360) * 360;
                    continuousSecAngle = baseRounds + currentSec * 6;
                }
                isFirstTick = false;

                updateAnalogHands(current);

                // アナログ時計表示時かつ秒針音が有効な場合、重厚なTick-Tock（カチッカチッ）を鳴らす
                if (mode() === "analog" && soundEnabled() && soundVolume() > 0) {
                    playClockTickSound(currentSec % 2 === 0, soundVolume() / 100);
                }
            }
        };
        const intervalId = window.setInterval(tick, 1000);

        const handleFsChange = () => {
            setIsFullscreen(Boolean(document.fullscreenElement));
        };
        document.addEventListener("fullscreenchange", handleFsChange);

        // ページエントランスアニメーション
        if (containerRef) playPageEntrance(containerRef);

        return () => {
            window.clearInterval(intervalId);
            document.removeEventListener("fullscreenchange", handleFsChange);
        };
    });

    // モード切り替え時に最新の針の位置を即時反映
    createEffect(
        () => ({ m: mode(), now: time() }),
        ({ m, now }) => {
            if (m === "analog") {
                const currentSec = now.getSeconds();
                const baseRounds = Math.floor(continuousSecAngle / 360) * 360;
                continuousSecAngle = baseRounds + currentSec * 6;
                setSecAngle(continuousSecAngle);
                setMinAngle(now.getMinutes() * 6 + now.getSeconds() * 0.1);
                setHourAngle((now.getHours() % 12) * 30 + now.getMinutes() * 0.5);
            }
        }
    );

    const switchMode = (newMode: "digital" | "analog") => {
        if (mode() === newMode) return;
        setMode(newMode);
        try {
            localStorage.setItem("ba_clock_mode", newMode);
        } catch {}
    };

    const toggleSound = () => {
        const next = !soundEnabled();
        setSoundEnabled(next);
        if (next) {
            initAudio();
            const currentVol = soundVolume() > 0 ? soundVolume() : 100;
            if (soundVolume() <= 0) setSoundVolume(100);
            playClockTickSound(time().getSeconds() % 2 === 0, currentVol / 100);
        }
        try {
            localStorage.setItem("ba_clock_sound_enabled", String(next));
        } catch {}
    };

    const handleVolumeChange = (vol: number) => {
        const clamped = Math.max(0, Math.min(100, Math.floor(vol)));
        setSoundVolume(clamped);
        try {
            localStorage.setItem("ba_clock_sound_volume", String(clamped));
        } catch {}
    };

    const toggleFullscreen = async () => {
        if (!stageRef) return;
        try {
            if (document.fullscreenElement) {
                await document.exitFullscreen();
            } else if (typeof stageRef.requestFullscreen === "function") {
                await stageRef.requestFullscreen();
            } else {
                setIsFullscreen((v) => !v);
            }
        } catch {
            setIsFullscreen((v) => !v);
        }
    };

    return (
        <div
            ref={containerRef}
            class={props.embedded ? "ba-w-full ba-items-center ba-stack-4" : "ba-page ba-items-center"}
            style={{ "max-width": "34rem", "min-height": props.embedded ? undefined : "350px" }}
        >
            <Show when={!props.embedded}>
                <h1 class="ba-sr-only">{title()}</h1>
                <div class="ba-card ba-w-full ba-text-center ba-stack-2">
                    <h2 class="ba-section-title ba-text-xl ba-font-black">現在時刻</h2>
                    <p class="ba-text-sm ba-text-muted" style={{ margin: 0, "line-height": 1.6 }}>
                        {description()}
                    </p>
                </div>
            </Show>
            <div
                ref={stageRef}
                class="ba-w-full ba-flex-col ba-items-center ba-stack-4"
                style={
                    isFullscreen()
                        ? {
                              background: "var(--ba-bg)",
                              color: "var(--ba-text)",
                              padding: "2rem",
                              display: "flex",
                              "justify-content": "center",
                              "min-height": "100vh",
                          }
                        : undefined
                }
            >
            {/* 切り替えボタン */}
            <div class="ba-flex ba-flex-wrap ba-items-center ba-justify-center ba-gap-2">
                <div class="ba-tabs">
                    <button
                        type="button"
                        class={`ba-tab ${mode() === "digital" ? "is-active" : ""}`}
                        onClick={() => switchMode("digital")}
                    >
                        デジタル
                    </button>
                    <button
                        type="button"
                        class={`ba-tab ${mode() === "analog" ? "is-active" : ""}`}
                        onClick={() => switchMode("analog")}
                    >
                        アナログ
                    </button>
                </div>
                <Show when={!props.embedded}>
                    <button
                        type="button"
                        class="ba-btn ba-btn--outline ba-btn--sm"
                        aria-pressed={isFullscreen() ? "true" : "false"}
                        onClick={() => void toggleFullscreen()}
                    >
                        {isFullscreen() ? "全画面を終了" : "全画面表示"}
                    </button>
                </Show>
            </div>

            <Switch>
                <Match when={mode() === "digital"}>
                    <div
                        class="ba-mono ba-font-black ba-text-primary ba-text-center"
                        style={{
                            "font-size": "clamp(2.5rem, 8vw, 4.75rem)",
                            "letter-spacing": "-0.04em",
                            "user-select": "none",
                        }}
                    >
                        {time().toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                            second: "2-digit",
                        })}
                    </div>
                </Match>

                <Match when={mode() === "analog"}>
                    <div class="ba-flex-col ba-items-center ba-w-full ba-gap-6">
                        <div
                            style={{
                                position: "relative",
                                width: "min(80vw, 18rem)",
                                height: "min(80vw, 18rem)",
                            }}
                        >
                            <svg
                                viewBox="0 0 100 100"
                                style={{ width: "100%", height: "100%", stroke: "var(--ba-text)" }}
                            >
                                <circle
                                    cx="50"
                                    cy="50"
                                    r="48"
                                    fill="none"
                                    stroke-width="2"
                                />
                                {/* 目盛り（5分ごとの時目盛り＋1分ごとの分のコマ） */}
                                <For each={CLOCK_TICKS}>
                                    {(tick) => (
                                        <line
                                            x1="50"
                                            y1="4"
                                            x2="50"
                                            y2={tick.isHour ? "8.5" : "6.2"}
                                            transform={`rotate(${tick.angle} 50 50)`}
                                            stroke-width={tick.isHour ? "1.8" : "0.75"}
                                            opacity={tick.isHour ? "1" : "0.55"}
                                        />
                                    )}
                                </For>

                                {/* 時間の数字（1〜12） */}
                                <For each={CLOCK_HOURS}>
                                    {(item) => (
                                        <text
                                            x={item.x}
                                            y={item.y}
                                            text-anchor="middle"
                                            dominant-baseline="central"
                                            fill="currentColor"
                                            stroke="none"
                                            style={{
                                                fill: "var(--ba-text)",
                                                "font-weight": 700,
                                                "user-select": "none",
                                                "font-size": "6.5px",
                                            }}
                                        >
                                            {item.hour}
                                        </text>
                                    )}
                                </For>

                                {/* 針 (CSSトランジションで滑らかにアニメーション描画) */}
                                {/* 時針 */}
                                <line
                                    x1="50"
                                    y1="50"
                                    x2="50"
                                    y2="25"
                                    stroke-width="4"
                                    stroke-linecap="round"
                                    transform={`rotate(${hourAngle()} 50 50)`}
                                    style={{ transition: "transform 0.4s ease-out" }}
                                />
                                {/* 分針 */}
                                <line
                                    x1="50"
                                    y1="50"
                                    x2="50"
                                    y2="13"
                                    stroke-width="2.8"
                                    stroke-linecap="round"
                                    transform={`rotate(${minAngle()} 50 50)`}
                                    style={{ transition: "transform 0.4s ease-out" }}
                                />
                                {/* 秒針 */}
                                <line
                                    x1="50"
                                    y1="50"
                                    x2="50"
                                    y2="8"
                                    stroke-width="1.4"
                                    stroke="red"
                                    stroke-linecap="round"
                                    transform={`rotate(${secAngle()} 50 50)`}
                                    style={{ transition: "transform 0.25s cubic-bezier(0.34, 1.56, 0.64, 1)" }}
                                />
                                {/* 時計の中心ピン */}
                                <circle cx="50" cy="50" r="2.5" fill="red" stroke="none" />
                            </svg>
                        </div>

                        {/* アナログ時計専用: 秒針音（カチッカチッ）の音量・ON/OFFコントロール */}
                        <div
                            class="ba-panel ba-flex ba-items-center ba-gap-3 ba-w-full"
                            style={{ "max-width": "20rem", padding: "0.625rem 0.875rem" }}
                        >
                            <button
                                type="button"
                                class={`ba-btn ba-btn--sm ${soundEnabled() ? "ba-btn--primary" : "ba-btn--outline"}`}
                                onClick={toggleSound}
                                aria-label={soundEnabled() ? "秒針音をオフにする" : "秒針音をオンにする"}
                                aria-pressed={soundEnabled() ? "true" : "false"}
                                title={soundEnabled() ? "秒針音: ON" : "秒針音: OFF"}
                            >
                                <ToolIcon name={soundEnabled() ? "volume-on" : "volume-off"} class="ba-icon-sm ba-shrink-0" />
                                <span>{soundEnabled() ? "ON" : "OFF"}</span>
                            </button>

                            <div class="ba-flex ba-items-center ba-gap-2 ba-flex-1 ba-min-w-0">
                                <input
                                    type="range"
                                    min="0"
                                    max="100"
                                    step="5"
                                    value={soundEnabled() ? soundVolume() : 0}
                                    aria-label="秒針音の音量"
                                    onInput={(e) => {
                                        const val = Number(e.currentTarget.value);
                                        if (Number.isFinite(val)) {
                                            handleVolumeChange(val);
                                        }
                                    }}
                                    class="ba-range ba-flex-1"
                                />
                                <span
                                    class="ba-mono ba-text-xs ba-font-bold ba-text-right"
                                    style={{ width: "2.5rem", "font-variant-numeric": "tabular-nums" }}
                                >
                                    {soundEnabled() ? `${soundVolume()}%` : "0%"}
                                </span>
                            </div>
                        </div>
                    </div>
                </Match>
            </Switch>

            <div class="ba-text-xl ba-text-muted ba-text-center" style={{ "font-weight": 500 }}>
                {time().toLocaleDateString(undefined, {
                    weekday: "long",
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                })}
            </div>
            </div>

            <Show when={!props.embedded}>
                <section class="ba-card ba-w-full ba-stack-3" aria-label="世界の主要都市時刻">
                    <h2 class="ba-text-sm ba-font-bold" style={{ margin: 0 }}>
                        世界の主要都市時刻
                    </h2>
                    <div class="ba-grid-2 ba-gap-2">
                        <For each={WORLD_CITIES}>
                            {(city) => (
                                <div
                                    class="ba-surface-muted ba-flex ba-items-center ba-justify-between"
                                    style={{ padding: "0.5rem 0.75rem", "border-radius": "var(--ba-radius-sm)" }}
                                >
                                    <span class="ba-text-xs ba-text-muted">{city.label}</span>
                                    <span class="ba-mono ba-text-sm ba-font-bold">
                                        {formatCityTime(time(), city.timeZone)}
                                    </span>
                                </div>
                            )}
                        </For>
                    </div>
                </section>

                <div class="ba-flex ba-flex-wrap ba-items-center ba-justify-center ba-gap-2">
                    <a href="/timer/" class="ba-btn ba-btn--outline ba-btn--xs">
                        タイマー・ストップウォッチ →
                    </a>
                    <a href="/date-timezone-calculator/" class="ba-btn ba-btn--outline ba-btn--xs">
                        日時・タイムゾーン計算 →
                    </a>
                </div>
                <AdSense />
            </Show>
        </div>
    );
}
