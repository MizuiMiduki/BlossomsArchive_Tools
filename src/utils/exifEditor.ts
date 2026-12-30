export interface ExifEditFields {
    make: string;
    model: string;
    lensMake: string;
    lensModel: string;
    focalLength: number | null;
    focalLength35mm: number | null;
    fNumber: number | null;
    exposureTimeInput: string;
    iso: number | null;
    dateTimeOriginal: string;
}

export const EMPTY_EXIF_FIELDS: ExifEditFields = {
    make: "",
    model: "",
    lensMake: "",
    lensModel: "",
    focalLength: null,
    focalLength35mm: null,
    fNumber: null,
    exposureTimeInput: "",
    iso: null,
    dateTimeOriginal: "",
};

/** piexif の [分子, 分母] 有理数または数値を小数へ安全に変換する */
export function parseRational(val: unknown): number | null {
    if (typeof val === "number") {
        return Number.isFinite(val) ? val : null;
    }
    if (Array.isArray(val) && val.length >= 2) {
        const num = Number(val[0]);
        const den = Number(val[1]);
        if (!Number.isFinite(num) || !Number.isFinite(den) || den === 0) {
            return null;
        }
        const res = num / den;
        return Number.isFinite(res) ? res : null;
    }
    return null;
}

/** 有限の正の数を piexif 用 [分子, 分母] へ変換する */
export function toRational(val: number, scale = 10): [number, number] {
    const safeScale = Math.max(1, Math.round(scale));
    const safeVal = Number.isFinite(val) && val > 0 ? val : 0;
    return [Math.round(safeVal * safeScale), safeScale];
}

/** シャッター速度（秒）を "1/250" や "2" 形式に整形する */
export function formatShutterSpeed(seconds: number | null): string {
    if (seconds === null || !Number.isFinite(seconds) || seconds <= 0) return "";
    if (seconds >= 1) {
        const rounded = Math.round(seconds * 10) / 10;
        return String(rounded);
    }
    const denom = Math.round(1 / seconds);
    if (denom >= 2 && Number.isFinite(denom)) {
        return `1/${denom}`;
    }
    return String(Math.round(seconds * 1000) / 1000);
}

/** "1/250" や "0.004" の文字列入力を秒（正の有限数）へパースする */
export function parseShutterSpeedInput(raw: string): number | null {
    const trimmed = raw.trim().replace(/s$/i, "");
    if (!trimmed) return null;
    if (trimmed.includes("/")) {
        const parts = trimmed.split("/");
        if (parts.length !== 2) return null;
        const num = Number(parts[0].trim());
        const den = Number(parts[1].trim());
        if (!Number.isFinite(num) || !Number.isFinite(den) || num <= 0 || den <= 0) {
            return null;
        }
        const val = num / den;
        return Number.isFinite(val) && val > 0 ? val : null;
    }
    const num = Number(trimmed);
    return Number.isFinite(num) && num > 0 ? num : null;
}

/** 秒数を [分子, 分母] のシャッター速度有理数へ変換する */
export function shutterSpeedToRational(raw: string): [number, number] | null {
    const trimmed = raw.trim().replace(/s$/i, "");
    if (!trimmed) return null;
    if (trimmed.includes("/")) {
        const parts = trimmed.split("/");
        if (parts.length !== 2) return null;
        const num = Number(parts[0].trim());
        const den = Number(parts[1].trim());
        if (!Number.isFinite(num) || !Number.isFinite(den) || num <= 0 || den <= 0) {
            return null;
        }
        if (Number.isInteger(num) && Number.isInteger(den)) {
            return [num, den];
        }
        return [Math.round(num * 10), Math.round(den * 10)];
    }
    const sec = Number(trimmed);
    if (!Number.isFinite(sec) || sec <= 0) return null;
    if (sec >= 1) {
        return toRational(sec, 10);
    }
    const inv = Math.round(1 / sec);
    if (inv >= 1) return [1, inv];
    return toRational(sec, 10000);
}

/** 倍率をクランプ（0.1〜20倍）して焦点距離・35mm換算・F値を更新する */
export function applyMultiplierToFields(
    fields: ExifEditFields,
    multiplier: number,
    scaleAperture = true,
): ExifEditFields {
    if (!Number.isFinite(multiplier) || multiplier <= 0) return fields;
    const clamped = Math.min(20, Math.max(0.1, multiplier));
    const round1 = (v: number) => Math.round(v * 10) / 10;

    return {
        ...fields,
        focalLength:
            fields.focalLength !== null && Number.isFinite(fields.focalLength) && fields.focalLength > 0
                ? round1(fields.focalLength * clamped)
                : fields.focalLength,
        focalLength35mm:
            fields.focalLength35mm !== null &&
            Number.isFinite(fields.focalLength35mm) &&
            fields.focalLength35mm > 0
                ? Math.round(fields.focalLength35mm * clamped)
                : fields.focalLength35mm,
        fNumber:
            scaleAperture &&
            fields.fNumber !== null &&
            Number.isFinite(fields.fNumber) &&
            fields.fNumber > 0
                ? round1(fields.fNumber * clamped)
                : fields.fNumber,
    };
}

/** 制御文字を除去して安全な EXIF ASCII/UTF 文字列にする */
export function cleanExifText(value: string, maxLength = 128): string {
    let out = "";
    for (let i = 0; i < value.length && out.length < maxLength; i++) {
        const code = value.charCodeAt(i);
        if (code >= 0x20 && code !== 0x7f) {
            out += value[i];
        }
    }
    return out.trim();
}

export interface PiexifLike {
    ImageIFD: Record<string, number>;
    ExifIFD: Record<string, number>;
    load: (dataUrl: string) => Record<string, Record<number, unknown>>;
    dump: (exifObj: Record<string, Record<number, unknown>>) => string;
    insert: (exifBytes: string, jpegDataUrl: string) => string;
}

/** piexif オブジェクトから編集用フィールドを抽出する */
export function extractFieldsFromExif(
    exifObj: Record<string, Record<number, unknown>>,
    piexif: Pick<PiexifLike, "ImageIFD" | "ExifIFD">,
): ExifEditFields {
    const zeroth = exifObj["0th"] || {};
    const exif = exifObj["Exif"] || {};

    const str = (v: unknown) => (typeof v === "string" ? cleanExifText(v) : "");
    const focalRaw = parseRational(exif[piexif.ExifIFD.FocalLength]);
    const focal35Raw = parseRational(exif[piexif.ExifIFD.FocalLengthIn35mmFilm]);
    const fNumRaw = parseRational(exif[piexif.ExifIFD.FNumber]);
    const expRaw = parseRational(exif[piexif.ExifIFD.ExposureTime]);
    const isoVal = exif[piexif.ExifIFD.ISOSpeedRatings];
    const isoParsed = Array.isArray(isoVal)
        ? Number(isoVal[0])
        : typeof isoVal === "number"
          ? isoVal
          : NaN;

    return {
        make: str(zeroth[piexif.ImageIFD.Make]),
        model: str(zeroth[piexif.ImageIFD.Model]),
        lensMake: str(exif[piexif.ExifIFD.LensMake]),
        lensModel: str(exif[piexif.ExifIFD.LensModel]),
        focalLength: focalRaw !== null && focalRaw > 0 ? Math.round(focalRaw * 10) / 10 : null,
        focalLength35mm: focal35Raw !== null && focal35Raw > 0 ? Math.round(focal35Raw) : null,
        fNumber: fNumRaw !== null && fNumRaw > 0 ? Math.round(fNumRaw * 10) / 10 : null,
        exposureTimeInput: formatShutterSpeed(expRaw),
        iso: Number.isFinite(isoParsed) && isoParsed > 0 ? Math.round(isoParsed) : null,
        dateTimeOriginal: str(exif[piexif.ExifIFD.DateTimeOriginal]),
    };
}

/**
 * 既存EXIFを保持しつつ指定フィールドだけ書き換えたJPEG DataURLを返す
 */
export function buildUpdatedJpegDataUrl(
    jpegDataUrl: string,
    fields: ExifEditFields,
    piexif: PiexifLike,
    options: { stripGps?: boolean } = {},
): string {
    let exifObj: Record<string, Record<number, unknown>>;
    try {
        exifObj = piexif.load(jpegDataUrl);
    } catch {
        exifObj = { "0th": {}, Exif: {}, GPS: {}, "1st": {} };
    }
    if (!exifObj["0th"]) exifObj["0th"] = {};
    if (!exifObj["Exif"]) exifObj["Exif"] = {};
    if (options.stripGps) {
        exifObj["GPS"] = {};
    }

    const zeroth = exifObj["0th"];
    const exif = exifObj["Exif"];

    const setOrDeleteStr = (target: Record<number, unknown>, tag: number, raw: string) => {
        const cleaned = cleanExifText(raw);
        if (cleaned) {
            target[tag] = cleaned;
        } else {
            delete target[tag];
        }
    };

    setOrDeleteStr(zeroth, piexif.ImageIFD.Make, fields.make);
    setOrDeleteStr(zeroth, piexif.ImageIFD.Model, fields.model);
    setOrDeleteStr(exif, piexif.ExifIFD.LensMake, fields.lensMake);
    setOrDeleteStr(exif, piexif.ExifIFD.LensModel, fields.lensModel);
    setOrDeleteStr(exif, piexif.ExifIFD.DateTimeOriginal, fields.dateTimeOriginal);

    if (fields.focalLength !== null && Number.isFinite(fields.focalLength) && fields.focalLength > 0) {
        exif[piexif.ExifIFD.FocalLength] = toRational(
            Math.min(10000, Math.max(0.1, fields.focalLength)),
            10,
        );
    } else {
        delete exif[piexif.ExifIFD.FocalLength];
    }

    if (
        fields.focalLength35mm !== null &&
        Number.isFinite(fields.focalLength35mm) &&
        fields.focalLength35mm > 0
    ) {
        exif[piexif.ExifIFD.FocalLengthIn35mmFilm] = Math.min(
            20000,
            Math.max(1, Math.round(fields.focalLength35mm)),
        );
    } else {
        delete exif[piexif.ExifIFD.FocalLengthIn35mmFilm];
    }

    if (fields.fNumber !== null && Number.isFinite(fields.fNumber) && fields.fNumber > 0) {
        exif[piexif.ExifIFD.FNumber] = toRational(
            Math.min(128, Math.max(0.5, fields.fNumber)),
            10,
        );
    } else {
        delete exif[piexif.ExifIFD.FNumber];
    }

    const expRational = shutterSpeedToRational(fields.exposureTimeInput);
    if (expRational) {
        exif[piexif.ExifIFD.ExposureTime] = expRational;
    } else {
        delete exif[piexif.ExifIFD.ExposureTime];
    }

    if (fields.iso !== null && Number.isFinite(fields.iso) && fields.iso > 0) {
        exif[piexif.ExifIFD.ISOSpeedRatings] = Math.min(6400000, Math.max(1, Math.round(fields.iso)));
    } else {
        delete exif[piexif.ExifIFD.ISOSpeedRatings];
    }

    const exifBytes = piexif.dump(exifObj);
    return piexif.insert(exifBytes, jpegDataUrl);
}

/** 個別の元EXIF・共通上書き・倍率から最終的なEXIFフィールドを算出する */
export function computeBatchItemFields(
    itemOriginal: ExifEditFields,
    overrides: Partial<ExifEditFields>,
    multiplier: number,
    scaleAperture = true,
): ExifEditFields {
    const merged: ExifEditFields = { ...itemOriginal, ...overrides };
    return multiplier === 1
        ? merged
        : applyMultiplierToFields(merged, multiplier, scaleAperture);
}

/** Base64 DataURL を Uint8Array へ変換する */
export function dataUrlToUint8Array(dataUrl: string): Uint8Array {
    const commaIdx = dataUrl.indexOf(",");
    const base64 = commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl;
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
}

/** 重複しない一括出力用ファイル名を生成する */
export function buildBatchOutputFilename(fileName: string, usedNames: Set<string>): string {
    const base = (fileName || "photo").replace(/\.[^.]+$/, "") || "photo";
    let candidate = `${base}_exif_edited.jpg`;
    let suffix = 2;
    while (usedNames.has(candidate)) {
        candidate = `${base}_exif_edited_${suffix}.jpg`;
        suffix += 1;
    }
    usedNames.add(candidate);
    return candidate;
}
