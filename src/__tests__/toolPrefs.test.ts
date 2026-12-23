import { describe, it, expect, beforeEach } from "vitest";
import { loadToolPref, saveToolPref } from "../utils/toolPrefs";

describe("toolPrefs utility", () => {
    beforeEach(() => {
        window.localStorage.clear();
    });

    it("保存した設定を復元し、欠損キーはフォールバック値で補完すること", () => {
        const fallback = { targetValue: 100, unit: "KB", format: "image/webp" };
        expect(loadToolPref("img_comp", fallback)).toEqual(fallback);

        saveToolPref("img_comp", { targetValue: 250, unit: "MB" });
        expect(loadToolPref("img_comp", fallback)).toEqual({
            targetValue: 250,
            unit: "MB",
            format: "image/webp",
        });
    });

    it("不正なJSONが保存されていても例外を投げずフォールバックを返すこと", () => {
        window.localStorage.setItem("ba_pref_broken", "{bad json");
        expect(loadToolPref("broken", { count: 5 })).toEqual({ count: 5 });
    });
});
