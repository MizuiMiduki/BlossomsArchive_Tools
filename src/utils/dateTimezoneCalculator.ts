export interface DateDiffResult {
    totalDays: number;
    weeks: number;
    remainingDays: number;
    hours: number;
    direction: "future" | "past" | "same";
}

export interface TimezoneCityMeta {
    id: string;
    label: string;
    lat: number;
    lon: number;
    keywords?: string;
}

export interface TimezoneEntry {
    id: string;
    label: string;
    formatted: string;
    shortTime: string;
    offsetLabel: string;
    lat: number;
    lon: number;
    mapX: number;
    mapY: number;
}

export const WORLD_TIMEZONES: TimezoneCityMeta[] = [
    { id: "Asia/Tokyo", label: "東京 (JST)", lat: 35.68, lon: 139.77, keywords: "tokyo japan 日本" },
    { id: "UTC", label: "協定世界時 (UTC)", lat: 51.48, lon: 0.0, keywords: "utc gmt greenwich" },
    { id: "America/Los_Angeles", label: "ロサンゼルス (PST/PDT)", lat: 34.05, lon: -118.24, keywords: "la los angeles usa カリフォルニア" },
    { id: "America/New_York", label: "ニューヨーク (EST/EDT)", lat: 40.71, lon: -74.01, keywords: "ny new york usa" },
    { id: "America/Sao_Paulo", label: "サンパウロ (BRT)", lat: -23.55, lon: -46.63, keywords: "sao paulo brazil ブラジル 南米" },
    { id: "Europe/London", label: "ロンドン (GMT/BST)", lat: 51.51, lon: -0.13, keywords: "london uk イギリス" },
    { id: "Europe/Paris", label: "パリ (CET/CEST)", lat: 48.86, lon: 2.35, keywords: "paris france フランス" },
    { id: "Africa/Cairo", label: "カイロ (EET)", lat: 30.04, lon: 31.24, keywords: "cairo egypt africa エジプト アフリカ" },
    { id: "Africa/Johannesburg", label: "ヨハネスブルグ (SAST)", lat: -26.2, lon: 28.05, keywords: "johannesburg south africa アフリカ" },
    { id: "Asia/Seoul", label: "ソウル (KST)", lat: 37.57, lon: 126.98, keywords: "seoul korea 韓国" },
    { id: "Asia/Singapore", label: "シンガポール (SGT)", lat: 1.35, lon: 103.82, keywords: "singapore" },
    { id: "Australia/Sydney", label: "シドニー (AEST/AEDT)", lat: -33.87, lon: 151.21, keywords: "sydney australia オーストラリア" },
];

export const EXTRA_WORLD_CITIES: TimezoneCityMeta[] = [
    { id: "Pacific/Honolulu", label: "ホノルル (HST)", lat: 21.31, lon: -157.86, keywords: "honolulu hawaii ハワイ" },
    { id: "America/Vancouver", label: "バンクーバー (PST/PDT)", lat: 49.28, lon: -123.12, keywords: "vancouver canada カナダ" },
    { id: "America/Chicago", label: "シカゴ (CST/CDT)", lat: 41.88, lon: -87.63, keywords: "chicago usa" },
    { id: "America/Mexico_City", label: "メキシコシティ (CST)", lat: 19.43, lon: -99.13, keywords: "mexico" },
    { id: "America/Argentina/Buenos_Aires", label: "ブエノスアイレス (ART)", lat: -34.6, lon: -58.38, keywords: "buenos aires argentina" },
    { id: "Atlantic/Reykjavik", label: "レイキャビク (GMT)", lat: 64.15, lon: -21.94, keywords: "reykjavik iceland" },
    { id: "Europe/Berlin", label: "ベルリン (CET/CEST)", lat: 52.52, lon: 13.4, keywords: "berlin germany ドイツ" },
    { id: "Europe/Madrid", label: "マドリード (CET/CEST)", lat: 40.42, lon: -3.7, keywords: "madrid spain スペイン" },
    { id: "Europe/Rome", label: "ローマ (CET/CEST)", lat: 41.9, lon: 12.5, keywords: "rome italy イタリア" },
    { id: "Europe/Zurich", label: "チューリッヒ (CET/CEST)", lat: 47.37, lon: 8.54, keywords: "zurich switzerland スイス" },
    { id: "Europe/Istanbul", label: "イスタンブール (TRT)", lat: 41.01, lon: 28.98, keywords: "istanbul turkey トルコ" },
    { id: "Africa/Nairobi", label: "ナイロビ (EAT)", lat: -1.29, lon: 36.82, keywords: "nairobi kenya africa ケニア アフリカ" },
    { id: "Africa/Casablanca", label: "カサブランカ (WET)", lat: 33.57, lon: -7.59, keywords: "casablanca morocco africa モロッコ アフリカ" },
    { id: "Africa/Lagos", label: "ラゴス (WAT)", lat: 6.52, lon: 3.38, keywords: "lagos nigeria africa ナイジェリア アフリカ" },
    { id: "Asia/Dubai", label: "ドバイ (GST)", lat: 25.2, lon: 55.27, keywords: "dubai uae" },
    { id: "Asia/Kolkata", label: "ムンバイ / デリー (IST)", lat: 19.08, lon: 72.88, keywords: "india mumbai delhi kolkata インド" },
    { id: "Asia/Bangkok", label: "バンコク (ICT)", lat: 13.76, lon: 100.5, keywords: "bangkok thailand タイ" },
    { id: "Asia/Ho_Chi_Minh", label: "ホーチミン (ICT)", lat: 10.82, lon: 106.63, keywords: "vietnam hochiminh ベトナム" },
    { id: "Asia/Jakarta", label: "ジャカルタ (WIB)", lat: -6.21, lon: 106.85, keywords: "jakarta indonesia インドネシア" },
    { id: "Asia/Shanghai", label: "上海 / 北京 (CST)", lat: 31.23, lon: 121.47, keywords: "shanghai beijing china 中国" },
    { id: "Asia/Taipei", label: "台北 (CST)", lat: 25.03, lon: 121.57, keywords: "taipei taiwan 台湾" },
    { id: "Asia/Hong_Kong", label: "香港 (HKT)", lat: 22.32, lon: 114.17, keywords: "hong kong" },
    { id: "Asia/Manila", label: "マニラ (PHT)", lat: 14.6, lon: 120.98, keywords: "manila philippines フィリピン" },
    { id: "Pacific/Auckland", label: "オークランド (NZST/NZDT)", lat: -36.85, lon: 174.76, keywords: "auckland new zealand ニュージーランド" },
];

const ALL_KNOWN_CITIES: TimezoneCityMeta[] = [...WORLD_TIMEZONES, ...EXTRA_WORLD_CITIES];
const KNOWN_CITY_MAP = new Map<string, TimezoneCityMeta>(
    ALL_KNOWN_CITIES.map((c) => [c.id, c]),
);

export const MAP_WIDTH = 720;
export const MAP_HEIGHT = 360;

export function projectLatLonToMap(lat: number, lon: number): { x: number; y: number } {
    const safeLat = Math.max(-85, Math.min(85, Number.isFinite(lat) ? lat : 0));
    const safeLon = Math.max(-180, Math.min(180, Number.isFinite(lon) ? lon : 0));
    const x = Math.round((((safeLon + 180) / 360) * MAP_WIDTH) * 10) / 10;
    const y = Math.round((((90 - safeLat) / 180) * MAP_HEIGHT) * 10) / 10;
    return { x, y };
}

function getRegionFallbackLat(tzId: string): number {
    if (tzId.startsWith("Europe/")) return 48;
    if (tzId.startsWith("America/")) return 28;
    if (tzId.startsWith("Asia/")) return 28;
    if (tzId.startsWith("Africa/")) return 5;
    if (tzId.startsWith("Australia/") || tzId.startsWith("Pacific/")) return -24;
    if (tzId.startsWith("Antarctica/")) return -75;
    return 15;
}

function parseOffsetHoursFromLabel(offsetLabel: string): number {
    const m = /GMT([+-])(\d{1,2})(?::(\d{2}))?/.exec(offsetLabel);
    if (!m) return 0;
    const sign = m[1] === "-" ? -1 : 1;
    const hours = Number(m[2]) || 0;
    const mins = Number(m[3]) || 0;
    return sign * (hours + mins / 60);
}

export function resolveCityMeta(tzId: string, offsetLabel = "UTC"): TimezoneCityMeta {
    const known = KNOWN_CITY_MAP.get(tzId);
    if (known) return known;
    const shortName = tzId.split("/").pop()?.replace(/_/g, " ") || tzId;
    const offsetHours = parseOffsetHoursFromLabel(offsetLabel);
    const lon = Math.max(-180, Math.min(180, offsetHours * 15));
    const lat = getRegionFallbackLat(tzId);
    return {
        id: tzId,
        label: `${shortName} (${tzId})`,
        lat,
        lon,
    };
}

export function searchTimezoneCities(
    query: string,
    excludeIds: string[] = [],
    limit = 60,
): TimezoneCityMeta[] {
    const excludeSet = new Set(excludeIds);
    const q = query.trim().toLowerCase();

    const results: TimezoneCityMeta[] = [];
    const seen = new Set<string>();

    for (const city of ALL_KNOWN_CITIES) {
        if (excludeSet.has(city.id) || seen.has(city.id)) continue;
        if (
            !q ||
            city.label.toLowerCase().includes(q) ||
            city.id.toLowerCase().includes(q) ||
            (city.keywords && city.keywords.toLowerCase().includes(q))
        ) {
            results.push(city);
            seen.add(city.id);
            if (results.length >= limit) return results;
        }
    }

    if (typeof Intl !== "undefined" && typeof Intl.supportedValuesOf === "function") {
        try {
            const allZones = Intl.supportedValuesOf("timeZone");
            for (const tzId of allZones) {
                if (excludeSet.has(tzId) || seen.has(tzId)) continue;
                if (!q || tzId.toLowerCase().includes(q)) {
                    results.push(resolveCityMeta(tzId));
                    seen.add(tzId);
                    if (results.length >= limit) break;
                }
            }
        } catch {
            // ignore unsupported runtime
        }
    }

    return results;
}

export function parseIsoDateUTC(isoDate: string): Date | null {
    const trimmed = isoDate.trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return null;
    const [y, m, d] = trimmed.split("-").map(Number);
    const date = new Date(Date.UTC(y, m - 1, d));
    if (
        date.getUTCFullYear() !== y ||
        date.getUTCMonth() !== m - 1 ||
        date.getUTCDate() !== d
    ) {
        return null;
    }
    return date;
}

export function formatIsoDateUTC(date: Date): string {
    const y = date.getUTCFullYear();
    const m = String(date.getUTCMonth() + 1).padStart(2, "0");
    const d = String(date.getUTCDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
}

export function getWeekdayLabelUTC(date: Date): string {
    const labels = ["日", "月", "火", "水", "木", "金", "土"];
    return labels[date.getUTCDay()] ?? "";
}

export function calculateDateDiff(startIso: string, endIso: string): DateDiffResult | null {
    const start = parseIsoDateUTC(startIso);
    const end = parseIsoDateUTC(endIso);
    if (!start || !end) return null;

    const diffMs = end.getTime() - start.getTime();
    const totalDays = Math.round(Math.abs(diffMs) / 86_400_000);
    const weeks = Math.floor(totalDays / 7);
    const remainingDays = totalDays % 7;
    const hours = totalDays * 24;
    const direction = diffMs > 0 ? "future" : diffMs < 0 ? "past" : "same";

    return { totalDays, weeks, remainingDays, hours, direction };
}

export function addDateOffset(
    baseIso: string,
    amount: number,
    unit: "days" | "weeks" | "months" | "years",
): { iso: string; weekday: string } | null {
    const base = parseIsoDateUTC(baseIso);
    if (!base) return null;
    const safeAmount = Number.isFinite(amount)
        ? Math.max(-10000, Math.min(10000, Math.trunc(amount)))
        : 0;

    const result = new Date(base.getTime());
    if (unit === "days") {
        result.setUTCDate(result.getUTCDate() + safeAmount);
    } else if (unit === "weeks") {
        result.setUTCDate(result.getUTCDate() + safeAmount * 7);
    } else if (unit === "months") {
        result.setUTCMonth(result.getUTCMonth() + safeAmount);
    } else {
        result.setUTCFullYear(result.getUTCFullYear() + safeAmount);
    }

    return {
        iso: formatIsoDateUTC(result),
        weekday: getWeekdayLabelUTC(result),
    };
}

export function convertEpochToTimezones(
    epochMs: number,
    zones: Array<{ id: string; label?: string; lat?: number; lon?: number }> = WORLD_TIMEZONES,
): TimezoneEntry[] {
    const safeMs = Number.isFinite(epochMs) ? epochMs : Date.now();
    const date = new Date(safeMs);

    return zones.map((zone) => {
        try {
            const formatter = new Intl.DateTimeFormat("ja-JP", {
                timeZone: zone.id,
                year: "numeric",
                month: "2-digit",
                day: "2-digit",
                weekday: "short",
                hour: "2-digit",
                minute: "2-digit",
                hour12: false,
            });
            const timeFormatter = new Intl.DateTimeFormat("ja-JP", {
                timeZone: zone.id,
                hour: "2-digit",
                minute: "2-digit",
                hour12: false,
            });
            const tzFormatter = new Intl.DateTimeFormat("en-US", {
                timeZone: zone.id,
                timeZoneName: "shortOffset",
            });
            const offsetPart =
                tzFormatter.formatToParts(date).find((p) => p.type === "timeZoneName")?.value ?? "UTC";
            const meta = resolveCityMeta(zone.id, offsetPart);
            const lat = zone.lat ?? meta.lat;
            const lon = zone.lon ?? meta.lon;
            const { x, y } = projectLatLonToMap(lat, lon);
            return {
                id: zone.id,
                label: zone.label ?? meta.label,
                formatted: formatter.format(date),
                shortTime: timeFormatter.format(date),
                offsetLabel: offsetPart,
                lat,
                lon,
                mapX: x,
                mapY: y,
            };
        } catch {
            const meta = resolveCityMeta(zone.id, "UTC");
            const { x, y } = projectLatLonToMap(meta.lat, meta.lon);
            return {
                id: zone.id,
                label: zone.label ?? meta.label,
                formatted: date.toISOString(),
                shortTime: "--:--",
                offsetLabel: "UTC",
                lat: meta.lat,
                lon: meta.lon,
                mapX: x,
                mapY: y,
            };
        }
    });
}
