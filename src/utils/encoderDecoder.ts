export interface EncoderResult {
    urlEncoded: string;
    urlDecoded: string;
    urlDecodeError: string | null;
    base64Encoded: string;
    base64Decoded: string;
    base64DecodeError: string | null;
    htmlEncoded: string;
    htmlDecoded: string;
    hexEncoded: string;
    hexDecoded: string;
    hexDecodeError: string | null;
}

export interface JwtDecodeResult {
    isJwt: boolean;
    headerJson: string;
    payloadJson: string;
    error: string | null;
}

export interface TimestampConvertResult {
    isNumericTimestamp: boolean;
    isoUtc: string;
    jstString: string;
    unixSeconds: number | null;
    unixMillis: number | null;
}

export function decodeJwtToken(input: string): JwtDecodeResult {
    const trimmed = input.trim();
    const parts = trimmed.split(".");
    const base64UrlPart = /^[A-Za-z0-9_-]+$/;
    if (
        parts.length !== 3 ||
        !parts[0] ||
        !parts[1] ||
        !base64UrlPart.test(parts[0]) ||
        !base64UrlPart.test(parts[1]) ||
        (parts[2] !== "" && !base64UrlPart.test(parts[2]))
    ) {
        return { isJwt: false, headerJson: "", payloadJson: "", error: null };
    }
    const h = decodeBase64Utf8(parts[0]);
    const p = decodeBase64Utf8(parts[1]);
    if (h.error || p.error) {
        return {
            isJwt: true,
            headerJson: "",
            payloadJson: "",
            error: "JWT の Base64Url デコードに失敗しました。",
        };
    }
    try {
        const headerObj = JSON.parse(h.value);
        const payloadObj = JSON.parse(p.value);
        return {
            isJwt: true,
            headerJson: JSON.stringify(headerObj, null, 2),
            payloadJson: JSON.stringify(payloadObj, null, 2),
            error: null,
        };
    } catch {
        return {
            isJwt: true,
            headerJson: "",
            payloadJson: "",
            error: "JWT の Header / Payload が有効な JSON ではありません。",
        };
    }
}

export function convertTimestampInput(input: string): TimestampConvertResult {
    const trimmed = input.trim();
    if (!trimmed) {
        return {
            isNumericTimestamp: false,
            isoUtc: "",
            jstString: "",
            unixSeconds: null,
            unixMillis: null,
        };
    }
    if (/^-?\d{1,16}$/.test(trimmed)) {
        const num = Number(trimmed);
        if (!Number.isFinite(num)) {
            return { isNumericTimestamp: false, isoUtc: "", jstString: "", unixSeconds: null, unixMillis: null };
        }
        // 13桁以上はミリ秒、12桁以下は秒として解釈
        const ms = Math.abs(num) >= 1e12 ? num : num * 1000;
        const d = new Date(ms);
        if (Number.isNaN(d.getTime())) {
            return { isNumericTimestamp: false, isoUtc: "", jstString: "", unixSeconds: null, unixMillis: null };
        }
        return {
            isNumericTimestamp: true,
            isoUtc: d.toISOString(),
            jstString: d.toLocaleString("ja-JP", { timeZone: "Asia/Tokyo" }),
            unixSeconds: Math.floor(ms / 1000),
            unixMillis: Math.round(ms),
        };
    }

    const parsedMs = Date.parse(trimmed);
    if (Number.isFinite(parsedMs)) {
        const d = new Date(parsedMs);
        return {
            isNumericTimestamp: false,
            isoUtc: d.toISOString(),
            jstString: d.toLocaleString("ja-JP", { timeZone: "Asia/Tokyo" }),
            unixSeconds: Math.floor(parsedMs / 1000),
            unixMillis: Math.round(parsedMs),
        };
    }

    return { isNumericTimestamp: false, isoUtc: "", jstString: "", unixSeconds: null, unixMillis: null };
}

export interface HashResult {
    sha1: string;
    sha256: string;
    sha384: string;
    sha512: string;
}

const HTML_ENCODE_MAP: Record<string, string> = {
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
};

const HTML_DECODE_MAP: Record<string, string> = {
    "&amp;": "&",
    "&lt;": "<",
    "&gt;": ">",
    "&quot;": '"',
    "&#39;": "'",
    "&#x27;": "'",
};

export function encodeHtmlEntities(input: string): string {
    return input.replace(/[&<>"']/g, (ch) => HTML_ENCODE_MAP[ch] ?? ch);
}

/**
 * 単一パス置換で HTML 実体参照をデコード（二重アンエスケープ防止）
 */
export function decodeHtmlEntities(input: string): string {
    return input.replace(
        /&(amp|lt|gt|quot|#39|#x27);/g,
        (entity) => HTML_DECODE_MAP[entity] ?? entity,
    );
}

export function encodeBase64Utf8(input: string, urlSafe = false): string {
    const bytes = new TextEncoder().encode(input);
    let binary = "";
    for (let i = 0; i < bytes.length; i++) {
        binary += String.fromCharCode(bytes[i]);
    }
    const base64 = btoa(binary);
    if (!urlSafe) return base64;
    return base64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

export function decodeBase64Utf8(input: string): { value: string; error: string | null } {
    const trimmed = input.trim();
    if (!trimmed) return { value: "", error: null };
    try {
        let normalized = trimmed.replace(/-/g, "+").replace(/_/g, "/");
        const pad = normalized.length % 4;
        if (pad === 2) normalized += "==";
        else if (pad === 3) normalized += "=";
        else if (pad === 1) {
            return { value: "", error: "Base64 の長さが不正です。" };
        }
        const binary = atob(normalized);
        const bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i++) {
            bytes[i] = binary.charCodeAt(i);
        }
        return {
            value: new TextDecoder("utf-8", { fatal: true }).decode(bytes),
            error: null,
        };
    } catch {
        return { value: "", error: "有効な Base64（UTF-8）文字列ではありません。" };
    }
}

export function encodeHexUtf8(input: string): string {
    const bytes = new TextEncoder().encode(input);
    return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join(" ");
}

export function decodeHexUtf8(input: string): { value: string; error: string | null } {
    const cleaned = input.replace(/\s+/g, "");
    if (!cleaned) return { value: "", error: null };
    if (cleaned.length % 2 !== 0 || !/^[0-9a-fA-F]+$/.test(cleaned)) {
        return { value: "", error: "有効な16進数（Hex）文字列ではありません。" };
    }
    try {
        const bytes = new Uint8Array(cleaned.length / 2);
        for (let i = 0; i < bytes.length; i++) {
            bytes[i] = Number.parseInt(cleaned.slice(i * 2, i * 2 + 2), 16);
        }
        return {
            value: new TextDecoder("utf-8", { fatal: true }).decode(bytes),
            error: null,
        };
    } catch {
        return { value: "", error: "UTF-8 としてデコードできません。" };
    }
}

export function convertAllEncodings(
    input: string,
    options?: { urlSafeBase64?: boolean; encodeUrlAsComponent?: boolean },
): EncoderResult {
    const encodeAsComponent = options?.encodeUrlAsComponent !== false;
    const urlEncoded = encodeAsComponent ? encodeURIComponent(input) : encodeURI(input);
    let urlDecoded = "";
    let urlDecodeError: string | null = null;
    try {
        urlDecoded = decodeURIComponent(input);
    } catch {
        urlDecoded = "";
        urlDecodeError = "不正なパーセントエンコーディングが含まれています。";
    }

    const base64Encoded = encodeBase64Utf8(input, Boolean(options?.urlSafeBase64));
    const b64Dec = decodeBase64Utf8(input);
    const hexDec = decodeHexUtf8(input);

    return {
        urlEncoded,
        urlDecoded,
        urlDecodeError,
        base64Encoded,
        base64Decoded: b64Dec.value,
        base64DecodeError: b64Dec.error,
        htmlEncoded: encodeHtmlEntities(input),
        htmlDecoded: decodeHtmlEntities(input),
        hexEncoded: encodeHexUtf8(input),
        hexDecoded: hexDec.value,
        hexDecodeError: hexDec.error,
    };
}

async function digestHex(
    algorithm: "SHA-1" | "SHA-256" | "SHA-384" | "SHA-512",
    bytes: Uint8Array,
    uppercase: boolean,
): Promise<string> {
    if (typeof crypto === "undefined" || !crypto.subtle) {
        return "";
    }
    const buf = await crypto.subtle.digest(algorithm, bytes.slice().buffer as ArrayBuffer);
    const hex = Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, "0")).join("");
    return uppercase ? hex.toUpperCase() : hex;
}

export async function computeHashes(
    input: string,
    uppercase = false,
): Promise<HashResult> {
    const bytes = new TextEncoder().encode(input);
    const [sha1, sha256, sha384, sha512] = await Promise.all([
        digestHex("SHA-1", bytes, uppercase),
        digestHex("SHA-256", bytes, uppercase),
        digestHex("SHA-384", bytes, uppercase),
        digestHex("SHA-512", bytes, uppercase),
    ]);
    return { sha1, sha256, sha384, sha512 };
}
