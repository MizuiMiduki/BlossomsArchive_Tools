import { For, Show, createMemo, createSignal, onSettled } from "solid-js";
import AdSense from "../components/AdSense";
import SnsAccountYearConnector from "../components/SnsAccountYearConnector";
import { playPageEntrance } from "../utils/animations";
import type { SnsYearPostItem } from "../utils/snsAccountClient";
import { buildSnsShareLinks, shareOrCopyPngBlob } from "../utils/snsShare";
import { parseRawPostsInput } from "../utils/snsStyleAnalyzer";
import {
    renderWrappedCardPng,
    summarizeWrappedYear,
    type WrappedCardRatio,
    type WrappedCardThemeId,
} from "../utils/snsWrapped";

export default function SnsWrapped() {
    let pageRef: HTMLDivElement | undefined;
    const currentYear = new Date().getFullYear();

    const [targetYear, setTargetYear] = createSignal(currentYear);
    const [accountName, setAccountName] = createSignal("My Account");
    const [posts, setPosts] = createSignal<SnsYearPostItem[]>([
        {
            id: "sample-1",
            text: "今年は新しいWebツールをたくさん公開できて最高でした！ #個人開発",
            createdAt: new Date(currentYear, 10, 15, 22, 30),
            reactionsCount: 42,
            repostsCount: 12,
            repliesCount: 3,
            imageUrls: [],
        },
        {
            id: "sample-2",
            text: "春の桜フォトウォーク！カメラを持って散歩するのが楽しい季節です。 #写真",
            createdAt: new Date(currentYear, 3, 5, 14, 10),
            reactionsCount: 68,
            repostsCount: 9,
            repliesCount: 5,
            imageUrls: [],
        },
        {
            id: "sample-3",
            text: "深夜のコーディングタイム。静かな時間に集中して機能実装を進めるのが好き！",
            createdAt: new Date(currentYear, 7, 20, 23, 45),
            reactionsCount: 31,
            repostsCount: 4,
            repliesCount: 2,
            imageUrls: [],
        },
    ]);
    const [themeId, setThemeId] = createSignal<WrappedCardThemeId>("midnight");
    const [ratio, setRatio] = createSignal<WrappedCardRatio>("portrait");
    const [statusMsg, setStatusMsg] = createSignal("");
    const [errorMsg, setErrorMsg] = createSignal("");

    onSettled(() => {
        if (pageRef) playPageEntrance(pageRef);
    });

    const summary = createMemo(() =>
        summarizeWrappedYear(posts(), targetYear(), accountName()),
    );

    const maxMonthly = createMemo(() =>
        Math.max(1, ...summary().monthlyCounts),
    );

    const shareLinks = createMemo(() =>
        buildSnsShareLinks(summary().shareText, "/sns-wrapped"),
    );

    const handleImportText = (raw: string) => {
        const parsed = parseRawPostsInput(raw);
        if (parsed.length === 0) {
            setPosts([]);
            return;
        }
        const fallbackDate = new Date(targetYear(), 0, 1, 12, 0);
        setPosts(
            parsed.map((p, idx) => ({
                id: `manual-${idx}`,
                text: p.text,
                createdAt: p.createdAt ?? fallbackDate,
                reactionsCount: 0,
                repostsCount: 0,
                repliesCount: 0,
                imageUrls: [],
            })),
        );
        setStatusMsg(`${parsed.length}件のテキスト投稿を読み込みました（${targetYear()}年分を集計）。`);
    };

    const handleDownloadPng = async () => {
        setErrorMsg("");
        try {
            const blob = await renderWrappedCardPng(summary(), themeId(), ratio());
            const url = URL.createObjectURL(blob);
            if (!url.startsWith("blob:")) {
                URL.revokeObjectURL(url);
                throw new Error("安全なオブジェクトURLを生成できませんでした。");
            }
            const a = document.createElement("a");
            a.href = url;
            a.download = `sns-wrapped-${targetYear()}.png`;
            a.click();
            window.setTimeout(() => URL.revokeObjectURL(url), 1000);
            setStatusMsg(`${targetYear()}年のWrappedカードをPNG保存しました。`);
        } catch (err) {
            setErrorMsg(err instanceof Error ? err.message : "画像生成に失敗しました。");
        }
    };

    const handleSharePng = async () => {
        setErrorMsg("");
        try {
            const blob = await renderWrappedCardPng(summary(), themeId(), ratio());
            const outcome = await shareOrCopyPngBlob(
                blob,
                `sns-wrapped-${targetYear()}.png`,
                `${targetYear()} SNS Wrapped`,
                summary().shareText,
            );
            if (outcome === "shared") setStatusMsg("共有シートから送信しました。");
            else if (outcome === "copied") setStatusMsg("画像をクリップボードにコピーしました。");
            else await handleDownloadPng();
        } catch (err) {
            setErrorMsg(err instanceof Error ? err.message : "共有に失敗しました。");
        }
    };

    return (
        <div ref={pageRef} class="ba-container ba-stack-6">
            <header class="ba-stack-2">
                <h1 class="ba-title-xl">SNS年間まとめ（Wrapped）カードメーカー</h1>
                <p class="ba-text-sm ba-text-muted">
                    連携アカウント（Misskey・Mastodon・Bluesky）やログから対象年（アカウント開設年〜今年）の活動を集計し、振り返りカード画像（PNG）をブラウザ内だけで作成できます。
                </p>
            </header>

            <SnsAccountYearConnector
                targetYear={targetYear()}
                onYearChange={(y) => setTargetYear(y)}
                onFetched={(res) => {
                    setAccountName(`${res.session.displayName} (${res.session.handle})`);
                    setPosts(res.posts);
                }}
                actionLabel={`${targetYear()}年の投稿を集計`}
            />

            <div class="ba-grid ba-grid--lg-12 ba-gap-6">
                {/* 左：カード設定＆手動テキスト追記 */}
                <section class="ba-lg-col-span-5 ba-stack-4" aria-label="カード設定と手動入力">
                    <div class="ba-card ba-stack-3">
                        <h2 class="ba-title-md">カードデザイン設定</h2>
                        <div class="ba-stack-1">
                            <label for="wrapped-account-label" class="ba-label">
                                表示アカウント名
                            </label>
                            <input
                                id="wrapped-account-label"
                                type="text"
                                class="ba-input"
                                value={accountName()}
                                onInput={(e) => setAccountName(e.currentTarget.value)}
                            />
                        </div>

                        <div class="ba-grid ba-grid--cols-2 ba-gap-3">
                            <div class="ba-stack-1">
                                <label for="wrapped-theme-select" class="ba-label">
                                    カラーテーマ
                                </label>
                                <select
                                    id="wrapped-theme-select"
                                    class="ba-select"
                                    value={themeId()}
                                    onChange={(e) => setThemeId(e.currentTarget.value as WrappedCardThemeId)}
                                >
                                    <option value="midnight">ミッドナイトブルー</option>
                                    <option value="sunset">サンセットオレンジ</option>
                                    <option value="forest">フォレストグリーン</option>
                                </select>
                            </div>
                            <div class="ba-stack-1">
                                <label for="wrapped-ratio-select" class="ba-label">
                                    画像サイズ比率
                                </label>
                                <select
                                    id="wrapped-ratio-select"
                                    class="ba-select"
                                    value={ratio()}
                                    onChange={(e) => setRatio(e.currentTarget.value as WrappedCardRatio)}
                                >
                                    <option value="portrait">縦長 (1080×1350)</option>
                                    <option value="landscape">横長OGP (1200×630)</option>
                                </select>
                            </div>
                        </div>

                        <div class="ba-flex ba-flex-wrap ba-gap-2" style={{ "padding-top": "0.5rem" }}>
                            <button
                                type="button"
                                class="ba-btn ba-btn--primary"
                                onClick={handleDownloadPng}
                            >
                                {targetYear()}年Wrapped画像を保存
                            </button>
                            <button
                                type="button"
                                class="ba-btn ba-btn--secondary"
                                onClick={handleSharePng}
                            >
                                画像を共有 / コピー
                            </button>
                        </div>
                    </div>

                    <div class="ba-card ba-stack-3">
                        <div class="ba-flex ba-items-center ba-justify-between ba-gap-2">
                            <h2 class="ba-title-md">テキスト・JSONから集計（任意）</h2>
                            <button
                                type="button"
                                class="ba-btn ba-btn--ghost ba-btn--sm"
                                onClick={() => {
                                    setPosts([]);
                                    setStatusMsg("集計データをリセットしました。");
                                }}
                            >
                                リセット
                            </button>
                        </div>
                        <textarea
                            class="ba-textarea ba-mono"
                            rows={5}
                            aria-label="手動投稿ログ入力"
                            placeholder={`${targetYear()}-12-01 21:00 投稿テキスト...\nまたは JSON エクスポートを貼り付け`}
                            onChange={(e) => handleImportText(e.currentTarget.value)}
                        />
                    </div>

                    <Show when={errorMsg()}>
                        <div class="ba-alert ba-alert--danger" role="alert">
                            {errorMsg()}
                        </div>
                    </Show>
                    <Show when={statusMsg() && !errorMsg()}>
                        <div class="ba-alert ba-alert--success" role="status">
                            {statusMsg()}
                        </div>
                    </Show>
                </section>

                {/* 右：年間集計プレビュー */}
                <section class="ba-lg-col-span-7 ba-stack-4" aria-label="年間まとめプレビュー">
                    <div class="ba-card ba-stack-4">
                        <div class="ba-flex ba-flex-wrap ba-items-center ba-justify-between ba-gap-2">
                            <h2 class="ba-title-xl ba-text-primary">{summary().targetYear} SNS Wrapped</h2>
                            <span class="ba-badge ba-badge--primary">{summary().accountName}</span>
                        </div>

                        <div class="ba-grid ba-grid--cols-2 ba-grid--sm-4 ba-gap-3">
                            <div class="ba-card ba-card--subtle ba-stack-1" style={{ padding: "0.75rem" }}>
                                <span class="ba-text-xs ba-text-muted">年間投稿数</span>
                                <span class="ba-text-lg ba-font-bold">{summary().totalPosts} 件</span>
                            </div>
                            <div class="ba-card ba-card--subtle ba-stack-1" style={{ padding: "0.75rem" }}>
                                <span class="ba-text-xs ba-text-muted">合計文字数</span>
                                <span class="ba-text-lg ba-font-bold">{summary().totalChars.toLocaleString()} 字</span>
                            </div>
                            <div class="ba-card ba-card--subtle ba-stack-1" style={{ padding: "0.75rem" }}>
                                <span class="ba-text-xs ba-text-muted">最活発な月</span>
                                <span class="ba-text-lg ba-font-bold">
                                    {summary().mostActiveMonth ? `${summary().mostActiveMonth}月` : "—"}
                                </span>
                            </div>
                            <div class="ba-card ba-card--subtle ba-stack-1" style={{ padding: "0.75rem" }}>
                                <span class="ba-text-xs ba-text-muted">総リアクション</span>
                                <span class="ba-text-lg ba-font-bold">
                                    {(summary().totalReactions + summary().totalReposts).toLocaleString()}
                                </span>
                            </div>
                        </div>

                        {/* 月別投稿グラフ */}
                        <div class="ba-stack-2">
                            <h3 class="ba-title-sm">{summary().targetYear}年 月別アクティビティ</h3>
                            <div
                                class="ba-flex ba-items-end ba-gap-2"
                                style={{ height: "100px" }}
                                role="img"
                                aria-label="1月から12月までの月別投稿グラフ"
                            >
                                <For each={summary().monthlyCounts}>
                                    {(cnt, idx) => (
                                        <div class="ba-flex-1 ba-flex ba-flex-col ba-items-center ba-justify-end" style={{ height: "100%" }}>
                                            <div
                                                style={{
                                                    width: "100%",
                                                    height: cnt > 0 ? `${Math.max(12, Math.round((cnt / maxMonthly()) * 100))}%` : "4px",
                                                    "border-radius": "4px 4px 0 0",
                                                    "background-color":
                                                        idx() + 1 === summary().mostActiveMonth
                                                            ? "var(--ba-primary)"
                                                            : cnt > 0
                                                              ? "color-mix(in srgb, var(--ba-primary) 55%, transparent)"
                                                              : "var(--ba-surface-2)",
                                                }}
                                                title={`${idx() + 1}月: ${cnt}件`}
                                            />
                                            <span class="ba-text-xs ba-text-muted" style={{ "font-size": "0.65rem" }}>
                                                {idx() + 1}
                                            </span>
                                        </div>
                                    )}
                                </For>
                            </div>
                        </div>

                        {/* 頻出ワード & ベスト投稿 */}
                        <div class="ba-grid ba-grid--cols-1 ba-grid--sm-2 ba-gap-4">
                            <div class="ba-stack-2">
                                <h3 class="ba-title-sm">今年の頻出ワード・タグ</h3>
                                <div class="ba-flex ba-flex-wrap ba-gap-1">
                                    <For each={summary().topWords.slice(0, 6)}>
                                        {(w) => (
                                            <span class="ba-badge ba-badge--neutral">
                                                {w.word} ({w.count})
                                            </span>
                                        )}
                                    </For>
                                    <For each={summary().topHashtags.slice(0, 4)}>
                                        {(t) => (
                                            <span class="ba-badge ba-badge--primary">
                                                {t.tag} ({t.count})
                                            </span>
                                        )}
                                    </For>
                                </div>
                            </div>
                            <div class="ba-stack-2">
                                <h3 class="ba-title-sm">反響が多かった投稿</h3>
                                <Show
                                    when={summary().topPosts.length > 0}
                                    fallback={<p class="ba-text-xs ba-text-muted">該当年の投稿データがありません。</p>}
                                >
                                    <ul class="ba-stack-1 ba-text-xs" style={{ margin: 0, "padding-left": "1rem" }}>
                                        <For each={summary().topPosts}>
                                            {(p) => (
                                                <li>
                                                    {p.text.slice(0, 48)}
                                                    {p.text.length > 48 ? "…" : ""} (反応 {p.reactionsCount + p.repostsCount})
                                                </li>
                                            )}
                                        </For>
                                    </ul>
                                </Show>
                            </div>
                        </div>

                        <div class="ba-flex ba-flex-wrap ba-gap-2">
                            <For each={shareLinks()}>
                                {(link) => (
                                    <a
                                        href={link.href}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        class="ba-btn ba-btn--ghost ba-btn--sm"
                                    >
                                        {link.label}
                                    </a>
                                )}
                            </For>
                        </div>
                    </div>
                </section>
            </div>

            <AdSense slot="2824614820" />
        </div>
    );
}
