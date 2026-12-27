import { For, Show, createMemo, createSignal, onSettled } from "solid-js";
import { SimpleToolLayout } from "../components/SimpleToolLayout";
import { usePageI18n } from "../i18n/index";
import { playPageEntrance } from "../utils/animations";
import {
    clampDeadzone,
    computeStickReading,
    getGamepadButtonLabel,
} from "../utils/gamepadTest";

interface GamepadSnapshot {
    id: string;
    index: number;
    mapping: string;
    buttons: Array<{ pressed: boolean; value: number }>;
    axes: number[];
    canVibrate: boolean;
}

export default function GamepadTest() {
    const { title, description } = usePageI18n("/gamepad-test", {
        defaultTitle: "コントローラー・ゲームパッド故障診断",
        defaultDescription:
            "PC・スマホに接続したゲームパッドやコントローラーのスティックドリフト（勝手な入力）、全ボタン反応、トリガー押し込み値、振動テストをブラウザ完結で診断できる無料ツールです。",
    });

    let containerRef: HTMLDivElement | undefined;
    let rafId = 0;

    const [gamepads, setGamepads] = createSignal<GamepadSnapshot[]>([]);
    const [selectedIndex, setSelectedIndex] = createSignal(0);
    const [deadzone, setDeadzone] = createSignal(0.08);
    const [vibrateStatus, setVibrateStatus] = createSignal("");
    const [everPressed, setEverPressed] = createSignal<Record<number, boolean>>({});

    const activePad = createMemo<GamepadSnapshot | null>(() => {
        const list = gamepads();
        if (list.length === 0) return null;
        return list.find((p) => p.index === selectedIndex()) ?? list[0] ?? null;
    });

    const leftStick = createMemo(() => {
        const pad = activePad();
        return computeStickReading(pad?.axes[0] ?? 0, pad?.axes[1] ?? 0, deadzone());
    });

    const rightStick = createMemo(() => {
        const pad = activePad();
        return computeStickReading(pad?.axes[2] ?? 0, pad?.axes[3] ?? 0, deadzone());
    });

    const readPads = () => {
        if (typeof navigator === "undefined" || typeof navigator.getGamepads !== "function") {
            return;
        }
        const raw = navigator.getGamepads();
        const next: GamepadSnapshot[] = [];
        for (const gp of raw) {
            if (!gp) continue;
            next.push({
                id: gp.id,
                index: gp.index,
                mapping: gp.mapping || "non-standard",
                buttons: gp.buttons.map((b) => ({
                    pressed: Boolean(b.pressed),
                    value: Number.isFinite(b.value) ? Math.max(0, Math.min(1, b.value)) : 0,
                })),
                axes: Array.from(gp.axes).map((a) => (Number.isFinite(a) ? a : 0)),
                canVibrate: Boolean(
                    "vibrationActuator" in gp &&
                        (gp as Gamepad & { vibrationActuator?: { playEffect?: unknown } })
                            .vibrationActuator?.playEffect,
                ),
            });
        }
        setGamepads(next);

        const current = next.find((p) => p.index === selectedIndex()) ?? next[0];
        if (current) {
            const pressedUpdates: number[] = [];
            current.buttons.forEach((b, i) => {
                if (b.pressed && !everPressed()[i]) pressedUpdates.push(i);
            });
            if (pressedUpdates.length > 0) {
                setEverPressed((prev) => {
                    const copy = { ...prev };
                    for (const idx of pressedUpdates) copy[idx] = true;
                    return copy;
                });
            }
        }
    };

    onSettled(() => {
        if (containerRef) playPageEntrance(containerRef, ".ba-card");

        const onConnect = (e: Event) => {
            const ev = e as GamepadEvent;
            setSelectedIndex(ev.gamepad.index);
            setEverPressed({});
            readPads();
        };
        const onDisconnect = () => {
            readPads();
        };

        window.addEventListener("gamepadconnected", onConnect);
        window.addEventListener("gamepaddisconnected", onDisconnect);

        const loop = () => {
            readPads();
            rafId = window.requestAnimationFrame(loop);
        };
        rafId = window.requestAnimationFrame(loop);

        return () => {
            window.removeEventListener("gamepadconnected", onConnect);
            window.removeEventListener("gamepaddisconnected", onDisconnect);
            if (rafId) window.cancelAnimationFrame(rafId);
        };
    });

    const triggerVibration = async () => {
        const pad = activePad();
        if (!pad) return;
        const raw = navigator.getGamepads?.()[pad.index] as
            | (Gamepad & {
                  vibrationActuator?: {
                      playEffect: (
                          type: string,
                          params: Record<string, number>,
                      ) => Promise<string>;
                  };
              })
            | null;
        if (!raw?.vibrationActuator?.playEffect) {
            setVibrateStatus("このコントローラーまたはブラウザは振動テストに非対応です。");
            return;
        }
        try {
            await raw.vibrationActuator.playEffect("dual-rumble", {
                startDelay: 0,
                duration: 350,
                weakMagnitude: 0.6,
                strongMagnitude: 0.9,
            });
            setVibrateStatus("振動テストを送信しました。");
        } catch {
            setVibrateStatus("振動テストの実行に失敗しました。");
        }
    };

    const renderStickVisualizer = (label: string, reading: () => ReturnType<typeof computeStickReading>) => {
        const cx = () => 60 + reading().x * 46;
        const cy = () => 60 + reading().y * 46;
        const dzRadius = () => Math.max(4, deadzone() * 46);
        return (
            <div class="ba-panel ba-stack-2" style={{ "align-items": "center", "text-align": "center" }}>
                <div class="ba-text-xs ba-font-bold">{label}</div>
                <svg
                    width="120"
                    height="120"
                    viewBox="0 0 120 120"
                    role="img"
                    aria-label={`${label}の傾き`}
                >
                    <circle
                        cx="60"
                        cy="60"
                        r="48"
                        fill="var(--ba-surface)"
                        stroke="var(--ba-border-strong)"
                        stroke-width="1.5"
                    />
                    <circle
                        cx="60"
                        cy="60"
                        r={dzRadius()}
                        fill="var(--ba-primary-soft)"
                        stroke="var(--ba-primary)"
                        stroke-dasharray="3 2"
                        stroke-width="1"
                    />
                    <line x1="12" y1="60" x2="108" y2="60" stroke="var(--ba-border)" stroke-width="1" />
                    <line x1="60" y1="12" x2="60" y2="108" stroke="var(--ba-border)" stroke-width="1" />
                    <circle
                        cx={cx()}
                        cy={cy()}
                        r="7"
                        fill={reading().isDrifting ? "var(--ba-danger)" : "var(--ba-primary)"}
                    />
                </svg>
                <div class="ba-mono ba-text-xs ba-text-muted">
                    X: {reading().x.toFixed(3)} / Y: {reading().y.toFixed(3)}
                </div>
                <div
                    class="ba-mono ba-text-xs"
                    style={{
                        color: reading().isDrifting ? "var(--ba-danger)" : "var(--ba-text-muted)",
                        "font-weight": reading().isDrifting ? "700" : "400",
                    }}
                >
                    {reading().isDrifting
                        ? `傾き検出 (${Math.round(reading().magnitude * 100)}%)`
                        : "ニュートラル"}
                </div>
            </div>
        );
    };

    return (
        <SimpleToolLayout
            widePreview
            mobileOrder="preview-first"
            containerRef={(el) => {
                containerRef = el;
            }}
            title={title()}
            description={description()}
            toolPath="/gamepad-test"
            nextActionsLabel="関連診断ツール:"
            nextActions={[
                { label: "キーボード・マウス故障チェッカー", href: "/keyboard-mouse-test/" },
                { label: "フレームレート・Hz確認テスト", href: "/fps-test/" },
                { label: "画面ドット抜け・焼き付き確認", href: "/screen-test/" },
            ]}
            preview={
                <section class="ba-card" aria-label="コントローラー診断結果">
                    <div class="ba-card-body ba-stack-4">
                        <Show
                            when={activePad()}
                            fallback={
                                <div
                                    style={{
                                        padding: "2rem 1rem",
                                        "text-align": "center",
                                        "border-radius": "var(--ba-radius)",
                                        border: "2px dashed var(--ba-border-strong)",
                                        "background-color": "var(--ba-surface-2)",
                                    }}
                                    role="status"
                                    aria-live="polite"
                                >
                                    <div class="ba-text-sm ba-font-bold">
                                        コントローラーを接続し、いずれかのボタンを押してください
                                    </div>
                                    <p class="ba-text-xs ba-text-muted" style={{ "margin-top": "0.5rem", "margin-bottom": 0 }}>
                                        USB / Bluetooth 接続後にボタンを1回押すと自動認識されます（サーバー送信なし）。
                                    </p>
                                </div>
                            }
                        >
                            {(pad) => (
                                <div class="ba-stack-4">
                                    <div class="ba-flex ba-flex-wrap ba-items-center ba-justify-between ba-gap-2">
                                        <div class="ba-text-sm ba-font-bold ba-break-all">
                                            {pad().id}
                                        </div>
                                        <span class="ba-badge ba-badge--neutral ba-mono">
                                            {pad().mapping}
                                        </span>
                                    </div>

                                    {/* スティック診断 */}
                                    <div style={{ display: "grid", "grid-template-columns": "repeat(2, minmax(0, 1fr))", gap: "0.75rem" }}>
                                        {renderStickVisualizer("左スティック (L)", leftStick)}
                                        {renderStickVisualizer("右スティック (R)", rightStick)}
                                    </div>

                                    {/* ボタン＆トリガー一覧 */}
                                    <div class="ba-stack-2">
                                        <div class="ba-text-xs ba-font-bold ba-text-muted">
                                            ボタン反応・アナログ値（青: 押下中 / 薄青: 確認済）
                                        </div>
                                        <div style={{ display: "grid", "grid-template-columns": "repeat(auto-fit, minmax(128px, 1fr))", gap: "0.45rem" }}>
                                            <For each={pad().buttons}>
                                                {(btn, i) => (
                                                    <div
                                                        style={{
                                                            padding: "0.5rem",
                                                            "border-radius": "var(--ba-radius-sm)",
                                                            "background-color": btn.pressed
                                                                ? "var(--ba-primary)"
                                                                : everPressed()[i()]
                                                                  ? "var(--ba-primary-soft)"
                                                                  : "var(--ba-surface-2)",
                                                            color: btn.pressed
                                                                ? "var(--ba-primary-fg)"
                                                                : everPressed()[i()]
                                                                  ? "var(--ba-primary)"
                                                                  : "var(--ba-text)",
                                                            border: `1px solid ${btn.pressed || everPressed()[i()] ? "var(--ba-primary)" : "var(--ba-border)"}`,
                                                            "font-size": "0.75rem",
                                                        }}
                                                    >
                                                        <div class="ba-font-bold">{getGamepadButtonLabel(i())}</div>
                                                        <div class="ba-mono" style={{ opacity: 0.85 }}>
                                                            {Math.round(btn.value * 100)}%
                                                        </div>
                                                    </div>
                                                )}
                                            </For>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </Show>
                    </div>
                </section>
            }
            controls={
                <section class="ba-card" aria-label="コントローラー設定">
                    <div class="ba-card-body ba-stack-4">
                        <h2 class="ba-text-sm ba-font-semibold" style={{ margin: 0 }}>
                            接続・診断設定
                        </h2>

                        <Show when={gamepads().length > 1}>
                            <div class="ba-stack-2">
                                <span class="ba-text-xs ba-font-bold ba-text-muted">
                                    診断するコントローラー
                                </span>
                                <div style={{ display: "flex", "flex-wrap": "wrap", gap: "0.35rem" }}>
                                    <For each={gamepads()}>
                                        {(gp) => (
                                            <button
                                                type="button"
                                                class={`ba-btn ba-btn--xs ${selectedIndex() === gp.index ? "ba-btn--primary" : "ba-btn--outline"}`}
                                                onClick={() => setSelectedIndex(gp.index)}
                                            >
                                                #{gp.index + 1}
                                            </button>
                                        )}
                                    </For>
                                </div>
                            </div>
                        </Show>

                        <div class="ba-stack-2">
                            <label for="deadzone-range" class="ba-text-xs ba-text-muted">
                                ドリフト判定デッドゾーン: <strong class="ba-mono">{Math.round(deadzone() * 100)}%</strong>
                            </label>
                            <input
                                id="deadzone-range"
                                type="range"
                                min={0.01}
                                max={0.4}
                                step={0.01}
                                value={deadzone()}
                                onInput={(e) => {
                                    const v = Number(e.currentTarget.value);
                                    if (Number.isFinite(v)) setDeadzone(clampDeadzone(v));
                                }}
                            />
                        </div>

                        <button
                            type="button"
                            class="ba-btn ba-btn--primary ba-w-full"
                            disabled={!activePad()}
                            onClick={() => void triggerVibration()}
                        >
                            振動テストを実行
                        </button>
                        <Show when={vibrateStatus()}>
                            <div role="status" aria-live="polite" class="ba-text-xs ba-text-muted">
                                {vibrateStatus()}
                            </div>
                        </Show>

                        <button
                            type="button"
                            class="ba-btn ba-btn--outline ba-w-full"
                            onClick={() => {
                                setEverPressed({});
                                setVibrateStatus("");
                            }}
                        >
                            確認済履歴をリセット
                        </button>
                    </div>
                </section>
            }
        />
    );
}
