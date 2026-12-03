import { render, screen, fireEvent } from "@solidjs/testing-library";
import { describe, it, expect, beforeEach, vi } from "vitest";
import SnsWrapped from "../pages/SnsWrapped";

describe("SnsWrapped Page", () => {
    beforeEach(() => {
        vi.restoreAllMocks();
        sessionStorage.clear();
        localStorage.clear();
    });

    it("初期状態ではアカウント名や投稿が空であり、デフォルトが現在の年で対象年変更によりタイトル表記も切り替わること", () => {
        const currentYear = new Date().getFullYear();
        render(() => <SnsWrapped />);

        expect(
            screen.getByRole("heading", { level: 1, name: "SNS年間まとめ（Wrapped）カードメーカー" }),
        ).toBeInTheDocument();
        const accountInput = screen.getByLabelText("表示アカウント名") as HTMLInputElement;
        expect(accountInput.value).toBe("");
        expect(screen.getByText("0 件")).toBeInTheDocument();
        expect(screen.getByText(`${currentYear} SNS Wrapped`)).toBeInTheDocument();

        const yearSelect = screen.getByLabelText("対象年") as HTMLSelectElement;
        expect(yearSelect.value).toBe(String(currentYear));

        const prevYear = String(currentYear - 1);
        fireEvent.change(yearSelect, { target: { value: prevYear } });
        expect(screen.getByText(`${prevYear} SNS Wrapped`)).toBeInTheDocument();
    });
});
