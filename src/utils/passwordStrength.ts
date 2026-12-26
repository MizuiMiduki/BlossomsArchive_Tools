export interface PasswordStrengthInfo {
    bits: number;
    percent: number;
    level: "weak" | "fair" | "good" | "strong" | "excellent";
    label: string;
    color: string;
}

/**
 * パスワード長と文字種プールサイズから推定エントロピー(bit)と強度ランクを算出する。
 */
export function computePasswordStrength(
    length: number,
    poolSize: number,
): PasswordStrengthInfo {
    const safeLen = Number.isFinite(length) ? Math.max(0, Math.floor(length)) : 0;
    const safePool = Number.isFinite(poolSize) ? Math.max(0, Math.floor(poolSize)) : 0;
    if (safeLen === 0 || safePool <= 1) {
        return {
            bits: 0,
            percent: 0,
            level: "weak",
            label: "文字種を選択してください",
            color: "var(--ba-danger)",
        };
    }

    const bits = Math.round(safeLen * Math.log2(safePool));
    const percent = Math.min(100, Math.round((bits / 128) * 100));

    if (bits < 40) {
        return { bits, percent, level: "weak", label: "弱い", color: "var(--ba-danger)" };
    }
    if (bits < 60) {
        return { bits, percent, level: "fair", label: "やや弱い", color: "var(--ba-warning)" };
    }
    if (bits < 80) {
        return { bits, percent, level: "good", label: "普通", color: "var(--ba-info)" };
    }
    if (bits < 112) {
        return { bits, percent, level: "strong", label: "強い", color: "var(--ba-success)" };
    }
    return { bits, percent, level: "excellent", label: "非常に強い", color: "var(--ba-success)" };
}
