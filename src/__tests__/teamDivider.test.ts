import { describe, it, expect } from "vitest";
import { divideIntoTeams, parseMemberLines } from "../utils/teamDivider";

describe("teamDivider", () => {
    it("改行区切りから空行を除外してメンバーを抽出できること", () => {
        expect(parseMemberLines("Alice\n\n Bob \nCharlie")).toEqual([
            "Alice",
            "Bob",
            "Charlie",
        ]);
    });

    it("指定チーム数に重複・欠落なく均等分配できること", () => {
        const members = ["A", "B", "C", "D", "E", "F", "G"];
        const teams = divideIntoTeams(members, 3);
        expect(teams.length).toBe(3);
        const flattened = teams.flat().sort();
        expect(flattened).toEqual([...members].sort());
        expect(teams[0].length).toBe(3);
        expect(teams[1].length).toBe(2);
        expect(teams[2].length).toBe(2);
    });
});
