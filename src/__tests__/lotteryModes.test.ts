import { describe, it, expect } from "vitest";
import {
    buildWheelSegments,
    pickRouletteWinner,
    generateAmidakuji,
    traceAmidakujiPolyline,
    divideIntoTeams,
    formatTeamsSummary,
} from "../utils/lotteryModes";

describe("lotteryModes utilities", () => {
    it("builds wheel segments and picks CSPRNG winner", () => {
        const items = ["A", "B", "C", "D"];
        const segs = buildWheelSegments(items);
        expect(segs).toHaveLength(4);
        expect(segs[0].label).toBe("A");
        for (const seg of segs) {
            const norm = ((seg.labelAngle % 360) + 360) % 360;
            expect(norm <= 90 || norm >= 270).toBe(true);
        }

        const pick = pickRouletteWinner(items, 0);
        expect(items).toContain(pick.winner);
        expect(pick.nextRotationDeg).toBeGreaterThanOrEqual(1800);
    });

    it("generates bijective amidakuji mapping and polyline path", () => {
        const participants = ["太郎", "花子", "次郎", "美咲"];
        const data = generateAmidakuji(participants);
        expect(data.mapping).toHaveLength(4);
        // あみだくじは全単射（全ゴールが重複なく1回ずつ選ばれる）
        expect(new Set(data.mapping).size).toBe(4);

        const poly = traceAmidakujiPolyline(0, data, 560, 260);
        expect(poly.split(" ").length).toBeGreaterThanOrEqual(2);
    });

    it("divides members evenly into N teams and formats summary", () => {
        const members = ["1", "2", "3", "4", "5", "6", "7"];
        const teams = divideIntoTeams(members, 3);
        expect(teams).toHaveLength(3);
        expect(teams[0].members.length).toBe(3);
        expect(teams[1].members.length).toBe(2);
        expect(teams[2].members.length).toBe(2);

        const flat = teams.flatMap((t) => t.members);
        expect(flat.sort()).toEqual([...members].sort());

        const summary = formatTeamsSummary(teams);
        expect(summary).toContain("チーム A");
        expect(summary).toContain("チーム C");
    });
});
