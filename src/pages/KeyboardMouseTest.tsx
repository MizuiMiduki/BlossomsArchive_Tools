import { For, Show, createMemo, createSignal, onSettled } from "solid-js";
import { SimpleToolLayout } from "../components/SimpleToolLayout";
import { usePageI18n } from "../i18n/index";
import { playPageEntrance } from "../utils/animations";
import {
    KEYBOARD_ROWS_JIS,
    KEYBOARD_ROWS_US,
    MOUSE_BUTTONS,
    clampChatterThresholdMs,
    countUniqueKeys,
    estimatePollingRateHz,
    isWheelReverseJitter,
    recordInputPress,
    type InputPressStat,
    type MouseButtonId,
} from "../utils/inputDeviceTest";

interface LastKeyInfo {
    key: string;
    code: string;
    keyCode: number;
    repeat: boolean;
    isChatter: boolean;
    intervalMs: number | null;
}

export default function KeyboardMouseTest() {
    const { title, description } = usePageI18n("/keyboard-mouse-test", {
        defaultTitle: "キーボード・マウス故障チェッカー",
        defaultDescription:
            "キーボードの反応しないキーやチャタリング（二重入力）、同時押し数（NKRO）、マウスの各ボタン故障・ダブルクリック現象・ホイール逆流・ポーリングレートをブラウザ内で簡単に診断できる無料ツールです。",
    });

    let containerRef: HTMLDivElement | undefined;
    let moveTimestamps: number[] = [];
    let lastWheelDir: "up" | "down" | null = null;
    let lastWheelAt = 0;

    const [activeTab, setActiveTab] = createSignal<"keyboard" | "mouse">("keyboard");
    const [layout, setLayout] = createSignal<"jis" | "us">("jis");
    const [chatterThresholdMs, setChatterThresholdMs] = createSignal(80);
    const [blockDefaults, setBlockDefaults] = createSignal(true);

    // キーボード状態
    const [pressedKeys, setPressedKeys] = createSignal<Record<string, boolean>>({});
    const [keyStats, setKeyStats] = createSignal<Record<string, InputPressStat>>({});
    const [maxConcurrentKeys, setMaxConcurrentKeys] = createSignal(0);
    const [lastKey, setLastKey] = createSignal<LastKeyInfo | null>(null);
    const [keyChatterLogs, setKeyChatterLogs] = createSignal<string[]>([]);

    // マウス状態
    const [activeMouseButtons, setActiveMouseButtons] = createSignal<Record<number, boolean>>({});
    const [mouseStats, setMouseStats] = createSignal<Record<number, InputPressStat>>({});
    const [wheelUp, setWheelUp] = createSignal(0);
    const [wheelDown, setWheelDown] = createSignal(0);
    const [wheelJitterCount, setWheelJitterCount] = createSignal(0);
    const [pollingRateHz, setPollingRateHz] = createSignal(0);
    const [maxPollingRateHz, setMaxPollingRateHz] = createSignal(0);
    const [lastMouseMsg, setLastMouseMsg] = createSignal("テストエリア内でクリック・ホイール・移動をお試しください。");

    const currentRows = createMemo(() =>
        layout() === "jis" ? KEYBOARD_ROWS_JIS : KEYBOARD_ROWS_US,
    );
    const totalLayoutKeys = createMemo(() => countUniqueKeys(currentRows()));
    const testedKeyCount = createMemo(() => Object.keys(keyStats()).length);
    const currentConcurrentKeys = createMemo(() => Object.keys(pressedKeys()).length);
    const totalKeyChatterCount = createMemo(() =>
        Object.values(keyStats()).reduce((acc, s) => acc + s.chatterCount, 0),
    );
    const totalMouseChatterCount = createMemo(() =>
        Object.values(mouseStats()).reduce((acc, s) => acc + s.chatterCount, 0),
    );

    const resetKeyboard = () => {
        setPressedKeys({});
        setKeyStats({});
        setMaxConcurrentKeys(0);
        setLastKey(null);
        setKeyChatterLogs([]);
    };

    const resetMouse = () => {
        setActiveMouseButtons({});
        setMouseStats({});
        setWheelUp(0);
        setWheelDown(0);
        setWheelJitterCount(0);
        setPollingRateHz(0);
        setMaxPollingRateHz(0);
        moveTimestamps = [];
        lastWheelDir = null;
        lastWheelAt = 0;
        setLastMouseMsg("テスト履歴をリセットしました。");
    };

    onSettled(() => {
        if (containerRef) playPageEntrance(containerRef, ".ba-card");

        const onKeyDown = (e: KeyboardEvent) => {
            if (activeTab() !== "keyboard") return;
            const target = e.target as HTMLElement | null;
            const tag = target?.tagName;
            if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;

            if (blockDefaults()) {
                e.preventDefault();
            }

            const code = e.code || e.key;
            if (!e.repeat) {
                const now = performance.now();
                const prevMap = keyStats();
                const res = recordInputPress(prevMap[code], now, chatterThresholdMs());
                setKeyStats({ ...prevMap, [code]: res.stat });
                setLastKey({
                    key: e.key === " " ? "Space" : e.key,
                    code,
                    keyCode: e.keyCode || 0,
                    repeat: false,
                    isChatter: res.isChatter,
                    intervalMs: res.intervalMs,
                });
                if (res.isChatter) {
                    const label = e.key === " " ? "Space" : e.key;
                    const ms = Math.round(res.intervalMs ?? 0);
                    setKeyChatterLogs((logs) => [
                        `${code} (${label}): ${ms}ms 間隔で二重入力を検出`,
                        ...logs.slice(0, 14),
                    ]);
                }
            }

            setPressedKeys((prev) => {
                if (prev[code]) return prev;
                const next = { ...prev, [code]: true };
                const concurrent = Object.keys(next).length;
                if (concurrent > maxConcurrentKeys()) {
                    setMaxConcurrentKeys(concurrent);
                }
                return next;
            });
        };

        const onKeyUp = (e: KeyboardEvent) => {
            const code = e.code || e.key;
            setPressedKeys((prev) => {
                if (!prev[code]) return prev;
                const next = { ...prev };
                delete next[code];
                return next;
            });
        };

        const onBlur = () => {
            setPressedKeys({});
            setActiveMouseButtons({});
        };

        window.addEventListener("keydown", onKeyDown);
        window.addEventListener("keyup", onKeyUp);
        window.addEventListener("blur", onBlur);

        return () => {
            window.removeEventListener("keydown", onKeyDown);
            window.removeEventListener("keyup", onKeyUp);
            window.removeEventListener("blur", onBlur);
        };
    });

    const handleMouseDown = (e: MouseEvent) => {
        e.preventDefault();
        const btn = e.button;
        if (btn < 0 || btn > 4) return;
        const now = performance.now();
        const prevMap = mouseStats();
        const res = recordInputPress(prevMap[btn], now, chatterThresholdMs());
        setMouseStats({ ...prevMap, [btn]: res.stat });
        setActiveMouseButtons((prev) => ({ ...prev, [btn]: true }));

        const meta = MOUSE_BUTTONS.find((m) => m.id === btn);
        const btnLabel = meta?.label ?? `ボタン ${btn}`;
        if (res.isChatter) {
            setLastMouseMsg(
                `警告: ${btnLabel} でチャタリング疑い（${Math.round(res.intervalMs ?? 0)}ms 間隔）`,
            );
        } else {
            const intervalStr =
                res.intervalMs !== null ? ` / 間隔 ${Math.round(res.intervalMs)}ms` : "";
            setLastMouseMsg(`${btnLabel} を検出（${res.stat.count}回目${intervalStr}）`);
        }
    };

    const handleMouseUp = (e: MouseEvent) => {
        const btn = e.button;
        setActiveMouseButtons((prev) => {
            if (!prev[btn]) return prev;
            const next = { ...prev };
            delete next[btn];
            return next;
        });
    };

    const handleMouseWheel = (e: WheelEvent) => {
        e.preventDefault();
        if (e.deltaY === 0) return;
        const now = performance.now();
        const dir: "up" | "down" = e.deltaY < 0 ? "up" : "down";
        if (dir === "up") setWheelUp((v) => v + 1);
        else setWheelDown((v) => v + 1);

        if (isWheelReverseJitter(lastWheelDir, dir, now - lastWheelAt)) {
            setWheelJitterCount((v) => v + 1);
        }
        lastWheelDir = dir;
        lastWheelAt = now;
    };

    const handlePointerMove = (e: PointerEvent) => {
        const now = e.timeStamp || performance.now();
        moveTimestamps.push(now);
        if (moveTimestamps.length > 40) {
            moveTimestamps.shift();
        }
        const hz = estimatePollingRateHz(moveTimestamps);
        if (hz > 0) {
            setPollingRateHz(hz);
            if (hz > maxPollingRateHz()) setMaxPollingRateHz(hz);
        }
    };

    const getKeyStyle = (code: string, width = 1) => {
        const isDown = Boolean(pressedKeys()[code]);
        const stat = keyStats()[code];
        const hasChatter = Boolean(stat && stat.chatterCount > 0);

        let bg = "var(--ba-surface-2)";
        let fg = "var(--ba-text)";
        let border = "var(--ba-border-strong)";

        if (isDown) {
            bg = "var(--ba-primary)";
            fg = "var(--ba-primary-fg)";
            border = "var(--ba-primary)";
        } else if (hasChatter) {
            bg = "var(--ba-danger-soft)";
            fg = "var(--ba-danger-soft-fg)";
            border = "var(--ba-danger)";
        } else if (stat) {
            bg = "var(--ba-primary-soft)";
            fg = "var(--ba-primary)";
            border = "var(--ba-primary)";
        }

        return {
            flex: `${width} 1 0%`,
            "min-width": width > 1.5 ? "3.4rem" : "2.1rem",
            height: "2.35rem",
            display: "flex",
            "align-items": "center",
            "justify-content": "center",
            padding: "0 0.25rem",
            "border-radius": "6px",
            "background-color": bg,
            color: fg,
            border: `1px solid ${border}`,
            "font-size": "0.7rem",
            "font-weight": "700",
            "user-select": "none" as const,
            transition: "background-color 0.08s ease, transform 0.06s ease",
            transform: isDown ? "scale(0.95)" : "scale(1)",
        };
    };

    const getMouseBtnCardStyle = (id: MouseButtonId) => {
        const isDown = Boolean(activeMouseButtons()[id]);
        const stat = mouseStats()[id];
        const hasChatter = Boolean(stat && stat.chatterCount > 0);

        let bg = "var(--ba-surface-2)";
        let border = "var(--ba-border)";
        if (isDown) {
            bg = "var(--ba-primary-soft)";
            border = "var(--ba-primary)";
        } else if (hasChatter) {
            bg = "var(--ba-danger-soft)";
            border = "var(--ba-danger)";
        } else if (stat) {
            border = "var(--ba-primary)";
        }

        return {
            padding: "0.75rem",
            "border-radius": "var(--ba-radius-sm)",
            "background-color": bg,
            border: `1.5px solid ${border}`,
            transition: "background-color 0.08s ease",
        };
    };

    return (
        <SimpleToolLayout
            mobileOrder="preview-first"
            containerRef={(el) => {
                containerRef = el;
            }}
            title={title()}
            description={description()}
            toolPath="/keyboard-mouse-test"
            widePreview
            nextActionsLabel="関連診断ツール:"
            nextActions={[
                { label: "フレームレート・Hz確認テスト", href: "/fps-test/" },
                { label: "画面ドット抜け・焼き付き確認", href: "/screen-test/" },
                { label: "マイク・スピーカー音質テスト", href: "/audio-device-test/" },
            ]}
            preview={
                <section class="ba-card" aria-label="入力デバイス診断エリア">
                    <div class="ba-card-body ba-stack-4">
                        {/* タブ切替 */}
                        <div class="ba-tabs ba-w-full" style={{ display: "grid", "grid-template-columns": "repeat(2, minmax(0, 1fr))" }}>
                            <button
                                type="button"
                                class={`ba-tab ${activeTab() === "keyboard" ? "is-active" : ""}`}
                                onClick={() => setActiveTab("keyboard")}
                            >
                                キーボード診断
                            </button>
                            <button
                                type="button"
                                class={`ba-tab ${activeTab() === "mouse" ? "is-active" : ""}`}
                                onClick={() => setActiveTab("mouse")}
                            >
                                マウス診断
                            </button>
                        </div>

                        <Show when={activeTab() === "keyboard"}>
                            <div class="ba-stack-3">
                                <div class="ba-flex ba-flex-wrap ba-items-center ba-justify-between ba-gap-2">
                                    <div class="ba-text-xs ba-text-muted">
                                        任意のキーを押して反応を確認（青: 押下中 / 薄青: 確認済 / 赤: チャタリング疑い / 狭い画面では左右スクロール可）
                                    </div>
                                    <span class="ba-badge ba-badge--neutral ba-mono">
                                        {testedKeyCount()} / {totalLayoutKeys()} キー
                                    </span>
                                </div>

                                {/* ビジュアルキーボード */}
                                <div
                                    style={{
                                        "overflow-x": "auto",
                                        padding: "0.75rem",
                                        "border-radius": "var(--ba-radius)",
                                        "background-color": "var(--ba-surface)",
                                        border: "1px solid var(--ba-border)",
                                    }}
                                    role="img"
                                    aria-label="キーボード反応マップ"
                                >
                                    <div class="ba-stack-1" style={{ "min-width": "560px", gap: "0.3rem", display: "flex", "flex-direction": "column" }}>
                                        <For each={currentRows()}>
                                            {(row) => (
                                                <div style={{ display: "flex", gap: "0.3rem" }}>
                                                    <For each={row}>
                                                        {(k) => (
                                                            <div
                                                                style={getKeyStyle(k.code, k.width)}
                                                                title={k.code}
                                                            >
                                                                {k.label}
                                                            </div>
                                                        )}
                                                    </For>
                                                </div>
                                            )}
                                        </For>
                                    </div>
                                </div>

                                {/* 最新キー情報 */}
                                <div
                                    class="ba-panel ba-flex ba-flex-wrap ba-items-center ba-justify-between ba-gap-3"
                                    role="status"
                                    aria-live="polite"
                                >
                                    <Show
                                        when={lastKey()}
                                        fallback={
                                            <span class="ba-text-xs ba-text-muted">
                                                キーボードのキーを押すと、キーコード・入力間隔がここに表示されます。
                                            </span>
                                        }
                                    >
                                        {(info) => (
                                            <div class="ba-flex ba-flex-wrap ba-items-center ba-gap-3 ba-mono ba-text-xs">
                                                <span>
                                                    <strong>Key:</strong> {info().key}
                                                </span>
                                                <span>
                                                    <strong>Code:</strong> {info().code}
                                                </span>
                                                <Show when={info().intervalMs !== null}>
                                                    <span
                                                        style={{
                                                            color: info().isChatter ? "var(--ba-danger)" : "var(--ba-text-muted)",
                                                            "font-weight": info().isChatter ? "700" : "400",
                                                        }}
                                                    >
                                                        間隔: {Math.round(info().intervalMs ?? 0)}ms
                                                        {info().isChatter ? " (チャタリング疑い)" : ""}
                                                    </span>
                                                </Show>
                                            </div>
                                        )}
                                    </Show>
                                    <div class="ba-mono ba-text-xs ba-font-bold">
                                        同時押し: {currentConcurrentKeys()} (最大 {maxConcurrentKeys()})
                                    </div>
                                </div>

                                <Show when={keyChatterLogs().length > 0}>
                                    <div
                                        class="ba-stack-1"
                                        style={{
                                            padding: "0.75rem",
                                            "border-radius": "var(--ba-radius-sm)",
                                            "background-color": "var(--ba-danger-soft)",
                                            border: "1px solid var(--ba-danger)",
                                        }}
                                    >
                                        <div class="ba-text-xs ba-font-bold" style={{ color: "var(--ba-danger-soft-fg)" }}>
                                            チャタリング検出ログ（{totalKeyChatterCount()}回）
                                        </div>
                                        <For each={keyChatterLogs()}>
                                            {(log) => (
                                                <div class="ba-mono ba-text-xs" style={{ color: "var(--ba-danger-soft-fg)" }}>
                                                    {log}
                                                </div>
                                            )}
                                        </For>
                                    </div>
                                </Show>
                            </div>
                        </Show>

                        <Show when={activeTab() === "mouse"}>
                            <div class="ba-stack-4">
                                {/* クリック＆ホイール テストパッド */}
                                <div
                                    role="application"
                                    tabindex={0}
                                    aria-label="マウス・ホイールテストエリア"
                                    onMouseDown={handleMouseDown}
                                    onMouseUp={handleMouseUp}
                                    onWheel={handleMouseWheel}
                                    onPointerMove={handlePointerMove}
                                    onContextMenu={(e) => e.preventDefault()}
                                    onAuxClick={(e) => e.preventDefault()}
                                    style={{
                                        "min-height": "170px",
                                        padding: "1.25rem",
                                        "border-radius": "var(--ba-radius)",
                                        border: "2px dashed var(--ba-border-strong)",
                                        "background-color": "var(--ba-surface-2)",
                                        display: "flex",
                                        "flex-direction": "column",
                                        "align-items": "center",
                                        "justify-content": "center",
                                        gap: "0.5rem",
                                        "text-align": "center",
                                        cursor: "crosshair",
                                        "user-select": "none" as const,
                                    }}
                                >
                                    <div class="ba-text-sm ba-font-bold">
                                        この枠内でクリック・ホイール・マウス移動
                                    </div>
                                    <div class="ba-text-xs ba-text-muted" role="status" aria-live="polite">
                                        {lastMouseMsg()}
                                    </div>
                                    <div class="ba-mono ba-text-xs" style={{ color: "var(--ba-primary)", "font-weight": "700" }}>
                                        推定ポーリングレート: {pollingRateHz()} Hz (最大 {maxPollingRateHz()} Hz)
                                    </div>
                                </div>

                                {/* 各ボタン反応カード + ホイールサマリー (2×3 / 3×2 で端数なし) */}
                                <div style={{ display: "grid", "grid-template-columns": "repeat(auto-fit, minmax(145px, 1fr))", gap: "0.6rem" }}>
                                    <For each={MOUSE_BUTTONS}>
                                        {(btn) => {
                                            const stat = () => mouseStats()[btn.id];
                                            return (
                                                <div style={getMouseBtnCardStyle(btn.id)}>
                                                    <div class="ba-text-xs ba-font-bold">{btn.label}</div>
                                                    <div class="ba-mono ba-text-xs ba-text-muted" style={{ "margin-top": "0.25rem" }}>
                                                        回数: {stat()?.count ?? 0}
                                                    </div>
                                                    <div class="ba-mono ba-text-xs ba-text-muted">
                                                        最短間隔: {stat()?.minIntervalMs !== null && stat()?.minIntervalMs !== undefined ? `${Math.round(stat()!.minIntervalMs!)}ms` : "-"}
                                                    </div>
                                                    <Show when={(stat()?.chatterCount ?? 0) > 0}>
                                                        <div class="ba-mono ba-text-xs ba-font-bold" style={{ color: "var(--ba-danger)" }}>
                                                            チャタリング: {stat()!.chatterCount}回
                                                        </div>
                                                    </Show>
                                                </div>
                                            );
                                        }}
                                    </For>
                                    <div
                                        style={{
                                            padding: "0.75rem",
                                            "border-radius": "var(--ba-radius-sm)",
                                            "background-color": wheelJitterCount() > 0 ? "var(--ba-danger-soft)" : "var(--ba-surface-2)",
                                            border: `1.5px solid ${wheelJitterCount() > 0 ? "var(--ba-danger)" : "var(--ba-border)"}`,
                                        }}
                                    >
                                        <div class="ba-text-xs ba-font-bold">ホイール回転</div>
                                        <div class="ba-mono ba-text-xs ba-text-muted" style={{ "margin-top": "0.25rem" }}>
                                            上: {wheelUp()} / 下: {wheelDown()}
                                        </div>
                                        <div
                                            class="ba-mono ba-text-xs"
                                            style={{
                                                color: wheelJitterCount() > 0 ? "var(--ba-danger)" : "var(--ba-text-muted)",
                                                "font-weight": wheelJitterCount() > 0 ? "700" : "400",
                                            }}
                                        >
                                            逆流/チャタリング疑い: {wheelJitterCount()}回
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </Show>
                    </div>
                </section>
            }
            controls={
                <section class="ba-card" aria-label="テスト設定">
                    <div class="ba-card-body ba-stack-4">
                        <h2 class="ba-text-sm ba-font-semibold" style={{ margin: 0 }}>
                            診断設定・サマリー
                        </h2>

                        <div style={{ display: "grid", "grid-template-columns": "repeat(2, minmax(0, 1fr))", gap: "0.5rem" }}>
                            <div class="ba-panel ba-text-center" style={{ padding: "0.65rem" }}>
                                <div class="ba-text-xs ba-text-muted">キー確認済</div>
                                <div class="ba-mono ba-font-bold ba-text-base">{testedKeyCount()}</div>
                            </div>
                            <div class="ba-panel ba-text-center" style={{ padding: "0.65rem" }}>
                                <div class="ba-text-xs ba-text-muted">チャタリング計</div>
                                <div
                                    class="ba-mono ba-font-bold ba-text-base"
                                    style={{
                                        color:
                                            totalKeyChatterCount() + totalMouseChatterCount() > 0
                                                ? "var(--ba-danger)"
                                                : "inherit",
                                    }}
                                >
                                    {totalKeyChatterCount() + totalMouseChatterCount()}
                                </div>
                            </div>
                        </div>

                        <Show when={activeTab() === "keyboard"}>
                            <div class="ba-stack-2">
                                <span class="ba-text-xs ba-font-bold ba-text-muted">キーボード配列</span>
                                <div style={{ display: "grid", "grid-template-columns": "repeat(2, minmax(0, 1fr))", gap: "0.4rem" }}>
                                    <button
                                        type="button"
                                        class={`ba-btn ba-btn--sm ${layout() === "jis" ? "ba-btn--primary" : "ba-btn--outline"}`}
                                        onClick={() => setLayout("jis")}
                                    >
                                        JIS (日本語)
                                    </button>
                                    <button
                                        type="button"
                                        class={`ba-btn ba-btn--sm ${layout() === "us" ? "ba-btn--primary" : "ba-btn--outline"}`}
                                        onClick={() => setLayout("us")}
                                    >
                                        US (英語)
                                    </button>
                                </div>
                            </div>

                            <label style={{ display: "flex", "align-items": "center", gap: "0.5rem", cursor: "pointer" }}>
                                <input
                                    type="checkbox"
                                    checked={blockDefaults()}
                                    onChange={(e) => setBlockDefaults(e.currentTarget.checked)}
                                />
                                <span class="ba-text-xs">ブラウザ標準のショートカット動作を抑止（Space / Tab / 矢印等）</span>
                            </label>
                        </Show>

                        <details class="ba-details">
                            <summary class="ba-text-xs ba-font-bold">詳細設定（チャタリング判定しきい値）</summary>
                            <div class="ba-stack-2" style={{ "margin-top": "0.6rem" }}>
                                <label for="chatter-threshold-ms" class="ba-text-xs ba-text-muted">
                                    判定しきい値: <strong class="ba-mono">{chatterThresholdMs()} ms</strong> 未満
                                </label>
                                <input
                                    id="chatter-threshold-ms"
                                    type="range"
                                    min={20}
                                    max={200}
                                    step={5}
                                    value={chatterThresholdMs()}
                                    onInput={(e) => {
                                        const val = Number(e.currentTarget.value);
                                        if (Number.isFinite(val)) {
                                            setChatterThresholdMs(clampChatterThresholdMs(val));
                                        }
                                    }}
                                />
                            </div>
                        </details>

                        <button
                            type="button"
                            class="ba-btn ba-btn--outline ba-w-full"
                            onClick={() => {
                                if (activeTab() === "keyboard") resetKeyboard();
                                else resetMouse();
                            }}
                        >
                            {activeTab() === "keyboard" ? "キーボード履歴をリセット" : "マウス履歴をリセット"}
                        </button>
                    </div>
                </section>
            }
        />
    );
}
