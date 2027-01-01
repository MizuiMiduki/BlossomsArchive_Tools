import { createMemo, createSignal, For, onSettled } from "solid-js";
import { SimpleToolLayout, SnsShareIconBar } from "../components/SimpleToolLayout";
import { usePageI18n } from "../i18n/index";
import { trackEvent } from "../utils/analytics";
import { playPageEntrance } from "../utils/animations";
import {
    clampAreaValue,
    convertRoomArea,
    TATAMI_SQM_MAP,
    type RoomAreaUnit,
    type TatamiStandard,
} from "../utils/roomSizeCalculator";
import { buildSnsShareLinks } from "../utils/snsShare";

const FURNITURE_ITEMS = [
    { id: "bed-single", label: "シングルベッド (2.0㎡)", sqm: 2.0 },
    { id: "bed-double", label: "ダブルベッド (2.8㎡)", sqm: 2.8 },
    { id: "desk", label: "デスク+椅子 (1.2㎡)", sqm: 1.2 },
    { id: "sofa", label: "2人掛けソファ (1.5㎡)", sqm: 1.5 },
];

export default function RoomSizeCalculator() {
    let containerRef: HTMLDivElement | undefined;

    const { title, description } = usePageI18n("/room-size-calculator", {
        defaultTitle: "畳・平米(㎡)・坪 換算＆間取り計算機",
        defaultDescription:
            "部屋の広さ（畳・平米㎡・坪）を江戸間・京間・不動産標準ごとに相互換算し、ベッドやデスクを置いた後の有効スペースも即座に計算できる無料引っ越しツールです。",
    });

    const [areaInput, setAreaInput] = createSignal("8");
    const [unit, setUnit] = createSignal<RoomAreaUnit>("tatami");
    const [standard, setStandard] = createSignal<TatamiStandard>("fudosan");
    const [selectedFurniture, setSelectedFurniture] = createSignal<string[]>(["bed-single", "desk"]);
    const [copied, setCopied] = createSignal(false);

    onSettled(() => {
        if (containerRef) playPageEntrance(containerRef);
    });

    const areaVal = createMemo(() => {
        const raw = areaInput().trim();
        return raw === "" ? 0 : clampAreaValue(Number(raw));
    });

    const furnitureSqm = createMemo(() =>
        FURNITURE_ITEMS.filter((f) => selectedFurniture().includes(f.id)).reduce(
            (sum, f) => sum + f.sqm,
            0,
        ),
    );

    const result = createMemo(() =>
        convertRoomArea(areaVal(), unit(), standard(), furnitureSqm()),
    );

    const shareLinks = createMemo(() =>
        buildSnsShareLinks(`${title()} | BlossomsArchive Tools`, "/room-size-calculator/"),
    );

    const toggleFurniture = (id: string) => {
        setSelectedFurniture((prev) =>
            prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
        );
    };

    const handleCopy = async () => {
        const r = result();
        const text = `${r.tatami.toFixed(1)}畳 = ${r.sqm.toFixed(2)}㎡ = ${r.tsubo.toFixed(2)}坪 (家具除く有効スペース: ${r.freeSqm.toFixed(2)}㎡ / ${r.freeTatami.toFixed(1)}畳)`;
        try {
            await navigator.clipboard.writeText(text);
            setCopied(true);
            trackEvent("tool_copy", { tool: "room-size-calculator" });
            window.setTimeout(() => setCopied(false), 1800);
        } catch {
            // ignore clipboard errors
        }
    };

    return (
        <SimpleToolLayout
            containerRef={(el) => {
                containerRef = el;
            }}
            toolPath="/room-size-calculator"
            nextActions={[
                { label: "単位変換ツール", href: "/unit-converter/" },
                { label: "電気代・消費電力コスト計算機", href: "/electricity-calculator/" },
                { label: "ローン返済・金利シミュレーター", href: "/loan-calculator/" },
            ]}
            title={title()}
            description={description()}
            preview={
                <section class="ba-card" aria-label="間取り面積換算結果">
                    <div class="ba-card-body ba-stack-4">
                        <div class="ba-surface-muted ba-stack-1" style={{ padding: "1.1rem", "border-radius": "var(--ba-radius-sm)" }}>
                            <div class="ba-text-xs ba-text-muted">換算結果</div>
                            <div class="ba-mono ba-font-black ba-text-primary" style={{ "font-size": "1.85rem" }} data-testid="room-sqm">
                                {result().sqm.toFixed(2)} ㎡（{result().tatami.toFixed(1)} 畳）
                            </div>
                            <div class="ba-text-xs ba-text-muted ba-mono" data-testid="room-tsubo">
                                {result().tsubo.toFixed(2)} 坪 / 家具配置後の残り: {result().freeSqm.toFixed(2)} ㎡（{result().freeTatami.toFixed(1)} 畳）
                            </div>
                        </div>

                        <div class="ba-flex ba-flex-wrap ba-gap-2 ba-items-center">
                            <button
                                type="button"
                                class="ba-btn ba-btn--primary ba-btn--sm"
                                onClick={handleCopy}
                            >
                                {copied() ? "コピーしました" : "結果をコピー"}
                            </button>
                            <SnsShareIconBar links={shareLinks()} />
                        </div>
                    </div>
                </section>
            }
            controls={
                <section class="ba-card" aria-label="広さと家具設定">
                    <div class="ba-card-body ba-stack-4">
                        <div class="ba-stack-1">
                            <label class="ba-label" for="room-area">部屋の広さ</label>
                            <input
                                id="room-area"
                                type="number"
                                min="0"
                                step="any"
                                class="ba-input ba-mono"
                                value={areaInput()}
                                onInput={(e) => setAreaInput(e.currentTarget.value)}
                            />
                            <div class="ba-flex ba-flex-wrap ba-gap-1">
                                <For each={[
                                    { label: "畳", val: "tatami" as RoomAreaUnit },
                                    { label: "㎡ (平米)", val: "sqm" as RoomAreaUnit },
                                    { label: "坪", val: "tsubo" as RoomAreaUnit },
                                ]}>
                                    {(u) => (
                                        <button
                                            type="button"
                                            class={`ba-btn ba-btn--xs ${unit() === u.val ? "ba-btn--primary" : "ba-btn--outline"}`}
                                            onClick={() => setUnit(u.val)}
                                        >
                                            {u.label}
                                        </button>
                                    )}
                                </For>
                            </div>
                        </div>

                        <div class="ba-stack-1">
                            <span class="ba-label">置く予定の家具（有効スペース確認）</span>
                            <div class="ba-flex ba-flex-wrap ba-gap-1">
                                <For each={FURNITURE_ITEMS}>
                                    {(f) => (
                                        <button
                                            type="button"
                                            class={`ba-btn ba-btn--xs ${selectedFurniture().includes(f.id) ? "ba-btn--primary" : "ba-btn--outline"}`}
                                            onClick={() => toggleFurniture(f.id)}
                                        >
                                            {f.label}
                                        </button>
                                    )}
                                </For>
                            </div>
                        </div>

                        <details class="ba-details">
                            <summary>詳細設定（畳の規格：江戸間・京間等）</summary>
                            <div class="ba-flex ba-flex-wrap ba-gap-1" style={{ "padding-top": "0.75rem" }}>
                                <For each={Object.keys(TATAMI_SQM_MAP) as TatamiStandard[]}>
                                    {(key) => (
                                        <button
                                            type="button"
                                            class={`ba-btn ba-btn--xs ${standard() === key ? "ba-btn--primary" : "ba-btn--outline"}`}
                                            onClick={() => setStandard(key)}
                                        >
                                            {TATAMI_SQM_MAP[key].label}
                                        </button>
                                    )}
                                </For>
                            </div>
                        </details>
                    </div>
                </section>
            }
        />
    );
}
