import { createSignal, createMemo, onSettled, For, Show } from "solid-js";
import AdSense from "../components/AdSense";
import BudouX from "../components/BudouX";
import ToolIcon from "../components/ToolIcon";
import { playPageEntrance } from "../utils/animations";
import { usePageI18n } from "../i18n/index";
import {
    computeLineDiff,
    buildSideBySideRows,
    calculateDiffStats,
    formatUnifiedDiff,
} from "../utils/textDiff";

const SAMPLE_BEFORE = `BlossomsArchive Tools
バージョン: 1.0.0
対応機能:
- 画像変換
- 動画圧縮
ステータス: 公開中`;

const SAMPLE_AFTER = `BlossomsArchive Tools
バージョン: 2.0.0
対応機能:
- 画像変換（一括対応）
- 動画圧縮
- テキスト差分比較
ステータス: 公開中`;

export default function TextDiff() {
    const { title: pageTitle, description } = usePageI18n("/text-diff", {
        defaultTitle: "テキスト差分比較 (Diff)",
        defaultDescription:
            "2つのテキストやコードの差分を行単位・文字単位ハイライトで比較できる無料Webツールです。並べて比較・統合表示・Unified Diff出力・ファイル読込に対応しています。",
    });

    let containerRef: HTMLDivElement | undefined;

    const [leftText, setLeftText] = createSignal<string>(SAMPLE_BEFORE);
    const [rightText, setRightText] = createSignal<string>(SAMPLE_AFTER);
    const [viewMode, setViewMode] = createSignal<"split" | "unified" | "patch">("split");
    const [ignoreWhitespace, setIgnoreWhitespace] = createSignal<boolean>(false);
    const [ignoreCase, setIgnoreCase] = createSignal<boolean>(false);
    const [onlyChanges, setOnlyChanges] = createSignal<boolean>(false);
    const [statusMessage, setStatusMessage] = createSignal<string>("");

    onSettled(() => {
        if (containerRef) playPageEntrance(containerRef, ".ba-card");
    });

    const diffLines = createMemo(() =>
        computeLineDiff(leftText(), rightText(), {
            ignoreWhitespace: ignoreWhitespace(),
            ignoreCase: ignoreCase(),
        }),
    );

    const stats = createMemo(() => calculateDiffStats(diffLines()));

    const sideBySideRows = createMemo(() => {
        const rows = buildSideBySideRows(diffLines());
        if (!onlyChanges()) return rows;
        return rows.filter(
            (r) => r.left.type !== "equal" || r.right.type !== "equal",
        );
    });

    const visibleUnifiedLines = createMemo(() => {
        const lines = diffLines();
        if (!onlyChanges()) return lines;
        return lines.filter((l) => l.type !== "equal");
    });

    const unifiedPatch = createMemo(() => formatUnifiedDiff(diffLines()));

    const handleSwapTexts = () => {
        const l = leftText();
        const r = rightText();
        setLeftText(r);
        setRightText(l);
    };

    const handleFileLoad = async (side: "left" | "right", e: Event) => {
        const input = e.currentTarget as HTMLInputElement;
        const file = input.files?.[0];
        if (!file) return;
        const content = await file.text();
        if (side === "left") setLeftText(content);
        else setRightText(content);
        setStatusMessage(`${file.name} を読み込みました。`);
        input.value = "";
    };

    const handleCopyPatch = async () => {
        try {
            if (navigator.clipboard?.writeText) {
                await navigator.clipboard.writeText(unifiedPatch());
                setStatusMessage("Unified Diffをコピーしました。");
            } else {
                setStatusMessage("クリップボードコピー非対応の環境です。");
            }
        } catch {
            setStatusMessage("コピーに失敗しました。");
        }
    };

    const handleDownloadPatch = () => {
        const blob = new Blob([unifiedPatch()], { type: "text/plain;charset=utf-8" });
        const url = URL.createObjectURL(blob);
        if (!url.startsWith("blob:")) return;
        const a = document.createElement("a");
        a.href = url;
        a.download = `diff-${Date.now()}.diff`;
        a.rel = "noopener noreferrer";
        a.style.display = "none";
        document.body.appendChild(a);
        a.click();
        window.setTimeout(() => a.remove(), 1000);
        window.setTimeout(() => URL.revokeObjectURL(url), 60000);
        setStatusMessage("diffファイルをダウンロードしました。");
    };

    return (
        <div ref={containerRef} class="ba-container ba-stack-6">
            <header class="ba-card ba-stack-2">
                <div class="ba-flex ba-items-center ba-gap-3">
                    <div class="ba-icon-box ba-icon-box--primary">
                        <ToolIcon name="file-text" class="ba-icon-md" />
                    </div>
                    <div>
                        <h1 class="ba-title-xl">{pageTitle()}</h1>
                        <p class="ba-text-muted ba-text-sm">
                            <BudouX text={description()} />
                        </p>
                    </div>
                </div>
            </header>

            {/* 入力エリア */}
            <div class="ba-grid ba-grid--cols-1 ba-grid--lg-2 ba-gap-6">
                <section class="ba-card ba-stack-3">
                    <div class="ba-flex ba-items-center ba-justify-between ba-gap-2">
                        <h2 class="ba-title-md">変更前テキスト (Before)</h2>
                        <input
                            type="file"
                            class="ba-input ba-input--sm"
                            style={{ "max-width": "210px" }}
                            onChange={(e) => void handleFileLoad("left", e)}
                            aria-label="変更前ファイルを読み込む"
                        />
                    </div>
                    <textarea
                        class="ba-textarea ba-mono"
                        rows={8}
                        value={leftText()}
                        onInput={(e) => setLeftText(e.currentTarget.value)}
                        aria-label="変更前テキスト"
                    />
                </section>

                <section class="ba-card ba-stack-3">
                    <div class="ba-flex ba-items-center ba-justify-between ba-gap-2">
                        <h2 class="ba-title-md">変更後テキスト (After)</h2>
                        <input
                            type="file"
                            class="ba-input ba-input--sm"
                            style={{ "max-width": "210px" }}
                            onChange={(e) => void handleFileLoad("right", e)}
                            aria-label="変更後ファイルを読み込む"
                        />
                    </div>
                    <textarea
                        class="ba-textarea ba-mono"
                        rows={8}
                        value={rightText()}
                        onInput={(e) => setRightText(e.currentTarget.value)}
                        aria-label="変更後テキスト"
                    />
                </section>
            </div>

            {/* コントロール＆サマリー */}
            <section class="ba-card ba-stack-4">
                <div class="ba-flex ba-flex-wrap ba-items-center ba-justify-between ba-gap-3">
                    <div class="ba-flex ba-flex-wrap ba-gap-2">
                        <button
                            type="button"
                            class={`ba-btn ba-btn--sm ${
                                viewMode() === "split" ? "ba-btn--primary" : "ba-btn--outline"
                            }`}
                            onClick={() => setViewMode("split")}
                            aria-pressed={viewMode() === "split" ? "true" : "false"}
                        >
                            並べて比較
                        </button>
                        <button
                            type="button"
                            class={`ba-btn ba-btn--sm ${
                                viewMode() === "unified" ? "ba-btn--primary" : "ba-btn--outline"
                            }`}
                            onClick={() => setViewMode("unified")}
                            aria-pressed={viewMode() === "unified" ? "true" : "false"}
                        >
                            統合表示
                        </button>
                        <button
                            type="button"
                            class={`ba-btn ba-btn--sm ${
                                viewMode() === "patch" ? "ba-btn--primary" : "ba-btn--outline"
                            }`}
                            onClick={() => setViewMode("patch")}
                            aria-pressed={viewMode() === "patch" ? "true" : "false"}
                        >
                            Unified Diff
                        </button>
                    </div>

                    <div class="ba-flex ba-flex-wrap ba-gap-2">
                        <button
                            type="button"
                            class="ba-btn ba-btn--sm ba-btn--outline"
                            onClick={handleSwapTexts}
                        >
                            左右入替
                        </button>
                        <button
                            type="button"
                            class="ba-btn ba-btn--sm ba-btn--outline"
                            onClick={() => {
                                setLeftText(SAMPLE_BEFORE);
                                setRightText(SAMPLE_AFTER);
                            }}
                        >
                            サンプル読込
                        </button>
                        <button
                            type="button"
                            class="ba-btn ba-btn--sm ba-btn--outline"
                            onClick={() => {
                                setLeftText("");
                                setRightText("");
                            }}
                        >
                            クリア
                        </button>
                    </div>
                </div>

                <div class="ba-flex ba-flex-wrap ba-items-center ba-justify-between ba-gap-3">
                    <div class="ba-flex ba-flex-wrap ba-items-center ba-gap-4">
                        <label class="ba-flex ba-items-center ba-gap-2">
                            <input
                                type="checkbox"
                                class="ba-toggle ba-toggle--sm"
                                checked={ignoreWhitespace()}
                                onChange={(e) => setIgnoreWhitespace(e.currentTarget.checked)}
                            />
                            <span class="ba-text-xs">空白を無視</span>
                        </label>
                        <label class="ba-flex ba-items-center ba-gap-2">
                            <input
                                type="checkbox"
                                class="ba-toggle ba-toggle--sm"
                                checked={ignoreCase()}
                                onChange={(e) => setIgnoreCase(e.currentTarget.checked)}
                            />
                            <span class="ba-text-xs">大文字・小文字を無視</span>
                        </label>
                        <label class="ba-flex ba-items-center ba-gap-2">
                            <input
                                type="checkbox"
                                class="ba-toggle ba-toggle--sm"
                                checked={onlyChanges()}
                                onChange={(e) => setOnlyChanges(e.currentTarget.checked)}
                            />
                            <span class="ba-text-xs">変更行のみ表示</span>
                        </label>
                    </div>

                    <div class="ba-flex ba-flex-wrap ba-items-center ba-gap-2">
                        <span class="ba-badge ba-badge--success">+{stats().added} 追加</span>
                        <span class="ba-badge ba-badge--danger">-{stats().removed} 削除</span>
                        <span class="ba-badge ba-badge--neutral">{stats().unchanged} 一致</span>
                        <button
                            type="button"
                            class="ba-btn ba-btn--xs ba-btn--secondary"
                            onClick={() => void handleCopyPatch()}
                        >
                            Diffコピー
                        </button>
                        <button
                            type="button"
                            class="ba-btn ba-btn--xs ba-btn--success"
                            onClick={handleDownloadPatch}
                        >
                            .diff保存
                        </button>
                    </div>
                </div>

                <Show when={statusMessage()}>
                    <p class="ba-text-xs ba-font-semibold" role="status">
                        {statusMessage()}
                    </p>
                </Show>

                {/* Diff表示 */}
                <Show when={viewMode() === "split"}>
                    <div style={{ "overflow-x": "auto" }}>
                        <table class="ba-table ba-w-full ba-mono ba-text-xs">
                            <thead>
                                <tr>
                                    <th style={{ width: "44px" }}>旧</th>
                                    <th style={{ width: "48%" }}>変更前</th>
                                    <th style={{ width: "44px" }}>新</th>
                                    <th style={{ width: "48%" }}>変更後</th>
                                </tr>
                            </thead>
                            <tbody>
                                <For each={sideBySideRows()}>
                                    {(row) => (
                                        <tr>
                                            <td class="ba-text-muted">{row.left.lineNo ?? ""}</td>
                                            <td
                                                style={{
                                                    "white-space": "pre-wrap",
                                                    "word-break": "break-word",
                                                    "background-color":
                                                        row.left.type === "remove"
                                                            ? "var(--ba-danger-soft)"
                                                            : undefined,
                                                }}
                                            >
                                                <For each={row.left.segments}>
                                                    {(seg) => (
                                                        <span
                                                            style={{
                                                                "font-weight":
                                                                    seg.type === "remove"
                                                                        ? "700"
                                                                        : undefined,
                                                                "text-decoration":
                                                                    seg.type === "remove"
                                                                        ? "underline"
                                                                        : undefined,
                                                            }}
                                                        >
                                                            {seg.text}
                                                        </span>
                                                    )}
                                                </For>
                                            </td>
                                            <td class="ba-text-muted">{row.right.lineNo ?? ""}</td>
                                            <td
                                                style={{
                                                    "white-space": "pre-wrap",
                                                    "word-break": "break-word",
                                                    "background-color":
                                                        row.right.type === "add"
                                                            ? "var(--ba-success-soft)"
                                                            : undefined,
                                                }}
                                            >
                                                <For each={row.right.segments}>
                                                    {(seg) => (
                                                        <span
                                                            style={{
                                                                "font-weight":
                                                                    seg.type === "add"
                                                                        ? "700"
                                                                        : undefined,
                                                                "text-decoration":
                                                                    seg.type === "add"
                                                                        ? "underline"
                                                                        : undefined,
                                                            }}
                                                        >
                                                            {seg.text}
                                                        </span>
                                                    )}
                                                </For>
                                            </td>
                                        </tr>
                                    )}
                                </For>
                            </tbody>
                        </table>
                    </div>
                </Show>

                <Show when={viewMode() === "unified"}>
                    <div class="ba-stack-1 ba-mono ba-text-xs">
                        <For each={visibleUnifiedLines()}>
                            {(line) => (
                                <div
                                    class="ba-flex ba-gap-3"
                                    style={{
                                        padding: "0.25rem 0.5rem",
                                        "border-radius": "0.25rem",
                                        "white-space": "pre-wrap",
                                        "word-break": "break-word",
                                        "background-color":
                                            line.type === "add"
                                                ? "var(--ba-success-soft)"
                                                : line.type === "remove"
                                                  ? "var(--ba-danger-soft)"
                                                  : "transparent",
                                    }}
                                >
                                    <span style={{ width: "20px", "font-weight": "700" }}>
                                        {line.type === "add" ? "+" : line.type === "remove" ? "-" : " "}
                                    </span>
                                    <span>{line.text}</span>
                                </div>
                            )}
                        </For>
                    </div>
                </Show>

                <Show when={viewMode() === "patch"}>
                    <textarea
                        class="ba-textarea ba-mono"
                        rows={12}
                        readonly
                        value={unifiedPatch()}
                        aria-label="Unified Diff出力"
                    />
                </Show>
            </section>

            <AdSense />
        </div>
    );
}
