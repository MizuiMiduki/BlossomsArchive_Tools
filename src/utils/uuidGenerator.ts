export type IdKind = "uuid-v4" | "uuid-v7" | "ulid" | "token";

const CROCKFORD_BASE32 = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
const TOKEN_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_-";

function getRandomBytes(length: number): Uint8Array {
    const safeLen = Math.max(1, Math.min(256, Math.round(length)));
    const bytes = new Uint8Array(safeLen);
    globalThis.crypto.getRandomValues(bytes);
    return bytes;
}

function bytesToHex(bytes: Uint8Array): string {
    return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

export function generateUuidV4(): string {
    const bytes = getRandomBytes(16);
    bytes[6] = (bytes[6] & 0x0f) | 0x40;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;
    const hex = bytesToHex(bytes);
    return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

export function generateUuidV7(nowMs = Date.now()): string {
    const bytes = getRandomBytes(16);
    const ts = BigInt(Math.max(0, Math.floor(nowMs)));
    bytes[0] = Number((ts >> 40n) & 0xffn);
    bytes[1] = Number((ts >> 32n) & 0xffn);
    bytes[2] = Number((ts >> 24n) & 0xffn);
    bytes[3] = Number((ts >> 16n) & 0xffn);
    bytes[4] = Number((ts >> 8n) & 0xffn);
    bytes[5] = Number(ts & 0xffn);
    bytes[6] = (bytes[6] & 0x0f) | 0x70;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;
    const hex = bytesToHex(bytes);
    return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

export function generateUlid(nowMs = Date.now()): string {
    let ts = Math.max(0, Math.floor(nowMs));
    let timePart = "";
    for (let i = 0; i < 10; i++) {
        timePart = CROCKFORD_BASE32[ts % 32] + timePart;
        ts = Math.floor(ts / 32);
    }
    const randBytes = getRandomBytes(16);
    let randPart = "";
    for (let i = 0; i < 16; i++) {
        randPart += CROCKFORD_BASE32[randBytes[i] % 32];
    }
    return timePart + randPart;
}

export function generateRandomToken(length = 32): string {
    const safeLen = Math.max(8, Math.min(128, Number.isFinite(length) ? Math.round(length) : 32));
    const randBytes = getRandomBytes(safeLen);
    let out = "";
    for (let i = 0; i < safeLen; i++) {
        out += TOKEN_ALPHABET[randBytes[i] % TOKEN_ALPHABET.length];
    }
    return out;
}

export function clampBatchCount(val: number): number {
    if (!Number.isFinite(val) || val < 1) return 1;
    return Math.min(100, Math.round(val));
}

export function generateIdBatch(
    kind: IdKind,
    count: number,
    options: { uppercase?: boolean; noHyphens?: boolean; tokenLength?: number } = {},
): string[] {
    const safeCount = clampBatchCount(count);
    const list: string[] = [];
    for (let i = 0; i < safeCount; i++) {
        let id = "";
        if (kind === "uuid-v4") id = generateUuidV4();
        else if (kind === "uuid-v7") id = generateUuidV7();
        else if (kind === "ulid") id = generateUlid();
        else id = generateRandomToken(options.tokenLength ?? 32);

        if (options.noHyphens && (kind === "uuid-v4" || kind === "uuid-v7")) {
            id = id.replace(/-/g, "");
        }
        if (options.uppercase && kind !== "token") {
            id = id.toUpperCase();
        }
        list.push(id);
    }
    return list;
}
