import { describe, it, expect } from "vitest";
import {
    clampBatchCount,
    generateIdBatch,
    generateRandomToken,
    generateUlid,
    generateUuidV4,
    generateUuidV7,
} from "../utils/uuidGenerator";

describe("uuidGenerator utils", () => {
    it("UUID v4 / v7 / ULID / トークンを正しいフォーマットで生成できること", () => {
        expect(generateUuidV4()).toMatch(
            /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
        );
        expect(generateUuidV7()).toMatch(
            /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
        );
        expect(generateUlid()).toMatch(/^[0-9A-HJKMNP-TV-Z]{26}$/);
        expect(generateRandomToken(32)).toHaveLength(32);
    });

    it("一括生成・オプション・件数クランプが正しく動作すること", () => {
        const list = generateIdBatch("uuid-v4", 5, { uppercase: true, noHyphens: true });
        expect(list).toHaveLength(5);
        expect(list[0]).toMatch(/^[0-9A-F]{32}$/);
        expect(clampBatchCount(999)).toBe(100);
        expect(clampBatchCount(Number.NaN)).toBe(1);
    });
});
