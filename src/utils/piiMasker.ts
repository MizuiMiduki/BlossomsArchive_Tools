export type PiiCategory = "email" | "phone" | "ipv4" | "postal" | "url" | "cardOrId";
export type PiiMaskStyle = "placeholder" | "asterisk";

export interface PiiMaskOptions {
    maskStyle: PiiMaskStyle;
    enabled: Record<PiiCategory, boolean>;
}

export interface PiiMaskResult {
    maskedText: string;
    totalCount: number;
    counts: Record<PiiCategory, number>;
}

export const DEFAULT_PII_OPTIONS: PiiMaskOptions = {
    maskStyle: "placeholder",
    enabled: {
        email: true,
        phone: true,
        ipv4: true,
        postal: true,
        url: true,
        cardOrId: true,
    },
};

const EMAIL_RE = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
const URL_RE = /https?:\/\/[^\s<>"'()]+/g;
const IPV4_RE = /\b(?:25[0-5]|2[0-4]\d|1?\d\d?)(?:\.(?:25[0-5]|2[0-4]\d|1?\d\d?)){3}\b/g;
const PHONE_RE = /(?:\+81[-\s]?\d{1,4}|0\d{1,4})[-\s]?\d{1,4}[-\s]?\d{3,4}/g;
const POSTAL_RE = /〒?\b\d{3}-\d{4}\b/g;
const CARD_OR_ID_RE = /\b(?:\d{4}[-\s]?){3}\d{1,4}\b/g;

function maskToken(
    raw: string,
    placeholder: string,
    style: PiiMaskStyle,
): string {
    if (style === "placeholder") return placeholder;
    return "*".repeat(Math.min(12, Math.max(4, raw.length)));
}

export function maskPiiText(
    input: string,
    options: PiiMaskOptions = DEFAULT_PII_OPTIONS,
): PiiMaskResult {
    const counts: Record<PiiCategory, number> = {
        email: 0,
        phone: 0,
        ipv4: 0,
        postal: 0,
        url: 0,
        cardOrId: 0,
    };

    if (!input) {
        return { maskedText: "", totalCount: 0, counts };
    }

    let text = input;
    const style = options.maskStyle;

    if (options.enabled.url) {
        text = text.replace(URL_RE, (m) => {
            counts.url += 1;
            return maskToken(m, "[URL]", style);
        });
    }
    if (options.enabled.email) {
        text = text.replace(EMAIL_RE, (m) => {
            counts.email += 1;
            return maskToken(m, "[EMAIL]", style);
        });
    }
    if (options.enabled.ipv4) {
        text = text.replace(IPV4_RE, (m) => {
            counts.ipv4 += 1;
            return maskToken(m, "[IP]", style);
        });
    }
    if (options.enabled.cardOrId) {
        text = text.replace(CARD_OR_ID_RE, (m) => {
            counts.cardOrId += 1;
            return maskToken(m, "[ID]", style);
        });
    }
    if (options.enabled.phone) {
        text = text.replace(PHONE_RE, (m) => {
            counts.phone += 1;
            return maskToken(m, "[PHONE]", style);
        });
    }
    if (options.enabled.postal) {
        text = text.replace(POSTAL_RE, (m) => {
            counts.postal += 1;
            return maskToken(m, "[POSTAL]", style);
        });
    }

    const totalCount =
        counts.email +
        counts.phone +
        counts.ipv4 +
        counts.postal +
        counts.url +
        counts.cardOrId;

    return { maskedText: text, totalCount, counts };
}
