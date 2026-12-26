export interface WheelSegment {
    index: number;
    label: string;
    color: string;
    pathData: string;
    labelX: number;
    labelY: number;
    labelAngle: number;
}

export interface AmidakujiRung {
    row: number;
    col: number; // col と col+1 を結ぶ横棒
}

export interface AmidakujiData {
    participants: string[];
    goals: string[];
    rows: number;
    rungs: AmidakujiRung[];
    mapping: number[]; // mapping[participantIdx] = goalIdx
}

export interface TeamGroup {
    name: string;
    members: string[];
}

const WHEEL_COLORS = [
    "#e11d74",
    "#0284c7",
    "#7c3aed",
    "#059669",
    "#ea580c",
    "#d97706",
    "#0d9488",
    "#db2777",
    "#4f46e5",
    "#2563eb",
];

export function getCryptoRandomInt(maxExclusive: number): number {
    if (!Number.isFinite(maxExclusive) || maxExclusive <= 1) return 0;
    const arr = new Uint32Array(1);
    window.crypto.getRandomValues(arr);
    return arr[0] % Math.floor(maxExclusive);
}

export function csprngShuffle<T>(items: T[]): T[] {
    const copy = [...items];
    if (copy.length <= 1) return copy;
    const rand = new Uint32Array(copy.length);
    window.crypto.getRandomValues(rand);
    for (let i = copy.length - 1; i > 0; i--) {
        const j = rand[i] % (i + 1);
        const tmp = copy[i];
        copy[i] = copy[j];
        copy[j] = tmp;
    }
    return copy;
}

export function buildWheelSegments(items: string[], radius = 140, cx = 160, cy = 160): WheelSegment[] {
    const count = items.length;
    if (count === 0) return [];
    if (count === 1) {
        return [
            {
                index: 0,
                label: items[0],
                color: WHEEL_COLORS[0],
                pathData: `M ${cx} ${cy - radius} A ${radius} ${radius} 0 1 1 ${cx - 0.01} ${cy - radius} Z`,
                labelX: cx,
                labelY: cy,
                labelAngle: 0,
            },
        ];
    }

    const sliceAngle = (Math.PI * 2) / count;
    return items.map((label, idx) => {
        const start = -Math.PI / 2 + idx * sliceAngle;
        const end = start + sliceAngle;
        const x1 = cx + radius * Math.cos(start);
        const y1 = cy + radius * Math.sin(start);
        const x2 = cx + radius * Math.cos(end);
        const y2 = cy + radius * Math.sin(end);
        const largeArc = sliceAngle > Math.PI ? 1 : 0;

        const mid = start + sliceAngle / 2;
        const textR = radius * 0.62;
        const labelX = cx + textR * Math.cos(mid);
        const labelY = cy + textR * Math.sin(mid);
        const rawAngle = (mid * 180) / Math.PI;
        const normAngle = ((rawAngle % 360) + 360) % 360;
        const labelAngle = normAngle > 90 && normAngle < 270 ? rawAngle + 180 : rawAngle;

        return {
            index: idx,
            label,
            color: WHEEL_COLORS[idx % WHEEL_COLORS.length],
            pathData: `M ${cx} ${cy} L ${x1.toFixed(2)} ${y1.toFixed(2)} A ${radius} ${radius} 0 ${largeArc} 1 ${x2.toFixed(2)} ${y2.toFixed(2)} Z`,
            labelX,
            labelY,
            labelAngle,
        };
    });
}

export function pickRouletteWinner(
    items: string[],
    currentRotationDeg: number,
): { winnerIndex: number; winner: string; nextRotationDeg: number } {
    if (items.length === 0) {
        return { winnerIndex: 0, winner: "", nextRotationDeg: currentRotationDeg };
    }
    const winnerIndex = getCryptoRandomInt(items.length);
    const sliceDeg = 360 / items.length;
    // 上部ポインター(0deg)に winnerIndex の中央が来る回転角度
    const targetMod = (360 - (winnerIndex + 0.5) * sliceDeg) % 360;
    const currentMod = ((currentRotationDeg % 360) + 360) % 360;
    const delta = (targetMod - currentMod + 360) % 360;
    const nextRotationDeg = currentRotationDeg + 360 * 5 + delta;

    return {
        winnerIndex,
        winner: items[winnerIndex],
        nextRotationDeg,
    };
}

export function generateAmidakuji(
    participants: string[],
    customGoals?: string[],
    rows = 8,
): AmidakujiData {
    const safeParticipants = participants.slice(0, 12);
    const n = safeParticipants.length;
    const safeRows = Math.max(4, Math.min(14, Math.floor(rows)));

    const goals =
        customGoals && customGoals.length >= n
            ? customGoals.slice(0, n)
            : safeParticipants.map((_, i) => (i === 0 ? "★ 当たり" : `結果 ${i + 1}`));
    const shuffledGoals = customGoals && customGoals.length >= n ? goals : csprngShuffle(goals);

    const rungs: AmidakujiRung[] = [];
    if (n >= 2) {
        const rand = new Uint32Array(safeRows * n);
        window.crypto.getRandomValues(rand);
        let rIdx = 0;
        for (let r = 0; r < safeRows; r++) {
            let col = 0;
            while (col < n - 1) {
                const bit = rand[rIdx++ % rand.length] % 2;
                if (bit === 1) {
                    rungs.push({ row: r, col });
                    col += 2; // 隣接する縦線に連続して横棒を置かない
                } else {
                    col += 1;
                }
            }
        }
    }

    const mapping: number[] = [];
    for (let start = 0; start < n; start++) {
        let cur = start;
        for (let r = 0; r < safeRows; r++) {
            const rightRung = rungs.find((rg) => rg.row === r && rg.col === cur);
            if (rightRung) {
                cur = cur + 1;
                continue;
            }
            const leftRung = rungs.find((rg) => rg.row === r && rg.col === cur - 1);
            if (leftRung) {
                cur = cur - 1;
            }
        }
        mapping.push(cur);
    }

    return {
        participants: safeParticipants,
        goals: shuffledGoals,
        rows: safeRows,
        rungs,
        mapping,
    };
}

export function traceAmidakujiPolyline(
    startCol: number,
    data: AmidakujiData,
    width: number,
    height: number,
    padX = 36,
    padY = 34,
): string {
    const n = data.participants.length;
    if (n <= 0 || startCol < 0 || startCol >= n) return "";

    const colSpan = n > 1 ? (width - padX * 2) / (n - 1) : 0;
    const rowSpan = (height - padY * 2) / (data.rows + 1);
    const getX = (col: number) => (n > 1 ? padX + col * colSpan : width / 2);

    const points: string[] = [];
    let curCol = startCol;
    points.push(`${getX(curCol).toFixed(1)},${padY.toFixed(1)}`);

    for (let r = 0; r < data.rows; r++) {
        const y = padY + (r + 1) * rowSpan;
        points.push(`${getX(curCol).toFixed(1)},${y.toFixed(1)}`);
        const rightRung = data.rungs.find((rg) => rg.row === r && rg.col === curCol);
        if (rightRung) {
            curCol = curCol + 1;
            points.push(`${getX(curCol).toFixed(1)},${y.toFixed(1)}`);
            continue;
        }
        const leftRung = data.rungs.find((rg) => rg.row === r && rg.col === curCol - 1);
        if (leftRung) {
            curCol = curCol - 1;
            points.push(`${getX(curCol).toFixed(1)},${y.toFixed(1)}`);
        }
    }

    points.push(`${getX(curCol).toFixed(1)},${(height - padY).toFixed(1)}`);
    return points.join(" ");
}

export function divideIntoTeams(members: string[], teamCount: number): TeamGroup[] {
    if (members.length === 0) return [];
    const safeCount = Math.max(2, Math.min(members.length, Math.floor(teamCount)));
    const shuffled = csprngShuffle(members);

    const teams: TeamGroup[] = Array.from({ length: safeCount }, (_, idx) => ({
        name: `チーム ${String.fromCharCode(65 + idx)}`,
        members: [],
    }));

    shuffled.forEach((member, idx) => {
        teams[idx % safeCount].members.push(member);
    });

    return teams;
}

export function formatTeamsSummary(teams: TeamGroup[]): string {
    return teams
        .map((t) => `【${t.name} (${t.members.length}名)】\n${t.members.join("、")}`)
        .join("\n\n");
}
