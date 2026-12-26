import { describe, it, expect, vi, afterEach } from "vitest";
import { render, fireEvent, screen } from "@solidjs/testing-library";
import KeyboardMouseTest from "../pages/KeyboardMouseTest";
import {
    clampChatterThresholdMs,
    recordInputPress,
    estimatePollingRateHz,
    isWheelReverseJitter,
} from "../utils/inputDeviceTest";

describe("inputDeviceTest utils", () => {
    it("clamps chatter threshold cleanly and handles NaN/Infinity", () => {
        expect(clampChatterThresholdMs(10)).toBe(20);
        expect(clampChatterThresholdMs(500)).toBe(200);
        expect(clampChatterThresholdMs(Number.NaN)).toBe(80);
        expect(clampChatterThresholdMs(Number.POSITIVE_INFINITY)).toBe(80);
        expect(clampChatterThresholdMs(95.4)).toBe(95);
    });

    it("detects chatter when repeated presses occur within threshold", () => {
        const first = recordInputPress(undefined, 1000, 80);
        expect(first.isChatter).toBe(false);
        expect(first.stat.count).toBe(1);

        const second = recordInputPress(first.stat, 1045, 80);
        expect(second.isChatter).toBe(true);
        expect(second.intervalMs).toBe(45);
        expect(second.stat.chatterCount).toBe(1);
        expect(second.stat.minIntervalMs).toBe(45);

        const third = recordInputPress(second.stat, 1300, 80);
        expect(third.isChatter).toBe(false);
        expect(third.stat.count).toBe(3);
        expect(third.stat.minIntervalMs).toBe(45);
    });

    it("estimates polling rate Hz and detects reverse wheel jitter", () => {
        expect(estimatePollingRateHz([])).toBe(0);
        expect(estimatePollingRateHz([0, 1, 2, 3, 4])).toBe(1000);
        expect(estimatePollingRateHz([0, 8, 16, 24])).toBe(125);

        expect(isWheelReverseJitter(null, "up", 50)).toBe(false);
        expect(isWheelReverseJitter("up", "up", 50)).toBe(false);
        expect(isWheelReverseJitter("up", "down", 60)).toBe(true);
        expect(isWheelReverseJitter("up", "down", 250)).toBe(false);
    });
});

describe("KeyboardMouseTest page", () => {
    afterEach(() => {
        vi.restoreAllMocks();
    });

    it("初期描画で見出し・タブ・配列切替ボタンが表示されること", () => {
        render(() => <KeyboardMouseTest />);
        expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("キーボード・マウス故障チェッカー");
        expect(screen.getByRole("button", { name: "キーボード診断" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "マウス診断" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "JIS (日本語)" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "US (英語)" })).toBeInTheDocument();
    });

    it("キー押下とチャタリング、配列切替、リセットが動作すること", async () => {
        let now = 1000;
        vi.spyOn(performance, "now").mockImplementation(() => now);

        render(() => <KeyboardMouseTest />);
        fireEvent.keyDown(window, { key: "a", code: "KeyA" });
        fireEvent.keyUp(window, { key: "a", code: "KeyA" });
        expect(screen.getByText(/KeyA/)).toBeInTheDocument();

        now = 1030;
        fireEvent.keyDown(window, { key: "a", code: "KeyA" });
        fireEvent.keyUp(window, { key: "a", code: "KeyA" });
        expect(screen.getByText(/チャタリング検出ログ/)).toBeInTheDocument();

        await fireEvent.click(screen.getByRole("button", { name: "US (英語)" }));
        expect(screen.getByRole("button", { name: "US (英語)" }).className).toContain("ba-btn--primary");

        await fireEvent.click(screen.getByRole("button", { name: "キーボード履歴をリセット" }));
        expect(screen.queryByText(/チャタリング検出ログ/)).not.toBeInTheDocument();
    });

    it("マウスタブでボタンクリック・ホイール上下・逆流検出・リセットが動作すること", async () => {
        let now = 2000;
        vi.spyOn(performance, "now").mockImplementation(() => now);

        render(() => <KeyboardMouseTest />);
        await fireEvent.click(screen.getByRole("button", { name: "マウス診断" }));

        const pad = screen.getByRole("application", { name: "マウス・ホイールテストエリア" });
        fireEvent.mouseDown(pad, { button: 0 });
        fireEvent.mouseUp(pad, { button: 0 });
        now = 2040;
        fireEvent.mouseDown(pad, { button: 0 });
        fireEvent.mouseUp(pad, { button: 0 });
        expect(screen.getByText(/警告: 左クリック でチャタリング疑い/)).toBeInTheDocument();

        now = 2200;
        fireEvent.wheel(pad, { deltaY: -100 });
        now = 2250;
        fireEvent.wheel(pad, { deltaY: 100 });
        expect(screen.getByText(/逆流\/チャタリング疑い: 1回/)).toBeInTheDocument();

        await fireEvent.click(screen.getByRole("button", { name: "マウス履歴をリセット" }));
        expect(screen.getByText("テスト履歴をリセットしました。")).toBeInTheDocument();
    });
});
