import { createMemo, createSignal, onSettled } from "solid-js";
import { SimpleToolLayout, SnsShareIconBar } from "../components/SimpleToolLayout";
import { usePageI18n } from "../i18n/index";
import { trackEvent } from "../utils/analytics";
import { playPageEntrance } from "../utils/animations";
import { buildSnsShareLinks } from "../utils/snsShare";
import { formatSql, minifySql } from "../utils/sqlFormatter";

const SAMPLE_SQL = `select u.id, u.name, count(o.id) as order_count from users u left join orders o on u.id = o.user_id where u.active = 1 and o.created_at >= '2026-01-01' group by u.id, u.name order by order_count desc limit 50;`;

export default function SqlFormatter() {
    let containerRef: HTMLDivElement | undefined;

    const { title, description } = usePageI18n("/sql-formatter", {
        defaultTitle: "SQL整形・フォーマットツール",
        defaultDescription:
            "SELECT・JOIN・WHERE・GROUP BYを含むSQLクエリを見やすく自動改行・インデント整形、キーワード大文字/小文字変換、1行圧縮（Minify）できるブラウザ完結の無料ツールです。",
    });

    const [inputSql, setInputSql] = createSignal(SAMPLE_SQL);
    const [uppercaseKeywords, setUppercaseKeywords] = createSignal(true);
    const [minifyMode, setMinifyMode] = createSignal(false);
    const [copied, setCopied] = createSignal(false);

    onSettled(() => {
        if (containerRef) playPageEntrance(containerRef);
    });

    const outputSql = createMemo(() =>
        minifyMode() ? minifySql(inputSql()) : formatSql(inputSql(), uppercaseKeywords()),
    );

    const shareLinks = createMemo(() =>
        buildSnsShareLinks(`${title()} | BlossomsArchive Tools`, "/sql-formatter/"),
    );

    const handleCopy = async () => {
        try {
            await navigator.clipboard.writeText(outputSql());
            setCopied(true);
            trackEvent("tool_copy", { tool: "sql-formatter" });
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
            toolPath="/sql-formatter"
            nextActions={[
                { label: "JSON整形・検証", href: "/json-formatter/" },
                { label: "正規表現テスター", href: "/regex-tester/" },
                { label: "Cron式 GUIジェネレーター", href: "/cron-builder/" },
            ]}
            title={title()}
            description={description()}
            preview={
                <section class="ba-card" aria-label="整形結果プレビュー">
                    <div class="ba-card-body ba-stack-4">
                        <pre
                            class="ba-surface-muted ba-mono ba-text-xs"
                            style={{
                                padding: "1rem",
                                "border-radius": "var(--ba-radius-sm)",
                                "min-height": "220px",
                                "max-height": "420px",
                                overflow: "auto",
                                margin: 0,
                                "white-space": "pre-wrap",
                            }}
                            data-testid="sql-output"
                        >
                            {outputSql()}
                        </pre>

                        <button
                            type="button"
                            class="ba-btn ba-btn--primary ba-w-full"
                            disabled={!outputSql()}
                            onClick={() => void handleCopy()}
                        >
                            {copied() ? "コピーしました" : "整形SQLをコピー"}
                        </button>
                        <SnsShareIconBar links={shareLinks()} />
                    </div>
                </section>
            }
            controls={
                <section class="ba-card" aria-label="SQL入力とオプション">
                    <div class="ba-card-body ba-stack-4">
                        <div class="ba-stack-2">
                            <label for="sql-input" class="ba-text-sm ba-font-semibold">
                                SQL クエリ入力
                            </label>
                            <textarea
                                id="sql-input"
                                rows={10}
                                class="ba-input ba-mono ba-text-xs"
                                style={{ width: "100%" }}
                                value={inputSql()}
                                onInput={(e) => setInputSql(e.currentTarget.value)}
                            />
                        </div>

                        <div class="ba-flex ba-flex-wrap ba-gap-2">
                            <button
                                type="button"
                                class={`ba-btn ba-btn--sm ${!minifyMode() ? "ba-btn--primary" : "ba-btn--outline"}`}
                                onClick={() => setMinifyMode(false)}
                            >
                                改行・整形
                            </button>
                            <button
                                type="button"
                                class={`ba-btn ba-btn--sm ${minifyMode() ? "ba-btn--primary" : "ba-btn--outline"}`}
                                onClick={() => setMinifyMode(true)}
                            >
                                1行圧縮 (Minify)
                            </button>
                            <button
                                type="button"
                                class="ba-btn ba-btn--ghost ba-btn--sm"
                                onClick={() => setInputSql("")}
                            >
                                クリア
                            </button>
                        </div>

                        <label class="ba-flex ba-items-center ba-gap-2 ba-text-xs">
                            <input
                                type="checkbox"
                                checked={uppercaseKeywords()}
                                onChange={(e) => setUppercaseKeywords(e.currentTarget.checked)}
                            />
                            <span>SQL予約語を大文字に変換する (SELECT / FROM / WHERE 等)</span>
                        </label>
                    </div>
                </section>
            }
        />
    );
}
