import { isValidMisskeyHost } from "./misskeyApi";
import { parseSnsInput, stripHtmlToPlainText, type SnsPlatformId } from "./snsImportApi";

export interface ParsedPostEntry {
    text: string;
    createdAt?: Date;
}

export interface WordFrequency {
    word: string;
    count: number;
}

export interface StyleRadarScores {
    energy: number; // 熱量（感嘆符・勢い）0-100
    politeness: number; // 丁寧さ（です/ます）0-100
    nocturnal: number; // 夜型度（22-4時比率）0-100
    verbosity: number; // 長文度（平均文字数）0-100
    questioning: number; // 問いかけ・会話度 0-100
    tagUsage: number; // タグ・情報整理度 0-100
}

export interface StyleDiagnosisResult {
    postCount: number;
    timedPostCount: number;
    avgLength: number;
    maxLength: number;
    typeTitle: string;
    typeSubtitle: string;
    typeSummary: string;
    timeSlotLabel: string;
    peakHour: number | null;
    hourlyCounts: number[]; // length 24
    periodShares: {
        morning: number; // 5-10
        daytime: number; // 11-16
        evening: number; // 17-22
        lateNight: number; // 23-4
    };
    topPhrases: WordFrequency[];
    topEndings: WordFrequency[];
    topHashtags: WordFrequency[];
    scores: StyleRadarScores;
    shareText: string;
}

export interface FetchedSnsPostsResult {
    platform: "misskey" | "bluesky" | "mastodon" | "threads";
    accountLabel: string;
    posts: ParsedPostEntry[];
    notice?: string;
}

const STOP_WORDS = new Set([
    "これ", "それ", "あれ", "この", "その", "あの", "ここ", "そこ", "あそこ",
    "こと", "もの", "ため", "よう", "さん", "ちゃん", "くん", "たち", "など",
    "から", "まで", "より", "ので", "のに", "けど", "けれど", "しかし", "でも",
    "そして", "また", "ただ", "もう", "まだ", "ちょっと", "すごく", "とても",
    "本当", "ほんと", "今日", "昨日", "明日", "いま", "とき", "感じ", "気持",
    "http", "https", "www", "com", "net", "org", "jp", "html", "status",
]);

const ENDING_PATTERNS: { label: string; regex: RegExp }[] = [
    { label: "〜です / 〜ます（丁寧語）", regex: /(?:です|ます|でした|ました|ません)[。！!？?♪]*$/ },
    { label: "〜だ / 〜である（言い切り）", regex: /(?:[だるた]|である|だった)[。！!]*$/ },
    { label: "〜かも / 〜かな（やわらか）", regex: /(?:かも|かな|かなぁ|だよね|よね)[。！!？?]*$/ },
    { label: "〜！ / ！！（テンション高め）", regex: /[!！]{1,}$/ },
    { label: "〜？ / ？？（問いかけ）", regex: /[?？]{1,}$/ },
    { label: "〜w / 〜草（笑い）", regex: /(?:w{2,}|[ｗＷ]{2,}|草)[。！!？?]*$/ },
    { label: "〜にゃ / 〜にゃん（語尾アレンジ）", regex: /(?:にゃ|にゃん|にゃー)[。！!？?]*$/ },
    { label: "〜笑 / （笑）", regex: /(?:[（(]?笑[）)]?)[。！!？?]*$/ },
    { label: "〜… / ・・・（余韻）", regex: /(?:…|\.\.\.|・・・)$/ },
];

const TIMESTAMP_LINE_PATTERNS: RegExp[] = [
    // 2026-12-03 23:15(:00) or 2026/12/03T23:15
    /^[\[\(]?(\d{4}[-\/]\d{1,2}[-\/]\d{1,2}[T\s]\d{1,2}:\d{2}(?::\d{2})?(?:Z|[+-]\d{2}:?\d{2})?)[\]\)]?\s*(.*)$/,
    // [23:15] or 23:15 text
    /^[\[\(]?([01]?\d|2[0-3]):([0-5]\d)(?::[0-5]\d)?[\]\)]?\s+(.*)$/,
];

function stripUrls(text: string): string {
    return text.replace(/https?:\/\/[^\s]+/gi, " ").trim();
}

function parseDateSafe(raw: string): Date | undefined {
    const normalized = raw.replace(/\//g, "-");
    const d = new Date(normalized);
    if (Number.isNaN(d.getTime())) return undefined;
    return d;
}

function parseTimestampUnknown(val: unknown): Date | undefined {
    if (typeof val === "number" && Number.isFinite(val)) {
        const ms = val > 1e12 ? val : val * 1000;
        const d = new Date(ms);
        return Number.isNaN(d.getTime()) ? undefined : d;
    }
    if (typeof val === "string" && val.trim()) {
        return parseDateSafe(val.trim());
    }
    return undefined;
}

function extractEntriesFromJsonObject(parsed: unknown): ParsedPostEntry[] {
    const entries: ParsedPostEntry[] = [];
    if (Array.isArray(parsed)) {
        for (const item of parsed) {
            if (typeof item === "string" && item.trim()) {
                entries.push({ text: item.trim() });
            } else if (item && typeof item === "object") {
                const obj = item as Record<string, unknown>;
                const rawText =
                    typeof obj.text === "string"
                        ? obj.text
                        : typeof obj.content === "string"
                          ? stripHtmlToPlainText(obj.content)
                          : typeof obj.title === "string"
                            ? obj.title
                            : typeof obj.full_text === "string"
                              ? obj.full_text
                              : "";
                if (!rawText.trim()) continue;
                const createdAt =
                    parseTimestampUnknown(obj.createdAt) ??
                    parseTimestampUnknown(obj.created_at) ??
                    parseTimestampUnknown(obj.creation_timestamp);
                entries.push({ text: rawText.trim(), createdAt });
            }
        }
        return entries;
    }

    if (parsed && typeof parsed === "object") {
        const root = parsed as Record<string, unknown>;
        // Meta (Threads) エクスポート JSON 形式: text_post_app_text_posts / threads_and_replies
        const threadLists = [
            root.text_post_app_text_posts,
            root.threads_and_replies,
            root.orderedItems,
        ];
        for (const list of threadLists) {
            if (!Array.isArray(list)) continue;
            for (const item of list) {
                if (!item || typeof item !== "object") continue;
                const rec = item as Record<string, unknown>;
                if (Array.isArray(rec.media)) {
                    for (const m of rec.media) {
                        if (m && typeof m === "object") {
                            const mediaObj = m as Record<string, unknown>;
                            const title = typeof mediaObj.title === "string" ? mediaObj.title.trim() : "";
                            if (title) {
                                entries.push({
                                    text: title,
                                    createdAt: parseTimestampUnknown(mediaObj.creation_timestamp),
                                });
                            }
                        }
                    }
                }
                const directTitle = typeof rec.title === "string" ? rec.title.trim() : "";
                if (directTitle) {
                    entries.push({
                        text: directTitle,
                        createdAt: parseTimestampUnknown(rec.timestamp ?? rec.creation_timestamp),
                    });
                }
                const objContent =
                    rec.object && typeof rec.object === "object"
                        ? (rec.object as Record<string, unknown>)
                        : null;
                if (objContent && typeof objContent.content === "string") {
                    const plain = stripHtmlToPlainText(objContent.content);
                    if (plain) {
                        entries.push({
                            text: plain,
                            createdAt: parseTimestampUnknown(objContent.published ?? rec.published),
                        });
                    }
                }
            }
        }
    }
    return entries;
}

/**
 * 自由記述テキスト（複数行・タイムスタンプ付き・JSONエクスポートも可）を投稿配列へパースする
 */
export function parseRawPostsInput(rawInput: string): ParsedPostEntry[] {
    const trimmed = rawInput.trim();
    if (!trimmed) return [];

    // JSON形式（配列・エクスポートJSON・二重シリアライズされた"..."文字列）に対応
    if (trimmed.startsWith("[") || trimmed.startsWith("{") || trimmed.startsWith('"')) {
        try {
            let parsed: unknown;
            try {
                parsed = JSON.parse(trimmed);
            } catch {
                parsed = JSON.parse(trimmed.replace(/[\u201C\u201D\uFF02]/g, '"'));
            }
            if (typeof parsed === "string") {
                const inner = parsed.trim();
                if (inner.startsWith("[") || inner.startsWith("{")) {
                    parsed = JSON.parse(inner);
                }
            }
            const entries = extractEntriesFromJsonObject(parsed);
            if (entries.length > 0) return entries;
        } catch {
            // JSONパース失敗時は通常の行テキストとして処理
        }
    }

    const lines = trimmed
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter((line) => line.length > 0);

    const entries: ParsedPostEntry[] = [];
    for (const line of lines) {
        const m1 = line.match(TIMESTAMP_LINE_PATTERNS[0]);
        if (m1) {
            const dt = parseDateSafe(m1[1]);
            const body = m1[2].trim();
            if (body) {
                entries.push({ text: body, createdAt: dt });
                continue;
            }
        }

        const m2 = line.match(TIMESTAMP_LINE_PATTERNS[1]);
        if (m2) {
            const hour = Number(m2[1]);
            const min = Number(m2[2]);
            const body = m2[3].trim();
            if (body && Number.isFinite(hour) && Number.isFinite(min)) {
                const dt = new Date(2026, 0, 1, hour, min, 0);
                entries.push({ text: body, createdAt: dt });
                continue;
            }
        }

        entries.push({ text: line });
    }

    return entries;
}

/**
 * テキストから特徴的なフレーズ・カタカナ語・漢字語・英単語を抽出する
 */
function extractCandidateTokens(text: string): string[] {
    const cleaned = stripUrls(text).replace(/#[^\s#]+/g, " ");
    const matches = cleaned.match(/[一-龠々]{2,8}|[ァ-ヶー]{3,12}|[a-zA-Z0-9_]{3,16}/g) ?? [];
    const tokens: string[] = [];
    for (const token of matches) {
        const lower = token.toLowerCase();
        if (STOP_WORDS.has(lower) || STOP_WORDS.has(token)) continue;
        if (/^\d+$/.test(token)) continue;
        tokens.push(token);
    }
    return tokens;
}

function clampScore(value: number): number {
    if (!Number.isFinite(value)) return 0;
    return Math.max(0, Math.min(100, Math.round(value)));
}

/**
 * 投稿配列からスタイル・口癖・活動時間帯を診断する（完全クライアント処理）
 */
export function analyzePostsStyle(entries: ParsedPostEntry[]): StyleDiagnosisResult {
    const validEntries = entries.filter((e) => e.text.trim().length > 0);
    const postCount = validEntries.length;

    const hourlyCounts = new Array<number>(24).fill(0);
    let timedPostCount = 0;

    let totalLen = 0;
    let maxLength = 0;
    let exclaimPosts = 0;
    let questionPosts = 0;
    let politePosts = 0;
    let hashtagPosts = 0;

    const phraseMap = new Map<string, number>();
    const endingMap = new Map<string, number>();
    const hashtagMap = new Map<string, number>();

    for (const entry of validEntries) {
        const text = entry.text.trim();
        const len = text.length;
        totalLen += len;
        if (len > maxLength) maxLength = len;

        if (/[!！]/.test(text)) exclaimPosts++;
        if (/[?？]/.test(text)) questionPosts++;
        if (/(?:です|ます|でした|ました|ありがとう|お願い)/.test(text)) politePosts++;

        const tags = text.match(/#([^\s#.,!！?？]+)/g) ?? [];
        if (tags.length > 0) hashtagPosts++;
        for (const tag of tags) {
            const cleanTag = tag.trim();
            hashtagMap.set(cleanTag, (hashtagMap.get(cleanTag) ?? 0) + 1);
        }

        for (const pattern of ENDING_PATTERNS) {
            if (pattern.regex.test(text)) {
                endingMap.set(pattern.label, (endingMap.get(pattern.label) ?? 0) + 1);
            }
        }

        const tokens = extractCandidateTokens(text);
        const seenInPost = new Set<string>();
        for (const tok of tokens) {
            if (seenInPost.has(tok)) continue;
            seenInPost.add(tok);
            phraseMap.set(tok, (phraseMap.get(tok) ?? 0) + 1);
        }

        if (entry.createdAt && !Number.isNaN(entry.createdAt.getTime())) {
            const h = entry.createdAt.getHours();
            if (h >= 0 && h <= 23) {
                hourlyCounts[h]++;
                timedPostCount++;
            }
        }
    }

    const avgLength = postCount > 0 ? Math.round(totalLen / postCount) : 0;

    // 時間帯集計
    let morning = 0;
    let daytime = 0;
    let evening = 0;
    let lateNight = 0;
    let peakHour: number | null = null;
    let peakVal = 0;

    for (let h = 0; h < 24; h++) {
        const c = hourlyCounts[h];
        if (c > peakVal) {
            peakVal = c;
            peakHour = h;
        }
        if (h >= 5 && h <= 10) morning += c;
        else if (h >= 11 && h <= 16) daytime += c;
        else if (h >= 17 && h <= 22) evening += c;
        else lateNight += c;
    }

    const toPct = (n: number) => (timedPostCount > 0 ? Math.round((n / timedPostCount) * 100) : 0);
    const periodShares = {
        morning: toPct(morning),
        daytime: toPct(daytime),
        evening: toPct(evening),
        lateNight: toPct(lateNight),
    };

    let timeSlotLabel = "時間帯データなし（テキスト中心解析）";
    if (timedPostCount > 0) {
        const best = [
            { label: "朝活・モーニング型 (5:00〜10:59)", val: morning },
            { label: "昼休み・デイタイム型 (11:00〜16:59)", val: daytime },
            { label: "帰宅後・ゴールデンタイム型 (17:00〜22:59)", val: evening },
            { label: "深夜・フクロウ型 (23:00〜4:59)", val: lateNight },
        ].sort((a, b) => b.val - a.val)[0];
        timeSlotLabel = best.label;
    }

    const scores: StyleRadarScores = {
        energy: postCount > 0 ? clampScore((exclaimPosts / postCount) * 120) : 0,
        politeness: postCount > 0 ? clampScore((politePosts / postCount) * 130) : 0,
        nocturnal: timedPostCount > 0 ? clampScore(((lateNight + hourlyCounts[22]) / timedPostCount) * 115) : 50,
        verbosity: clampScore((avgLength / 120) * 100),
        questioning: postCount > 0 ? clampScore((questionPosts / postCount) * 160) : 0,
        tagUsage: postCount > 0 ? clampScore((hashtagPosts / postCount) * 150) : 0,
    };

    // タイプ判定
    let typeTitle = "バランス型オールラウンダー";
    let typeSubtitle = "状況に合わせて自在に言葉を使い分ける発信者";
    let typeSummary = "短文のつぶやきから情報共有まで偏りなく投稿する安定タイプです。";

    if (postCount === 0) {
        typeTitle = "データ待ち";
        typeSubtitle = "投稿テキストを入力すると診断結果が表示されます";
        typeSummary = "投稿の貼り付け、SNSアカウント読込、またはサンプル読込をお試しください。";
    } else if (scores.nocturnal >= 55 && timedPostCount >= 3 && scores.verbosity >= 55) {
        typeTitle = "深夜のこだわり語り手";
        typeSubtitle = "静かな夜に思考や作品愛を深掘りするタイプ";
        typeSummary = "夜遅い時間帯にしっかりした文量で想いやこだわりを綴る傾向があります。";
    } else if (scores.energy >= 60 && scores.questioning >= 40) {
        typeTitle = "リアクション＆共感マスター";
        typeSubtitle = "タイムラインを明るく盛り上げるコミュニケーション派";
        typeSummary = "感嘆符や問いかけが多く、フォロワーとの掛け合いやライブ感ある投稿が魅力です。";
    } else if (scores.politeness >= 65 && scores.tagUsage >= 40) {
        typeTitle = "丁寧な情報キュレーター";
        typeSubtitle = "読みやすさと検索性を大切にするクリーンな発信者";
        typeSummary = "丁寧な文体とハッシュタグ活用がバランス良く、告知や知見共有が得意なタイプです。";
    } else if (timedPostCount >= 3 && periodShares.morning >= 40) {
        typeTitle = "朝活スピーディー発信者";
        typeSubtitle = "朝のフレッシュな時間帯にテンポ良く届けるタイプ";
        typeSummary = "午前中の活動比率が高く、すっきりまとまった投稿を習慣的に発信する傾向があります。";
    } else if (avgLength <= 35) {
        typeTitle = "瞬発力つぶやきスナイパー";
        typeSubtitle = "ひとこと・リアクションを軽やかに刻むショート派";
        typeSummary = "短いフレーズで思い立った瞬間をテンポ良く投稿するスタイルです。";
    } else if (scores.verbosity >= 70) {
        typeTitle = "じっくり長文ストーリーテラー";
        typeSubtitle = "背景や感想を丁寧に言語化するエッセイ気質";
        typeSummary = "1投稿あたりの文字数が多く、情景や思考のプロセスまでしっかり伝える傾向があります。";
    }

    const topPhrases = Array.from(phraseMap.entries())
        .sort((a, b) => b[1] - a[1] || b[0].length - a[0].length)
        .slice(0, 10)
        .map(([word, count]) => ({ word, count }));

    const topEndings = Array.from(endingMap.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 6)
        .map(([word, count]) => ({ word, count }));

    const topHashtags = Array.from(hashtagMap.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 8)
        .map(([word, count]) => ({ word, count }));

    const peakText = peakHour !== null ? ` / ピーク ${peakHour}時台` : "";
    const topPhraseText = topPhrases.length > 0 ? ` / 頻出ワード: ${topPhrases.slice(0, 3).map((p) => p.word).join("・")}` : "";
    const shareText = `【投稿スタイル診断】私は「${typeTitle}」タイプ！（平均${avgLength}文字${peakText}${topPhraseText}） #投稿スタイル診断 #BlossomsArchiveTools`;

    return {
        postCount,
        timedPostCount,
        avgLength,
        maxLength,
        typeTitle,
        typeSubtitle,
        typeSummary,
        timeSlotLabel,
        peakHour,
        hourlyCounts,
        periodShares,
        topPhrases,
        topEndings,
        topHashtags,
        scores,
        shareText,
    };
}

/**
 * Misskey / Bluesky / Mastodon / Threads のアカウント入力を処理し、公開投稿を取得する
 */
export async function fetchPublicSnsPostsForAnalysis(
    input: string,
    platformHint: SnsPlatformId = "auto",
): Promise<FetchedSnsPostsResult> {
    const target = parseSnsInput(input, platformHint);
    if (!target) {
        throw new Error("URLまたはハンドル形式が認識できませんでした。例: https://bsky.app/profile/example.bsky.social / @user@misskey.io / @user@mastodon.social / https://www.threads.net/@user");
    }

    if (target.platform === "threads") {
        return {
            platform: "threads",
            accountLabel: `@${target.username} (Threads)`,
            posts: [],
            notice:
                `@${target.username} (Threads) を設定しました。ThreadsはMetaの仕様上ブラウザからの公開タイムライン自動取得に非対応のため、Threadsの投稿テキストを下の欄へ貼り付けるか、MetaデータダウンロードのJSONファイル（threads_and_replies.json等）を読み込んで診断してください。`,
        };
    }

    if (target.platform === "bluesky") {
        const url = `https://public.api.bsky.app/xrpc/app.bsky.feed.getAuthorFeed?actor=${encodeURIComponent(target.actor)}&limit=30&filter=posts_no_replies`;
        const res = await fetch(url);
        if (!res.ok) {
            throw new Error(`Blueskyの公開投稿を取得できませんでした (HTTP ${res.status})`);
        }
        const data = (await res.json()) as {
            feed?: Array<{
                post?: {
                    record?: { text?: string; createdAt?: string };
                };
            }>;
        };
        const posts: ParsedPostEntry[] = [];
        for (const item of data.feed ?? []) {
            const text = item.post?.record?.text?.trim();
            if (!text) continue;
            const createdAt = item.post?.record?.createdAt
                ? parseDateSafe(item.post.record.createdAt)
                : undefined;
            posts.push({ text, createdAt });
        }
        if (posts.length === 0) {
            throw new Error("公開投稿が見つかりませんでした。");
        }
        return {
            platform: "bluesky",
            accountLabel: `@${target.actor}`,
            posts,
        };
    }

    if (target.platform === "mastodon") {
        if (!isValidMisskeyHost(target.host)) {
            throw new Error("無効なMastodonサーバーホストです。");
        }
        if (!("username" in target)) {
            throw new Error("投稿個別URLではなく、プロフィールURLまたは @user@host 形式で指定してください。");
        }
        const lookupUrl = `https://${target.host}/api/v1/accounts/lookup?acct=${encodeURIComponent(target.username)}`;
        const acctRes = await fetch(lookupUrl);
        if (!acctRes.ok) {
            throw new Error(`Mastodonアカウントを取得できませんでした (HTTP ${acctRes.status})`);
        }
        const acct = (await acctRes.json()) as { id?: string; acct?: string };
        if (!acct.id) throw new Error("MastodonアカウントIDの取得に失敗しました。");

        const statusesRes = await fetch(
            `https://${target.host}/api/v1/accounts/${encodeURIComponent(acct.id)}/statuses?limit=30&exclude_reblogs=true`,
        );
        if (!statusesRes.ok) {
            throw new Error(`Mastodonの投稿一覧を取得できませんでした (HTTP ${statusesRes.status})`);
        }
        const list = (await statusesRes.json()) as Array<{
            content?: string;
            created_at?: string;
        }>;
        const posts: ParsedPostEntry[] = [];
        for (const st of list) {
            const plain = stripHtmlToPlainText(st.content ?? "");
            if (!plain) continue;
            posts.push({
                text: plain,
                createdAt: st.created_at ? parseDateSafe(st.created_at) : undefined,
            });
        }
        if (posts.length === 0) {
            throw new Error("公開投稿が見つかりませんでした。");
        }
        return {
            platform: "mastodon",
            accountLabel: `@${acct.acct ?? target.username}@${target.host}`,
            posts,
        };
    }

    // Misskey
    if (!isValidMisskeyHost(target.host)) {
        throw new Error("無効なMisskeyサーバーホストです。");
    }
    if (!("username" in target)) {
        throw new Error("ノート個別URLではなく、ユーザーURLまたは @user@host 形式で指定してください。");
    }
    const userRes = await fetch(`https://${target.host}/api/users/show`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: target.username }),
    });
    if (!userRes.ok) {
        throw new Error(`Misskeyユーザーを取得できませんでした (HTTP ${userRes.status})`);
    }
    const user = (await userRes.json()) as { id?: string; username?: string };
    if (!user.id) throw new Error("MisskeyユーザーIDの取得に失敗しました。");

    const notesRes = await fetch(`https://${target.host}/api/users/notes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: user.id, limit: 30, includeReplies: false, includeMyRenotes: false }),
    });
    if (!notesRes.ok) {
        throw new Error(`Misskeyのノート一覧を取得できませんでした (HTTP ${notesRes.status})`);
    }
    const notes = (await notesRes.json()) as Array<{ text?: string | null; createdAt?: string }>;
    const posts: ParsedPostEntry[] = [];
    for (const note of notes) {
        const text = (note.text ?? "").trim();
        if (!text) continue;
        posts.push({
            text,
            createdAt: note.createdAt ? parseDateSafe(note.createdAt) : undefined,
        });
    }
    if (posts.length === 0) {
        throw new Error("公開ノートが見つかりませんでした。");
    }
    return {
        platform: "misskey",
        accountLabel: `@${user.username ?? target.username}@${target.host}`,
        posts,
    };
}

/**
 * 診断結果カードを 1200x630 PNG Blob として描画する
 */
export async function renderStyleDiagnosisCardPng(
    result: StyleDiagnosisResult,
    accountLabel?: string,
): Promise<Blob> {
    const canvas = document.createElement("canvas");
    canvas.width = 1200;
    canvas.height = 630;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
        throw new Error("Canvas 2D コンテキストを初期化できませんでした。");
    }

    // 背景グラデーション
    const bg = ctx.createLinearGradient(0, 0, 1200, 630);
    bg.addColorStop(0, "#0f172a");
    bg.addColorStop(1, "#1e1b4b");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 1200, 630);

    // 外枠カード
    ctx.fillStyle = "rgba(255, 255, 255, 0.06)";
    ctx.strokeStyle = "rgba(148, 163, 184, 0.25)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(40, 40, 1120, 550, 24);
    ctx.fill();
    ctx.stroke();

    // ヘッダーラベル
    ctx.fillStyle = "#38bdf8";
    ctx.font = "bold 24px sans-serif";
    ctx.fillText(
        accountLabel
            ? `SNS投稿スタイル＆活動時間帯診断 — ${accountLabel}`
            : "SNS投稿スタイル＆活動時間帯診断",
        80,
        98,
    );

    // 診断タイプタイトル
    ctx.fillStyle = "#f8fafc";
    ctx.font = "bold 52px sans-serif";
    ctx.fillText(result.typeTitle, 80, 175);

    ctx.fillStyle = "#cbd5e1";
    ctx.font = "26px sans-serif";
    ctx.fillText(result.typeSubtitle, 80, 222);

    // 指標ボックス
    const stats = [
        { label: "解析投稿数", value: `${result.postCount}件` },
        { label: "平均文字数", value: `${result.avgLength}字` },
        { label: "活動タイプ", value: result.peakHour !== null ? `${result.peakHour}時台ピーク` : "時刻なし" },
    ];
    stats.forEach((st, idx) => {
        const x = 80 + idx * 355;
        ctx.fillStyle = "rgba(15, 23, 42, 0.7)";
        ctx.beginPath();
        ctx.roundRect(x, 265, 330, 105, 16);
        ctx.fill();

        ctx.fillStyle = "#94a3b8";
        ctx.font = "20px sans-serif";
        ctx.fillText(st.label, x + 24, 305);

        ctx.fillStyle = "#f8fafc";
        ctx.font = "bold 32px sans-serif";
        ctx.fillText(st.value, x + 24, 348);
    });

    // 口癖TOP3
    ctx.fillStyle = "#38bdf8";
    ctx.font = "bold 22px sans-serif";
    ctx.fillText("よく使うワード・口癖 TOP", 80, 425);

    ctx.fillStyle = "#e2e8f0";
    ctx.font = "26px sans-serif";
    const phraseSummary =
        result.topPhrases.length > 0
            ? result.topPhrases.slice(0, 5).map((p) => `${p.word} (${p.count})`).join("  /  ")
            : "（特徴的なワードを抽出できませんでした）";
    ctx.fillText(phraseSummary, 80, 470, 1040);

    // フッター
    ctx.fillStyle = "#94a3b8";
    ctx.font = "20px sans-serif";
    ctx.fillText("BlossomsArchive Tools | 100% ブラウザ完結解析", 80, 550);

    return new Promise<Blob>((resolve, reject) => {
        canvas.toBlob((blob) => {
            if (!blob) {
                reject(new Error("PNG画像の生成に失敗しました。"));
                return;
            }
            resolve(blob);
        }, "image/png");
    });
}
