export interface UtmParams {
    source: string;
    medium: string;
    campaign: string;
    term: string;
    content: string;
}

export interface UtmBuildResult {
    url: string;
    isValid: boolean;
    error: string;
}

export function buildUtmUrl(rawBaseUrl: string, params: UtmParams): UtmBuildResult {
    const trimmed = rawBaseUrl.trim();
    if (!trimmed) {
        return { url: "", isValid: false, error: "URLを入力してください。" };
    }

    const withScheme = /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed)
        ? trimmed
        : `https://${trimmed}`;

    let parsed: URL;
    try {
        parsed = new URL(withScheme);
    } catch {
        return { url: "", isValid: false, error: "有効なURL形式ではありません。" };
    }

    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
        return { url: "", isValid: false, error: "http:// または https:// のURLのみ対応しています。" };
    }

    const entries: [string, string][] = [
        ["utm_source", params.source.trim()],
        ["utm_medium", params.medium.trim()],
        ["utm_campaign", params.campaign.trim()],
        ["utm_term", params.term.trim()],
        ["utm_content", params.content.trim()],
    ];

    for (const [key, val] of entries) {
        if (val) {
            parsed.searchParams.set(key, val);
        } else {
            parsed.searchParams.delete(key);
        }
    }

    return { url: parsed.toString(), isValid: true, error: "" };
}

export function parseUtmFromUrl(rawUrl: string): UtmParams | null {
    try {
        const parsed = new URL(rawUrl.trim());
        if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return null;
        return {
            source: parsed.searchParams.get("utm_source") ?? "",
            medium: parsed.searchParams.get("utm_medium") ?? "",
            campaign: parsed.searchParams.get("utm_campaign") ?? "",
            term: parsed.searchParams.get("utm_term") ?? "",
            content: parsed.searchParams.get("utm_content") ?? "",
        };
    } catch {
        return null;
    }
}
