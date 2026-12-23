export type ResumePaperSize = "A4" | "B5";

export interface ResumeHistoryEntry {
    id: string;
    year: string;
    month: string;
    text: string;
}

export interface ResumeData {
    paperSize: ResumePaperSize;
    dateStr: string;
    name: string;
    furigana: string;
    birthDate: string;
    gender: string;
    postalCode: string;
    address: string;
    addressFurigana: string;
    phone: string;
    email: string;
    emergencyPostalCode: string;
    emergencyAddress: string;
    emergencyPhone: string;
    photoDataUrl: string;
    education: ResumeHistoryEntry[];
    experience: ResumeHistoryEntry[];
    licenses: ResumeHistoryEntry[];
    motivation: string;
    commuteTime: string;
    dependents: string;
    spouse: string;
    spouseSupport: string;
    requests: string;
}

export const RESUME_STORAGE_KEY = "ba_resume_builder_draft_v1";

/**
 * Formats a Date into Japanese JIS resume header format ("YYYY年M月D日現在").
 */
export function formatJapaneseToday(now: Date = new Date()): string {
    const year = now.getFullYear();
    const month = now.getMonth() + 1;
    const day = now.getDate();
    return `${year}年${month}月${day}日現在`;
}

/**
 * Calculates age in completed years from a YYYY-MM-DD birth date string.
 * Returns null if the input is empty, invalid, or in the future.
 */
export function calculateAge(birthDate: string, referenceDate: Date = new Date()): number | null {
    const trimmed = birthDate.trim();
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
    if (!match) return null;

    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) {
        return null;
    }
    if (month < 1 || month > 12 || day < 1 || day > 31) return null;

    const checkDate = new Date(year, month - 1, day);
    if (
        checkDate.getFullYear() !== year ||
        checkDate.getMonth() !== month - 1 ||
        checkDate.getDate() !== day
    ) {
        return null;
    }

    let age = referenceDate.getFullYear() - year;
    const refMonth = referenceDate.getMonth() + 1;
    const refDay = referenceDate.getDate();
    if (refMonth < month || (refMonth === month && refDay < day)) {
        age -= 1;
    }
    if (age < 0 || age > 150) return null;
    return age;
}

/**
 * Sanitizes a photo data/blob URL to allow only safe raster image sources.
 */
export function sanitizePhotoDataUrl(url: string): string {
    const trimmed = url.trim();
    if (!trimmed) return "";
    if (/^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)) {
        return trimmed;
    }
    if (trimmed.startsWith("blob:")) {
        return trimmed;
    }
    return "";
}

/**
 * Creates a clean, empty JIS resume data structure.
 */
export function createEmptyResumeData(now: Date = new Date()): ResumeData {
    return {
        paperSize: "A4",
        dateStr: formatJapaneseToday(now),
        name: "",
        furigana: "",
        birthDate: "",
        gender: "",
        postalCode: "",
        address: "",
        addressFurigana: "",
        phone: "",
        email: "",
        emergencyPostalCode: "",
        emergencyAddress: "",
        emergencyPhone: "",
        photoDataUrl: "",
        education: [
            { id: "edu-1", year: "", month: "", text: "" },
        ],
        experience: [
            { id: "exp-1", year: "", month: "", text: "" },
        ],
        licenses: [
            { id: "lic-1", year: "", month: "", text: "" },
        ],
        motivation: "",
        commuteTime: "",
        dependents: "",
        spouse: "無",
        spouseSupport: "無",
        requests: "貴社の規定に従います。",
    };
}

function normalizeEntries(raw: unknown, prefix: string): ResumeHistoryEntry[] {
    if (!Array.isArray(raw)) return [{ id: `${prefix}-1`, year: "", month: "", text: "" }];
    const normalized = raw
        .slice(0, 30)
        .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === "object"))
        .map((item, idx) => ({
            id: typeof item.id === "string" && item.id ? item.id : `${prefix}-${idx + 1}`,
            year: typeof item.year === "string" ? item.year.slice(0, 8) : "",
            month: typeof item.month === "string" ? item.month.slice(0, 4) : "",
            text: typeof item.text === "string" ? item.text.slice(0, 120) : "",
        }));
    return normalized.length > 0 ? normalized : [{ id: `${prefix}-1`, year: "", month: "", text: "" }];
}

function pickStr(obj: Record<string, unknown>, key: string, maxLen = 300, fallback = ""): string {
    const val = obj[key];
    return typeof val === "string" ? val.slice(0, maxLen) : fallback;
}

/**
 * Parses and validates a JSON string exported by ResumeBuilder.
 */
export function parseResumeJson(raw: string): ResumeData | null {
    if (!raw || raw.length > 2_500_000) return null;
    try {
        const parsed: unknown = JSON.parse(raw);
        if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return null;
        const obj = parsed as Record<string, unknown>;
        const base = createEmptyResumeData();
        return {
            paperSize: obj.paperSize === "B5" ? "B5" : "A4",
            dateStr: pickStr(obj, "dateStr", 40, base.dateStr),
            name: pickStr(obj, "name", 80),
            furigana: pickStr(obj, "furigana", 120),
            birthDate: pickStr(obj, "birthDate", 20),
            gender: pickStr(obj, "gender", 20),
            postalCode: pickStr(obj, "postalCode", 20),
            address: pickStr(obj, "address", 200),
            addressFurigana: pickStr(obj, "addressFurigana", 200),
            phone: pickStr(obj, "phone", 30),
            email: pickStr(obj, "email", 120),
            emergencyPostalCode: pickStr(obj, "emergencyPostalCode", 20),
            emergencyAddress: pickStr(obj, "emergencyAddress", 200),
            emergencyPhone: pickStr(obj, "emergencyPhone", 30),
            photoDataUrl: sanitizePhotoDataUrl(pickStr(obj, "photoDataUrl", 2_000_000)),
            education: normalizeEntries(obj.education, "edu"),
            experience: normalizeEntries(obj.experience, "exp"),
            licenses: normalizeEntries(obj.licenses, "lic"),
            motivation: pickStr(obj, "motivation", 2000),
            commuteTime: pickStr(obj, "commuteTime", 30),
            dependents: pickStr(obj, "dependents", 20),
            spouse: pickStr(obj, "spouse", 10, "無"),
            spouseSupport: pickStr(obj, "spouseSupport", 10, "無"),
            requests: pickStr(obj, "requests", 1000, base.requests),
        };
    } catch {
        return null;
    }
}
