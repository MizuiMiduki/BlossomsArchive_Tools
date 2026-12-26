import { createSignal, createMemo, createEffect, onSettled, For, Show } from "solid-js";
import { SimpleToolLayout, SnsShareIconBar } from "../components/SimpleToolLayout";
import ToolIcon from "../components/ToolIcon";
import { animatePop, playPageEntrance } from "../utils/animations";
import { usePageI18n } from "../i18n/index";
import { buildSnsShareLinks, downloadBlobAsFile } from "../utils/snsShare";
import { trackEvent } from "../utils/analytics";
import {
    type PsdExportFormat,
    type PsdLayerNode,
    type PsdVariationPreset,
    applyVisibilityMap,
    buildZipBlob,
    extractLayerTree,
    findVariationGroups,
    flattenLayerTreeForDisplay,
    parsePsdBuffer,
    renderPsdCompositeToCanvas,
    sanitizeFileNamePart,
    setExclusiveSiblingVisible,
    snapshotVisibilityMap,
    toggleLayerVisibility,
} from "../utils/psdConverter";

export default function PsdConverter() {
    const { title, description } = usePageI18n("/psd-converter", {
        defaultTitle: "PSD画像変換・表情差分一括書き出し",
        defaultDescription:
            "Photoshop形式（.psd）ファイルをブラウザだけでPNG・WebP・JPEG画像に変換できる無料ツールです。レイヤーの表示切替や排他選択による表情差分の作成・ZIP一括書き出しにも対応し、サーバー送信なしで安全に処理できます。",
    });

    let containerRef: HTMLDivElement | undefined;
    let previewCanvasRef: HTMLCanvasElement | undefined;
    let fileInputRef: HTMLInputElement | undefined;
    let presetSeq = 0;

    const [fileName, setFileName] = createSignal<string>("");
    const [psdWidth, setPsdWidth] = createSignal<number>(0);
    const [psdHeight, setPsdHeight] = createSignal<number>(0);
    const [layerTree, setLayerTree] = createSignal<PsdLayerNode[]>([]);
    const [exportFormat, setExportFormat] = createSignal<PsdExportFormat>("image/png");
    const [jpegQuality, setJpegQuality] = createSignal<number>(0.92);
    const [presets, setPresets] = createSignal<PsdVariationPreset[]>([]);
    const [presetNameInput, setPresetNameInput] = createSignal<string>("");
    const [selectedGroupId, setSelectedGroupId] = createSignal<string>("");
    const [isExporting, setIsExporting] = createSignal<boolean>(false);
    const [statusMessage, setStatusMessage] = createSignal<string>(
        "PSDファイル（.psd）を選択してください。すべてブラウザ内で処理されます。",
    );

    const flatLayers = createMemo(() => flattenLayerTreeForDisplay(layerTree()));
    const variationGroups = createMemo(() => findVariationGroups(layerTree()));

    const shareLinks = createMemo(() =>
        buildSnsShareLinks(`${title()} | BlossomsArchive Tools`, "/psd-converter/"),
    );

    onSettled(() => {
        if (containerRef) playPageEntrance(containerRef, ".ba-card");
    });

    createEffect(
        () => ({
            width: psdWidth(),
            height: psdHeight(),
            tree: layerTree(),
            format: exportFormat(),
        }),
        (state) => {
            if (!previewCanvasRef || state.width <= 0 || state.height <= 0) return;
            const maxPreviewDim = 960;
            const scale = Math.min(1, maxPreviewDim / Math.max(state.width, state.height));
            renderPsdCompositeToCanvas(state.width, state.height, state.tree, previewCanvasRef, {
                scale,
                backgroundColor: state.format === "image/jpeg" ? "#ffffff" : null,
            });
        },
    );

    const loadPsdFile = async (file: File) => {
        setStatusMessage("PSDファイルを解析中...");
        try {
            const buffer = await file.arrayBuffer();
            const psd = await parsePsdBuffer(buffer);
            const tree = extractLayerTree(psd);
            setFileName(file.name.replace(/\.psd$/i, "") || "psd-export");
            setPsdWidth(psd.width);
            setPsdHeight(psd.height);
            setLayerTree(tree);
            setPresets([]);
            const groups = findVariationGroups(tree);
            setSelectedGroupId(groups[0]?.id ?? "");
            setStatusMessage(
                `読み込み完了（${psd.width} × ${psd.height} px / ${flattenLayerTreeForDisplay(tree).length} レイヤー）`,
            );
        } catch {
            setStatusMessage(
                "PSDの解析に失敗しました。互換モードで保存されたPSDかをご確認ください。",
            );
        }
    };

    const handleFileChange = async (e: Event) => {
        const input = e.currentTarget as HTMLInputElement;
        const file = input.files?.[0];
        if (!file) return;
        await loadPsdFile(file);
        input.value = "";
    };

    const handleFileDrop = async (e: DragEvent) => {
        e.preventDefault();
        const file = e.dataTransfer?.files?.[0];
        if (!file) return;
        await loadPsdFile(file);
    };

    const handleToggleLayer = (id: string) => {
        setLayerTree((prev) => toggleLayerVisibility(prev, id));
    };

    const handleExclusiveLayer = (id: string) => {
        setLayerTree((prev) => setExclusiveSiblingVisible(prev, id));
    };

    const handleAddPreset = () => {
        if (psdWidth() <= 0) return;
        presetSeq += 1;
        const name = presetNameInput().trim() || `差分_${presetSeq}`;
        const visibilityMap = snapshotVisibilityMap(layerTree());
        setPresets((prev) => [
            ...prev,
            { id: `preset-${presetSeq}`, name, visibilityMap },
        ]);
        setPresetNameInput("");
        setStatusMessage(`表情差分「${name}」をリストに追加しました。`);
    };

    const handleAutoAddGroupVariations = () => {
        const groupId = selectedGroupId();
        const group = variationGroups().find((g) => g.id === groupId);
        if (!group) return;

        const nextPresets: PsdVariationPreset[] = group.children.map((child) => {
            presetSeq += 1;
            const treeWithChild = setExclusiveSiblingVisible(
                toggleLayerVisibility(layerTree(), group.id, true),
                child.id,
            );
            return {
                id: `preset-${presetSeq}`,
                name: child.name,
                visibilityMap: snapshotVisibilityMap(treeWithChild),
            };
        });
        setPresets((prev) => [...prev, ...nextPresets]);
        setStatusMessage(
            `グループ「${group.name}」の ${nextPresets.length} 件を表情差分として一括登録しました。`,
        );
    };

    const handleApplyPreset = (preset: PsdVariationPreset) => {
        setLayerTree((prev) => applyVisibilityMap(prev, preset.visibilityMap));
        setStatusMessage(`表情差分「${preset.name}」をプレビューに反映しました。`);
    };

    const handleRemovePreset = (id: string) => {
        setPresets((prev) => prev.filter((p) => p.id !== id));
    };

    const renderToBlob = (tree: PsdLayerNode[], format: PsdExportFormat): Promise<Blob | null> => {
        return new Promise((resolve) => {
            const canvas = document.createElement("canvas");
            renderPsdCompositeToCanvas(psdWidth(), psdHeight(), tree, canvas, {
                scale: 1,
                backgroundColor: format === "image/jpeg" ? "#ffffff" : null,
            });
            const q = format === "image/png" ? undefined : jpegQuality();
            canvas.toBlob((blob) => resolve(blob), format, q);
        });
    };

    const extFromFormat = (fmt: PsdExportFormat): string => {
        if (fmt === "image/webp") return "webp";
        if (fmt === "image/jpeg") return "jpg";
        return "png";
    };

    const handleDownloadSingle = async (e: MouseEvent) => {
        if (psdWidth() <= 0 || isExporting()) return;
        animatePop(e.currentTarget as HTMLElement);
        setIsExporting(true);
        try {
            const fmt = exportFormat();
            const blob = await renderToBlob(layerTree(), fmt);
            if (!blob) {
                setStatusMessage("画像の書き出しに失敗しました。");
                return;
            }
            const base = sanitizeFileNamePart(fileName() || "psd-image");
            downloadBlobAsFile(blob, `${base}.${extFromFormat(fmt)}`);
            trackEvent("tool_download", { tool: "/psd-converter", format: extFromFormat(fmt), mode: "single" });
            setStatusMessage("画像を保存しました。");
        } finally {
            setIsExporting(false);
        }
    };

    const handleDownloadPresetsZip = async (e: MouseEvent) => {
        const list = presets();
        if (psdWidth() <= 0 || list.length === 0 || isExporting()) return;
        animatePop(e.currentTarget as HTMLElement);
        setIsExporting(true);
        setStatusMessage(`全 ${list.length} 件の差分を書き出し中...`);
        try {
            const fmt = exportFormat();
            const ext = extFromFormat(fmt);
            const base = sanitizeFileNamePart(fileName() || "psd");
            const files: Array<{ name: string; data: Uint8Array }> = [];

            for (let i = 0; i < list.length; i++) {
                const preset = list[i];
                const treeForPreset = applyVisibilityMap(layerTree(), preset.visibilityMap);
                const blob = await renderToBlob(treeForPreset, fmt);
                if (blob) {
                    const buf = await blob.arrayBuffer();
                    const safePreset = sanitizeFileNamePart(preset.name);
                    files.push({
                        name: `${String(i + 1).padStart(2, "0")}_${safePreset}.${ext}`,
                        data: new Uint8Array(buf),
                    });
                }
            }

            if (files.length === 0) {
                setStatusMessage("書き出せる画像がありませんでした。");
                return;
            }
            const zipBlob = buildZipBlob(files);
            downloadBlobAsFile(zipBlob, `${base}_variations.zip`);
            trackEvent("tool_download", { tool: "/psd-converter", format: "zip", count: files.length });
            setStatusMessage(`${files.length} 件の表情差分を ZIP で一括保存しました。`);
        } finally {
            setIsExporting(false);
        }
    };

    return (
        <SimpleToolLayout
            containerRef={(el) => {
                containerRef = el;
            }}
            title={title()}
            description={description()}
            toolPath="/psd-converter"
            mobileOrder="controls-first"
            nextActions={[
                { label: "出力した画像をさらに圧縮する", href: "/image-compressor/" },
                { label: "画像に余白・背景を追加する", href: "/image-padding/" },
                { label: "GIFアニメーションを作成する", href: "/gif-maker/" },
            ]}
            preview={
                <div class="ba-card">
                    <div class="ba-card-body ba-stack-4">
                        <div class="ba-field">
                            <span class="ba-label">書き出し形式</span>
                            <div class="ba-grid-pills-3">
                                <button
                                    type="button"
                                    class={`ba-btn ba-btn--sm ${exportFormat() === "image/png" ? "ba-btn--primary" : "ba-btn--outline"}`}
                                    onClick={() => setExportFormat("image/png")}
                                >
                                    PNG
                                </button>
                                <button
                                    type="button"
                                    class={`ba-btn ba-btn--sm ${exportFormat() === "image/webp" ? "ba-btn--primary" : "ba-btn--outline"}`}
                                    onClick={() => setExportFormat("image/webp")}
                                >
                                    WebP
                                </button>
                                <button
                                    type="button"
                                    class={`ba-btn ba-btn--sm ${exportFormat() === "image/jpeg" ? "ba-btn--primary" : "ba-btn--outline"}`}
                                    onClick={() => setExportFormat("image/jpeg")}
                                >
                                    JPEG
                                </button>
                            </div>
                        </div>

                        <div class="ba-action-row" style={{ "flex-wrap": "wrap" }}>
                            <button
                                type="button"
                                class="ba-btn ba-btn--primary"
                                disabled={psdWidth() <= 0 || isExporting()}
                                onClick={handleDownloadSingle}
                            >
                                <ToolIcon name="download" />
                                現在の画像を保存
                            </button>
                            <Show when={presets().length > 0}>
                                <button
                                    type="button"
                                    class="ba-btn ba-btn--outline"
                                    disabled={isExporting()}
                                    onClick={handleDownloadPresetsZip}
                                >
                                    差分 {presets().length} 件をZIP一括保存
                                </button>
                            </Show>
                        </div>

                        <p class="ba-text-sm ba-text-muted" role="status">
                            {statusMessage()}
                        </p>

                        <div
                            style={{
                                border: "1px solid var(--ba-border)",
                                "border-radius": "var(--ba-radius-sm)",
                                "background-image":
                                    "linear-gradient(45deg, var(--ba-surface-2) 25%, transparent 25%), linear-gradient(-45deg, var(--ba-surface-2) 25%, transparent 25%), linear-gradient(45deg, transparent 75%, var(--ba-surface-2) 75%), linear-gradient(-45deg, transparent 75%, var(--ba-surface-2) 75%)",
                                "background-size": "16px 16px",
                                "background-position": "0 0, 0 8px, 8px -8px, -8px 0",
                                "min-height": "220px",
                                display: "flex",
                                "align-items": "center",
                                "justify-content": "center",
                                padding: "0.75rem",
                                overflow: "hidden",
                            }}
                        >
                            <Show
                                when={psdWidth() > 0}
                                fallback={
                                    <span class="ba-text-sm ba-text-muted" style={{ "text-align": "center" }}>
                                        PSDファイルを読み込むとここにプレビューが表示されます
                                    </span>
                                }
                            >
                                <canvas
                                    ref={previewCanvasRef}
                                    aria-label="PSD合成プレビュー"
                                    style={{
                                        "max-width": "100%",
                                        "max-height": "420px",
                                        width: "auto",
                                        height: "auto",
                                    }}
                                />
                            </Show>
                        </div>

                        <SnsShareIconBar links={shareLinks()} />
                    </div>
                </div>
            }
            controls={
                <form
                    class="ba-card"
                    {...({
                        toolname: "psd_converter",
                        tooldescription:
                            "PSDファイルを読み込み、レイヤー表示・排他切替や表情差分のZIP一括書き出しを行う",
                    } as Record<string, string>)}
                    onSubmit={(e) => e.preventDefault()}
                >
                    <div class="ba-card-body ba-stack-4">
                        <div
                            class="ba-field"
                            style={{
                                border: "1px dashed var(--ba-border-strong)",
                                "border-radius": "var(--ba-radius-sm)",
                                padding: "0.75rem",
                            }}
                            onDragOver={(e) => e.preventDefault()}
                            onDrop={handleFileDrop}
                        >
                            <label class="ba-label" for="psd-file-input">
                                PSDファイルを選択またはドラッグ＆ドロップ（.psd）
                            </label>
                            <input
                                ref={fileInputRef}
                                id="psd-file-input"
                                type="file"
                                accept=".psd,image/vnd.adobe.photoshop"
                                class="ba-input"
                                onChange={handleFileChange}
                            />
                        </div>

                        <Show when={psdWidth() > 0}>
                            {/* 表情差分プリセット・一括登録 */}
                            <div class="ba-stack-2">
                                <h2 class="ba-section-title">表情差分・一括書き出しリスト</h2>
                                <div style={{ display: "flex", gap: "0.4rem" }}>
                                    <input
                                        type="text"
                                        class="ba-input ba-input--sm"
                                        aria-label="差分の名前"
                                        placeholder="例: 笑顔、怒り、照れ"
                                        value={presetNameInput()}
                                        onInput={(e) => setPresetNameInput(e.currentTarget.value)}
                                    />
                                    <button
                                        type="button"
                                        class="ba-btn ba-btn--primary ba-btn--sm"
                                        onClick={handleAddPreset}
                                    >
                                        ＋ 現在の状態を登録
                                    </button>
                                </div>

                                <Show when={variationGroups().length > 0}>
                                    <div
                                        style={{
                                            display: "flex",
                                            gap: "0.4rem",
                                            "align-items": "center",
                                            "flex-wrap": "wrap",
                                        }}
                                    >
                                        <select
                                            class="ba-select ba-select--sm"
                                            aria-label="差分一括登録するレイヤーグループ"
                                            style={{ flex: "1", "min-width": "140px" }}
                                            value={selectedGroupId()}
                                            onChange={(e) => setSelectedGroupId(e.currentTarget.value)}
                                        >
                                            <For each={variationGroups()}>
                                                {(grp) => (
                                                    <option value={grp.id}>
                                                        {grp.name}（{grp.children.length}件）
                                                    </option>
                                                )}
                                            </For>
                                        </select>
                                        <button
                                            type="button"
                                            class="ba-btn ba-btn--outline ba-btn--sm"
                                            onClick={handleAutoAddGroupVariations}
                                        >
                                            グループ内を一括登録
                                        </button>
                                    </div>
                                </Show>

                                <Show when={presets().length > 0}>
                                    <div style={{ display: "flex", "flex-wrap": "wrap", gap: "0.4rem" }}>
                                        <For each={presets()}>
                                            {(preset) => (
                                                <div
                                                    style={{
                                                        display: "inline-flex",
                                                        "align-items": "center",
                                                        border: "1px solid var(--ba-border-strong)",
                                                        "border-radius": "var(--ba-radius-sm)",
                                                        overflow: "hidden",
                                                    }}
                                                >
                                                    <button
                                                        type="button"
                                                        class="ba-btn ba-btn--ghost ba-btn--xs"
                                                        onClick={() => handleApplyPreset(preset)}
                                                    >
                                                        {preset.name}
                                                    </button>
                                                    <button
                                                        type="button"
                                                        class="ba-btn ba-btn--ghost ba-btn--xs"
                                                        aria-label={`差分「${preset.name}」を削除`}
                                                        onClick={() => handleRemovePreset(preset.id)}
                                                    >
                                                        ×
                                                    </button>
                                                </div>
                                            )}
                                        </For>
                                    </div>
                                </Show>
                            </div>

                            {/* レイヤー一覧 */}
                            <div class="ba-stack-2">
                                <h2 class="ba-section-title">
                                    レイヤー表示切替（{flatLayers().length}件）
                                </h2>
                                <div
                                    style={{
                                        "max-height": "340px",
                                        overflow: "auto",
                                        border: "1px solid var(--ba-border)",
                                        "border-radius": "var(--ba-radius-sm)",
                                        padding: "0.5rem",
                                    }}
                                    class="ba-stack-1"
                                >
                                    <For each={flatLayers()}>
                                        {(node) => (
                                            <div
                                                style={{
                                                    display: "flex",
                                                    "align-items": "center",
                                                    "justify-content": "space-between",
                                                    gap: "0.4rem",
                                                    "padding-left": `${node.depth * 14}px`,
                                                }}
                                            >
                                                <label
                                                    style={{
                                                        display: "flex",
                                                        "align-items": "center",
                                                        gap: "0.4rem",
                                                        cursor: "pointer",
                                                        flex: "1",
                                                        "min-width": "0",
                                                    }}
                                                >
                                                    <input
                                                        type="checkbox"
                                                        checked={node.visible}
                                                        onChange={() => handleToggleLayer(node.id)}
                                                    />
                                                    <span
                                                        class="ba-text-sm"
                                                        style={{
                                                            overflow: "hidden",
                                                            "text-overflow": "ellipsis",
                                                            "white-space": "nowrap",
                                                            "font-weight": node.isGroup ? "600" : "400",
                                                        }}
                                                    >
                                                        {node.isGroup ? `[グループ] ${node.name}` : node.name}
                                                    </span>
                                                </label>
                                                <button
                                                    type="button"
                                                    class="ba-btn ba-btn--ghost ba-btn--xs"
                                                    aria-label={`${node.name} のみを表示（同階層を排他切替）`}
                                                    onClick={() => handleExclusiveLayer(node.id)}
                                                >
                                                    排他
                                                </button>
                                            </div>
                                        )}
                                    </For>
                                </div>
                            </div>
                        </Show>

                        <details class="ba-details">
                            <summary>詳細設定（WebP / JPEG 品質）</summary>
                            <div class="ba-field" style={{ "margin-top": "0.75rem" }}>
                                <label class="ba-label" for="psd-quality-range">
                                    書き出し品質（{Math.round(jpegQuality() * 100)}%）
                                </label>
                                <input
                                    id="psd-quality-range"
                                    type="range"
                                    min="0.5"
                                    max="1"
                                    step="0.02"
                                    value={jpegQuality()}
                                    onInput={(e) => {
                                        const val = Number(e.currentTarget.value);
                                        if (Number.isFinite(val)) {
                                            setJpegQuality(Math.min(1, Math.max(0.5, val)));
                                        }
                                    }}
                                />
                            </div>
                        </details>
                    </div>
                </form>
            }
        />
    );
}
