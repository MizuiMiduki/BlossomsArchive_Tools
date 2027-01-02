export interface SerpMetrics {
    titleLength: number;
    titlePixelApprox: number;
    titleTruncatedPc: boolean;
    titleTruncatedMobile: boolean;
    descLength: number;
    descTruncatedPc: boolean;
    descTruncatedMobile: boolean;
    displayTitlePc: string;
    displayTitleMobile: string;
    displayDescPc: string;
    displayDescMobile: string;
    breadcrumbHost: string;
    breadcrumbPath: string;
}

/**
 * 全角=2, 半角=1 の簡易幅ウェイト（日本語Google検索の省略目安算出用）
 */
export function estimateVisualUnits(text: string): number {
    let units = 0;
    for (const ch of text) {
        const code = ch.codePointAt(0) ?? 0;
        units += code <= 0x00ff ? 1 : 2;
    }
    return units;
}

export function truncateByVisualUnits(
    text: string,
    maxUnits: number,
): { text: string; truncated: boolean } {
    if (!text) return { text: "", truncated: false };
    let units = 0;
    let out = "";
    for (const ch of text) {
        const w = (ch.codePointAt(0) ?? 0) <= 0x00ff ? 1 : 2;
        if (units + w > maxUnits) {
            return { text: `${out}...`, truncated: true };
        }
        out += ch;
        units += w;
    }
    return { text: out, truncated: false };
}

export function parseBreadcrumbUrl(rawUrl: string): { host: string; path: string } {
    const trimmed = rawUrl.trim();
    if (!trimmed) return { host: "example.com", path: "" };
    try {
        const withProto = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
        const parsed = new URL(withProto);
        const segs = parsed.pathname.split("/").filter(Boolean);
        return {
            host: parsed.hostname || "example.com",
            path: segs.length > 0 ? ` › ${segs.join(" › ")}` : "",
        };
    } catch {
        return { host: "example.com", path: "" };
    }
}

export function evaluateSerpPreview(
    title: string,
    description: string,
    url: string,
): SerpMetrics {
    const cleanTitle = title.trim();
    const cleanDesc = description.trim();
    const pcTitle = truncateByVisualUnits(cleanTitle, 64);
    const mobTitle = truncateByVisualUnits(cleanTitle, 56);
    const pcDesc = truncateByVisualUnits(cleanDesc, 240);
    const mobDesc = truncateByVisualUnits(cleanDesc, 160);
    const bc = parseBreadcrumbUrl(url);

    return {
        titleLength: cleanTitle.length,
        titlePixelApprox: Math.round(estimateVisualUnits(cleanTitle) * 9.3),
        titleTruncatedPc: pcTitle.truncated,
        titleTruncatedMobile: mobTitle.truncated,
        descLength: cleanDesc.length,
        descTruncatedPc: pcDesc.truncated,
        descTruncatedMobile: mobDesc.truncated,
        displayTitlePc: pcTitle.text || "ここに検索結果のタイトルが表示されます",
        displayTitleMobile: mobTitle.text || "ここに検索結果のタイトルが表示されます",
        displayDescPc:
            pcDesc.text ||
            "ここにメタディスクリプションのプレビューが表示されます。重要なキーワードを前半に配置するとクリック率が向上します。",
        displayDescMobile:
            mobDesc.text ||
            "ここにメタディスクリプションのプレビューが表示されます。重要なキーワードを前半に配置するとクリック率が向上します。",
        breadcrumbHost: bc.host,
        breadcrumbPath: bc.path,
    };
}
