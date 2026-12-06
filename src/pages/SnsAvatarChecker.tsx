import { createSignal, createMemo, createEffect, onSettled, For, Show } from "solid-js";
import AdSense from "../components/AdSense";
import BudouX from "../components/BudouX";
import ToolIcon from "../components/ToolIcon";
import { playPageEntrance } from "../utils/animations";
import { usePageI18n } from "../i18n/index";
import { clampFinite, createSafeObjectUrl, exportCanvasToPngBlob } from "../utils/snsCardCanvas";
import {
    type CheckerSnsId,
    SNS_SPECS,
    getSnsSpec,
    exportCroppedCanvasDownload,
    renderCroppedImageToCanvas,
} from "../utils/snsAvatarChecker";
import { getMizunaIncomingImage, registerMizunaExporter } from "../utils/mizunaBridge";

export default function SnsAvatarChecker() {
    const { title: pageTitle, description } = usePageI18n("/sns-avatar-checker", {
        defaultTitle: "SNSアイコン・ヘッダー比率確認",
        defaultDescription:
            "X・Bluesky・Misskey・Threads・Mastodon・LINEの丸型アイコン見切れやヘッダー比率（3:1 / 9:16）・アイコン重なり位置をリアルタイム確認し、推奨サイズでPNG出力できる無料ツールです。",
    });

    let containerRef: HTMLDivElement | undefined;
    let avatarInputRef: HTMLInputElement | undefined;
    let headerInputRef: HTMLInputElement | undefined;

    const [selectedSns, setSelectedSns] = createSignal<CheckerSnsId>("x");
    const [exportSnsIds, setExportSnsIds] = createSignal<CheckerSnsId[]>(["x", "bluesky", "misskey"]);
    const [isBatchExporting, setIsBatchExporting] = createSignal<boolean>(false);
    const [previewBgDark, setPreviewBgDark] = createSignal<boolean>(false);
    const [showSafeGuide, setShowSafeGuide] = createSignal<boolean>(true);
    const [circleExportMask, setCircleExportMask] = createSignal<boolean>(false);

    // アイコン状態
    const [avatarUrl, setAvatarUrl] = createSignal<string>("");
    const [avatarImg, setAvatarImg] = createSignal<HTMLImageElement | null>(null);
    const [avatarZoom, setAvatarZoom] = createSignal<number>(1);
    const [avatarX, setAvatarX] = createSignal<number>(0);
    const [avatarY, setAvatarY] = createSignal<number>(0);

    // ヘッダー状態
    const [headerUrl, setHeaderUrl] = createSignal<string>("");
    const [headerImg, setHeaderImg] = createSignal<HTMLImageElement | null>(null);
    const [headerZoom, setHeaderZoom] = createSignal<number>(1);
    const [headerX, setHeaderX] = createSignal<number>(0);
    const [headerY, setHeaderY] = createSignal<number>(0);

    const [statusMessage, setStatusMessage] = createSignal<string>("");

    const activeSpec = createMemo(() => getSnsSpec(selectedSns()));

    createEffect(
        () => getMizunaIncomingImage(),
        (incoming) => {
            if (incoming) {
                loadImageFile(incoming.file, "avatar");
            }
        },
    );

    onSettled(() => {
        if (containerRef) playPageEntrance(containerRef, ".ba-card");
        const unregisterExporter = registerMizunaExporter({
            label: "アイコンをMizunaへ反映",
            exportImage: async () => {
                const img = avatarImg();
                if (!img) return null;
                const spec = activeSpec();
                const canvas = document.createElement("canvas");
                renderCroppedImageToCanvas(
                    canvas,
                    img,
                    spec.avatarSize,
                    spec.avatarSize,
                    { zoom: avatarZoom(), offsetX: avatarX(), offsetY: avatarY() },
                    circleExportMask(),
                );
                const blob = await exportCanvasToPngBlob(canvas);
                if (!blob) return null;
                return {
                    blob,
                    fileName: `${spec.id}-icon-${spec.avatarSize}x${spec.avatarSize}.png`,
                };
            },
        });
        return () => {
            unregisterExporter();
            if (avatarUrl().startsWith("blob:")) URL.revokeObjectURL(avatarUrl());
            if (headerUrl().startsWith("blob:")) URL.revokeObjectURL(headerUrl());
        };
    });

    const loadImageFile = (
        file: File | undefined,
        target: "avatar" | "header",
    ) => {
        if (!file) return;
        const url = createSafeObjectUrl(file);
        const img = new Image();
        img.onload = () => {
            if (target === "avatar") {
                if (avatarUrl().startsWith("blob:")) URL.revokeObjectURL(avatarUrl());
                setAvatarUrl(url);
                setAvatarImg(img);
                setAvatarZoom(1);
                setAvatarX(0);
                setAvatarY(0);
            } else {
                if (headerUrl().startsWith("blob:")) URL.revokeObjectURL(headerUrl());
                setHeaderUrl(url);
                setHeaderImg(img);
                setHeaderZoom(1);
                setHeaderX(0);
                setHeaderY(0);
            }
            setStatusMessage(`${file.name} を読み込みました。`);
        };
        img.onerror = () => {
            URL.revokeObjectURL(url);
            setStatusMessage("画像の読み込みに失敗しました。");
        };
        img.src = url;
    };

    const handleDownloadAvatar = async () => {
        const img = avatarImg();
        if (!img) return;
        const spec = activeSpec();
        const ok = await exportCroppedCanvasDownload(
            img,
            spec.avatarSize,
            spec.avatarSize,
            { zoom: avatarZoom(), offsetX: avatarX(), offsetY: avatarY() },
            `${spec.id}-icon-${spec.avatarSize}x${spec.avatarSize}.png`,
            circleExportMask(),
        );
        if (ok) {
            setStatusMessage(
                `${spec.name} 用アイコン（${spec.avatarSize}×${spec.avatarSize}）をダウンロードしました。`,
            );
        }
    };

    const handleDownloadHeader = async () => {
        const img = headerImg();
        const spec = activeSpec();
        if (!img || !spec.hasHeader) return;
        const ok = await exportCroppedCanvasDownload(
            img,
            spec.headerWidth,
            spec.headerHeight,
            { zoom: headerZoom(), offsetX: headerX(), offsetY: headerY() },
            `${spec.id}-header-${spec.headerWidth}x${spec.headerHeight}.png`,
            false,
        );
        if (ok) {
            setStatusMessage(
                `${spec.name} 用ヘッダー（${spec.headerWidth}×${spec.headerHeight}）をダウンロードしました。`,
            );
        }
    };

    const toggleExportSns = (id: CheckerSnsId) => {
        setExportSnsIds((prev) =>
            prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
        );
    };

    const handleBatchExport = async (mode: "icons" | "headers" | "both") => {
        const targets = SNS_SPECS.filter((s) => exportSnsIds().includes(s.id));
        if (targets.length === 0 || isBatchExporting()) {
            setStatusMessage("書き出し対象のSNSを1つ以上選択してください。");
            return;
        }
        const aImg = avatarImg();
        const hImg = headerImg();
        setIsBatchExporting(true);
        let count = 0;
        try {
            for (const spec of targets) {
                if ((mode === "icons" || mode === "both") && aImg) {
                    const ok = await exportCroppedCanvasDownload(
                        aImg,
                        spec.avatarSize,
                        spec.avatarSize,
                        { zoom: avatarZoom(), offsetX: avatarX(), offsetY: avatarY() },
                        `${spec.id}-icon-${spec.avatarSize}x${spec.avatarSize}.png`,
                        circleExportMask(),
                    );
                    if (ok) count += 1;
                }
                if ((mode === "headers" || mode === "both") && hImg && spec.hasHeader) {
                    const ok = await exportCroppedCanvasDownload(
                        hImg,
                        spec.headerWidth,
                        spec.headerHeight,
                        { zoom: headerZoom(), offsetX: headerX(), offsetY: headerY() },
                        `${spec.id}-header-${spec.headerWidth}x${spec.headerHeight}.png`,
                        false,
                    );
                    if (ok) count += 1;
                }
            }
            setStatusMessage(
                count > 0
                    ? `選択した ${targets.length} SNS分の画像（計 ${count} 枚）を書き出しました。`
                    : "書き出し可能な画像が設定されていません。",
            );
        } finally {
            setIsBatchExporting(false);
        }
    };

    const avatarTransformStyle = () => ({
        width: "100%",
        height: "100%",
        "object-fit": "cover" as const,
        transform: `translate(${avatarX()}%, ${avatarY()}%) scale(${avatarZoom()})`,
    });

    const headerTransformStyle = () => ({
        width: "100%",
        height: "100%",
        "object-fit": "cover" as const,
        transform: `translate(${headerX()}%, ${headerY()}%) scale(${headerZoom()})`,
    });

    return (
        <div ref={containerRef} class="ba-container ba-stack-6">
            <header class="ba-card ba-stack-2">
                <div class="ba-flex ba-items-center ba-gap-3">
                    <div class="ba-icon-box ba-icon-box--primary">
                        <ToolIcon name="image" class="ba-icon-md" />
                    </div>
                    <div>
                        <h1 class="ba-title-xl">{pageTitle()}</h1>
                        <p class="ba-text-muted ba-text-sm">
                            <BudouX text={description()} />
                        </p>
                    </div>
                </div>
            </header>

            {/* SNS選択 */}
            <section class="ba-card ba-stack-3">
                <div class="ba-flex ba-flex-wrap ba-items-center ba-justify-between ba-gap-2">
                    <h2 class="ba-title-md">1. 確認するSNSを選ぶ</h2>
                    <label class="ba-flex ba-items-center ba-gap-2">
                        <input
                            type="checkbox"
                            class="ba-toggle ba-toggle--sm"
                            checked={previewBgDark()}
                            onChange={(e) => setPreviewBgDark(e.currentTarget.checked)}
                        />
                        <span class="ba-text-xs">ダークモード背景で確認</span>
                    </label>
                </div>

                <div class="ba-flex ba-flex-wrap ba-gap-2">
                    <For each={SNS_SPECS}>
                        {(spec) => (
                            <button
                                type="button"
                                class={`ba-btn ba-btn--sm ${
                                    selectedSns() === spec.id
                                        ? "ba-btn--primary"
                                        : "ba-btn--outline"
                                }`}
                                onClick={() => setSelectedSns(spec.id)}
                                aria-pressed={selectedSns() === spec.id ? "true" : "false"}
                            >
                                {spec.name}
                            </button>
                        )}
                    </For>
                </div>

                <div class="ba-panel ba-text-xs ba-stack-1" style={{ padding: "0.75rem" }}>
                    <div class="ba-font-bold">
                        {activeSpec().name} 推奨仕様 — アイコン: {activeSpec().avatarSize}×
                        {activeSpec().avatarSize}px ／ ヘッダー: {activeSpec().headerRatioLabel}
                    </div>
                    <div class="ba-text-muted">{activeSpec().note}</div>
                </div>

                <Show when={statusMessage()}>
                    <p class="ba-text-xs ba-font-semibold" role="status">
                        {statusMessage()}
                    </p>
                </Show>
            </section>

            {/* アイコン丸型プレビュー＆書き出し */}
            <section class="ba-card ba-stack-4">
                <div class="ba-flex ba-flex-wrap ba-items-center ba-justify-between ba-gap-2">
                    <h2 class="ba-title-md">2. アイコン丸型プレビュー＆切り抜き</h2>
                    <input
                        ref={avatarInputRef}
                        type="file"
                        accept="image/*"
                        class="ba-input ba-input--sm"
                        style={{ "max-width": "240px" }}
                        onChange={(e) => loadImageFile(e.currentTarget.files?.[0], "avatar")}
                        aria-label="アイコン画像を選択"
                    />
                </div>

                <div class="ba-grid ba-grid--cols-1 ba-grid--lg-12 ba-gap-6">
                    <div class="ba-lg-col-span-5 ba-stack-3">
                        <label class="ba-field">
                            <span class="ba-label">拡大率 ({avatarZoom().toFixed(2)}x)</span>
                            <input
                                type="range"
                                min="0.5"
                                max="3"
                                step="0.05"
                                class="ba-range"
                                value={avatarZoom()}
                                onInput={(e) =>
                                    setAvatarZoom(
                                        clampFinite(Number.parseFloat(e.currentTarget.value), 0.5, 3, 1),
                                    )
                                }
                                aria-label="アイコン拡大率"
                            />
                        </label>
                        <label class="ba-field">
                            <span class="ba-label">横位置 ({avatarX()}%)</span>
                            <input
                                type="range"
                                min="-45"
                                max="45"
                                step="1"
                                class="ba-range"
                                value={avatarX()}
                                onInput={(e) =>
                                    setAvatarX(
                                        clampFinite(Number.parseFloat(e.currentTarget.value), -45, 45, 0),
                                    )
                                }
                                aria-label="アイコン横位置"
                            />
                        </label>
                        <label class="ba-field">
                            <span class="ba-label">縦位置 ({avatarY()}%)</span>
                            <input
                                type="range"
                                min="-45"
                                max="45"
                                step="1"
                                class="ba-range"
                                value={avatarY()}
                                onInput={(e) =>
                                    setAvatarY(
                                        clampFinite(Number.parseFloat(e.currentTarget.value), -45, 45, 0),
                                    )
                                }
                                aria-label="アイコン縦位置"
                            />
                        </label>
                        <label class="ba-flex ba-items-center ba-gap-2">
                            <input
                                type="checkbox"
                                class="ba-toggle ba-toggle--sm"
                                checked={circleExportMask()}
                                onChange={(e) => setCircleExportMask(e.currentTarget.checked)}
                            />
                            <span class="ba-text-xs">丸型に透過くり抜きしてPNG保存</span>
                        </label>
                        <button
                            type="button"
                            class="ba-btn ba-btn--primary ba-btn--sm"
                            disabled={!avatarImg()}
                            onClick={() => void handleDownloadAvatar()}
                        >
                            {activeSpec().name} サイズでアイコンPNG保存 ({activeSpec().avatarSize}px)
                        </button>
                    </div>

                    <div
                        class="ba-lg-col-span-7 ba-panel ba-stack-4"
                        style={{
                            "background-color": previewBgDark() ? "#0f172a" : "#f8fafc",
                            color: previewBgDark() ? "#f8fafc" : "#0f172a",
                            padding: "1rem",
                        }}
                    >
                        <div class="ba-text-xs ba-font-bold">
                            各サイズ＆全SNS丸型プレビュー
                        </div>
                        <div class="ba-flex ba-flex-wrap ba-items-end ba-gap-4">
                            <For each={[128, 64, 40]}>
                                {(px) => (
                                    <div class="ba-flex-col ba-items-center ba-gap-1">
                                        <div
                                            style={{
                                                width: `${px}px`,
                                                height: `${px}px`,
                                                "border-radius":
                                                    activeSpec().avatarShape === "rounded"
                                                        ? "22%"
                                                        : "9999px",
                                                overflow: "hidden",
                                                border: "2px solid var(--ba-primary)",
                                                background: previewBgDark() ? "#1e293b" : "#e2e8f0",
                                                display: "flex",
                                                "align-items": "center",
                                                "justify-content": "center",
                                            }}
                                        >
                                            <Show
                                                when={avatarUrl()}
                                                fallback={<span class="ba-text-xs">ICON</span>}
                                            >
                                                <img
                                                    src={avatarUrl()}
                                                    alt={`${px}pxプレビュー`}
                                                    style={avatarTransformStyle()}
                                                />
                                            </Show>
                                        </div>
                                        <span class="ba-text-xs">{px}px</span>
                                    </div>
                                )}
                            </For>
                        </div>

                        <div class="ba-flex ba-flex-wrap ba-gap-3">
                            <For each={SNS_SPECS}>
                                {(s) => (
                                    <div class="ba-flex-col ba-items-center ba-gap-1">
                                        <div
                                            style={{
                                                width: "52px",
                                                height: "52px",
                                                "border-radius":
                                                    s.avatarShape === "rounded" ? "12px" : "9999px",
                                                overflow: "hidden",
                                                border:
                                                    selectedSns() === s.id
                                                        ? "2px solid var(--ba-primary)"
                                                        : "1px solid rgba(148,163,184,0.5)",
                                                background: previewBgDark() ? "#1e293b" : "#e2e8f0",
                                                display: "flex",
                                                "align-items": "center",
                                                "justify-content": "center",
                                            }}
                                        >
                                            <Show
                                                when={avatarUrl()}
                                                fallback={<span class="ba-text-xs">SNS</span>}
                                            >
                                                <img
                                                    src={avatarUrl()}
                                                    alt={`${s.name}アイコンプレビュー`}
                                                    style={avatarTransformStyle()}
                                                />
                                            </Show>
                                        </div>
                                        <span class="ba-text-xs">{s.name}</span>
                                    </div>
                                )}
                            </For>
                        </div>
                    </div>
                </div>
            </section>

            {/* ヘッダー比率チェッカー */}
            <section class="ba-card ba-stack-4">
                <div class="ba-flex ba-flex-wrap ba-items-center ba-justify-between ba-gap-2">
                    <h2 class="ba-title-md">3. ヘッダー比率チェッカー＆セーフゾーン確認</h2>
                    <div class="ba-flex ba-flex-wrap ba-items-center ba-gap-3">
                        <label class="ba-flex ba-items-center ba-gap-2">
                            <input
                                type="checkbox"
                                class="ba-toggle ba-toggle--sm"
                                checked={showSafeGuide()}
                                onChange={(e) => setShowSafeGuide(e.currentTarget.checked)}
                            />
                            <span class="ba-text-xs">アイコン重なりガイドを表示</span>
                        </label>
                        <input
                            ref={headerInputRef}
                            type="file"
                            accept="image/*"
                            class="ba-input ba-input--sm"
                            style={{ "max-width": "240px" }}
                            onChange={(e) => loadImageFile(e.currentTarget.files?.[0], "header")}
                            aria-label="ヘッダー画像を選択"
                        />
                    </div>
                </div>

                <Show
                    when={activeSpec().hasHeader}
                    fallback={
                        <p class="ba-text-sm ba-text-muted">
                            {activeSpec().name} にはプロフィールヘッダー画像がありません。他のSNS（X / Bluesky / Misskey / Mastodon / LINE）を選択するとヘッダー比率を確認できます。
                        </p>
                    }
                >
                    <div class="ba-grid ba-grid--cols-1 ba-grid--lg-12 ba-gap-6">
                        <div class="ba-lg-col-span-4 ba-stack-3">
                            <label class="ba-field">
                                <span class="ba-label">拡大率 ({headerZoom().toFixed(2)}x)</span>
                                <input
                                    type="range"
                                    min="0.5"
                                    max="3"
                                    step="0.05"
                                    class="ba-range"
                                    value={headerZoom()}
                                    onInput={(e) =>
                                        setHeaderZoom(
                                            clampFinite(
                                                Number.parseFloat(e.currentTarget.value),
                                                0.5,
                                                3,
                                                1,
                                            ),
                                        )
                                    }
                                    aria-label="ヘッダー拡大率"
                                />
                            </label>
                            <label class="ba-field">
                                <span class="ba-label">横位置 ({headerX()}%)</span>
                                <input
                                    type="range"
                                    min="-45"
                                    max="45"
                                    step="1"
                                    class="ba-range"
                                    value={headerX()}
                                    onInput={(e) =>
                                        setHeaderX(
                                            clampFinite(
                                                Number.parseFloat(e.currentTarget.value),
                                                -45,
                                                45,
                                                0,
                                            ),
                                        )
                                    }
                                    aria-label="ヘッダー横位置"
                                />
                            </label>
                            <label class="ba-field">
                                <span class="ba-label">縦位置 ({headerY()}%)</span>
                                <input
                                    type="range"
                                    min="-45"
                                    max="45"
                                    step="1"
                                    class="ba-range"
                                    value={headerY()}
                                    onInput={(e) =>
                                        setHeaderY(
                                            clampFinite(
                                                Number.parseFloat(e.currentTarget.value),
                                                -45,
                                                45,
                                                0,
                                            ),
                                        )
                                    }
                                    aria-label="ヘッダー縦位置"
                                />
                            </label>
                            <button
                                type="button"
                                class="ba-btn ba-btn--primary ba-btn--sm"
                                disabled={!headerImg()}
                                onClick={() => void handleDownloadHeader()}
                            >
                                {activeSpec().name} サイズでヘッダーPNG保存 ({activeSpec().headerWidth}×
                                {activeSpec().headerHeight})
                            </button>
                        </div>

                        <div
                            class="ba-lg-col-span-8 ba-panel"
                            style={{
                                "background-color": previewBgDark() ? "#0f172a" : "#f8fafc",
                                padding: "1rem",
                                display: "flex",
                                "justify-content": "center",
                            }}
                        >
                            <div
                                style={{
                                    position: "relative",
                                    width: activeSpec().id === "line" ? "240px" : "100%",
                                    "aspect-ratio": `${activeSpec().headerWidth} / ${activeSpec().headerHeight}`,
                                    overflow: "hidden",
                                    "border-radius": "0.5rem",
                                    border: "2px solid var(--ba-border)",
                                    background: previewBgDark() ? "#1e293b" : "#e2e8f0",
                                    display: "flex",
                                    "align-items": "center",
                                    "justify-content": "center",
                                }}
                            >
                                <Show
                                    when={headerUrl()}
                                    fallback={
                                        <span class="ba-text-xs ba-text-muted">
                                            ヘッダー画像を選択すると比率プレビューが表示されます
                                        </span>
                                    }
                                >
                                    <img
                                        src={headerUrl()}
                                        alt={`${activeSpec().name} ヘッダープレビュー`}
                                        style={headerTransformStyle()}
                                    />
                                </Show>

                                <Show when={showSafeGuide()}>
                                    <div
                                        aria-hidden="true"
                                        style={{
                                            position: "absolute",
                                            width: activeSpec().id === "line" ? "64px" : "76px",
                                            height: activeSpec().id === "line" ? "64px" : "76px",
                                            "border-radius":
                                                activeSpec().avatarShape === "rounded"
                                                    ? "14px"
                                                    : "9999px",
                                            border: "3px solid #ffffff",
                                            "box-shadow": "0 0 0 2px rgba(225, 29, 116, 0.85)",
                                            background: "rgba(15, 23, 42, 0.45)",
                                            overflow: "hidden",
                                            bottom:
                                                activeSpec().avatarOverlayPosition === "center-bottom"
                                                    ? "18%"
                                                    : "-18px",
                                            left:
                                                activeSpec().avatarOverlayPosition === "bottom-left"
                                                    ? "18px"
                                                    : "50%",
                                            transform:
                                                activeSpec().avatarOverlayPosition === "bottom-left"
                                                    ? "none"
                                                    : "translateX(-50%)",
                                            display: "flex",
                                            "align-items": "center",
                                            "justify-content": "center",
                                            color: "#ffffff",
                                            "font-size": "10px",
                                            "font-weight": "700",
                                        }}
                                    >
                                        <Show when={avatarUrl()} fallback={<span>ICON</span>}>
                                            <img
                                                src={avatarUrl()}
                                                alt=""
                                                style={avatarTransformStyle()}
                                            />
                                        </Show>
                                    </div>
                                </Show>
                            </div>
                        </div>
                    </div>
                </Show>
            </section>

            {/* 複数SNSまとめて書き出し */}
            <section class="ba-card ba-stack-4">
                <div class="ba-flex ba-flex-wrap ba-items-center ba-justify-between ba-gap-2">
                    <div>
                        <h2 class="ba-title-md">4. 指定したSNSでまとめて一括書き出し（複数対応）</h2>
                        <p class="ba-text-xs ba-text-muted">
                            チェックを入れたすべてのSNS推奨サイズ（アイコン・ヘッダー）でPNGファイルを連続書き出しします。
                        </p>
                    </div>
                    <div class="ba-flex ba-gap-2">
                        <button
                            type="button"
                            class="ba-btn ba-btn--xs ba-btn--outline"
                            onClick={() => setExportSnsIds(SNS_SPECS.map((s) => s.id))}
                        >
                            すべて選択
                        </button>
                        <button
                            type="button"
                            class="ba-btn ba-btn--xs ba-btn--ghost"
                            onClick={() => setExportSnsIds([])}
                        >
                            選択解除
                        </button>
                    </div>
                </div>

                <div class="ba-flex ba-flex-wrap ba-gap-3">
                    <For each={SNS_SPECS}>
                        {(spec) => (
                            <label class="ba-flex ba-items-center ba-gap-2 ba-text-xs ba-font-semibold">
                                <input
                                    type="checkbox"
                                    class="ba-checkbox ba-checkbox--sm"
                                    checked={exportSnsIds().includes(spec.id)}
                                    onChange={() => toggleExportSns(spec.id)}
                                />
                                <span>
                                    {spec.name} ({spec.avatarSize}px
                                    {spec.hasHeader ? ` / ${spec.headerWidth}×${spec.headerHeight}` : " / ヘッダーなし"})
                                </span>
                            </label>
                        )}
                    </For>
                </div>

                <div class="ba-flex ba-flex-wrap ba-gap-2">
                    <button
                        type="button"
                        class="ba-btn ba-btn--sm ba-btn--primary"
                        disabled={!avatarImg() || exportSnsIds().length === 0 || isBatchExporting()}
                        onClick={() => void handleBatchExport("icons")}
                    >
                        選択SNSのアイコンを一括書き出し ({exportSnsIds().length}件)
                    </button>
                    <button
                        type="button"
                        class="ba-btn ba-btn--sm ba-btn--secondary"
                        disabled={!headerImg() || exportSnsIds().length === 0 || isBatchExporting()}
                        onClick={() => void handleBatchExport("headers")}
                    >
                        選択SNSのヘッダーを一括書き出し
                    </button>
                    <button
                        type="button"
                        class="ba-btn ba-btn--sm ba-btn--outline"
                        disabled={(!avatarImg() && !headerImg()) || exportSnsIds().length === 0 || isBatchExporting()}
                        onClick={() => void handleBatchExport("both")}
                    >
                        アイコン＋ヘッダーをまとめて書き出し
                    </button>
                </div>
            </section>

            <AdSense />
        </div>
    );
}
