import { For, Show, createMemo, createSignal, onSettled } from "solid-js";
import { SimpleToolLayout } from "../components/SimpleToolLayout";
import { usePageI18n } from "../i18n/index";
import { playPageEntrance } from "../utils/animations";
import {
    PAPER_SIZES,
    UNIT_CATEGORIES,
    convertUnitValue,
    formatConvertedNumber,
    type UnitCategoryId,
} from "../utils/unitConverter";

export default function UnitConverter() {
    const { title, description } = usePageI18n("/unit-converter", {
        defaultTitle: "単位・紙サイズ一括変換",
        defaultDescription:
            "長さ・重さ・データ容量(KB/MB/GB/KiB/MiB)・温度・面積(坪/畳)・A4/B5/L判など紙サイズ一覧をワンタップで一括換算できる無料Webツールです。",
    });

    let containerRef: HTMLDivElement | undefined;
    const [categoryId, setCategoryId] = createSignal<UnitCategoryId>("length");
    const [inputValue, setInputValue] = createSignal("1");
    const [fromUnitId, setFromUnitId] = createSignal("m");
    const [copiedId, setCopiedId] = createSignal("");

    onSettled(() => {
        if (containerRef) playPageEntrance(containerRef, ".ba-card");
    });

    const activeCategory = createMemo(
        () => UNIT_CATEGORIES.find((c) => c.id === categoryId()) || UNIT_CATEGORIES[0],
    );

    const handleCategorySelect = (nextId: UnitCategoryId) => {
        setCategoryId(nextId);
        const cat = UNIT_CATEGORIES.find((c) => c.id === nextId);
        if (cat && cat.units.length > 0) {
            const defaultUnit =
                nextId === "length"
                    ? "m"
                    : nextId === "css"
                      ? "px"
                      : nextId === "weight"
                      ? "kg"
                      : nextId === "data"
                        ? "GB"
                        : nextId === "area"
                          ? "m2"
                          : cat.units[0].id;
            setFromUnitId(defaultUnit);
        }
    };

    const numericInput = createMemo(() => {
        const parsed = Number(inputValue());
        return Number.isFinite(parsed) ? parsed : 0;
    });

    const convertedList = createMemo(() => {
        const cat = activeCategory();
        if (cat.id === "paper") return [];
        const val = numericInput();
        const from = fromUnitId();
        return cat.units.map((u) => ({
            ...u,
            result: formatConvertedNumber(convertUnitValue(cat.id, val, from, u.id)),
        }));
    });

    const copyResult = async (id: string, text: string) => {
        try {
            await navigator.clipboard.writeText(text);
            setCopiedId(id);
            window.setTimeout(() => setCopiedId(""), 1500);
        } catch {
            // ignore clipboard errors
        }
    };

    return (
        <SimpleToolLayout
            mobileOrder="controls-first"
            containerRef={(el) => {
                containerRef = el;
            }}
            toolPath="/unit-converter"
            nextActions={[
                { label: "電卓ツール", href: "/calculator/" },
                { label: "日時・タイムゾーン計算", href: "/date-timezone-calculator/" },
                { label: "価格・単価比較", href: "/price-compare/" },
            ]}
            title={title()}
            description={description()}
            preview={
                <section class="ba-card" aria-label="換算結果一覧">
                    <div class="ba-card-body" style={{ display: "flex", "flex-direction": "column", gap: "0.75rem" }}>
                        <h2 class="ba-text-base ba-font-semibold">
                            {categoryId() === "paper" ? "紙サイズ・印刷px早見表 (300dpi)" : "一括換算結果"}
                        </h2>

                        <Show
                            when={categoryId() !== "paper"}
                            fallback={
                                <div class="ba-table-wrap">
                                    <table class="ba-table">
                                        <thead>
                                            <tr>
                                                <th>サイズ</th>
                                                <th>寸法 (mm)</th>
                                                <th>300dpi目安</th>
                                                <th>用途</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            <For each={PAPER_SIZES}>
                                                {(p) => (
                                                    <tr>
                                                        <td class="ba-font-bold">{p.name}</td>
                                                        <td class="ba-mono">{p.widthMm} × {p.heightMm}</td>
                                                        <td class="ba-mono">{p.px300Dpi}</td>
                                                        <td>{p.note}</td>
                                                    </tr>
                                                )}
                                            </For>
                                        </tbody>
                                    </table>
                                </div>
                            }
                        >
                            <div style={{ display: "flex", "flex-direction": "column", gap: "0.5rem" }}>
                                <For each={convertedList()}>
                                    {(item) => (
                                        <div
                                            style={{
                                                display: "flex",
                                                "align-items": "center",
                                                "justify-content": "space-between",
                                                gap: "0.5rem",
                                                padding: "0.6rem 0.75rem",
                                                "border-radius": "var(--ba-radius-sm)",
                                                "background-color":
                                                    item.id === fromUnitId() ? "var(--ba-surface-3)" : "var(--ba-surface-2)",
                                                border: "1px solid var(--ba-border)",
                                            }}
                                        >
                                            <span class="ba-text-xs ba-font-semibold">{item.label}</span>
                                            <div class="ba-flex ba-items-center ba-gap-2">
                                                <span class="ba-mono ba-font-bold ba-text-sm">
                                                    {item.result} {item.symbol}
                                                </span>
                                                <button
                                                    type="button"
                                                    class="ba-btn ba-btn--xs ba-btn--outline"
                                                    onClick={() => void copyResult(item.id, item.result)}
                                                >
                                                    {copiedId() === item.id ? "済" : "コピー"}
                                                </button>
                                            </div>
                                        </div>
                                    )}
                                </For>
                            </div>
                        </Show>
                    </div>
                </section>
            }
            controls={
                <section class="ba-card" aria-label="変換設定">
                    <div class="ba-card-body" style={{ display: "flex", "flex-direction": "column", gap: "1.1rem" }}>
                        <div class="ba-stack-2">
                            <div class="ba-text-xs ba-font-bold">カテゴリ</div>
                            <div class="ba-flex ba-flex-wrap ba-gap-1.5" role="group" aria-label="単位カテゴリ">
                                <For each={UNIT_CATEGORIES}>
                                    {(cat) => (
                                        <button
                                            type="button"
                                            class={`ba-btn ba-btn--sm ${
                                                categoryId() === cat.id ? "ba-btn--primary" : "ba-btn--outline"
                                            }`}
                                            onClick={() => handleCategorySelect(cat.id)}
                                        >
                                            {cat.label}
                                        </button>
                                    )}
                                </For>
                            </div>
                        </div>

                        <Show when={categoryId() !== "paper"}>
                            <div class="ba-field">
                                <label class="ba-label" for="unit-input-value">
                                    <span>数値</span>
                                </label>
                                <input
                                    id="unit-input-value"
                                    type="number"
                                    step="any"
                                    class="ba-input ba-mono ba-text-lg"
                                    value={inputValue()}
                                    onInput={(e) => setInputValue(e.currentTarget.value)}
                                />
                            </div>

                            <div class="ba-stack-2">
                                <div class="ba-text-xs ba-font-bold">元の単位</div>
                                <div class="ba-flex ba-flex-wrap ba-gap-1.5" role="group" aria-label="元の単位">
                                    <For each={activeCategory().units}>
                                        {(u) => (
                                            <button
                                                type="button"
                                                class={`ba-btn ba-btn--sm ${
                                                    fromUnitId() === u.id ? "ba-btn--primary" : "ba-btn--outline"
                                                }`}
                                                onClick={() => setFromUnitId(u.id)}
                                            >
                                                {u.label} ({u.symbol})
                                            </button>
                                        )}
                                    </For>
                                </div>
                            </div>
                        </Show>
                    </div>
                </section>
            }
        />
    );
}
