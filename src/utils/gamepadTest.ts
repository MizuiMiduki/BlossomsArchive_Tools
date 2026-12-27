export interface StickReading {
    x: number;
    y: number;
    magnitude: number;
    isDrifting: boolean;
}

export const GAMEPAD_BUTTON_LABELS: ReadonlyArray<string> = [
    "A / × (下)",
    "B / ○ (右)",
    "X / □ (左)",
    "Y / △ (上)",
    "L1 / LB",
    "R1 / RB",
    "L2 / LT",
    "R2 / RT",
    "Select / Share",
    "Start / Options",
    "L3 (左押込)",
    "R3 (右押込)",
    "十字キー ↑",
    "十字キー ↓",
    "十字キー ←",
    "十字キー →",
    "ホーム / Menu",
];

export function clampDeadzone(raw: number): number {
    if (!Number.isFinite(raw)) return 0.08;
    return Math.max(0.01, Math.min(0.4, Math.round(raw * 100) / 100));
}

export function normalizeAxisValue(raw: number): number {
    if (!Number.isFinite(raw)) return 0;
    return Math.max(-1, Math.min(1, raw));
}

export function computeStickReading(
    rawX: number,
    rawY: number,
    deadzone: number,
): StickReading {
    const x = normalizeAxisValue(rawX);
    const y = normalizeAxisValue(rawY);
    const dz = clampDeadzone(deadzone);
    const mag = Math.min(1, Math.hypot(x, y));
    return {
        x: Math.round(x * 1000) / 1000,
        y: Math.round(y * 1000) / 1000,
        magnitude: Math.round(mag * 1000) / 1000,
        isDrifting: mag > dz && mag < 0.85,
    };
}

export function getGamepadButtonLabel(index: number): string {
    if (index >= 0 && index < GAMEPAD_BUTTON_LABELS.length) {
        return GAMEPAD_BUTTON_LABELS[index];
    }
    return `ボタン ${index}`;
}
