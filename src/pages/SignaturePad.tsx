import { For, Show, createEffect, createSignal, onSettled } from "solid-js";
import { SimpleToolLayout } from "../components/SimpleToolLayout";
import ToolIcon from "../components/ToolIcon";
import { usePageI18n } from "../i18n/index";
import { playPageEntrance } from "../utils/animations";
import {
    SIGNATURE_INK_COLORS,
    clampSignatureNumber,
    computeSignatureBounds,
    renderSignatureStrokes,
    type SignatureStroke,
} from "../utils/signaturePad";
import { downloadBlobAsFile } from "../utils/snsShare";
import { trackEvent } from "../utils/analytics";

const CANVAS_W = 720;
const CANVAS_H = 360;

export default function SignaturePad() {
    const { title, description } = usePageI18n("/signature-pad", {
        defaultTitle: "電子署名・透過サイン画像メーカー",
        defaultDescription:
            "マウスや指で書いた手書きサインを背景透過PNGとしてブラウザ完結で作成・保存できる無料ツールです。インク色や線の太さ変更、余白トリミングにも対応します。",
    });

    let containerRef: HTMLDivElement | undefined;
    let canvasRef: HTMLCanvasElement | undefined;
    let activeStroke: SignatureStroke | null = null;

    const [strokes, setStrokes] = createSignal<SignatureStroke[]>([]);
    const [inkColor, setInkColor] = createSignal("#111827");
    const [lineWidth, setLineWidth] = createSignal(5);
    const [transparentExport, setTransparentExport] = createSignal(true);
    const [trimOutput, setTrimOutput] = createSignal(true);
    const [statusMessage, setStatusMessage] = createSignal("");

    onSettled(() => {
        if (containerRef) playPageEntrance(containerRef, ".ba-card");
    });

    const redrawCanvas = (list: SignatureStroke[]) => {
        if (!canvasRef) return;
        const ctx = canvasRef.getContext("2d");
        if (!ctx) return;
        renderSignatureStrokes(ctx, list, CANVAS_W, CANVAS_H, null);
    };

    createEffect(
        () => strokes(),
        (list) => redrawCanvas(list),
    );

    const getCanvasPoint = (e: PointerEvent): { x: number; y: number } | null => {
        if (!canvasRef) return null;
        const rect = canvasRef.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) return null;
        return {
            x: ((e.clientX - rect.left) / rect.width) * CANVAS_W,
            y: ((e.clientY - rect.top) / rect.height) * CANVAS_H,
        };
    };

    const handlePointerDown = (e: PointerEvent) => {
        const pt = getCanvasPoint(e);
        if (!pt || !canvasRef) return;
        canvasRef.setPointerCapture?.(e.pointerId);
        activeStroke = {
            points: [pt],
            color: inkColor(),
            width: lineWidth(),
        };
        setStrokes((prev) => [...prev, activeStroke!]);
    };

    const handlePointerMove = (e: PointerEvent) => {
        if (!activeStroke) return;
        const pt = getCanvasPoint(e);
        if (!pt) return;
        activeStroke.points.push(pt);
        redrawCanvas(strokes());
    };

    const handlePointerUp = () => {
        activeStroke = null;
    };

    const handleUndo = () => {
        setStrokes((prev) => prev.slice(0, -1));
    };

    const handleClear = () => {
        setStrokes([]);
        setStatusMessage("");
    };

    const handleDownloadPng = async () => {
        const list = strokes();
        if (list.length === 0) return;

        const bounds = trimOutput() ? computeSignatureBounds(list, 16) : null;
        const outW = bounds ? bounds.width : CANVAS_W;
        const outH = bounds ? bounds.height : CANVAS_H;

        const outCanvas = document.createElement("canvas");
        outCanvas.width = outW;
        outCanvas.height = outH;
        const ctx = outCanvas.getContext("2d");
        if (!ctx) return;

        const shifted = bounds
            ? list.map((s) => ({
                  ...s,
                  points: s.points.map((p) => ({
                      x: p.x - bounds.minX,
                      y: p.y - bounds.minY,
                  })),
              }))
            : list;

        renderSignatureStrokes(
            ctx,
            shifted,
            outW,
            outH,
            transparentExport() ? null : "#ffffff",
        );

        const blob = await new Promise<Blob | null>((resolve) =>
            outCanvas.toBlob((b) => resolve(b), "image/png"),
        );
        if (!blob) return;
        downloadBlobAsFile(blob, "signature.png");
        trackEvent("tool_download", { tool: "/signature-pad", format: "png" });
        setStatusMessage(`signature.png (${outW}×${outH}px) を保存しました。`);
    };

    return (
        <SimpleToolLayout
            containerRef={(el) => {
                containerRef = el;
            }}
            toolPath="/signature-pad"
            nextActions={[
                { label: "透過画像・背景追加", href: "/transparent-bg/" },
                { label: "PDFツール", href: "/pdf-studio/" },
                { label: "履歴書・職務経歴書", href: "/resume-builder/" },
            ]}
            title={title()}
            description={description()}
            preview={
                <section class="ba-card" aria-label="サイン手書きパッド">
                    <div class="ba-card-body" style={{ display: "flex", "flex-direction": "column", gap: "0.9rem" }}>
                        <div class="ba-flex ba-items-center ba-justify-between ba-gap-2">
                            <h2 class="ba-text-base ba-font-semibold">サイン記入エリア</h2>
                            <div class="ba-flex ba-gap-1.5">
                                <button
                                    type="button"
                                    class="ba-btn ba-btn--xs ba-btn--outline"
                                    disabled={strokes().length === 0}
                                    onClick={handleUndo}
                                >
                                    1画戻す
                                </button>
                                <button
                                    type="button"
                                    class="ba-btn ba-btn--xs ba-btn--outline"
                                    disabled={strokes().length === 0}
                                    onClick={handleClear}
                                >
                                    全消去
                                </button>
                            </div>
                        </div>

                        <div
                            style={{
                                "border-radius": "var(--ba-radius)",
                                border: "1.5px dashed var(--ba-border-strong)",
                                "background-color": "#ffffff",
                                overflow: "hidden",
                            }}
                        >
                            <canvas
                                ref={canvasRef}
                                width={CANVAS_W}
                                height={CANVAS_H}
                                aria-label="手書きサインキャンバス"
                                onPointerDown={handlePointerDown}
                                onPointerMove={handlePointerMove}
                                onPointerUp={handlePointerUp}
                                onPointerCancel={handlePointerUp}
                                style={{
                                    width: "100%",
                                    height: "auto",
                                    display: "block",
                                    "touch-action": "none",
                                    cursor: "crosshair",
                                }}
                            />
                        </div>

                        <Show when={statusMessage()}>
                            <div role="status" class="ba-alert ba-alert--info">{statusMessage()}</div>
                        </Show>

                        <button
                            type="button"
                            class="ba-btn ba-btn--primary ba-btn--lg ba-w-full"
                            disabled={strokes().length === 0}
                            onClick={() => void handleDownloadPng()}
                        >
                            <ToolIcon name="download" class="w-4 h-4" />
                            {transparentExport() ? "透過PNGを保存" : "白背景PNGを保存"}
                        </button>
                    </div>
                </section>
            }
            controls={
                <section class="ba-card" aria-label="ペン・書き出し設定">
                    <div class="ba-card-body" style={{ display: "flex", "flex-direction": "column", gap: "1.1rem" }}>
                        <div class="ba-stack-2">
                            <div class="ba-text-xs ba-font-bold">インク色</div>
                            <div class="ba-flex ba-flex-wrap ba-gap-1.5" role="group" aria-label="インク色">
                                <For each={SIGNATURE_INK_COLORS}>
                                    {(ink) => (
                                        <button
                                            type="button"
                                            class={`ba-btn ba-btn--sm ${
                                                inkColor() === ink.hex ? "ba-btn--primary" : "ba-btn--outline"
                                            }`}
                                            onClick={() => setInkColor(ink.hex)}
                                        >
                                            {ink.label}
                                        </button>
                                    )}
                                </For>
                            </div>
                        </div>

                        <label class="ba-flex ba-flex-col ba-gap-1 ba-text-xs">
                            <span class="ba-font-bold">ペンの太さ ({lineWidth()} px)</span>
                            <input
                                type="range"
                                aria-label="ペンの太さ"
                                class="ba-range"
                                min="2"
                                max="16"
                                step="1"
                                value={lineWidth()}
                                onInput={(e) =>
                                    setLineWidth(clampSignatureNumber(Number(e.currentTarget.value), 2, 16, 5))
                                }
                            />
                        </label>

                        <div class="ba-stack-2">
                            <div class="ba-text-xs ba-font-bold">書き出しオプション</div>
                            <div class="ba-flex ba-flex-wrap ba-gap-2">
                                <button
                                    type="button"
                                    class={`ba-btn ba-btn--sm ${transparentExport() ? "ba-btn--primary" : "ba-btn--outline"}`}
                                    onClick={() => setTransparentExport((v) => !v)}
                                >
                                    背景透過: {transparentExport() ? "ON" : "OFF"}
                                </button>
                                <button
                                    type="button"
                                    class={`ba-btn ba-btn--sm ${trimOutput() ? "ba-btn--primary" : "ba-btn--outline"}`}
                                    onClick={() => setTrimOutput((v) => !v)}
                                >
                                    余白自動カット: {trimOutput() ? "ON" : "OFF"}
                                </button>
                            </div>
                        </div>
                    </div>
                </section>
            }
        />
    );
}
