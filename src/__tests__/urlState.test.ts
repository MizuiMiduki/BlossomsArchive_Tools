import { describe, it, expect } from "vitest";
import {
    buildToolShareUrl,
    readQueryEnum,
    readQueryNumberString,
} from "../utils/urlState";

describe("urlState helpers", () => {
    it("readQueryNumberString は範囲外の値をクランプし、不正値ではフォールバックを返すこと", () => {
        const params = new URLSearchParams("rate=150&draws=-5&bad=abc");
        expect(readQueryNumberString(params, "rate", "1", 0, 100)).toBe("100");
        expect(readQueryNumberString(params, "draws", "10", 1, 1000)).toBe("1");
        expect(readQueryNumberString(params, "bad", "5", 0, 100)).toBe("5");
        expect(readQueryNumberString(params, "missing", "5", 0, 100)).toBe("5");
    });

    it("readQueryEnum は許可リスト内の値のみ採用すること", () => {
        const params = new URLSearchParams("mode=from-capital&evil=<script>");
        expect(
            readQueryEnum(params, "mode", ["from-goal", "from-capital"] as const, "from-goal"),
        ).toBe("from-capital");
        expect(
            readQueryEnum(params, "evil", ["from-goal", "from-capital"] as const, "from-goal"),
        ).toBe("from-goal");
    });

    it("buildToolShareUrl は現在のパスとパラメータを安全に組み立てること", () => {
        const url = buildToolShareUrl("/gacha-probability/", {
            rate: "0.7",
            draws: 100,
            empty: "",
        });
        const parsed = new URL(url);
        expect(parsed.searchParams.get("rate")).toBe("0.7");
        expect(parsed.searchParams.get("draws")).toBe("100");
        expect(parsed.searchParams.has("empty")).toBe(false);
    });
});
