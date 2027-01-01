import { createMemo, createSignal, For, onSettled } from "solid-js";
import { SimpleToolLayout, SnsShareIconBar } from "../components/SimpleToolLayout";
import { usePageI18n } from "../i18n/index";
import { trackEvent } from "../utils/analytics";
import { playPageEntrance } from "../utils/animations";
import { calculateDriveCost, clampDriveNumber } from "../utils/fuelCalculator";
import { buildSnsShareLinks } from "../utils/snsShare";

export default function FuelCalculator() {
    let containerRef: HTMLDivElement | undefined;

    const { title, description } = usePageI18n("/fuel-calculator", {
        defaultTitle: "ガソリン代・燃費・ドライブ費用計算機",
        defaultDescription:
            "走行距離(km)・車の燃費(km/L)・ガソリン単価(円/L)と高速道路料金から、ガソリン代・必要給油量・ドライブ総額・1人あたり割り勘額を即座に計算できる無料ツールです。",
    });

    const [distanceInput, setDistanceInput] = createSignal("120");
    const [efficiencyInput, setEfficiencyInput] = createSignal("15");
    const [priceInput, setPriceInput] = createSignal("175");
    const [tollInput, setTollInput] = createSignal("0");
    const [peopleInput, setPeopleInput] = createSignal("2");
    const [copied, setCopied] = createSignal(false);

    onSettled(() => {
        if (containerRef) playPageEntrance(containerRef);
    });

    const distanceKm = createMemo(() => {
        const raw = distanceInput().trim();
        return raw === "" ? 0 : clampDriveNumber(Number(raw), 1_000_000);
    });
    const efficiencyKmL = createMemo(() => {
        const raw = efficiencyInput().trim();
        return raw === "" ? 0 : clampDriveNumber(Number(raw), 500);
    });
    const gasPrice = createMemo(() => {
        const raw = priceInput().trim();
        return raw === "" ? 0 : clampDriveNumber(Number(raw), 5000);
    });
    const tollYen = createMemo(() => {
        const raw = tollInput().trim();
        return raw === "" ? 0 : clampDriveNumber(Number(raw), 10_000_000);
    });
    const passengers = createMemo(() => {
        const raw = peopleInput().trim();
        return raw === "" ? 1 : Math.max(1, clampDriveNumber(Number(raw), 100));
    });

    const result = createMemo(() =>
        calculateDriveCost(
            distanceKm(),
            efficiencyKmL(),
            gasPrice(),
            tollYen(),
            passengers(),
        ),
    );

    const shareLinks = createMemo(() =>
        buildSnsShareLinks(`${title()} | BlossomsArchive Tools`, "/fuel-calculator/"),
    );

    const handleCopy = async () => {
        const r = result();
        const text = `走行 ${distanceKm()}km (燃費 ${efficiencyKmL()}km/L・単価 ${gasPrice()}円/L) → ガソリン代 ¥${r.fuelCostYen.toLocaleString()} (${r.litersNeeded.toFixed(1)}L) / 高速代込 ¥${r.totalCostYen.toLocaleString()} (${passengers()}人割り: ¥${r.perPersonYen.toLocaleString()}/人)`;
        try {
            await navigator.clipboard.writeText(text);
            setCopied(true);
            trackEvent("tool_copy", { tool: "fuel-calculator" });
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
            toolPath="/fuel-calculator"
            nextActions={[
                { label: "割り勘・傾斜配分 精算計算機", href: "/split-bill-calculator/" },
                { label: "電気代・消費電力コスト計算機", href: "/electricity-calculator/" },
                { label: "単位変換ツール", href: "/unit-converter/" },
            ]}
            title={title()}
            description={description()}
            preview={
                <section class="ba-card" aria-label="ガソリン代計算結果">
                    <div class="ba-card-body ba-stack-4">
                        <div class="ba-surface-muted ba-stack-1" style={{ padding: "1.1rem", "border-radius": "var(--ba-radius-sm)" }}>
                            <div class="ba-text-xs ba-text-muted">ガソリン代目安</div>
                            <div class="ba-mono ba-font-black ba-text-primary" style={{ "font-size": "2rem" }} data-testid="fuel-cost">
                                ¥{result().fuelCostYen.toLocaleString()}
                            </div>
                            <div class="ba-text-xs ba-text-muted ba-mono" data-testid="fuel-liters">
                                必要給油量: {result().litersNeeded.toFixed(2)} L
                            </div>
                        </div>

                        <div class="ba-grid-2 ba-gap-2">
                            <div class="ba-panel" style={{ padding: "0.75rem" }}>
                                <div class="ba-text-xs ba-text-muted">高速代込み総額</div>
                                <div class="ba-mono ba-font-bold ba-text-sm" data-testid="fuel-total">
                                    ¥{result().totalCostYen.toLocaleString()}
                                </div>
                            </div>
                            <div class="ba-panel" style={{ padding: "0.75rem" }}>
                                <div class="ba-text-xs ba-text-muted">1人あたり（{passengers()}人）</div>
                                <div class="ba-mono ba-font-bold ba-text-sm" data-testid="fuel-per-person">
                                    ¥{result().perPersonYen.toLocaleString()}
                                </div>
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
                <section class="ba-card" aria-label="走行距離と燃費設定">
                    <div class="ba-card-body ba-stack-4">
                        <div class="ba-stack-1">
                            <label class="ba-label" for="fuel-distance">走行距離 (km)</label>
                            <input
                                id="fuel-distance"
                                type="number"
                                min="0"
                                step="any"
                                class="ba-input ba-mono"
                                value={distanceInput()}
                                onInput={(e) => setDistanceInput(e.currentTarget.value)}
                            />
                            <div class="ba-flex ba-flex-wrap ba-gap-1">
                                <For each={[50, 100, 120, 300, 500]}>
                                    {(km) => (
                                        <button
                                            type="button"
                                            class={`ba-btn ba-btn--xs ${distanceKm() === km ? "ba-btn--primary" : "ba-btn--outline"}`}
                                            onClick={() => setDistanceInput(String(km))}
                                        >
                                            {km}km
                                        </button>
                                    )}
                                </For>
                            </div>
                        </div>

                        <div class="ba-grid-2 ba-gap-2">
                            <div class="ba-stack-1">
                                <label class="ba-label" for="fuel-efficiency">燃費 (km/L)</label>
                                <input
                                    id="fuel-efficiency"
                                    type="number"
                                    min="0"
                                    step="0.5"
                                    class="ba-input ba-mono"
                                    value={efficiencyInput()}
                                    onInput={(e) => setEfficiencyInput(e.currentTarget.value)}
                                />
                            </div>
                            <div class="ba-stack-1">
                                <label class="ba-label" for="fuel-price">ガソリン単価 (円/L)</label>
                                <input
                                    id="fuel-price"
                                    type="number"
                                    min="0"
                                    class="ba-input ba-mono"
                                    value={priceInput()}
                                    onInput={(e) => setPriceInput(e.currentTarget.value)}
                                />
                            </div>
                        </div>

                        <details class="ba-details">
                            <summary>詳細設定（高速料金・乗車人数）</summary>
                            <div class="ba-grid-2 ba-gap-2" style={{ "padding-top": "0.75rem" }}>
                                <div class="ba-stack-1">
                                    <label class="ba-label" for="fuel-toll">高速道路料金 (円)</label>
                                    <input
                                        id="fuel-toll"
                                        type="number"
                                        min="0"
                                        class="ba-input ba-mono"
                                        value={tollInput()}
                                        onInput={(e) => setTollInput(e.currentTarget.value)}
                                    />
                                </div>
                                <div class="ba-stack-1">
                                    <label class="ba-label" for="fuel-people">割り勘人数 (人)</label>
                                    <input
                                        id="fuel-people"
                                        type="number"
                                        min="1"
                                        class="ba-input ba-mono"
                                        value={peopleInput()}
                                        onInput={(e) => setPeopleInput(e.currentTarget.value)}
                                    />
                                </div>
                            </div>
                        </details>
                    </div>
                </section>
            }
        />
    );
}
