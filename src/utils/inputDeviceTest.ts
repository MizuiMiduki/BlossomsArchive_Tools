export interface KeyDef {
    code: string;
    label: string;
    width?: number;
}

export interface InputPressStat {
    count: number;
    lastAt: number;
    minIntervalMs: number | null;
    chatterCount: number;
}

export interface PressRecordResult {
    stat: InputPressStat;
    intervalMs: number | null;
    isChatter: boolean;
}

export type MouseButtonId = 0 | 1 | 2 | 3 | 4;

export interface MouseButtonMeta {
    id: MouseButtonId;
    label: string;
    shortLabel: string;
}

export const MOUSE_BUTTONS: ReadonlyArray<MouseButtonMeta> = [
    { id: 0, label: "左クリック", shortLabel: "左" },
    { id: 1, label: "中クリック (ホイール)", shortLabel: "中" },
    { id: 2, label: "右クリック", shortLabel: "右" },
    { id: 3, label: "戻るボタン (サイド4)", shortLabel: "戻る" },
    { id: 4, label: "進むボタン (サイド5)", shortLabel: "進む" },
];

export const KEYBOARD_ROWS_COMMON_TOP: ReadonlyArray<ReadonlyArray<KeyDef>> = [
    [
        { code: "Escape", label: "Esc" },
        { code: "F1", label: "F1" },
        { code: "F2", label: "F2" },
        { code: "F3", label: "F3" },
        { code: "F4", label: "F4" },
        { code: "F5", label: "F5" },
        { code: "F6", label: "F6" },
        { code: "F7", label: "F7" },
        { code: "F8", label: "F8" },
        { code: "F9", label: "F9" },
        { code: "F10", label: "F10" },
        { code: "F11", label: "F11" },
        { code: "F12", label: "F12" },
        { code: "Delete", label: "Del" },
    ],
];

export const KEYBOARD_ROWS_JIS: ReadonlyArray<ReadonlyArray<KeyDef>> = [
    ...KEYBOARD_ROWS_COMMON_TOP,
    [
        { code: "Backquote", label: "半/全" },
        { code: "Digit1", label: "1" },
        { code: "Digit2", label: "2" },
        { code: "Digit3", label: "3" },
        { code: "Digit4", label: "4" },
        { code: "Digit5", label: "5" },
        { code: "Digit6", label: "6" },
        { code: "Digit7", label: "7" },
        { code: "Digit8", label: "8" },
        { code: "Digit9", label: "9" },
        { code: "Digit0", label: "0" },
        { code: "Minus", label: "-" },
        { code: "Equal", label: "^" },
        { code: "IntlYen", label: "¥" },
        { code: "Backspace", label: "BS", width: 1.4 },
    ],
    [
        { code: "Tab", label: "Tab", width: 1.4 },
        { code: "KeyQ", label: "Q" },
        { code: "KeyW", label: "W" },
        { code: "KeyE", label: "E" },
        { code: "KeyR", label: "R" },
        { code: "KeyT", label: "T" },
        { code: "KeyY", label: "Y" },
        { code: "KeyU", label: "U" },
        { code: "KeyI", label: "I" },
        { code: "KeyO", label: "O" },
        { code: "KeyP", label: "P" },
        { code: "BracketLeft", label: "@" },
        { code: "BracketRight", label: "[" },
        { code: "Enter", label: "Enter", width: 1.6 },
    ],
    [
        { code: "CapsLock", label: "Caps", width: 1.7 },
        { code: "KeyA", label: "A" },
        { code: "KeyS", label: "S" },
        { code: "KeyD", label: "D" },
        { code: "KeyF", label: "F" },
        { code: "KeyG", label: "G" },
        { code: "KeyH", label: "H" },
        { code: "KeyJ", label: "J" },
        { code: "KeyK", label: "K" },
        { code: "KeyL", label: "L" },
        { code: "Semicolon", label: ";" },
        { code: "Quote", label: ":" },
        { code: "Backslash", label: "]" },
    ],
    [
        { code: "ShiftLeft", label: "Shift", width: 2.1 },
        { code: "KeyZ", label: "Z" },
        { code: "KeyX", label: "X" },
        { code: "KeyC", label: "C" },
        { code: "KeyV", label: "V" },
        { code: "KeyB", label: "B" },
        { code: "KeyN", label: "N" },
        { code: "KeyM", label: "M" },
        { code: "Comma", label: "," },
        { code: "Period", label: "." },
        { code: "Slash", label: "/" },
        { code: "IntlRo", label: "\\" },
        { code: "ShiftRight", label: "Shift", width: 1.8 },
    ],
    [
        { code: "ControlLeft", label: "Ctrl", width: 1.2 },
        { code: "MetaLeft", label: "Win/⌘", width: 1.2 },
        { code: "AltLeft", label: "Alt", width: 1.1 },
        { code: "NonConvert", label: "無変換", width: 1.3 },
        { code: "Space", label: "Space", width: 4.2 },
        { code: "Convert", label: "変換", width: 1.2 },
        { code: "KanaMode", label: "かな", width: 1.2 },
        { code: "AltRight", label: "Alt", width: 1.1 },
        { code: "ControlRight", label: "Ctrl", width: 1.2 },
    ],
    [
        { code: "ArrowLeft", label: "←" },
        { code: "ArrowUp", label: "↑" },
        { code: "ArrowDown", label: "↓" },
        { code: "ArrowRight", label: "→" },
        { code: "Home", label: "Home", width: 1.2 },
        { code: "End", label: "End", width: 1.2 },
        { code: "PageUp", label: "PgUp", width: 1.2 },
        { code: "PageDown", label: "PgDn", width: 1.2 },
    ],
];

export const KEYBOARD_ROWS_US: ReadonlyArray<ReadonlyArray<KeyDef>> = [
    ...KEYBOARD_ROWS_COMMON_TOP,
    [
        { code: "Backquote", label: "`" },
        { code: "Digit1", label: "1" },
        { code: "Digit2", label: "2" },
        { code: "Digit3", label: "3" },
        { code: "Digit4", label: "4" },
        { code: "Digit5", label: "5" },
        { code: "Digit6", label: "6" },
        { code: "Digit7", label: "7" },
        { code: "Digit8", label: "8" },
        { code: "Digit9", label: "9" },
        { code: "Digit0", label: "0" },
        { code: "Minus", label: "-" },
        { code: "Equal", label: "=" },
        { code: "Backspace", label: "BS", width: 1.9 },
    ],
    [
        { code: "Tab", label: "Tab", width: 1.4 },
        { code: "KeyQ", label: "Q" },
        { code: "KeyW", label: "W" },
        { code: "KeyE", label: "E" },
        { code: "KeyR", label: "R" },
        { code: "KeyT", label: "T" },
        { code: "KeyY", label: "Y" },
        { code: "KeyU", label: "U" },
        { code: "KeyI", label: "I" },
        { code: "KeyO", label: "O" },
        { code: "KeyP", label: "P" },
        { code: "BracketLeft", label: "[" },
        { code: "BracketRight", label: "]" },
        { code: "Backslash", label: "\\", width: 1.4 },
    ],
    [
        { code: "CapsLock", label: "Caps", width: 1.7 },
        { code: "KeyA", label: "A" },
        { code: "KeyS", label: "S" },
        { code: "KeyD", label: "D" },
        { code: "KeyF", label: "F" },
        { code: "KeyG", label: "G" },
        { code: "KeyH", label: "H" },
        { code: "KeyJ", label: "J" },
        { code: "KeyK", label: "K" },
        { code: "KeyL", label: "L" },
        { code: "Semicolon", label: ";" },
        { code: "Quote", label: "'" },
        { code: "Enter", label: "Enter", width: 2.0 },
    ],
    [
        { code: "ShiftLeft", label: "Shift", width: 2.2 },
        { code: "KeyZ", label: "Z" },
        { code: "KeyX", label: "X" },
        { code: "KeyC", label: "C" },
        { code: "KeyV", label: "V" },
        { code: "KeyB", label: "B" },
        { code: "KeyN", label: "N" },
        { code: "KeyM", label: "M" },
        { code: "Comma", label: "," },
        { code: "Period", label: "." },
        { code: "Slash", label: "/" },
        { code: "ShiftRight", label: "Shift", width: 2.2 },
    ],
    [
        { code: "ControlLeft", label: "Ctrl", width: 1.3 },
        { code: "MetaLeft", label: "Win/⌘", width: 1.3 },
        { code: "AltLeft", label: "Alt", width: 1.3 },
        { code: "Space", label: "Space", width: 6.2 },
        { code: "AltRight", label: "Alt", width: 1.3 },
        { code: "MetaRight", label: "⌘", width: 1.2 },
        { code: "ControlRight", label: "Ctrl", width: 1.3 },
    ],
    [
        { code: "ArrowLeft", label: "←" },
        { code: "ArrowUp", label: "↑" },
        { code: "ArrowDown", label: "↓" },
        { code: "ArrowRight", label: "→" },
        { code: "Home", label: "Home", width: 1.2 },
        { code: "End", label: "End", width: 1.2 },
        { code: "PageUp", label: "PgUp", width: 1.2 },
        { code: "PageDown", label: "PgDn", width: 1.2 },
    ],
];

export function clampChatterThresholdMs(raw: number): number {
    if (!Number.isFinite(raw)) return 80;
    return Math.max(20, Math.min(200, Math.round(raw)));
}

export function recordInputPress(
    prev: InputPressStat | undefined,
    nowMs: number,
    thresholdMs: number,
): PressRecordResult {
    const safeNow = Number.isFinite(nowMs) ? nowMs : 0;
    const safeThreshold = clampChatterThresholdMs(thresholdMs);
    if (!prev) {
        return {
            stat: {
                count: 1,
                lastAt: safeNow,
                minIntervalMs: null,
                chatterCount: 0,
            },
            intervalMs: null,
            isChatter: false,
        };
    }

    const rawInterval = safeNow - prev.lastAt;
    const intervalMs = Number.isFinite(rawInterval) && rawInterval >= 0 ? rawInterval : 0;
    const isChatter = intervalMs > 0 && intervalMs < safeThreshold;
    const minIntervalMs =
        prev.minIntervalMs === null ? intervalMs : Math.min(prev.minIntervalMs, intervalMs);

    return {
        stat: {
            count: prev.count + 1,
            lastAt: safeNow,
            minIntervalMs,
            chatterCount: prev.chatterCount + (isChatter ? 1 : 0),
        },
        intervalMs,
        isChatter,
    };
}

export function estimatePollingRateHz(timestamps: ReadonlyArray<number>): number {
    if (timestamps.length < 2) return 0;
    const first = timestamps[0];
    const last = timestamps[timestamps.length - 1];
    const spanMs = last - first;
    if (!Number.isFinite(spanMs) || spanMs <= 0) return 0;
    const hz = ((timestamps.length - 1) / spanMs) * 1000;
    if (!Number.isFinite(hz) || hz < 0) return 0;
    return Math.round(Math.min(8000, hz));
}

export function isWheelReverseJitter(
    prevDir: "up" | "down" | null,
    nextDir: "up" | "down",
    dtMs: number,
): boolean {
    if (!prevDir || prevDir === nextDir) return false;
    return Number.isFinite(dtMs) && dtMs >= 0 && dtMs < 120;
}

export function countUniqueKeys(layout: ReadonlyArray<ReadonlyArray<KeyDef>>): number {
    const seen = new Set<string>();
    for (const row of layout) {
        for (const k of row) seen.add(k.code);
    }
    return seen.size;
}
