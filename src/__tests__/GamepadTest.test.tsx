import { describe, it, expect, vi, afterEach } from "vitest";
import { render, fireEvent, screen } from "@solidjs/testing-library";
import GamepadTest from "../pages/GamepadTest";
import {
    clampDeadzone,
    normalizeAxisValue,
    computeStickReading,
    getGamepadButtonLabel,
} from "../utils/gamepadTest";

describe("gamepadTest utils", () => {
    it("clamps deadzone and axis values safely", () => {
        expect(clampDeadzone(0.001)).toBe(0.01);
        expect(clampDeadzone(0.9)).toBe(0.4);
        expect(clampDeadzone(Number.NaN)).toBe(0.08);

        expect(normalizeAxisValue(-2)).toBe(-1);
        expect(normalizeAxisValue(2)).toBe(1);
        expect(normalizeAxisValue(Number.NaN)).toBe(0);
    });

    it("detects stick drift when neutral reading exceeds deadzone", () => {
        const neutral = computeStickReading(0.02, -0.01, 0.08);
        expect(neutral.isDrifting).toBe(false);

        const drifting = computeStickReading(0.22, 0.05, 0.08);
        expect(drifting.isDrifting).toBe(true);
        expect(drifting.magnitude).toBeGreaterThan(0.2);

        const fullTilt = computeStickReading(1, 0, 0.08);
        expect(fullTilt.isDrifting).toBe(false);
    });

    it("maps button labels with fallback", () => {
        expect(getGamepadButtonLabel(0)).toContain("A");
        expect(getGamepadButtonLabel(99)).toBe("ボタン 99");
    });
});

describe("GamepadTest page", () => {
    afterEach(() => {
        vi.restoreAllMocks();
    });

    it("初期描画で未接続案内・デッドゾーン調整・関連診断リンクが表示されること", () => {
        render(() => <GamepadTest />);
        expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
            "コントローラー・ゲームパッド故障診断",
        );
        expect(
            screen.getByText("コントローラーを接続し、いずれかのボタンを押してください"),
        ).toBeInTheDocument();
        expect(screen.getByLabelText(/ドリフト判定デッドゾーン/)).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "振動テストを実行" })).toBeDisabled();
    });

    it("デッドゾーンスライダー変更とリセットボタンが動作すること", async () => {
        render(() => <GamepadTest />);
        const slider = screen.getByLabelText(/ドリフト判定デッドゾーン/) as HTMLInputElement;
        await fireEvent.input(slider, { target: { value: "0.15" } });
        expect(screen.getByText("15%")).toBeInTheDocument();

        await fireEvent.click(screen.getByRole("button", { name: "確認済履歴をリセット" }));
        expect(screen.getByRole("button", { name: "確認済履歴をリセット" })).toBeInTheDocument();
    });
});
