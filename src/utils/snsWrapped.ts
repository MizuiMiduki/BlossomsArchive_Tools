import { filterPostsByYear, type SnsYearPostItem } from "./snsAccountClient";

export type WrappedCardThemeId = "midnight" | "sunset" | "forest";
export type WrappedCardRatio = "portrait" | "landscape";

export interface WrappedSummary {
    targetYear: number;
    accountName: string;
    totalPosts: number;
    totalChars: number;
    avgChars: number;
    totalReactions: number;
    totalReposts: number;
    monthlyCounts: number[]; // length 12 (0 = Jan)
    mostActiveMonth: number | null; // 1-12
    peakHour: number | null; // 0-23
    topHashtags: { tag: string; count: number }[];
    topWords: { word: string; count: number }[];
    topPosts: SnsYearPostItem[];
    shareText: string;
}

const STOP_WORDS = new Set([
    "これ", "それ", "あれ", "この", "その", "あの", "こと", "もの", "ため", "よう",
    "さん", "ちゃん", "から", "まで", "ので", "のに", "けど", "でも", "そして",
    "また", "もう", "まだ", "今日", "昨日", "明日", "http", "https", "www", "com",
]);

export function summarizeWrappedYear(
    posts: SnsYearPostItem[],
    targetYear: number,
    accountName = "My Account",
): WrappedSummary {
    const yearPosts = filterPostsByYear(posts, targetYear);
    const monthlyCounts = new Array<number>(12).fill(0);
    const hourlyCounts = new Array<number>(24).fill(0);
    const tagMap = new Map<string, number>();
    const wordMap = new Map<string, number>();

    let totalChars = 0;
    let totalReactions = 0;
    let totalReposts = 0;

    for (const p of yearPosts) {
        const text = p.text.trim();
        totalChars += text.length;
        totalReactions += Number.isFinite(p.reactionsCount) ? p.reactionsCount : 0;
        totalReposts += Number.isFinite(p.repostsCount) ? p.repostsCount : 0;

        const m = p.createdAt.getMonth();
        if (m >= 0 && m <= 11) monthlyCounts[m]++;
        const h = p.createdAt.getHours();
        if (h >= 0 && h <= 23) hourlyCounts[h]++;

        const tags = text.match(/#([^\s#.,!！?？]+)/g) ?? [];
        for (const t of tags) {
            tagMap.set(t, (tagMap.get(t) ?? 0) + 1);
        }

        const cleaned = text.replace(/https?:\/\/[^\s]+/gi, " ").replace(/#[^\s#]+/g, " ");
        const tokens = cleaned.match(/[一-龠々]{2,8}|[ァ-ヶー]{3,12}|[a-zA-Z0-9_]{3,16}/g) ?? [];
        const seen = new Set<string>();
        for (const tok of tokens) {
            const lower = tok.toLowerCase();
            if (STOP_WORDS.has(lower) || STOP_WORDS.has(tok) || /^\d+$/.test(tok)) continue;
            if (seen.has(tok)) continue;
            seen.add(tok);
            wordMap.set(tok, (wordMap.get(tok) ?? 0) + 1);
        }
    }

    const totalPosts = yearPosts.length;
    const avgChars = totalPosts > 0 ? Math.round(totalChars / totalPosts) : 0;

    let mostActiveMonth: number | null = null;
    let maxMonthCount = 0;
    for (let i = 0; i < 12; i++) {
        if (monthlyCounts[i] > maxMonthCount) {
            maxMonthCount = monthlyCounts[i];
            mostActiveMonth = i + 1;
        }
    }

    let peakHour: number | null = null;
    let maxHourCount = 0;
    for (let h = 0; h < 24; h++) {
        if (hourlyCounts[h] > maxHourCount) {
            maxHourCount = hourlyCounts[h];
            peakHour = h;
        }
    }

    const topHashtags = Array.from(tagMap.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 6)
        .map(([tag, count]) => ({ tag, count }));

    const topWords = Array.from(wordMap.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 8)
        .map(([word, count]) => ({ word, count }));

    const topPosts = [...yearPosts]
        .sort(
            (a, b) =>
                b.reactionsCount + b.repostsCount * 2 - (a.reactionsCount + a.repostsCount * 2),
        )
        .slice(0, 3);

    const monthText = mostActiveMonth ? ` / 最活発: ${mostActiveMonth}月` : "";
    const peakText = peakHour !== null ? ` / ピーク: ${peakHour}時台` : "";
    const shareText = `【${targetYear} SNS Wrapped】${accountName} の${targetYear}年まとめ：${totalPosts}投稿・合計${totalChars.toLocaleString()}文字${monthText}${peakText} #${targetYear}年まとめ #BlossomsArchiveTools`;

    return {
        targetYear,
        accountName,
        totalPosts,
        totalChars,
        avgChars,
        totalReactions,
        totalReposts,
        monthlyCounts,
        mostActiveMonth,
        peakHour,
        topHashtags,
        topWords,
        topPosts,
        shareText,
    };
}

const CARD_THEMES: Record<WrappedCardThemeId, { bg1: string; bg2: string; accent: string }> = {
    midnight: { bg1: "#0f172a", bg2: "#312e81", accent: "#38bdf8" },
    sunset: { bg1: "#450a0a", bg2: "#7c2d12", accent: "#fb923c" },
    forest: { bg1: "#052e16", bg2: "#115e59", accent: "#34d399" },
};

export async function renderWrappedCardPng(
    summary: WrappedSummary,
    themeId: WrappedCardThemeId = "midnight",
    ratio: WrappedCardRatio = "portrait",
): Promise<Blob> {
    const canvas = document.createElement("canvas");
    canvas.width = ratio === "portrait" ? 1080 : 1200;
    canvas.height = ratio === "portrait" ? 1350 : 630;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
        throw new Error("Canvas 2D コンテキストを初期化できませんでした。");
    }

    const theme = CARD_THEMES[themeId];
    const grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
    grad.addColorStop(0, theme.bg1);
    grad.addColorStop(1, theme.bg2);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const pad = ratio === "portrait" ? 64 : 48;
    ctx.fillStyle = "rgba(255, 255, 255, 0.06)";
    ctx.strokeStyle = "rgba(255, 255, 255, 0.2)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(pad, pad, canvas.width - pad * 2, canvas.height - pad * 2, 28);
    ctx.fill();
    ctx.stroke();

    // タイトル（選択年を動的反映）
    ctx.fillStyle = theme.accent;
    ctx.font = "bold 26px sans-serif";
    ctx.fillText(`${summary.targetYear} SNS WRAPPED`, pad + 40, pad + 72);

    ctx.fillStyle = "#f8fafc";
    ctx.font = "bold 46px sans-serif";
    ctx.fillText(`${summary.targetYear}年の振り返りまとめ`, pad + 40, pad + 132);

    ctx.fillStyle = "#cbd5e1";
    ctx.font = "24px sans-serif";
    ctx.fillText(summary.accountName, pad + 40, pad + 174);

    // 数値サマリーカード
    const stats = [
        { label: "総投稿数", value: `${summary.totalPosts.toLocaleString()}件` },
        { label: "合計文字数", value: `${summary.totalChars.toLocaleString()}字` },
        { label: "総リアクション", value: `${(summary.totalReactions + summary.totalReposts).toLocaleString()}` },
    ];

    const boxY = pad + 210;
    const boxW = ratio === "portrait" ? 275 : 330;
    const boxGap = 24;
    stats.forEach((s, idx) => {
        const x = pad + 40 + idx * (boxW + boxGap);
        ctx.fillStyle = "rgba(15, 23, 42, 0.55)";
        ctx.beginPath();
        ctx.roundRect(x, boxY, boxW, 110, 16);
        ctx.fill();

        ctx.fillStyle = "#94a3b8";
        ctx.font = "20px sans-serif";
        ctx.fillText(s.label, x + 22, boxY + 40);

        ctx.fillStyle = "#f8fafc";
        ctx.font = "bold 32px sans-serif";
        ctx.fillText(s.value, x + 22, boxY + 86);
    });

    // 月別バーチャート
    const chartY = boxY + 150;
    const chartH = ratio === "portrait" ? 220 : 120;
    const chartW = canvas.width - (pad + 40) * 2;
    ctx.fillStyle = theme.accent;
    ctx.font = "bold 22px sans-serif";
    ctx.fillText("月別の投稿推移", pad + 40, chartY);

    const maxMonth = Math.max(1, ...summary.monthlyCounts);
    const barSlot = chartW / 12;
    summary.monthlyCounts.forEach((cnt, idx) => {
        const bx = pad + 40 + idx * barSlot + 6;
        const bw = barSlot - 12;
        const bh = Math.max(8, Math.round((cnt / maxMonth) * (chartH - 50)));
        const by = chartY + chartH - 28 - bh;
        ctx.fillStyle = idx + 1 === summary.mostActiveMonth ? theme.accent : "rgba(255,255,255,0.28)";
        ctx.beginPath();
        ctx.roundRect(bx, by, bw, bh, 6);
        ctx.fill();

        ctx.fillStyle = "#cbd5e1";
        ctx.font = "16px sans-serif";
        ctx.fillText(`${idx + 1}月`, bx + 4, chartY + chartH);
    });

    if (ratio === "portrait") {
        // よく使ったワード & タグ
        const wordY = chartY + chartH + 65;
        ctx.fillStyle = theme.accent;
        ctx.font = "bold 22px sans-serif";
        ctx.fillText("よく使ったワード・ハッシュタグ", pad + 40, wordY);

        ctx.fillStyle = "#e2e8f0";
        ctx.font = "24px sans-serif";
        const wordsLine =
            summary.topWords.length > 0
                ? summary.topWords.slice(0, 5).map((w) => `${w.word} (${w.count})`).join("  /  ")
                : "データなし";
        ctx.fillText(wordsLine, pad + 40, wordY + 42, chartW);

        const tagsLine =
            summary.topHashtags.length > 0
                ? summary.topHashtags.slice(0, 4).map((t) => `${t.tag} (${t.count})`).join("  ")
                : "";
        if (tagsLine) {
            ctx.fillStyle = theme.accent;
            ctx.fillText(tagsLine, pad + 40, wordY + 84, chartW);
        }

        // ベスト投稿
        const bestY = wordY + 145;
        ctx.fillStyle = theme.accent;
        ctx.font = "bold 22px sans-serif";
        ctx.fillText(`${summary.targetYear}年 反響が大きかった投稿`, pad + 40, bestY);

        summary.topPosts.slice(0, 2).forEach((p, idx) => {
            const py = bestY + 35 + idx * 125;
            ctx.fillStyle = "rgba(15, 23, 42, 0.55)";
            ctx.beginPath();
            ctx.roundRect(pad + 40, py, chartW, 108, 14);
            ctx.fill();

            ctx.fillStyle = "#f8fafc";
            ctx.font = "22px sans-serif";
            const snippet = p.text.replace(/\s+/g, " ").slice(0, 42) + (p.text.length > 42 ? "…" : "");
            ctx.fillText(snippet || "(画像投稿)", pad + 62, py + 44, chartW - 44);

            ctx.fillStyle = "#94a3b8";
            ctx.font = "18px sans-serif";
            ctx.fillText(
                `リアクション ${p.reactionsCount} ・ 拡散 ${p.repostsCount}`,
                pad + 62,
                py + 82,
            );
        });
    }

    // フッター
    ctx.fillStyle = "#94a3b8";
    ctx.font = "18px sans-serif";
    ctx.fillText("BlossomsArchive Tools | 100% ブラウザ完結", pad + 40, canvas.height - pad - 28);

    return new Promise<Blob>((resolve, reject) => {
        canvas.toBlob((blob) => {
            if (!blob) {
                reject(new Error("Wrapped画像の生成に失敗しました。"));
                return;
            }
            resolve(blob);
        }, "image/png");
    });
}
