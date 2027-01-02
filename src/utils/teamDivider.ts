export function parseMemberLines(raw: string): string[] {
    return raw
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter((line) => line.length > 0)
        .slice(0, 500);
}

export function cryptoRandomInt(maxExclusive: number): number {
    if (!Number.isFinite(maxExclusive) || maxExclusive <= 1) return 0;
    const limit = Math.floor(maxExclusive);
    const buf = new Uint32Array(1);
    const maxValid = Math.floor(0x1_0000_0000 / limit) * limit;
    while (true) {
        if (typeof globalThis.crypto?.getRandomValues === "function") {
            globalThis.crypto.getRandomValues(buf);
        } else {
            return 0;
        }
        if (buf[0] < maxValid) {
            return buf[0] % limit;
        }
    }
}

export function shuffleWithCrypto<T>(items: readonly T[]): T[] {
    const arr = [...items];
    for (let i = arr.length - 1; i > 0; i--) {
        const j = cryptoRandomInt(i + 1);
        const tmp = arr[i];
        arr[i] = arr[j];
        arr[j] = tmp;
    }
    return arr;
}

export function divideIntoTeams(
    members: readonly string[],
    teamCount: number,
): string[][] {
    const safeTeams = Number.isFinite(teamCount)
        ? Math.min(20, Math.max(1, Math.floor(teamCount)))
        : 2;
    const shuffled = shuffleWithCrypto(members);
    const teams: string[][] = Array.from({ length: safeTeams }, () => []);
    for (let i = 0; i < shuffled.length; i++) {
        teams[i % safeTeams].push(shuffled[i]);
    }
    return teams;
}
