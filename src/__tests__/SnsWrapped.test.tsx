import { render, screen, fireEvent } from "@solidjs/testing-library";
import { describe, it, expect, beforeEach, vi } from "vitest";
import SnsWrapped from "../pages/SnsWrapped";

describe("SnsWrapped Page", () => {
    beforeEach(() => {
        vi.restoreAllMocks();
        sessionStorage.clear();
        localStorage.clear();
    });

    it("デフォルトが現在の年になっており、対象年を変更するとタイトル表記も切り替わること", () => {
        const currentYear = new Date().getFullYear();
        render(() => <SnsWrapped />);

        expect(
            screen.getByRole("heading", { level: 1, name: "SNS年間まとめ（Wrapped）カードメーカー" }),
        ).toBeInTheDocument();
        expect(screen.getByText(`${currentYear} SNS Wrapped`)).toBeInTheDocument();

        const yearSelect = screen.getByLabelText("対象年") as HTMLSelectElement;
        expect(yearSelect.value).toBe(String(currentYear));

        const prevYear = String(currentYear - 1);
        fireEvent.change(yearSelect, { target: { value: prevYear } });
        expect(screen.getByText(`${prevYear} SNS Wrapped`)).toBeInTheDocument();
    });
});
