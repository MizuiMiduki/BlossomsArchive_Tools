export type AnalyticsEventParams = Record<string, string | number | boolean>;

declare global {
    interface Window {
        gtag?: (...args: unknown[]) => void;
    }
}

/**
 * GA4 カスタムイベント送信ヘルパー。
 * GA4 未ロード時やテスト環境では安全に no-op になる。
 */
export function trackEvent(eventName: string, params: AnalyticsEventParams = {}): void {
    if (typeof window === "undefined" || typeof window.gtag !== "function") return;
    if (!eventName || !/^[a-zA-Z0-9_]{1,40}$/.test(eventName)) return;
    try {
        window.gtag("event", eventName, params);
    } catch {
        // 計測失敗でUIを止めない
    }
}
