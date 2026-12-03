import { describe, it, expect, beforeEach, vi } from "vitest";
import {
    clearSnsAuthSession,
    filterPostsByYear,
    getAvailableTargetYears,
    loadSnsAuthSession,
    prepareMisskeyMiAuthUrl,
    saveSnsAuthSession,
    type SnsYearPostItem,
} from "../utils/snsAccountClient";
import { summarizeWrappedYear } from "../utils/snsWrapped";
import { extractBestShotsFromPosts, selectMonthlyBestShots } from "../utils/bestShotsCollage";

describe("snsAccountClient, snsWrapped & bestShotsCollage", () => {
    beforeEach(() => {
        vi.restoreAllMocks();
        sessionStorage.clear();
        localStorage.clear();
    });

    it("アカウント作成年から現在の年まで対象年リストを動的に生成し、未連携時は直近5年をフォールバックすること", () => {
        const refNow = new Date(2026, 11, 4);
        expect(getAvailableTargetYears("2022-05-10T00:00:00Z", refNow)).toEqual([
            2026, 2025, 2024, 2023, 2022,
        ]);
        expect(getAvailableTargetYears(null, refNow)).toEqual([
            2026, 2025, 2024, 2023, 2022, 2021,
        ]);
    });

    it("認証セッションは専用キーに分離保存され、解除で両方から削除されること", () => {
        saveSnsAuthSession({
            platform: "misskey",
            host: "misskey.io",
            handle: "@alice@misskey.io",
            displayName: "Alice",
            avatarUrl: null,
            accountCreatedAt: "2023-01-15T00:00:00Z",
            token: "secret-token",
            persistLocal: false,
            connectedAt: "2026-12-04T00:00:00Z",
        });
        expect(sessionStorage.getItem("ba_sns_auth_session_v1:misskey")).not.toBeNull();
        expect(localStorage.getItem("ba_sns_auth_session_v1:misskey")).toBeNull();
        expect(loadSnsAuthSession("misskey")?.handle).toBe("@alice@misskey.io");

        clearSnsAuthSession("misskey");
        expect(loadSnsAuthSession("misskey")).toBeNull();
    });

    it("MiAuth URL生成が安全なHTTPS URLと一意セッションを返すこと", () => {
        const url = prepareMisskeyMiAuthUrl("misskey.io", "https://tools.blossomsarchive.com/sns-wrapped");
        expect(url.startsWith("https://misskey.io/miauth/")).toBe(true);
        expect(sessionStorage.getItem("ba_sns_miauth_pending_v1")).not.toBeNull();
    });

    it("指定年の投稿のみをフィルタリングしてWrapped集計とベストショット抽出を行うこと", () => {
        const posts: SnsYearPostItem[] = [
            {
                id: "1",
                text: "2026年の投稿 #開発",
                createdAt: new Date(2026, 4, 10, 21, 0),
                reactionsCount: 15,
                repostsCount: 3,
                repliesCount: 1,
                imageUrls: ["https://example.com/a.png"],
            },
            {
                id: "2",
                text: "2025年の投稿 #過去",
                createdAt: new Date(2025, 8, 1, 10, 0),
                reactionsCount: 50,
                repostsCount: 10,
                repliesCount: 2,
                imageUrls: ["https://example.com/b.png"],
            },
        ];

        const filtered2026 = filterPostsByYear(posts, 2026);
        expect(filtered2026.length).toBe(1);

        const wrapped2026 = summarizeWrappedYear(posts, 2026, "@alice");
        expect(wrapped2026.totalPosts).toBe(1);
        expect(wrapped2026.mostActiveMonth).toBe(5);
        expect(wrapped2026.shareText).toContain("2026 SNS Wrapped");

        const shots2025 = extractBestShotsFromPosts(posts, 2025);
        expect(shots2025.length).toBe(1);
        expect(shots2025[0].src).toBe("https://example.com/b.png");

        const monthly2025 = selectMonthlyBestShots(shots2025, 2025);
        expect(monthly2025[8]?.id).toBe("2");
    });
});
