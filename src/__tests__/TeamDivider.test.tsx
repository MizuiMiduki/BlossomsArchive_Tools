import { describe, it, expect } from "vitest";
import { render, screen, fireEvent } from "@solidjs/testing-library";
import TeamDivider from "../pages/TeamDivider";

describe("TeamDivider Page", () => {
    it("初期描画で2チーム分け結果が表示され、順番シャッフルへ切り替えられること", () => {
        render(() => <TeamDivider />);
        expect(screen.getByRole("heading", { level: 1 })).toBeInTheDocument();
        expect(screen.getByTestId("teams-result")).toBeInTheDocument();

        fireEvent.click(screen.getByRole("button", { name: "順番シャッフル" }));
        expect(screen.getByTestId("order-result")).toBeInTheDocument();
    });
});
