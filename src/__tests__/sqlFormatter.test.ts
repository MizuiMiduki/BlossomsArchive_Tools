import { describe, it, expect } from "vitest";
import { formatSql, minifySql } from "../utils/sqlFormatter";

describe("sqlFormatter utilities", () => {
    it("formats SQL clauses onto separate lines and uppercases keywords", () => {
        const formatted = formatSql("select id, name from users where active = 1 and role = 'admin';", true);
        expect(formatted).toContain("SELECT id, name\nFROM users\nWHERE active = 1\n  AND role = 'admin';");
    });

    it("minifies SQL cleanly", () => {
        expect(minifySql("SELECT *\nFROM users\nWHERE id = 1")).toBe("SELECT * FROM users WHERE id = 1");
    });
});
