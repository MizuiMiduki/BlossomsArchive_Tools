import { createSignal, createMemo, createEffect, onSettled, For, Show } from "solid-js";
import { SimpleToolLayout, SnsShareIconBar } from "../components/SimpleToolLayout";
import ToolIcon from "../components/ToolIcon";
import { animatePop } from "../utils/animations";
import { trackEvent } from "../utils/analytics";
import { usePageI18n } from "../i18n/index";
import { buildSnsShareLinks, downloadBlobAsFile } from "../utils/snsShare";
import {
    type ResumeData,
    type ResumeHistoryEntry,
    type ResumePaperSize,
    RESUME_STORAGE_KEY,
    calculateAge,
    createEmptyResumeData,
    parseResumeJson,
    sanitizePhotoDataUrl,
} from "../utils/resumeBuilder";

export default function ResumeBuilder() {
    const { title, description } = usePageI18n("/resume-builder", {
        defaultTitle: "履歴書作成ツール（JIS規格・PDF保存）",
        defaultDescription:
            "JIS規格準拠の履歴書をブラウザだけで作成し、そのまま印刷・PDF保存できる無料ツールです。入力内容はサーバーに送信されず、証明写真の貼り付けやJSONバックアップにも対応しています。",
    });

    let containerRef: HTMLDivElement | undefined;
    let photoInputRef: HTMLInputElement | undefined;
    let jsonInputRef: HTMLInputElement | undefined;
    let entrySeq = 10;

    const [data, setData] = createSignal<ResumeData>(createEmptyResumeData());
    const [statusMessage, setStatusMessage] = createSignal<string>(
        "入力内容は自動的にお使いのブラウザ内にのみ保存されます（サーバー送信なし）。",
    );

    const shareLinks = createMemo(() =>
        buildSnsShareLinks(`${title()} | BlossomsArchive Tools`, "/resume-builder/"),
    );

    const age = createMemo(() => calculateAge(data().birthDate));

    let saveTimer: ReturnType<typeof setTimeout> | undefined;
    let hasLoadedInitial = false;

    onSettled(() => {
        try {
            const saved = localStorage.getItem(RESUME_STORAGE_KEY);
            if (saved) {
                const parsed = parseResumeJson(saved);
                if (parsed) {
                    setData(parsed);
                    setStatusMessage("ブラウザに保存されていた下書きを読み込みました。");
                }
            }
        } catch {
            // Ignore storage errors in restricted environments
        } finally {
            hasLoadedInitial = true;
        }
        return () => {
            if (saveTimer) clearTimeout(saveTimer);
        };
    });

    createEffect(
        () => data(),
        (current) => {
            if (!hasLoadedInitial) return;
            if (saveTimer) clearTimeout(saveTimer);
            saveTimer = setTimeout(() => {
                saveTimer = undefined;
                try {
                    localStorage.setItem(RESUME_STORAGE_KEY, JSON.stringify(current));
                } catch {
                    // Ignore quota/private mode errors
                }
            }, 300);
        },
    );

    const updateField = <K extends keyof ResumeData>(key: K, value: ResumeData[K]) => {
        setData((prev) => ({ ...prev, [key]: value }));
    };

    const addEntry = (section: "education" | "experience" | "licenses") => {
        entrySeq += 1;
        const newEntry: ResumeHistoryEntry = {
            id: `${section}-${entrySeq}`,
            year: "",
            month: "",
            text: "",
        };
        setData((prev) => ({
            ...prev,
            [section]: [...prev[section], newEntry],
        }));
    };

    const updateEntry = (
        section: "education" | "experience" | "licenses",
        id: string,
        field: "year" | "month" | "text",
        value: string,
    ) => {
        setData((prev) => ({
            ...prev,
            [section]: prev[section].map((item) =>
                item.id === id ? { ...item, [field]: value } : item,
            ),
        }));
    };

    const removeEntry = (section: "education" | "experience" | "licenses", id: string) => {
        setData((prev) => {
            const filtered = prev[section].filter((item) => item.id !== id);
            return {
                ...prev,
                [section]:
                    filtered.length > 0
                        ? filtered
                        : [{ id: `${section}-1`, year: "", month: "", text: "" }],
            };
        });
    };

    const handlePhotoChange = (e: Event) => {
        const input = e.currentTarget as HTMLInputElement;
        const file = input.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
            const result = typeof reader.result === "string" ? reader.result : "";
            const safeUrl = sanitizePhotoDataUrl(result);
            if (!safeUrl) {
                setStatusMessage("PNG / JPEG / WebP 形式の画像を選択してください。");
                return;
            }
            updateField("photoDataUrl", safeUrl);
            setStatusMessage("証明写真を読み込みました。");
        };
        reader.readAsDataURL(file);
        input.value = "";
    };

    const handlePrintPdf = (e: MouseEvent) => {
        animatePop(e.currentTarget as HTMLElement);
        trackEvent("tool_download", { tool: "resume-builder", paper: data().paperSize });
        setStatusMessage("印刷ダイアログから「PDFに保存」を選択してください。");
        if (typeof window !== "undefined" && typeof window.print === "function") {
            window.print();
        }
    };

    const handleExportJson = () => {
        const blob = new Blob([JSON.stringify(data(), null, 2)], {
            type: "application/json",
        });
        downloadBlobAsFile(blob, "resume-backup.json");
        setStatusMessage("履歴書データを JSON として保存しました。");
    };

    const handleImportJson = (e: Event) => {
        const input = e.currentTarget as HTMLInputElement;
        const file = input.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
            const text = typeof reader.result === "string" ? reader.result : "";
            const parsed = parseResumeJson(text);
            if (!parsed) {
                setStatusMessage("JSONファイルの形式が正しくありません。");
                return;
            }
            setData(parsed);
            setStatusMessage("バックアップから履歴書データを復元しました。");
        };
        reader.readAsText(file);
        input.value = "";
    };

    const handleClearAll = () => {
        const empty = createEmptyResumeData();
        setData(empty);
        try {
            localStorage.removeItem(RESUME_STORAGE_KEY);
        } catch {
            // Ignore
        }
        setStatusMessage("入力内容とブラウザ内の下書きデータを消去しました。");
    };

    const cellStyle = {
        border: "1px solid #374151",
        padding: "4px 6px",
        "vertical-align": "top",
    };

    return (
        <SimpleToolLayout
            containerRef={(el) => {
                containerRef = el;
            }}
            title={title()}
            description={description()}
            toolPath="/resume-builder"
            mobileOrder="controls-first"
            nextActions={[
                { label: "証明写真を作成する（30×40mm）", href: "/id-photo-maker/" },
                { label: "出力したPDFを圧縮・軽量化する", href: "/pdf-compressor/" },
                { label: "志望動機の文字数を数える", href: "/word-counter/" },
            ]}
            preview={
                <div class="ba-card">
                    <div class="ba-card-body ba-stack-4">
                        <div class="ba-action-row" style={{ "flex-wrap": "wrap" }}>
                            <button
                                type="button"
                                class="ba-btn ba-btn--primary"
                                onClick={handlePrintPdf}
                            >
                                <ToolIcon name="download" />
                                PDF保存 / 印刷（{data().paperSize}）
                            </button>
                            <button
                                type="button"
                                class="ba-btn ba-btn--outline ba-btn--sm"
                                onClick={handleExportJson}
                            >
                                JSON保存
                            </button>
                            <button
                                type="button"
                                class="ba-btn ba-btn--outline ba-btn--sm ba-text-danger"
                                onClick={handleClearAll}
                            >
                                全消去
                            </button>
                        </div>

                        <p class="ba-text-sm ba-text-muted" role="status">
                            {statusMessage()}
                        </p>

                        {/* 印刷・プレビュー用 JIS規格風シート */}
                        <style>{`@media print{body *{visibility:hidden!important}#ba-resume-print-sheet,#ba-resume-print-sheet *{visibility:visible!important}#ba-resume-print-sheet{position:absolute!important;left:0!important;top:0!important;width:100%!important;max-width:none!important;margin:0!important;padding:8mm!important;border:none!important;box-shadow:none!important;background:#fff!important;color:#111827!important}}`}</style>
                        <div
                            id="ba-resume-print-sheet"
                            style={{
                                "background-color": "#ffffff",
                                color: "#111827",
                                border: "1px solid #d1d5db",
                                "border-radius": "4px",
                                padding: "1rem",
                                "font-size": data().paperSize === "B5" ? "11px" : "12px",
                                "line-height": "1.45",
                                overflow: "auto",
                            }}
                        >
                            <div
                                style={{
                                    display: "flex",
                                    "justify-content": "space-between",
                                    "align-items": "flex-end",
                                    "margin-bottom": "6px",
                                }}
                            >
                                <span style={{ "font-size": "18px", "font-weight": "700", "letter-spacing": "0.25em" }}>
                                    履歴書
                                </span>
                                <span style={{ "font-size": "11px" }}>{data().dateStr}</span>
                            </div>

                            {/* 基本情報・写真エリア */}
                            <div
                                style={{
                                    display: "grid",
                                    "grid-template-columns": "1fr 96px",
                                    gap: "8px",
                                    "margin-bottom": "8px",
                                }}
                            >
                                <table style={{ width: "100%", "border-collapse": "collapse" }}>
                                    <tbody>
                                        <tr>
                                            <td style={cellStyle}>
                                                <div style={{ "font-size": "10px", color: "#4b5563" }}>
                                                    ふりがな: {data().furigana || "　"}
                                                </div>
                                                <div style={{ "font-size": "16px", "font-weight": "700", "margin-top": "2px" }}>
                                                    {data().name || "氏名未入力"}
                                                </div>
                                            </td>
                                        </tr>
                                        <tr>
                                            <td style={cellStyle}>
                                                <span>
                                                    生年月日: {data().birthDate || "----年--月--日"}
                                                    <Show when={age() !== null}>
                                                        {`（満 ${age()} 歳）`}
                                                    </Show>
                                                </span>
                                                <Show when={data().gender}>
                                                    <span style={{ "margin-left": "12px" }}>
                                                        性別: {data().gender}
                                                    </span>
                                                </Show>
                                            </td>
                                        </tr>
                                        <tr>
                                            <td style={cellStyle}>
                                                <div style={{ "font-size": "10px", color: "#4b5563" }}>
                                                    ふりがな: {data().addressFurigana || "　"}
                                                </div>
                                                <div>
                                                    〒{data().postalCode || "---"} {data().address || "現住所未入力"}
                                                </div>
                                                <div style={{ "margin-top": "2px" }}>
                                                    電話: {data().phone || "---"} ／ Email: {data().email || "---"}
                                                </div>
                                            </td>
                                        </tr>
                                    </tbody>
                                </table>

                                <div
                                    style={{
                                        border: "1px dashed #6b7280",
                                        height: "128px",
                                        display: "flex",
                                        "align-items": "center",
                                        "justify-content": "center",
                                        "text-align": "center",
                                        "font-size": "10px",
                                        color: "#4b5563",
                                        overflow: "hidden",
                                        "background-color": "#f9fafb",
                                    }}
                                >
                                    <Show
                                        when={data().photoDataUrl}
                                        fallback={<span>証明写真<br />30×40mm</span>}
                                    >
                                        <img
                                            src={data().photoDataUrl}
                                            alt="履歴書用証明写真"
                                            style={{
                                                width: "100%",
                                                height: "100%",
                                                "object-fit": "cover",
                                            }}
                                        />
                                    </Show>
                                </div>
                            </div>

                            {/* 学歴・職歴 */}
                            <table style={{ width: "100%", "border-collapse": "collapse", "margin-bottom": "8px" }}>
                                <thead>
                                    <tr>
                                        <th style={{ ...cellStyle, width: "54px", "text-align": "center" }}>年</th>
                                        <th style={{ ...cellStyle, width: "36px", "text-align": "center" }}>月</th>
                                        <th style={{ ...cellStyle, "text-align": "center" }}>学歴・職歴</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    <tr>
                                        <td style={cellStyle} />
                                        <td style={cellStyle} />
                                        <td style={{ ...cellStyle, "text-align": "center", "font-weight": "600" }}>学歴</td>
                                    </tr>
                                    <For each={data().education}>
                                        {(row) => (
                                            <tr>
                                                <td style={{ ...cellStyle, "text-align": "center" }}>{row.year}</td>
                                                <td style={{ ...cellStyle, "text-align": "center" }}>{row.month}</td>
                                                <td style={cellStyle}>{row.text || "　"}</td>
                                            </tr>
                                        )}
                                    </For>
                                    <tr>
                                        <td style={cellStyle} />
                                        <td style={cellStyle} />
                                        <td style={{ ...cellStyle, "text-align": "center", "font-weight": "600" }}>職歴</td>
                                    </tr>
                                    <For each={data().experience}>
                                        {(row) => (
                                            <tr>
                                                <td style={{ ...cellStyle, "text-align": "center" }}>{row.year}</td>
                                                <td style={{ ...cellStyle, "text-align": "center" }}>{row.month}</td>
                                                <td style={cellStyle}>{row.text || "　"}</td>
                                            </tr>
                                        )}
                                    </For>
                                </tbody>
                            </table>

                            {/* 免許・資格 */}
                            <table style={{ width: "100%", "border-collapse": "collapse", "margin-bottom": "8px" }}>
                                <thead>
                                    <tr>
                                        <th style={{ ...cellStyle, width: "54px", "text-align": "center" }}>年</th>
                                        <th style={{ ...cellStyle, width: "36px", "text-align": "center" }}>月</th>
                                        <th style={{ ...cellStyle, "text-align": "center" }}>免許・資格</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    <For each={data().licenses}>
                                        {(row) => (
                                            <tr>
                                                <td style={{ ...cellStyle, "text-align": "center" }}>{row.year}</td>
                                                <td style={{ ...cellStyle, "text-align": "center" }}>{row.month}</td>
                                                <td style={cellStyle}>{row.text || "　"}</td>
                                            </tr>
                                        )}
                                    </For>
                                </tbody>
                            </table>

                            {/* 志望動機・通勤・本人希望 */}
                            <table style={{ width: "100%", "border-collapse": "collapse" }}>
                                <tbody>
                                    <tr>
                                        <td style={cellStyle} colspan={2}>
                                            <div style={{ "font-weight": "600", "margin-bottom": "2px" }}>
                                                志望動機・特技・自己PRなど
                                            </div>
                                            <div style={{ "white-space": "pre-wrap", "min-height": "48px" }}>
                                                {data().motivation || "　"}
                                            </div>
                                        </td>
                                    </tr>
                                    <tr>
                                        <td style={{ ...cellStyle, width: "50%" }}>
                                            通勤時間: {data().commuteTime || "未記入"} ／ 扶養家族: {data().dependents || "0人"}
                                        </td>
                                        <td style={{ ...cellStyle, width: "50%" }}>
                                            配偶者: {data().spouse} ／ 配偶者の扶養義務: {data().spouseSupport}
                                        </td>
                                    </tr>
                                    <tr>
                                        <td style={cellStyle} colspan={2}>
                                            <div style={{ "font-weight": "600", "margin-bottom": "2px" }}>
                                                本人希望記入欄
                                            </div>
                                            <div style={{ "white-space": "pre-wrap", "min-height": "32px" }}>
                                                {data().requests || "　"}
                                            </div>
                                        </td>
                                    </tr>
                                </tbody>
                            </table>
                        </div>

                        <SnsShareIconBar links={shareLinks()} />
                    </div>
                </div>
            }
            controls={
                <form
                    class="ba-card"
                    {...({
                        toolname: "resume_builder",
                        tooldescription:
                            "JIS規格履歴書の内容を入力し、PDF保存・印刷用レイアウトを生成する",
                    } as Record<string, string>)}
                    onSubmit={(e) => e.preventDefault()}
                >
                    <div class="ba-card-body ba-stack-4">
                        {/* 用紙サイズ切替 */}
                        <div>
                            <span class="ba-label">用紙サイズ</span>
                            <div class="ba-pill-group">
                                <For each={["A4", "B5"] as ResumePaperSize[]}>
                                    {(size) => (
                                        <button
                                            type="button"
                                            class={`ba-btn ba-btn--sm ${data().paperSize === size ? "ba-btn--primary" : "ba-btn--outline"}`}
                                            onClick={() => updateField("paperSize", size)}
                                        >
                                            {size}サイズ
                                        </button>
                                    )}
                                </For>
                            </div>
                        </div>

                        {/* 基本情報 */}
                        <div class="ba-stack-3">
                            <h2 class="ba-section-title">基本情報・証明写真</h2>
                            <div class="ba-grid-2">
                                <div class="ba-field">
                                    <label class="ba-label" for="resume-name">氏名</label>
                                    <input
                                        id="resume-name"
                                        type="text"
                                        class="ba-input"
                                        placeholder="山田 太郎"
                                        value={data().name}
                                        onInput={(e) => updateField("name", e.currentTarget.value)}
                                    />
                                </div>
                                <div class="ba-field">
                                    <label class="ba-label" for="resume-furigana">ふりがな</label>
                                    <input
                                        id="resume-furigana"
                                        type="text"
                                        class="ba-input"
                                        placeholder="やまだ たろう"
                                        value={data().furigana}
                                        onInput={(e) => updateField("furigana", e.currentTarget.value)}
                                    />
                                </div>
                            </div>

                            <div class="ba-grid-2">
                                <div class="ba-field">
                                    <label class="ba-label" for="resume-birthdate">生年月日</label>
                                    <input
                                        id="resume-birthdate"
                                        type="date"
                                        class="ba-input"
                                        value={data().birthDate}
                                        onInput={(e) => updateField("birthDate", e.currentTarget.value)}
                                    />
                                </div>
                                <div class="ba-field">
                                    <label class="ba-label" for="resume-gender">性別（任意）</label>
                                    <select
                                        id="resume-gender"
                                        class="ba-select"
                                        value={data().gender}
                                        onChange={(e) => updateField("gender", e.currentTarget.value)}
                                    >
                                        <option value="">記載しない</option>
                                        <option value="男性">男性</option>
                                        <option value="女性">女性</option>
                                        <option value="その他">その他</option>
                                    </select>
                                </div>
                            </div>

                            <div class="ba-field">
                                <label class="ba-label" for="resume-photo-input">証明写真（30×40mm）</label>
                                <div class="ba-action-row" style={{ "flex-wrap": "wrap" }}>
                                    <input
                                        ref={photoInputRef}
                                        id="resume-photo-input"
                                        type="file"
                                        accept="image/png,image/jpeg,image/webp"
                                        class="ba-input"
                                        style={{ flex: "1" }}
                                        onChange={handlePhotoChange}
                                    />
                                    <Show when={data().photoDataUrl}>
                                        <button
                                            type="button"
                                            class="ba-btn ba-btn--outline ba-btn--sm"
                                            onClick={() => updateField("photoDataUrl", "")}
                                        >
                                            写真削除
                                        </button>
                                    </Show>
                                </div>
                                <p class="ba-text-xs ba-text-muted" style={{ "margin-top": "4px" }}>
                                    手元に証明写真がない場合は{" "}
                                    <a href="/id-photo-maker/" class="ba-link">
                                        証明写真メーカー
                                    </a>{" "}
                                    でスマホ写真から作成できます。
                                </p>
                            </div>
                        </div>

                        {/* 連絡先 */}
                        <div class="ba-stack-3">
                            <h2 class="ba-section-title">現住所・連絡先</h2>
                            <div class="ba-grid-2">
                                <div class="ba-field">
                                    <label class="ba-label" for="resume-postal">郵便番号</label>
                                    <input
                                        id="resume-postal"
                                        type="text"
                                        class="ba-input"
                                        placeholder="100-0001"
                                        value={data().postalCode}
                                        onInput={(e) => updateField("postalCode", e.currentTarget.value)}
                                    />
                                </div>
                                <div class="ba-field">
                                    <label class="ba-label" for="resume-phone">電話番号</label>
                                    <input
                                        id="resume-phone"
                                        type="tel"
                                        class="ba-input"
                                        placeholder="090-0000-0000"
                                        value={data().phone}
                                        onInput={(e) => updateField("phone", e.currentTarget.value)}
                                    />
                                </div>
                            </div>
                            <div class="ba-field">
                                <label class="ba-label" for="resume-address">現住所</label>
                                <input
                                    id="resume-address"
                                    type="text"
                                    class="ba-input"
                                    placeholder="東京都千代田区千代田1-1"
                                    value={data().address}
                                    onInput={(e) => updateField("address", e.currentTarget.value)}
                                />
                            </div>
                            <div class="ba-field">
                                <label class="ba-label" for="resume-email">メールアドレス</label>
                                <input
                                    id="resume-email"
                                    type="email"
                                    class="ba-input"
                                    placeholder="example@example.com"
                                    value={data().email}
                                    onInput={(e) => updateField("email", e.currentTarget.value)}
                                />
                            </div>
                        </div>

                        {/* 学歴 */}
                        <div class="ba-stack-2">
                            <div style={{ display: "flex", "justify-content": "space-between", "align-items": "center" }}>
                                <h2 class="ba-section-title">学歴</h2>
                                <button
                                    type="button"
                                    class="ba-btn ba-btn--outline ba-btn--xs"
                                    onClick={() => addEntry("education")}
                                >
                                    ＋ 行を追加
                                </button>
                            </div>
                            <For each={data().education}>
                                {(row, idx) => (
                                    <div style={{ display: "grid", "grid-template-columns": "4.5rem 3.5rem 1fr auto", gap: "0.4rem", "align-items": "center" }}>
                                        <input id={`rb-edu-year-${idx()}`} name={`rb-edu-year-${idx()}`}
                                            type="text"
                                            class="ba-input"
                                            aria-label={`学歴${idx() + 1}の年`}
                                            placeholder="年"
                                            value={row.year}
                                            onInput={(e) => updateEntry("education", row.id, "year", e.currentTarget.value)}
                                        />
                                        <input id={`rb-edu-month-${idx()}`} name={`rb-edu-month-${idx()}`}
                                            type="text"
                                            class="ba-input"
                                            aria-label={`学歴${idx() + 1}の月`}
                                            placeholder="月"
                                            value={row.month}
                                            onInput={(e) => updateEntry("education", row.id, "month", e.currentTarget.value)}
                                        />
                                        <input id={`rb-edu-label-${idx()}`} name={`rb-edu-label-${idx()}`}
                                            type="text"
                                            class="ba-input"
                                            aria-label={`学歴${idx() + 1}の内容`}
                                            placeholder="〇〇大学 〇〇学部 入学"
                                            value={row.text}
                                            onInput={(e) => updateEntry("education", row.id, "text", e.currentTarget.value)}
                                        />
                                        <button
                                            type="button"
                                            class="ba-btn ba-btn--ghost ba-btn--xs"
                                            aria-label={`学歴${idx() + 1}を削除`}
                                            onClick={() => removeEntry("education", row.id)}
                                        >
                                            ×
                                        </button>
                                    </div>
                                )}
                            </For>
                        </div>

                        {/* 職歴 */}
                        <div class="ba-stack-2">
                            <div style={{ display: "flex", "justify-content": "space-between", "align-items": "center" }}>
                                <h2 class="ba-section-title">職歴</h2>
                                <button
                                    type="button"
                                    class="ba-btn ba-btn--outline ba-btn--xs"
                                    onClick={() => addEntry("experience")}
                                >
                                    ＋ 行を追加
                                </button>
                            </div>
                            <For each={data().experience}>
                                {(row, idx) => (
                                    <div style={{ display: "grid", "grid-template-columns": "4.5rem 3.5rem 1fr auto", gap: "0.4rem", "align-items": "center" }}>
                                        <input id={`rb-exp-year-${idx()}`} name={`rb-exp-year-${idx()}`}
                                            type="text"
                                            class="ba-input"
                                            aria-label={`職歴${idx() + 1}の年`}
                                            placeholder="年"
                                            value={row.year}
                                            onInput={(e) => updateEntry("experience", row.id, "year", e.currentTarget.value)}
                                        />
                                        <input id={`rb-exp-month-${idx()}`} name={`rb-exp-month-${idx()}`}
                                            type="text"
                                            class="ba-input"
                                            aria-label={`職歴${idx() + 1}の月`}
                                            placeholder="月"
                                            value={row.month}
                                            onInput={(e) => updateEntry("experience", row.id, "month", e.currentTarget.value)}
                                        />
                                        <input id={`rb-exp-label-${idx()}`} name={`rb-exp-label-${idx()}`}
                                            type="text"
                                            class="ba-input"
                                            aria-label={`職歴${idx() + 1}の内容`}
                                            placeholder="株式会社〇〇 入社"
                                            value={row.text}
                                            onInput={(e) => updateEntry("experience", row.id, "text", e.currentTarget.value)}
                                        />
                                        <button
                                            type="button"
                                            class="ba-btn ba-btn--ghost ba-btn--xs"
                                            aria-label={`職歴${idx() + 1}を削除`}
                                            onClick={() => removeEntry("experience", row.id)}
                                        >
                                            ×
                                        </button>
                                    </div>
                                )}
                            </For>
                        </div>

                        {/* 免許・資格 */}
                        <div class="ba-stack-2">
                            <div style={{ display: "flex", "justify-content": "space-between", "align-items": "center" }}>
                                <h2 class="ba-section-title">免許・資格</h2>
                                <button
                                    type="button"
                                    class="ba-btn ba-btn--outline ba-btn--xs"
                                    onClick={() => addEntry("licenses")}
                                >
                                    ＋ 行を追加
                                </button>
                            </div>
                            <For each={data().licenses}>
                                {(row, idx) => (
                                    <div style={{ display: "grid", "grid-template-columns": "4.5rem 3.5rem 1fr auto", gap: "0.4rem", "align-items": "center" }}>
                                        <input id={`rb-lic-year-${idx()}`} name={`rb-lic-year-${idx()}`}
                                            type="text"
                                            class="ba-input"
                                            aria-label={`資格${idx() + 1}の年`}
                                            placeholder="年"
                                            value={row.year}
                                            onInput={(e) => updateEntry("licenses", row.id, "year", e.currentTarget.value)}
                                        />
                                        <input id={`rb-lic-month-${idx()}`} name={`rb-lic-month-${idx()}`}
                                            type="text"
                                            class="ba-input"
                                            aria-label={`資格${idx() + 1}の月`}
                                            placeholder="月"
                                            value={row.month}
                                            onInput={(e) => updateEntry("licenses", row.id, "month", e.currentTarget.value)}
                                        />
                                        <input id={`rb-lic-label-${idx()}`} name={`rb-lic-label-${idx()}`}
                                            type="text"
                                            class="ba-input"
                                            aria-label={`資格${idx() + 1}の内容`}
                                            placeholder="普通自動車第一種運転免許 取得"
                                            value={row.text}
                                            onInput={(e) => updateEntry("licenses", row.id, "text", e.currentTarget.value)}
                                        />
                                        <button
                                            type="button"
                                            class="ba-btn ba-btn--ghost ba-btn--xs"
                                            aria-label={`資格${idx() + 1}を削除`}
                                            onClick={() => removeEntry("licenses", row.id)}
                                        >
                                            ×
                                        </button>
                                    </div>
                                )}
                            </For>
                        </div>

                        {/* 志望動機・本人希望 */}
                        <div class="ba-field">
                            <label class="ba-label" for="resume-motivation">志望動機・特技・自己PRなど</label>
                            <textarea
                                id="resume-motivation"
                                class="ba-textarea"
                                rows={4}
                                placeholder="これまでの経験や志望動機をご記入ください。"
                                value={data().motivation}
                                onInput={(e) => updateField("motivation", e.currentTarget.value)}
                            />
                        </div>

                        <div class="ba-field">
                            <label class="ba-label" for="resume-requests">本人希望記入欄</label>
                            <textarea
                                id="resume-requests"
                                class="ba-textarea"
                                rows={2}
                                value={data().requests}
                                onInput={(e) => updateField("requests", e.currentTarget.value)}
                            />
                        </div>

                        {/* 詳細設定折りたたみ */}
                        <details class="ba-details">
                            <summary>詳細項目（通勤時間・扶養・提出日・JSON復元）</summary>
                            <div class="ba-stack-3" style={{ "margin-top": "0.75rem" }}>
                                <div class="ba-field">
                                    <label class="ba-label" for="resume-datestr">提出日表記</label>
                                    <input
                                        id="resume-datestr"
                                        type="text"
                                        class="ba-input"
                                        value={data().dateStr}
                                        onInput={(e) => updateField("dateStr", e.currentTarget.value)}
                                    />
                                </div>
                                <div class="ba-field">
                                    <label class="ba-label" for="resume-addr-furi">住所ふりがな</label>
                                    <input
                                        id="resume-addr-furi"
                                        type="text"
                                        class="ba-input"
                                        value={data().addressFurigana}
                                        onInput={(e) => updateField("addressFurigana", e.currentTarget.value)}
                                    />
                                </div>
                                <div class="ba-grid-2">
                                    <div class="ba-field">
                                        <label class="ba-label" for="resume-commute">通勤時間</label>
                                        <input
                                            id="resume-commute"
                                            type="text"
                                            class="ba-input"
                                            placeholder="約45分"
                                            value={data().commuteTime}
                                            onInput={(e) => updateField("commuteTime", e.currentTarget.value)}
                                        />
                                    </div>
                                    <div class="ba-field">
                                        <label class="ba-label" for="resume-dependents">扶養家族数</label>
                                        <input
                                            id="resume-dependents"
                                            type="text"
                                            class="ba-input"
                                            placeholder="0人"
                                            value={data().dependents}
                                            onInput={(e) => updateField("dependents", e.currentTarget.value)}
                                        />
                                    </div>
                                </div>
                                <div class="ba-grid-2">
                                    <div class="ba-field">
                                        <label class="ba-label" for="resume-spouse">配偶者</label>
                                        <select
                                            id="resume-spouse"
                                            class="ba-select"
                                            value={data().spouse}
                                            onChange={(e) => updateField("spouse", e.currentTarget.value)}
                                        >
                                            <option value="無">無</option>
                                            <option value="有">有</option>
                                        </select>
                                    </div>
                                    <div class="ba-field">
                                        <label class="ba-label" for="resume-spouse-sup">配偶者の扶養義務</label>
                                        <select
                                            id="resume-spouse-sup"
                                            class="ba-select"
                                            value={data().spouseSupport}
                                            onChange={(e) => updateField("spouseSupport", e.currentTarget.value)}
                                        >
                                            <option value="無">無</option>
                                            <option value="有">有</option>
                                        </select>
                                    </div>
                                </div>
                                <div class="ba-field">
                                    <label class="ba-label" for="resume-json-import">JSONバックアップから復元</label>
                                    <input
                                        ref={jsonInputRef}
                                        id="resume-json-import"
                                        type="file"
                                        accept="application/json,.json"
                                        class="ba-input"
                                        onChange={handleImportJson}
                                    />
                                </div>
                            </div>
                        </details>
                    </div>
                </form>
            }
        />
    );
}
