import { describe, it, expect } from "vitest";
import { render, fireEvent, screen } from "@solidjs/testing-library";
import FpsTest from "../pages/FpsTest";
import {
    snapToStandardHz,
    computeFpsStats,
    clampSpeedPxPerSec,
    clampLaneFps,
    computeLanePositionPx,
} from "../utils/fpsTest";

describe("fpsTest utils", () => {
    it("snaps measured FPS to nearest standard refresh rate", () => {
        expect(snapToStandardHz(59.9)).toBe(60);
        expect(snapToStandardHz(119.5)).toBe(120);
        expect(snapToStandardHz(143.8)).toBe(144);
        expect(snapToStandardHz(239.2)).toBe(240);
        expect(snapToStandardHz(Number.NaN)).toBe(60);
    });

    it("computes FPS stats and dropped frames safely", () => {
        const stats = computeFpsStats([8.33, 8.33, 8.34, 8.33], 0);
        expect(stats.detectedHz).toBe(120);
        expect(stats.currentFps).toBeGreaterThan(118);
        expect(stats.droppedFrames).toBe(0);

        const dropped = computeFpsStats([16.6, 16.6, 35.0], 2);
        expect(dropped.droppedFrames).toBe(3);

        const empty = computeFpsStats([]);
        expect(empty.currentFps).toBe(0);
    });

    it("clamps speed and quantizes lane positions per lane FPS", () => {
        expect(clampSpeedPxPerSec(10)).toBe(60);
        expect(clampSpeedPxPerSec(9999)).toBe(2400);
        expect(clampSpeedPxPerSec(Number.NaN)).toBe(480);

        expect(computeLanePositionPx(0.01, 600, 60, 1000)).toBe(0);
        expect(computeLanePositionPx(0.5, 400, 60, 1000)).toBe(200);
        expect(computeLanePositionPx(Number.NaN, 400, 60, 1000)).toBe(0);

        expect(clampLaneFps(90)).toBe(90);
        expect(clampLaneFps(0)).toBeNull();
        expect(clampLaneFps(999)).toBeNull();
        expect(clampLaneFps(Number.NaN)).toBeNull();
    });
});

describe("FpsTest page", () => {
    it("初期描画で見出し・メトリクス・比較モード・速度ボタンが表示されること", () => {
        render(() => <FpsTest />);
        expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("フレームレート・Hz確認テスト");
        expect(screen.getByText("実測 FPS")).toBeInTheDocument();
        expect(screen.getByText("推定 Hz")).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "480 px/s" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "一時停止" })).toBeInTheDocument();
    });

    it("速度・比較レーン・背景テーマ・一時停止切替・リセットが動作すること", async () => {
        render(() => <FpsTest />);

        const speedBtn = screen.getByRole("button", { name: "960 px/s" });
        await fireEvent.click(speedBtn);
        expect(speedBtn.className).toContain("ba-btn--primary");

        const fixedBtn = screen.getByRole("button", { name: "固定 (60/30/15)" });
        await fireEvent.click(fixedBtn);
        expect(screen.getByText("60 fps")).toBeInTheDocument();
        expect(screen.getByText("30 fps")).toBeInTheDocument();
        expect(screen.getByText("15 fps")).toBeInTheDocument();

        const lightBtn = screen.getByRole("button", { name: "ライト" });
        await fireEvent.click(lightBtn);
        expect(lightBtn.className).toContain("ba-btn--primary");

        const barBtn = screen.getByRole("button", { name: "バー" });
        await fireEvent.click(barBtn);
        expect(barBtn.className).toContain("ba-btn--primary");

        const planeBtn = screen.getByRole("button", { name: "紙飛行機" });
        await fireEvent.click(planeBtn);
        expect(planeBtn.className).toContain("ba-btn--primary");

        const pauseBtn = screen.getByRole("button", { name: "一時停止" });
        await fireEvent.click(pauseBtn);
        expect(screen.getByRole("button", { name: "計測を再開" })).toBeInTheDocument();

        await fireEvent.click(screen.getByRole("button", { name: "計測リセット" }));
        expect(screen.getByText("0")).toBeInTheDocument();
    });

    it("カスタムFPSレーンの追加・重複警告・削除ができること", async () => {
        render(() => <FpsTest />);
        const input = screen.getByLabelText("カスタムFPSを追加 (1〜360)") as HTMLInputElement;
        const addBtn = screen.getByRole("button", { name: "追加" });

        await fireEvent.input(input, { target: { value: "90" } });
        await fireEvent.click(addBtn);
        expect(screen.getByText("90 fps (カスタム)")).toBeInTheDocument();

        // 重複追加はアラート表示
        await fireEvent.click(addBtn);
        expect(screen.getByRole("alert")).toHaveTextContent("90 fps はすでに追加されています。");

        // 範囲外はアラート表示
        await fireEvent.input(input, { target: { value: "500" } });
        await fireEvent.click(addBtn);
        expect(screen.getByRole("alert")).toHaveTextContent("1〜360 の整数を入力してください。");

        // 削除
        await fireEvent.click(screen.getByRole("button", { name: "90 fps を削除" }));
        expect(screen.queryByText("90 fps (カスタム)")).not.toBeInTheDocument();
    });

    it("カスタム設定がlocalStorageへ自動保存され再マウント時に復元されること", async () => {
        window.localStorage.clear();
        const first = render(() => <FpsTest />);
        await fireEvent.click(first.getByRole("button", { name: "バー" }));
        await fireEvent.input(first.getByLabelText("カスタムFPSを追加 (1〜360)"), {
            target: { value: "120" },
        });
        await fireEvent.click(first.getByRole("button", { name: "追加" }));
        first.unmount();

        const second = render(() => <FpsTest />);
        expect(second.getByText("120 fps (カスタム)")).toBeInTheDocument();
        expect(second.getByRole("button", { name: "バー" }).className).toContain("ba-btn--primary");

        const xShare = second.getByRole("link", { name: "Xでシェア" });
        expect(xShare.getAttribute("href")).toContain(encodeURIComponent("/fps-test/"));
    });
});
