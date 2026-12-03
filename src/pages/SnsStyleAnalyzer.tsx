import { For, Show, createMemo, createSignal, onSettled } from "solid-js";
import AdSense from "../components/AdSense";
import { playPageEntrance } from "../utils/animations";
import { buildSnsShareLinks, shareOrCopyPngBlob } from "../utils/snsShare";
import type { SnsPlatformId } from "../utils/snsImportApi";
import {
    analyzePostsStyle,
    fetchPublicSnsPostsForAnalysis,
    parseRawPostsInput,
    renderStyleDiagnosisCardPng,
    type ParsedPostEntry,
} from "../utils/snsStyleAnalyzer";

const SAMPLE_PRESETS: Record<"nightCreator" | "morningDev", { label: string; raw: string }> = {
    nightCreator: {
        label: "夜型クリエイター例",
        raw: [
            "2026-12-01 23:18 今日もイラストの線画が終わらないかも…でも深夜の作業って集中できて最高！！ #イラスト制作",
            "2026-12-01 23:54 コーヒー淹れた！この配色のコントラストどうかな？かなりお気に入りなんだけど！",
            "2026-12-02 00:42 やっとレイヤー整理が終わった〜！みんなもう寝てるかな？ #創作クラスタ",
            "2026-12-02 01:15 線画のブラシ設定変えたらめちゃくちゃ描きやすくなったw 神アップデートかもしれない",
            "2026-12-02 22:30 帰宅！今日も進捗進めるぞ〜！昨日のラフ見直したら結構いい感じだった！",
            "2026-12-02 23:40 背景のライティング調整中…あとちょっとで完成しそう！",
            "2026-12-03 00:25 完成した！！見てもらえると嬉しいです！ #イラスト完成",
            "2026-12-03 21:50 ネーム考えながら音楽聴いてる。夜がいちばんアイデア浮かぶよね",
        ].join("\n"),
    },
    morningDev: {
        label: "朝活エンジニア例",
        raw: [
            "2026-12-01 06:45 おはようございます！朝イチでTypeScriptの型定義を整理しました。 #朝活",
            "2026-12-01 07:30 ビルド時間を20%短縮できました。キャッシュ戦略を見直したのが大きいです。 #Web開発",
            "2026-12-01 12:15 ランチ休憩。午後はテストカバレッジの改善を進めます。",
            "2026-12-02 07:10 今朝もコードレビュー完了です。読みやすいコンポーネント分割は大事ですね。",
            "2026-12-02 08:05 リリース準備が整いました！問題なさそうです。 #個人開発",
            "2026-12-03 06:55 新機能の仕様を整理しています。クライアント完結で動く構成にしました。",
            "2026-12-03 07:50 おはようございます！パフォーマンス計測の結果、Lighthouse 100点を維持できました！",
        ].join("\n"),
    },
};

export default function SnsStyleAnalyzer() {
    let pageRef: HTMLDivElement | undefined;
    let fileInputRef: HTMLInputElement | undefined;

    const [snsInput, setSnsInput] = createSignal("");
    const [platformHint, setPlatformHint] = createSignal<SnsPlatformId>("auto");
    const [rawText, setRawText] = createSignal(SAMPLE_PRESETS.nightCreator.raw);
    const [fetchedPosts, setFetchedPosts] = createSignal<ParsedPostEntry[] | null>(null);
    const [accountLabel, setAccountLabel] = createSignal("");
    const [isLoading, setIsLoading] = createSignal(false);
    const [statusMsg, setStatusMsg] = createSignal("");
    const [errorMsg, setErrorMsg] = createSignal("");

    onSettled(() => {
        if (pageRef) playPageEntrance(pageRef);
    });

    const activeEntries = createMemo<ParsedPostEntry[]>(() => {
        const fetched = fetchedPosts();
        if (fetched && fetched.length > 0) return fetched;
        return parseRawPostsInput(rawText());
    });

    const diagnosis = createMemo(() => analyzePostsStyle(activeEntries()));

    const maxHourlyCount = createMemo(() => {
        const counts = diagnosis().hourlyCounts;
        const max = Math.max(1, ...counts);
        return max;
    });

    const shareLinks = createMemo(() =>
        buildSnsShareLinks(diagnosis().shareText, "/sns-style-analyzer"),
    );

    const handleFetchSns = async (e: Event) => {
        e.preventDefault();
        const target = snsInput().trim();
        if (!target) {
            setErrorMsg("SNSのプロフィールURLまたは @user@host 形式を入力してください。");
            return;
        }
        setIsLoading(true);
        setErrorMsg("");
        setStatusMsg("");
        try {
            const res = await fetchPublicSnsPostsForAnalysis(target, platformHint());
            setAccountLabel(res.accountLabel);
            if (res.posts.length > 0) {
                setFetchedPosts(res.posts);
                setRawText(
                    res.posts
                        .map((p) => {
                            const ts = p.createdAt
                                ? `${p.createdAt.getFullYear()}-${String(p.createdAt.getMonth() + 1).padStart(2, "0")}-${String(p.createdAt.getDate()).padStart(2, "0")} ${String(p.createdAt.getHours()).padStart(2, "0")}:${String(p.createdAt.getMinutes()).padStart(2, "0")} `
                                : "";
                            return `${ts}${p.text.replace(/\r?\n/g, " ")}`;
                        })
                        .join("\n"),
                );
                setStatusMsg(`${res.accountLabel} から公開投稿 ${res.posts.length} 件を取得して診断しました。`);
            } else {
                setFetchedPosts(null);
                setStatusMsg(res.notice ?? `${res.accountLabel} を設定しました。`);
            }
        } catch (err) {
            setErrorMsg(err instanceof Error ? err.message : "公開投稿の取得に失敗しました。");
        } finally {
            setIsLoading(false);
        }
    };

    const handleFileUpload = async (e: Event) => {
        const input = e.currentTarget as HTMLInputElement;
        const file = input.files?.[0];
        if (!file) return;
        setErrorMsg("");
        try {
            const text = await file.text();
            setFetchedPosts(null);
            setAccountLabel(file.name);
            setRawText(text);
            setStatusMsg(`${file.name} を読み込みました。`);
        } catch {
            setErrorMsg("ファイルの読み込みに失敗しました。");
        } finally {
            input.value = "";
        }
    };

    const handleReset = () => {
        setSnsInput("");
        setRawText("");
        setFetchedPosts(null);
        setAccountLabel("");
        setErrorMsg("");
        setStatusMsg("入力内容をクリアしました。");
    };

    const handleDownloadCard = async () => {
        if (diagnosis().postCount === 0) return;
        setErrorMsg("");
        try {
            const blob = await renderStyleDiagnosisCardPng(diagnosis(), accountLabel() || undefined);
            const url = URL.createObjectURL(blob);
            if (!url.startsWith("blob:")) {
                URL.revokeObjectURL(url);
                throw new Error("安全なオブジェクトURLを生成できませんでした。");
            }
            const a = document.createElement("a");
            a.href = url;
            a.download = "sns-style-diagnosis.png";
            a.click();
            window.setTimeout(() => URL.revokeObjectURL(url), 1000);
            setStatusMsg("診断結果カードをPNG画像として保存しました。");
        } catch (err) {
            setErrorMsg(err instanceof Error ? err.message : "画像生成に失敗しました。");
        }
    };

    const handleShareCardImage = async () => {
        if (diagnosis().postCount === 0) return;
        setErrorMsg("");
        try {
            const blob = await renderStyleDiagnosisCardPng(diagnosis(), accountLabel() || undefined);
            const outcome = await shareOrCopyPngBlob(
                blob,
                "sns-style-diagnosis.png",
                "投稿スタイル＆活動時間帯診断",
                diagnosis().shareText,
            );
            if (outcome === "shared") {
                setStatusMsg("診断結果画像を共有シートから送信しました。");
            } else if (outcome === "copied") {
                setStatusMsg("診断結果画像をクリップボードにコピーしました。");
            } else {
                await handleDownloadCard();
            }
        } catch (err) {
            setErrorMsg(err instanceof Error ? err.message : "画像共有に失敗しました。");
        }
    };

    const handleCopyShareText = async () => {
        try {
            await navigator.clipboard.writeText(diagnosis().shareText);
            setStatusMsg("診断結果テキストをコピーしました。");
        } catch {
            setErrorMsg("クリップボードへのコピーに失敗しました。");
        }
    };

    return (
        <div ref={pageRef} class="ba-container ba-stack-6">
            <header class="ba-stack-2">
                <h1 class="ba-title-xl">投稿スタイル＆口癖・活動時間帯診断メーカー</h1>
                <p class="ba-text-sm ba-text-muted">
                    Misskey・Mastodon・Bluesky・Threads の投稿テキストや公開投稿・エクスポートJSONから、あなたの投稿タイプ・口癖ランキング・24時間の活動時間帯をブラウザ内だけで無料診断します。
                </p>
            </header>

            <div class="ba-grid ba-grid--lg-12 ba-gap-6">
                {/* 左ペイン：入力・読込 */}
                <section class="ba-lg-col-span-5 ba-stack-4" aria-label="投稿データの入力">
                    <div class="ba-card ba-stack-4">
                        <h2 class="ba-title-md">1. Misskey / Mastodon / Bluesky / Threads 連携</h2>
                        <form
                            onSubmit={handleFetchSns}
                            class="ba-stack-3"
                            {...({
                                toolname: "fetch-sns-posts-for-style",
                                tooldescription: "Misskey・Mastodon・Bluesky・Threadsのアカウントから投稿スタイルと口癖を診断します",
                            } as Record<string, string>)}
                        >
                            <div class="ba-stack-1">
                                <label for="sns-account-input" class="ba-label">
                                    プロフィールURL / ハンドル
                                </label>
                                <input
                                    id="sns-account-input"
                                    type="text"
                                    class="ba-input"
                                    placeholder="例: @user@misskey.io / @user@mastodon.social / user.bsky.social / https://www.threads.net/@user"
                                    value={snsInput()}
                                    onInput={(e) => setSnsInput(e.currentTarget.value)}
                                />
                            </div>
                            <div class="ba-flex ba-flex-wrap ba-gap-2">
                                <label for="sns-platform-select" class="ba-sr-only">
                                    SNSプラットフォーム選択
                                </label>
                                <select
                                    id="sns-platform-select"
                                    class="ba-select"
                                    style={{ width: "auto", "flex-grow": 1 }}
                                    value={platformHint()}
                                    onChange={(e) =>
                                        setPlatformHint(e.currentTarget.value as SnsPlatformId)
                                    }
                                >
                                    <option value="auto">自動判定</option>
                                    <option value="misskey">Misskey</option>
                                    <option value="mastodon">Mastodon</option>
                                    <option value="bluesky">Bluesky</option>
                                    <option value="threads">Threads</option>
                                </select>
                                <button
                                    type="submit"
                                    class="ba-btn ba-btn--primary"
                                    disabled={isLoading()}
                                >
                                    {isLoading() ? "取得中..." : "投稿を取得して診断"}
                                </button>
                            </div>
                        </form>
                    </div>

                    <div class="ba-card ba-stack-3">
                        <div class="ba-flex ba-flex-wrap ba-items-center ba-justify-between ba-gap-2">
                            <h2 class="ba-title-md">2. 投稿テキスト入力・ファイル読込</h2>
                            <button
                                type="button"
                                class="ba-btn ba-btn--ghost ba-btn--sm"
                                onClick={handleReset}
                            >
                                クリア
                            </button>
                        </div>

                        <div class="ba-flex ba-flex-wrap ba-gap-2">
                            <button
                                type="button"
                                class="ba-btn ba-btn--secondary ba-btn--sm"
                                onClick={() => {
                                    setFetchedPosts(null);
                                    setAccountLabel(SAMPLE_PRESETS.nightCreator.label);
                                    setRawText(SAMPLE_PRESETS.nightCreator.raw);
                                    setErrorMsg("");
                                    setStatusMsg("夜型クリエイターのサンプルを読み込みました。");
                                }}
                            >
                                {SAMPLE_PRESETS.nightCreator.label}
                            </button>
                            <button
                                type="button"
                                class="ba-btn ba-btn--secondary ba-btn--sm"
                                onClick={() => {
                                    setFetchedPosts(null);
                                    setAccountLabel(SAMPLE_PRESETS.morningDev.label);
                                    setRawText(SAMPLE_PRESETS.morningDev.raw);
                                    setErrorMsg("");
                                    setStatusMsg("朝活エンジニアのサンプルを読み込みました。");
                                }}
                            >
                                {SAMPLE_PRESETS.morningDev.label}
                            </button>
                            <button
                                type="button"
                                class="ba-btn ba-btn--outline ba-btn--sm"
                                onClick={() => fileInputRef?.click()}
                            >
                                ファイル読込 (.txt / .json)
                            </button>
                            <input
                                ref={fileInputRef}
                                type="file"
                                accept=".txt,.csv,.json,.log"
                                class="ba-sr-only"
                                aria-label="投稿ログファイルを選択"
                                onChange={handleFileUpload}
                            />
                        </div>

                        <div class="ba-stack-1">
                            <label for="raw-posts-textarea" class="ba-label">
                                投稿ログ（1行1投稿・先頭に時刻があると活動時間帯も集計）
                            </label>
                            <textarea
                                id="raw-posts-textarea"
                                class="ba-textarea ba-mono"
                                rows={10}
                                placeholder="2026-12-03 23:15 今日も作業がんばる！&#10;おはよう！今日もいい天気かも"
                                value={rawText()}
                                onInput={(e) => {
                                    setFetchedPosts(null);
                                    setRawText(e.currentTarget.value);
                                }}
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
                    </div>
                </section>

                {/* 右ペイン：診断結果 */}
                <section class="ba-lg-col-span-7 ba-stack-4" aria-label="診断結果">
                    <div class="ba-card ba-stack-4">
                        <div class="ba-flex ba-flex-wrap ba-items-center ba-justify-between ba-gap-2">
                            <span class="ba-badge ba-badge--primary">診断タイプ</span>
                            <span class="ba-text-xs ba-text-muted">
                                解析対象: {diagnosis().postCount} 件（時刻付き {diagnosis().timedPostCount} 件）
                            </span>
                        </div>

                        <div class="ba-stack-1">
                            <h2 class="ba-title-xl ba-text-primary">{diagnosis().typeTitle}</h2>
                            <p class="ba-text-sm ba-font-bold">{diagnosis().typeSubtitle}</p>
                            <p class="ba-text-sm ba-text-muted">{diagnosis().typeSummary}</p>
                        </div>

                        <div class="ba-grid ba-grid--cols-2 ba-grid--sm-3 ba-gap-3">
                            <div class="ba-card ba-card--subtle ba-stack-1" style={{ padding: "0.75rem" }}>
                                <span class="ba-text-xs ba-text-muted">平均文字数</span>
                                <span class="ba-text-lg ba-font-bold">{diagnosis().avgLength} 文字</span>
                            </div>
                            <div class="ba-card ba-card--subtle ba-stack-1" style={{ padding: "0.75rem" }}>
                                <span class="ba-text-xs ba-text-muted">最大文字数</span>
                                <span class="ba-text-lg ba-font-bold">{diagnosis().maxLength} 文字</span>
                            </div>
                            <div class="ba-card ba-card--subtle ba-stack-1" style={{ padding: "0.75rem" }}>
                                <span class="ba-text-xs ba-text-muted">ピーク時間帯</span>
                                <span class="ba-text-lg ba-font-bold">
                                    {diagnosis().peakHour !== null ? `${diagnosis().peakHour}時台` : "—"}
                                </span>
                            </div>
                        </div>

                        {/* 6軸スタイル指標 */}
                        <div class="ba-stack-2">
                            <h3 class="ba-title-sm">スタイルバランス指標</h3>
                            <div class="ba-grid ba-grid--cols-1 ba-grid--sm-2 ba-gap-3">
                                {[
                                    { label: "熱量（感嘆・勢い）", value: diagnosis().scores.energy },
                                    { label: "丁寧さ（です/ます）", value: diagnosis().scores.politeness },
                                    { label: "夜型度（深夜比率）", value: diagnosis().scores.nocturnal },
                                    { label: "長文・語り度", value: diagnosis().scores.verbosity },
                                    { label: "問いかけ・会話度", value: diagnosis().scores.questioning },
                                    { label: "タグ活用度", value: diagnosis().scores.tagUsage },
                                ].map((metric) => (
                                    <div class="ba-stack-1">
                                        <div class="ba-flex ba-justify-between ba-text-xs">
                                            <span>{metric.label}</span>
                                            <span class="ba-font-bold">{metric.value}%</span>
                                        </div>
                                        <div
                                            style={{
                                                height: "8px",
                                                "border-radius": "9999px",
                                                "background-color": "var(--ba-surface-2)",
                                                overflow: "hidden",
                                            }}
                                        >
                                            <div
                                                style={{
                                                    width: `${metric.value}%`,
                                                    height: "100%",
                                                    "background-color": "var(--ba-primary)",
                                                    transition: "width 0.25s ease",
                                                }}
                                            />
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>

                    {/* 24時間活動時間帯ヒートマップ */}
                    <div class="ba-card ba-stack-3">
                        <div class="ba-flex ba-flex-wrap ba-items-center ba-justify-between ba-gap-2">
                            <h3 class="ba-title-md">活動時間帯（24時間分布）</h3>
                            <span class="ba-badge ba-badge--neutral">{diagnosis().timeSlotLabel}</span>
                        </div>

                        <div
                            class="ba-flex ba-items-end ba-gap-1"
                            style={{ height: "110px", "padding-top": "0.5rem" }}
                            role="img"
                            aria-label="0時から23時までの投稿頻度グラフ"
                        >
                            <For each={diagnosis().hourlyCounts}>
                                {(count, hour) => {
                                    const pct = Math.round((count / maxHourlyCount()) * 100);
                                    const isPeak = diagnosis().peakHour === hour() && count > 0;
                                    return (
                                        <div
                                            class="ba-flex-1 ba-flex ba-flex-col ba-items-center ba-justify-end"
                                            style={{ height: "100%" }}
                                            title={`${hour()}時台: ${count}件`}
                                        >
                                            <div
                                                style={{
                                                    width: "100%",
                                                    height: count > 0 ? `${Math.max(12, pct)}%` : "4px",
                                                    "border-radius": "4px 4px 0 0",
                                                    "background-color": isPeak
                                                        ? "var(--ba-primary)"
                                                        : count > 0
                                                          ? "color-mix(in srgb, var(--ba-primary) 55%, transparent)"
                                                          : "var(--ba-surface-2)",
                                                }}
                                            />
                                            <span class="ba-text-xs ba-text-muted" style={{ "font-size": "0.625rem" }}>
                                                {hour() % 3 === 0 ? hour() : ""}
                                            </span>
                                        </div>
                                    );
                                }}
                            </For>
                        </div>

                        <Show when={diagnosis().timedPostCount > 0}>
                            <div class="ba-grid ba-grid--cols-2 ba-grid--sm-4 ba-gap-2 ba-text-xs">
                                <div class="ba-card ba-card--subtle" style={{ padding: "0.5rem" }}>
                                    朝 (5-10時): <strong>{diagnosis().periodShares.morning}%</strong>
                                </div>
                                <div class="ba-card ba-card--subtle" style={{ padding: "0.5rem" }}>
                                    昼 (11-16時): <strong>{diagnosis().periodShares.daytime}%</strong>
                                </div>
                                <div class="ba-card ba-card--subtle" style={{ padding: "0.5rem" }}>
                                    夜 (17-22時): <strong>{diagnosis().periodShares.evening}%</strong>
                                </div>
                                <div class="ba-card ba-card--subtle" style={{ padding: "0.5rem" }}>
                                    深夜 (23-4時): <strong>{diagnosis().periodShares.lateNight}%</strong>
                                </div>
                            </div>
                        </Show>
                    </div>

                    {/* 口癖・語尾・タグランキング */}
                    <div class="ba-grid ba-grid--cols-1 ba-grid--sm-2 ba-gap-4">
                        <div class="ba-card ba-stack-3">
                            <h3 class="ba-title-md">口癖・頻出ワード TOP</h3>
                            <Show
                                when={diagnosis().topPhrases.length > 0}
                                fallback={<p class="ba-text-xs ba-text-muted">十分なテキストを入力すると抽出されます。</p>}
                            >
                                <div class="ba-flex ba-flex-wrap ba-gap-2">
                                    <For each={diagnosis().topPhrases}>
                                        {(item, idx) => (
                                            <span class={`ba-badge ${idx() === 0 ? "ba-badge--primary" : "ba-badge--neutral"}`}>
                                                {item.word} ({item.count})
                                            </span>
                                        )}
                                    </For>
                                </div>
                            </Show>
                        </div>

                        <div class="ba-card ba-stack-3">
                            <h3 class="ba-title-md">語尾・トーンのクセ</h3>
                            <Show
                                when={diagnosis().topEndings.length > 0}
                                fallback={<p class="ba-text-xs ba-text-muted">投稿を増やすと語尾傾向が表示されます。</p>}
                            >
                                <ul class="ba-stack-1 ba-text-xs" style={{ margin: 0, "padding-left": "1rem" }}>
                                    <For each={diagnosis().topEndings}>
                                        {(ending) => (
                                            <li>
                                                {ending.word}: <strong>{ending.count}回</strong>
                                            </li>
                                        )}
                                    </For>
                                </ul>
                            </Show>
                        </div>
                    </div>

                    {/* シェア・画像出力 */}
                    <div class="ba-card ba-stack-3">
                        <h3 class="ba-title-md">診断結果をシェア・画像保存</h3>
                        <div class="ba-flex ba-flex-wrap ba-gap-2">
                            <button
                                type="button"
                                class="ba-btn ba-btn--primary"
                                disabled={diagnosis().postCount === 0}
                                onClick={handleDownloadCard}
                            >
                                結果カードPNGを保存
                            </button>
                            <button
                                type="button"
                                class="ba-btn ba-btn--secondary"
                                disabled={diagnosis().postCount === 0}
                                onClick={handleShareCardImage}
                            >
                                画像を共有 / コピー
                            </button>
                            <button
                                type="button"
                                class="ba-btn ba-btn--outline"
                                disabled={diagnosis().postCount === 0}
                                onClick={handleCopyShareText}
                            >
                                診断テキストをコピー
                            </button>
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
