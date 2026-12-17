/**
 * jsdom 31+ や合成ポインタイベントで pointerId が未登録の場合に
 * setPointerCapture / releasePointerCapture が NotFoundError を投げるのを防ぐ。
 */
export function safeSetPointerCapture(
    target: EventTarget | null | undefined,
    pointerId: number | undefined,
): void {
    const el = target as Element | null | undefined;
    if (!el || pointerId === undefined || typeof el.setPointerCapture !== "function") return;
    try {
        el.setPointerCapture(pointerId);
    } catch {
        // ignore synthetic pointer events without active pointerId
    }
}

export function safeReleasePointerCapture(
    target: EventTarget | null | undefined,
    pointerId: number | undefined,
): void {
    const el = target as Element | null | undefined;
    if (!el || pointerId === undefined || typeof el.releasePointerCapture !== "function") return;
    try {
        el.releasePointerCapture(pointerId);
    } catch {
        // ignore synthetic pointer events without active pointerId
    }
}
