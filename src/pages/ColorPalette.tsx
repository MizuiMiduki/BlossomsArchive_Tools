import { For, Show, createEffect, createMemo, createSignal, onSettled } from "solid-js";
import AdSense from "../components/AdSense";
import BudouX from "../components/BudouX";
import { usePageI18n } from "../i18n/index";
import {
    clampFinite,
    formatCssVariables,
    generateHarmonyGroups,
    generateShadeScale,
    getAccessibleTextColor,
    getContrastRatio,
    hexToRgb,
    hslToHex,
    parseAnyColorInput,
    rgbToCmyk,
    rgbToHsl,
} from "../utils/colorPalette";

const QUICK_PALETTE_COLORS = [
    { name: "インディゴ", hex: "#4338ca" },
    { name: "スカイブルー", hex: "#0284c7" },
    { name: "エメラルド", hex: "#059669" },
    { name: "アンバー", hex: "#d97706" },
    { name: "ローズ", hex: "#e11d48" },
    { name: "バイオレット", hex: "#7c3aed" },
    { name: "ティール", hex: "#0d9488" },
    { name: "スレート", hex: "#334155" },
    { name: "コーラル", hex: "#f97316" },
    { name: "桜ピンク", hex: "#f472b6" },
    { name: "オフホワイト", hex: "#f8fafc" },
    { name: "チャコール", hex: "#111827" },
];

export default function ColorPalette() {
    const { title, description } = usePageI18n("/color-palette", {
        defaultTitle: "色見本・カラーパレット作成",
        defaultDescription:
            "任意のHEX・RGB・HSLカラーコードやカラーピッカーから、明度・彩度グラデーション、補色・類似色・トライアド等の配色見本とWCAGコントラスト比を一括生成できる無料ツールです。",
    });

    let containerRef: HTMLDivElement | undefined;
    let colorInputRef: HTMLInputElement | undefined;
    let wheelCanvasRef: HTMLCanvasElement | undefined;
    let isDraggingWheel = false;

    const [currentHex, setCurrentHex] = createSignal("#4338ca");
    const [colorTextInput, setColorTextInput] = createSignal("#4338ca");
    const [savedSwatches, setSavedSwatches] = createSignal<string[]>(["#4338ca", "#0284c7", "#059669"]);
    const [isExpandedViewport, setIsExpandedViewport] = createSignal(false);
    const [statusMessage, setStatusMessage] = createSignal("");
    const [errorMessage, setErrorMessage] = createSignal("");

    onSettled(() => {
        const wheelTimer = window.setTimeout(() => drawColorWheel(), 0);
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape" && isExpandedViewport()) {
                setIsExpandedViewport(false);
            }
        };
        window.addEventListener("keydown", handleKeyDown);
        return () => {
            window.clearTimeout(wheelTimer);
            window.removeEventListener("keydown", handleKeyDown);
        };
    });

    createEffect(
        () => isExpandedViewport(),
        (expanded) => {
            if (!expanded) {
                queueMicrotask(drawColorWheel);
            }
        },
    );

    const rgb = createMemo(() => hexToRgb(currentHex()) ?? { r: 67, g: 56, b: 202 });
    const hsl = createMemo(() => rgbToHsl(rgb()));
    const cmyk = createMemo(() => rgbToCmyk(rgb()));
    const heroTextColor = createMemo(() => getAccessibleTextColor(currentHex()));
    const shades = createMemo(() => generateShadeScale(currentHex()));
    const harmonies = createMemo(() => generateHarmonyGroups(currentHex()));

    const contrastOnWhite = createMemo(() => getContrastRatio(currentHex(), "#ffffff"));
    const contrastOnBlack = createMemo(() => getContrastRatio(currentHex(), "#000000"));

    const rgbString = createMemo(() => `rgb(${rgb().r}, ${rgb().g}, ${rgb().b})`);
    const hslString = createMemo(() => `hsl(${hsl().h}, ${hsl().s}%, ${hsl().l}%)`);
    const cmykString = createMemo(
        () => `cmyk(${cmyk().c}%, ${cmyk().m}%, ${cmyk().y}%, ${cmyk().k}%)`,
    );

    const applyHex = (hex: string) => {
        const normalized = parseAnyColorInput(hex);
        if (!normalized) return;
        setErrorMessage("");
        setCurrentHex(normalized);
        setColorTextInput(normalized);
    };

    const handleTextCodeInput = (raw: string) => {
        setColorTextInput(raw);
        const parsed = parseAnyColorInput(raw);
        if (parsed) {
            setErrorMessage("");
            setCurrentHex(parsed);
        } else if (raw.trim().length > 0) {
            setErrorMessage("HEX (#4338ca)、rgb(67,56,202)、hsl(245,58%,51%) の形式で入力してください。");
        } else {
            setErrorMessage("");
        }
    };

    const updateHslChannel = (channel: "h" | "s" | "l", value: number) => {
        const cur = hsl();
        const next = {
            h: channel === "h" ? clampFinite(value, 0, 360, cur.h) : cur.h,
            s: channel === "s" ? clampFinite(value, 0, 100, cur.s) : cur.s,
            l: channel === "l" ? clampFinite(value, 0, 100, cur.l) : cur.l,
        };
        const hex = hslToHex(next);
        setErrorMessage("");
        setCurrentHex(hex);
        setColorTextInput(hex);
    };

    const drawColorWheel = () => {
        const canvas = wheelCanvasRef;
        if (!canvas) return;
        const ctx = canvas.getContext("2d");
        if (!ctx || typeof ctx.createImageData !== "function") return;
        const size = canvas.width;
        const radius = size / 2;
        const imageData = ctx.createImageData(size, size);
        const data = imageData.data;

        for (let y = 0; y < size; y++) {
            for (let x = 0; x < size; x++) {
                const dx = x - radius;
                const dy = y - radius;
                const dist = Math.sqrt(dx * dx + dy * dy);
                if (dist > radius) continue;
                const angle = ((Math.atan2(dy, dx) * 180) / Math.PI + 360) % 360;
                const sat = clampFinite((dist / radius) * 100, 0, 100, 100);
                const hex = hslToHex({ h: angle, s: sat, l: 50 });
                const c = hexToRgb(hex);
                if (!c) continue;
                const idx = (y * size + x) * 4;
                data[idx] = c.r;
                data[idx + 1] = c.g;
                data[idx + 2] = c.b;
                data[idx + 3] = 255;
            }
        }
        ctx.putImageData(imageData, 0, 0);
    };

    const pickColorFromWheel = (clientX: number, clientY: number) => {
        const canvas = wheelCanvasRef;
        if (!canvas) return;
        const rect = canvas.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) return;
        const radius = rect.width / 2;
        const dx = clientX - (rect.left + radius);
        const dy = clientY - (rect.top + radius);
        const dist = Math.min(radius, Math.sqrt(dx * dx + dy * dy));
        const angle = ((Math.atan2(dy, dx) * 180) / Math.PI + 360) % 360;
        const sat = clampFinite((dist / radius) * 100, 0, 100, 100);
        const curL = hsl().l === 0 || hsl().l === 100 ? 50 : hsl().l;
        const hex = hslToHex({ h: Math.round(angle), s: Math.round(sat), l: curL });
        setErrorMessage("");
        setCurrentHex(hex);
        setColorTextInput(hex);
    };

    const openNativeColorPicker = () => {
        const el = colorInputRef as (HTMLInputElement & { showPicker?: () => void }) | undefined;
        if (!el) return;
        if (typeof el.showPicker === "function") {
            try {
                el.showPicker();
                return;
            } catch {
                // fallback to click
            }
        }
        el.click();
    };

    const copyText = async (text: string, label: string) => {
        try {
            await navigator.clipboard.writeText(text);
            setStatusMessage(`${label}（${text}）をコピーしました。`);
        } catch {
            setStatusMessage(`${label}: ${text}`);
        }
    };

    const addCurrentToSaved = () => {
        const hex = currentHex();
        if (savedSwatches().includes(hex)) {
            setStatusMessage(`${hex} はすでにマイ色見本帳に追加されています。`);
            return;
        }
        setSavedSwatches((prev) => [...prev, hex]);
        setStatusMessage(`${hex} をマイ色見本帳に追加しました。`);
    };

    const removeSavedSwatch = (hex: string) => {
        setSavedSwatches((prev) => prev.filter((item) => item !== hex));
    };

    const getWcagBadge = (ratio: number) => {
        if (ratio >= 7) return "AAA (7:1+)";
        if (ratio >= 4.5) return "AA (4.5:1+)";
        if (ratio >= 3) return "AA 大文字 (3:1+)";
        return "コントラスト不足";
    };

    return (
        <div class="ba-page-container" ref={containerRef}>
            <div class="ba-page-header" style={{ "margin-bottom": "0.5rem" }}>
                <h1 class="ba-page-title" style={{ "font-size": "clamp(1.15rem, 2vw, 1.5rem)" }}>
                    <BudouX text={title()} />
                </h1>
                <p class="ba-sr-only">
                    <BudouX text={description()} />
                </p>
            </div>

            {/* 何もない大面積メイン色見本ステージ */}
            <section
                aria-label="メイン色見本ビューポート"
                style={{
                    position: isExpandedViewport() ? "fixed" : "relative",
                    inset: isExpandedViewport() ? "0" : "auto",
                    "z-index": isExpandedViewport() ? 60 : "auto",
                    "min-height": isExpandedViewport() ? "100dvh" : "140px",
                    background: currentHex(),
                    color: heroTextColor(),
                    "border-radius": isExpandedViewport() ? "0" : "16px",
                    border: isExpandedViewport() ? "none" : "1px solid var(--ba-border)",
                    padding: "clamp(1rem, 2.5vw, 1.75rem)",
                    "margin-bottom": "0.85rem",
                    display: "flex",
                    "flex-direction": "column",
                    "justify-content": "flex-start",
                    transition: "background-color 0.12s ease",
                    "box-shadow": "var(--ba-shadow-md)",
                }}
            >
                {/* 上段のみ最小限のカラーコード表示＆全画面切替（下側は純粋な色面として空ける） */}
                <div class="ba-flex ba-flex-wrap ba-items-start ba-justify-between ba-gap-3">
                    <div class="ba-flex ba-flex-col ba-gap-1">
                        <span
                            style={{
                                "font-size": "clamp(1.75rem, 4.5vw, 3.25rem)",
                                "font-weight": 800,
                                "line-height": 1.05,
                                "letter-spacing": "-0.02em",
                                "font-family": "var(--ba-font-mono)",
                            }}
                        >
                            {currentHex().toUpperCase()}
                        </span>
                        <span style={{ "font-size": "0.9rem", "font-family": "var(--ba-font-mono)" }}>
                            {rgbString()} · {hslString()} · {cmykString()}
                        </span>
                    </div>

                    <div class="ba-flex ba-flex-wrap ba-gap-2">
                        <Show when={!isExpandedViewport()}>
                            <button
                                type="button"
                                class="ba-btn ba-btn-sm"
                                onClick={() => void copyText(currentHex(), "HEX")}
                            >
                                HEX コピー
                            </button>
                            <button
                                type="button"
                                class="ba-btn ba-btn-sm"
                                onClick={() => void copyText(rgbString(), "RGB")}
                            >
                                RGB コピー
                            </button>
                            <button
                                type="button"
                                class="ba-btn ba-btn-sm"
                                onClick={() => void copyText(hslString(), "HSL")}
                            >
                                HSL コピー
                            </button>
                        </Show>
                        <button
                            type="button"
                            class="ba-btn ba-btn-sm"
                            onClick={() => setIsExpandedViewport((v) => !v)}
                        >
                            {isExpandedViewport() ? "通常表示に戻す" : "全画面で色見本を見る"}
                        </button>
                    </div>
                </div>
            </section>

            {/* 色指定・操作パネル（色見本ステージの外に配置して色面の広さを確保） */}
            <Show when={!isExpandedViewport()}>
                <section
                    aria-label="カラー指定とパレット操作"
                    class="ba-card ba-mb-4"
                    style={{
                        padding: "0.9rem 1rem",
                        display: "flex",
                        "flex-direction": "column",
                        gap: "0.75rem",
                    }}
                >
                    <div class="ba-flex ba-flex-wrap ba-items-center ba-gap-3">
                        <label class="ba-flex ba-items-center ba-gap-2 ba-text-xs">
                            <span class="ba-sr-only">カラーピッカーで色を選択</span>
                            <input
                                ref={colorInputRef}
                                type="color"
                                aria-label="カラーピッカーで色を選択"
                                value={currentHex()}
                                onInput={(e) => applyHex(e.currentTarget.value)}
                                style={{
                                    width: "46px",
                                    height: "38px",
                                    border: "1px solid var(--ba-border)",
                                    "border-radius": "8px",
                                    padding: "2px",
                                    cursor: "pointer",
                                }}
                            />
                        </label>
                        <button
                            type="button"
                            class="ba-btn ba-btn-ghost ba-btn-sm"
                            onClick={openNativeColorPicker}
                        >
                            OS標準ピッカー
                        </button>
                        <div class="ba-flex-1" style={{ "min-width": "180px" }}>
                            <input
                                type="text"
                                class="ba-input ba-w-full"
                                aria-label="カラーコード入力 (HEX / RGB / HSL)"
                                placeholder="#4338ca / rgb(67,56,202) / hsl(245,58%,51%)"
                                value={colorTextInput()}
                                onInput={(e) => handleTextCodeInput(e.currentTarget.value)}
                            />
                        </div>
                        <button
                            type="button"
                            class="ba-btn ba-btn-primary ba-btn-sm"
                            onClick={addCurrentToSaved}
                        >
                            + 色見本に追加
                        </button>
                    </div>

                    <div class="ba-flex ba-flex-wrap ba-items-center ba-gap-4">
                        <div style={{ position: "relative", width: "112px", height: "112px", "flex-shrink": 0 }}>
                            <canvas
                                ref={wheelCanvasRef}
                                width={112}
                                height={112}
                                aria-label="色相環カラーホイール"
                                onPointerDown={(e) => {
                                    isDraggingWheel = true;
                                    try {
                                        e.currentTarget.setPointerCapture?.(e.pointerId);
                                    } catch {
                                        // ignore synthetic pointer events without active pointerId
                                    }
                                    pickColorFromWheel(e.clientX, e.clientY);
                                }}
                                onPointerMove={(e) => {
                                    if (!isDraggingWheel) return;
                                    pickColorFromWheel(e.clientX, e.clientY);
                                }}
                                onPointerUp={() => {
                                    isDraggingWheel = false;
                                }}
                                onPointerCancel={() => {
                                    isDraggingWheel = false;
                                }}
                                style={{
                                    width: "112px",
                                    height: "112px",
                                    "border-radius": "9999px",
                                    cursor: "crosshair",
                                    "touch-action": "none",
                                    border: "1px solid var(--ba-border)",
                                }}
                            />
                        </div>
                        <div class="ba-flex ba-flex-col ba-gap-2 ba-flex-1" style={{ "min-width": "200px" }}>
                            <label class="ba-flex ba-items-center ba-gap-2 ba-text-xs">
                                <span style={{ width: "68px" }}>色相 H: {hsl().h}°</span>
                                <input
                                    type="range"
                                    aria-label="色相 (Hue)"
                                    class="ba-flex-1"
                                    min="0"
                                    max="360"
                                    value={hsl().h}
                                    onInput={(e) => updateHslChannel("h", Number(e.currentTarget.value))}
                                />
                            </label>
                            <label class="ba-flex ba-items-center ba-gap-2 ba-text-xs">
                                <span style={{ width: "68px" }}>彩度 S: {hsl().s}%</span>
                                <input
                                    type="range"
                                    aria-label="彩度 (Saturation)"
                                    class="ba-flex-1"
                                    min="0"
                                    max="100"
                                    value={hsl().s}
                                    onInput={(e) => updateHslChannel("s", Number(e.currentTarget.value))}
                                />
                            </label>
                            <label class="ba-flex ba-items-center ba-gap-2 ba-text-xs">
                                <span style={{ width: "68px" }}>明度 L: {hsl().l}%</span>
                                <input
                                    type="range"
                                    aria-label="明度 (Lightness)"
                                    class="ba-flex-1"
                                    min="0"
                                    max="100"
                                    value={hsl().l}
                                    onInput={(e) => updateHslChannel("l", Number(e.currentTarget.value))}
                                />
                            </label>
                        </div>
                    </div>

                    <div class="ba-flex ba-flex-wrap ba-items-center ba-justify-between ba-gap-2">
                        <div class="ba-flex ba-flex-wrap ba-items-center ba-gap-1.5">
                            <span class="ba-text-xs ba-text-muted" style={{ "margin-right": "0.25rem" }}>
                                パレット:
                            </span>
                            <For each={QUICK_PALETTE_COLORS}>
                                {(item) => (
                                    <button
                                        type="button"
                                        aria-label={`${item.name} (${item.hex}) を選択`}
                                        onClick={() => applyHex(item.hex)}
                                        style={{
                                            width: "26px",
                                            height: "26px",
                                            "border-radius": "6px",
                                            background: item.hex,
                                            border:
                                                currentHex() === item.hex
                                                    ? "2px solid var(--ba-primary)"
                                                    : "1px solid var(--ba-border-strong)",
                                            cursor: "pointer",
                                            padding: 0,
                                        }}
                                    />
                                )}
                            </For>
                        </div>

                        <Show when={errorMessage()}>
                            <p role="alert" class="ba-text-xs" style={{ color: "#dc2626", margin: 0 }}>
                                {errorMessage()}
                            </p>
                        </Show>
                        <Show when={statusMessage() && !errorMessage()}>
                            <p class="ba-text-xs ba-text-muted" style={{ margin: 0 }}>
                                {statusMessage()}
                            </p>
                        </Show>
                    </div>
                </section>
            </Show>

            {/* WCAG コントラスト確認 */}
            <section class="ba-card ba-mb-4" aria-label="WCAGコントラスト比チェック">
                <div class="ba-card-body ba-flex ba-flex-col ba-gap-3">
                    <h2 class="ba-text-base ba-font-semibold" style={{ margin: 0 }}>
                        1. 文字コントラスト比 (WCAG 2.1)
                    </h2>
                    <div class="ba-grid ba-gap-3" style={{ "grid-template-columns": "repeat(auto-fit, minmax(220px, 1fr))" }}>
                        <div
                            style={{
                                background: "#ffffff",
                                border: "1px solid #cbd5e1",
                                "border-radius": "8px",
                                padding: "0.75rem",
                            }}
                        >
                            <div class="ba-text-xs" style={{ color: "#334155" }}>
                                白背景との対比: <strong>{contrastOnWhite()}:1</strong>
                            </div>
                            <svg
                                viewBox="0 0 220 26"
                                style={{ width: "100%", "max-width": "220px", height: "26px", display: "block" }}
                                role="img"
                                aria-label={`白背景に ${currentHex()} の文字サンプル`}
                            >
                                <text x="0" y="19" font-size="14" font-weight="600" fill={currentHex()}>
                                    サンプル文字 Aa あいう
                                </text>
                            </svg>
                            <div class="ba-text-xs" style={{ color: "#475569" }}>
                                {getWcagBadge(contrastOnWhite())}
                            </div>
                        </div>
                        <div
                            style={{
                                background: "#000000",
                                border: "1px solid #334155",
                                "border-radius": "8px",
                                padding: "0.75rem",
                            }}
                        >
                            <div class="ba-text-xs" style={{ color: "#e2e8f0" }}>
                                黒背景との対比: <strong>{contrastOnBlack()}:1</strong>
                            </div>
                            <svg
                                viewBox="0 0 220 26"
                                style={{ width: "100%", "max-width": "220px", height: "26px", display: "block" }}
                                role="img"
                                aria-label={`黒背景に ${currentHex()} の文字サンプル`}
                            >
                                <text x="0" y="19" font-size="14" font-weight="600" fill={currentHex()}>
                                    サンプル文字 Aa あいう
                                </text>
                            </svg>
                            <div class="ba-text-xs" style={{ color: "#cbd5e1" }}>
                                {getWcagBadge(contrastOnBlack())}
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* 10段階シェード色見本 */}
            <section class="ba-card ba-mb-4" aria-label="明度・彩度グラデーション色見本">
                <div class="ba-card-body ba-flex ba-flex-col ba-gap-3">
                    <div class="ba-flex ba-flex-wrap ba-items-center ba-justify-between ba-gap-2">
                        <h2 class="ba-text-base ba-font-semibold" style={{ margin: 0 }}>
                            2. トーン・明度別色見本 (50〜900)
                        </h2>
                        <button
                            type="button"
                            class="ba-btn ba-btn-ghost ba-btn-sm"
                            onClick={() => void copyText(formatCssVariables(shades()), "CSS変数")}
                        >
                            CSS変数をコピー
                        </button>
                    </div>

                    <div
                        class="ba-grid ba-gap-2"
                        style={{ "grid-template-columns": "repeat(auto-fit, minmax(84px, 1fr))" }}
                    >
                        <For each={shades()}>
                            {(swatch) => (
                                <button
                                    type="button"
                                    aria-label={`トーン ${swatch.step}: ${swatch.hex} を選択`}
                                    onClick={() => applyHex(swatch.hex)}
                                    style={{
                                        background: swatch.hex,
                                        color: swatch.textColor,
                                        border: "1px solid rgba(148, 163, 184, 0.4)",
                                        "border-radius": "8px",
                                        padding: "0.65rem 0.4rem",
                                        display: "flex",
                                        "flex-direction": "column",
                                        "align-items": "center",
                                        gap: "0.2rem",
                                        cursor: "pointer",
                                    }}
                                >
                                    <span class="ba-text-xs ba-font-bold">{swatch.step}</span>
                                    <span class="ba-text-xs" style={{ "font-family": "var(--ba-font-mono)" }}>
                                        {swatch.hex}
                                    </span>
                                </button>
                            )}
                        </For>
                    </div>
                </div>
            </section>

            {/* 配色ハーモニー */}
            <section class="ba-card ba-mb-4" aria-label="配色ハーモニー見本">
                <div class="ba-card-body ba-flex ba-flex-col ba-gap-3">
                    <h2 class="ba-text-base ba-font-semibold" style={{ margin: 0 }}>
                        3. 配色ハーモニー見本
                    </h2>

                    <div class="ba-grid ba-gap-3" style={{ "grid-template-columns": "repeat(auto-fit, minmax(240px, 1fr))" }}>
                        <For each={harmonies()}>
                            {(group) => (
                                <div
                                    style={{
                                        border: "1px solid var(--ba-border)",
                                        "border-radius": "10px",
                                        padding: "0.75rem",
                                    }}
                                >
                                    <h3 class="ba-text-xs ba-font-semibold ba-mb-2" style={{ margin: "0 0 0.5rem" }}>
                                        {group.name}
                                    </h3>
                                    <div class="ba-flex ba-gap-2">
                                        <For each={group.colors}>
                                            {(item) => (
                                                <button
                                                    type="button"
                                                    aria-label={`${group.name} ${item.label} (${item.hex})`}
                                                    onClick={() => applyHex(item.hex)}
                                                    class="ba-flex-1"
                                                    style={{
                                                        background: item.hex,
                                                        color: item.textColor,
                                                        border: "1px solid rgba(148, 163, 184, 0.4)",
                                                        "border-radius": "6px",
                                                        padding: "0.55rem 0.25rem",
                                                        display: "flex",
                                                        "flex-direction": "column",
                                                        "align-items": "center",
                                                        gap: "0.15rem",
                                                        cursor: "pointer",
                                                    }}
                                                >
                                                    <span class="ba-text-xs">{item.label}</span>
                                                    <span class="ba-text-xs" style={{ "font-family": "var(--ba-font-mono)" }}>
                                                        {item.hex}
                                                    </span>
                                                </button>
                                            )}
                                        </For>
                                    </div>
                                </div>
                            )}
                        </For>
                    </div>
                </div>
            </section>

            {/* マイ色見本帳 */}
            <section class="ba-card ba-mb-4" aria-label="マイ色見本帳">
                <div class="ba-card-body ba-flex ba-flex-col ba-gap-3">
                    <div class="ba-flex ba-flex-wrap ba-items-center ba-justify-between ba-gap-2">
                        <h2 class="ba-text-base ba-font-semibold" style={{ margin: 0 }}>
                            4. マイ色見本帳（{savedSwatches().length}色）
                        </h2>
                        <Show when={savedSwatches().length > 0}>
                            <button
                                type="button"
                                class="ba-btn ba-btn-ghost ba-btn-sm"
                                onClick={() => void copyText(JSON.stringify(savedSwatches(), null, 2), "パレットJSON")}
                            >
                                JSONコピー
                            </button>
                        </Show>
                    </div>

                    <Show
                        when={savedSwatches().length > 0}
                        fallback={<p class="ba-text-xs ba-text-muted">「+ 色見本に追加」から好きな色を保存して並べられます。</p>}
                    >
                        <div class="ba-flex ba-flex-wrap ba-gap-2">
                            <For each={savedSwatches()}>
                                {(hex) => (
                                    <div
                                        style={{
                                            display: "flex",
                                            "align-items": "center",
                                            gap: "0.35rem",
                                            padding: "0.3rem 0.45rem",
                                            "border-radius": "8px",
                                            border: "1px solid var(--ba-border)",
                                        }}
                                    >
                                        <button
                                            type="button"
                                            aria-label={`保存色 ${hex} を呼び出す`}
                                            onClick={() => applyHex(hex)}
                                            style={{
                                                display: "flex",
                                                "align-items": "center",
                                                gap: "0.35rem",
                                                background: "transparent",
                                                border: "none",
                                                cursor: "pointer",
                                                padding: 0,
                                            }}
                                        >
                                            <span
                                                aria-hidden="true"
                                                style={{
                                                    width: "18px",
                                                    height: "18px",
                                                    "border-radius": "4px",
                                                    background: hex,
                                                    border: "1px solid rgba(148, 163, 184, 0.5)",
                                                    display: "inline-block",
                                                }}
                                            />
                                            <span class="ba-text-xs" style={{ "font-family": "var(--ba-font-mono)" }}>
                                                {hex}
                                            </span>
                                        </button>
                                        <button
                                            type="button"
                                            class="ba-btn ba-btn-ghost ba-btn-xs"
                                            aria-label={`${hex} を色見本帳から削除`}
                                            onClick={() => removeSavedSwatch(hex)}
                                        >
                                            ×
                                        </button>
                                    </div>
                                )}
                            </For>
                        </div>
                    </Show>
                </div>
            </section>

            <AdSense />
        </div>
    );
}
