import { render, screen, fireEvent } from "@solidjs/testing-library";
import { describe, it, expect, beforeEach, vi } from "vitest";
import BestShotsCollage from "../pages/BestShotsCollage";

describe("BestShotsCollage Page", () => {
    beforeEach(() => {
        vi.restoreAllMocks();
        sessionStorage.clear();
        localStorage.clear();
    });

    it("デフォルトが現在の年になっており、対象年やレイアウト切替でタイトルが動的に更新されること", () => {
        const currentYear = new Date().getFullYear();
        render(() => <BestShotsCollage />);

        expect(
            screen.getByRole("heading", { level: 1, name: "ベストショット・画像投稿モザイクアート＆カレンダー" }),
        ).toBeInTheDocument();
        expect(screen.getByText(`${currentYear} Best Shots Calendar`)).toBeInTheDocument();

        const yearSelect = screen.getByLabelText("対象年") as HTMLSelectElement;
        const prevYear = String(currentYear - 1);
        fireEvent.change(yearSelect, { target: { value: prevYear } });
        expect(screen.getByText(`${prevYear} Best Shots Calendar`)).toBeInTheDocument();

        const layoutSelect = screen.getByLabelText("レイアウト") as HTMLSelectElement;
        fireEvent.change(layoutSelect, { target: { value: "mosaic-3x3" } });
        expect(screen.getByText(`${prevYear} Best Shots`)).toBeInTheDocument();
    });
});
