import { createSignal, createMemo, onSettled, For, Show } from "solid-js";
import { SimpleToolLayout, SnsShareIconBar } from "../components/SimpleToolLayout";
import { playPageEntrance } from "../utils/animations";
import { usePageI18n } from "../i18n/index";
import { buildSnsShareLinks } from "../utils/snsShare";
import {
    type TableFormat,
    type MarkdownAlignment,
    type CsvDelimiter,
    detectTableFormat,
    convertTable,
} from "../utils/tableConverter";

export default function TableConverter() {
    const { title: pageTitle, description } = usePageI18n("/table-converter", {
        defaultTitle: "CSV・JSON・Markdown表変換",
        defaultDescription:
            "CSV・TSV・JSON配列・Markdownテーブルをブラウザ上で相互変換・整形できる無料ツールです。列幅揃え、JSONインデント調整、テーブルプレビュー、ファイル保存に対応しています。",
    });

    let containerRef: HTMLDivElement | undefined;
    let fileInputRef: HTMLInputElement | undefined;

    const [inputText, setInputText] = createSignal<string>("");
    const [fromFormat, setFromFormat] = createSignal<TableFormat>("csv");
    const [toFormat, setToFormat] = createSignal<TableFormat>("markdown");
    const [csvDelimiter, setCsvDelimiter] = createSignal<CsvDelimiter>(",");
    const [jsonIndent, setJsonIndent] = createSignal<number>(2);
    const [mdAlignment, setMdAlignment] = createSignal<MarkdownAlignment>("left");
    const [prettyAlignMd, setPrettyAlignMd] = createSignal<boolean>(true);
    const [statusMessage, setStatusMessage] = createSignal<string>("");

    onSettled(() => {
        if (containerRef) playPageEntrance(containerRef, ".ba-card");
    });

    const converted = createMemo(() => {
        try {
            const res = convertTable(inputText(), fromFormat(), toFormat(), {
                csvDelimiter: csvDelimiter(),
                jsonIndent: jsonIndent(),
                markdownAlignment: mdAlignment(),
                prettyAlignMarkdown: prettyAlignMd(),
            });
            return { ...res, error: "" };
        } catch (err) {
            return {
                output: "",
                table: { headers: [], rows: [] },
                error: err instanceof Error ? err.message : "変換中にエラーが発生しました。",
            };
        }
    });

    const handleDetectFormat = () => {
        const detected = detectTableFormat(inputText());
        setFromFormat(detected);
        setStatusMessage(`入力形式を ${detected.toUpperCase()} と判定しました。`);
    };

    const handleSwapFormats = () => {
        const out = converted().output;
        const prevFrom = fromFormat();
        const prevTo = toFormat();
        setFromFormat(prevTo);
        setToFormat(prevFrom);
        if (out) {
            setInputText(out);
        }
    };

    const handleFileUpload = async (e: Event) => {
        const input = e.currentTarget as HTMLInputElement;
        const file = input.files?.[0];
        if (!file) return;
        const text = await file.text();
        setInputText(text);
        setFromFormat(detectTableFormat(text));
        setStatusMessage(`${file.name} を読み込みました。`);
        if (fileInputRef) fileInputRef.value = "";
    };

    const handleCopyOutput = async () => {
        const out = converted().output;
        if (!out) return;
        try {
            if (navigator.clipboard?.writeText) {
                await navigator.clipboard.writeText(out);
                setStatusMessage("変換結果をコピーしました。");
            } else {
                setStatusMessage("クリップボードコピーに非対応の環境です。");
            }
        } catch {
            setStatusMessage("コピーに失敗しました。");
        }
    };

    const handleDownloadOutput = () => {
        const out = converted().output;
        if (!out) return;
        const ext = toFormat() === "json" ? "json" : toFormat() === "markdown" ? "md" : "csv";
        const mime =
            toFormat() === "json"
                ? "application/json;charset=utf-8"
                : toFormat() === "markdown"
                  ? "text/markdown;charset=utf-8"
                  : "text/csv;charset=utf-8";
        const blob = new Blob([out], { type: mime });
        const url = URL.createObjectURL(blob);
        if (!url.startsWith("blob:")) return;
        const a = document.createElement("a");
        a.href = url;
        a.download = `table-converted.${ext}`;
        a.rel = "noopener noreferrer";
        a.style.display = "none";
        document.body.appendChild(a);
        a.click();
        window.setTimeout(() => a.remove(), 1000);
        window.setTimeout(() => URL.revokeObjectURL(url), 60000);
        setStatusMessage(`table-converted.${ext} をダウンロードしました。`);
    };

    const shareLinks = createMemo(() =>
        buildSnsShareLinks(`${pageTitle()} | BlossomsArchive Tools`, "/table-converter/"),
    );

    return (
        <SimpleToolLayout
            containerRef={(el) => {
                containerRef = el;
            }}
            toolPath="/table-converter"
            title={pageTitle()}
            description={description()}
            mobileOrder="controls-first"
            widePreview={true}
            nextActions={[
                { label: "JSON整形・検証", href: "/json-formatter/" },
                { label: "Markdownエディタ", href: "/markdown-editor/" },
                { label: "テキスト比較 (Diff)", href: "/text-diff/" },
            ]}
            controls={
                <div class="ba-stack-4">
            {/* 設定バー */}
            <section class="ba-card ba-stack-4">
                <div class="ba-flex ba-flex-wrap ba-items-end ba-gap-3">
                    <label class="ba-field" style={{ "min-width": "150px" }}>
                        <span class="ba-label">変換元</span>
                        <select
                            class="ba-select ba-select--sm"
                            value={fromFormat()}
                            onChange={(e) => setFromFormat(e.currentTarget.value as TableFormat)}
                            aria-label="変換元フォーマット"
                        >
                            <option value="csv">CSV / TSV</option>
                            <option value="json">JSON</option>
                            <option value="markdown">Markdownテーブル</option>
                        </select>
                    </label>

                    <button
                        type="button"
                        class="ba-btn ba-btn--sm ba-btn--outline"
                        onClick={handleSwapFormats}
                    >
                        入出力を入替
                    </button>

                    <label class="ba-field" style={{ "min-width": "150px" }}>
                        <span class="ba-label">変換先</span>
                        <select
                            class="ba-select ba-select--sm"
                            value={toFormat()}
                            onChange={(e) => setToFormat(e.currentTarget.value as TableFormat)}
                            aria-label="変換先フォーマット"
                        >
                            <option value="csv">CSV / TSV</option>
                            <option value="json">JSON</option>
                            <option value="markdown">Markdownテーブル</option>
                        </select>
                    </label>

                    <button
                        type="button"
                        class="ba-btn ba-btn--sm ba-btn--secondary"
                        onClick={handleDetectFormat}
                    >
                        形式を自動判定
                    </button>
                </div>

                <div class="ba-flex ba-flex-wrap ba-items-center ba-gap-4">
                    <Show when={fromFormat() === "csv" || toFormat() === "csv"}>
                        <label class="ba-flex ba-items-center ba-gap-2">
                            <span class="ba-text-xs ba-font-bold">CSV区切り文字</span>
                            <select
                                class="ba-select ba-select--sm"
                                value={csvDelimiter()}
                                onChange={(e) =>
                                    setCsvDelimiter(e.currentTarget.value as CsvDelimiter)
                                }
                                aria-label="CSV区切り文字"
                            >
                                <option value=",">カンマ (,)</option>
                                <option value={"\t"}>タブ (TSV)</option>
                            </select>
                        </label>
                    </Show>

                    <Show when={toFormat() === "json"}>
                        <label class="ba-flex ba-items-center ba-gap-2">
                            <span class="ba-text-xs ba-font-bold">JSON整形</span>
                            <select
                                class="ba-select ba-select--sm"
                                value={String(jsonIndent())}
                                onChange={(e) =>
                                    setJsonIndent(Number.parseInt(e.currentTarget.value, 10))
                                }
                                aria-label="JSONインデント"
                            >
                                <option value="2">2スペース整形</option>
                                <option value="4">4スペース整形</option>
                                <option value="0">1行圧縮 (Minify)</option>
                            </select>
                        </label>
                    </Show>

                    <Show when={toFormat() === "markdown"}>
                        <label class="ba-flex ba-items-center ba-gap-2">
                            <span class="ba-text-xs ba-font-bold">列配置</span>
                            <select
                                class="ba-select ba-select--sm"
                                value={mdAlignment()}
                                onChange={(e) =>
                                    setMdAlignment(e.currentTarget.value as MarkdownAlignment)
                                }
                                aria-label="Markdown列配置"
                            >
                                <option value="left">左寄せ</option>
                                <option value="center">中央寄せ</option>
                                <option value="right">右寄せ</option>
                            </select>
                        </label>
                        <label class="ba-flex ba-items-center ba-gap-2">
                            <input
                                type="checkbox"
                                class="ba-toggle ba-toggle--sm"
                                checked={prettyAlignMd()}
                                onChange={(e) => setPrettyAlignMd(e.currentTarget.checked)}
                            />
                            <span class="ba-text-xs">列幅を揃える</span>
                        </label>
                    </Show>
                </div>
            </section>

            {/* 入力エディタ */}
                <section class="ba-card ba-stack-3">
                    <div class="ba-flex ba-items-center ba-justify-between ba-gap-2">
                        <h2 class="ba-title-md">入力テキスト</h2>
                        <input
                            ref={fileInputRef}
                            type="file"
                            accept=".csv,.tsv,.json,.md,.txt"
                            class="ba-input ba-input--sm"
                            style={{ "max-width": "200px" }}
                            onChange={(e) => void handleFileUpload(e)}
                            aria-label="表ファイルを読み込む"
                        />
                    </div>
                    <textarea
                        class="ba-textarea ba-mono"
                        rows={10}
                        value={inputText()}
                        onInput={(e) => setInputText(e.currentTarget.value)}
                        aria-label="変換元テキスト入力"
                    />
                </section>
                </div>
            }
            preview={
                <div class="ba-stack-4">
                <section class="ba-card ba-stack-3">
                    <div class="ba-flex ba-flex-wrap ba-items-center ba-justify-between ba-gap-2">
                        <h2 class="ba-title-md">変換・整形結果</h2>
                        <div class="ba-flex ba-flex-wrap ba-items-center ba-gap-2">
                            <button
                                type="button"
                                class="ba-btn ba-btn--sm ba-btn--primary"
                                disabled={!converted().output}
                                onClick={() => void handleCopyOutput()}
                            >
                                コピー
                            </button>
                            <button
                                type="button"
                                class="ba-btn ba-btn--sm ba-btn--success"
                                disabled={!converted().output}
                                onClick={handleDownloadOutput}
                            >
                                ファイル保存
                            </button>
                            <SnsShareIconBar links={shareLinks()} />
                        </div>
                    </div>

                    <Show when={converted().error}>
                        <p class="ba-text-xs ba-text-danger ba-font-bold" role="alert">
                            {converted().error}
                        </p>
                    </Show>

                    <textarea
                        class="ba-textarea ba-mono"
                        rows={11}
                        readonly
                        value={converted().output}
                        aria-label="変換結果テキスト"
                    />

                    <Show when={statusMessage()}>
                        <p class="ba-text-xs ba-font-semibold" role="status">
                            {statusMessage()}
                        </p>
                    </Show>
                </section>

            {/* テーブルプレビュー */}
            <Show when={converted().table.headers.length > 0}>
                <section class="ba-card ba-stack-3">
                    <h2 class="ba-title-md">
                        テーブルプレビュー（{converted().table.headers.length}列 ×{" "}
                        {converted().table.rows.length}行）
                    </h2>
                    <div style={{ "overflow-x": "auto" }}>
                        <table class="ba-table ba-w-full">
                            <thead>
                                <tr>
                                    <For each={converted().table.headers}>
                                        {(h) => <th>{h}</th>}
                                    </For>
                                </tr>
                            </thead>
                            <tbody>
                                <For each={converted().table.rows}>
                                    {(row) => (
                                        <tr>
                                            <For each={row}>{(cell) => <td>{cell}</td>}</For>
                                        </tr>
                                    )}
                                </For>
                            </tbody>
                        </table>
                    </div>
                </section>
            </Show>
                </div>
            }
        />
    );
}
