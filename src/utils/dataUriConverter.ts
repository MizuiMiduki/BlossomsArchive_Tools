const ALLOWED_DATA_IMAGE_RE =
    /^data:image\/(?:png|jpeg|jpg|webp|gif|svg\+xml);base64,[A-Za-z0-9+/=]+$/i;

export function isSafeImageDataUri(raw: string): boolean {
    const trimmed = raw.trim();
    if (!trimmed || trimmed.length > 15_000_000) return false;
    return ALLOWED_DATA_IMAGE_RE.test(trimmed);
}

export function formatCssBackgroundSnippet(dataUri: string): string {
    if (!isSafeImageDataUri(dataUri)) return "";
    return `background-image: url("${dataUri.trim()}");`;
}

export function formatHtmlImgSnippet(dataUri: string, alt = "icon"): string {
    if (!isSafeImageDataUri(dataUri)) return "";
    const safeAlt = alt.replace(/["<>]/g, "").trim() || "icon";
    return `<img src="${dataUri.trim()}" alt="${safeAlt}" />`;
}

export function dataUriToBlob(dataUri: string): Blob | null {
    if (!isSafeImageDataUri(dataUri)) return null;
    const commaIdx = dataUri.indexOf(",");
    if (commaIdx < 0) return null;
    const header = dataUri.slice(5, commaIdx);
    const mime = header.split(";")[0] || "image/png";
    const b64 = dataUri.slice(commaIdx + 1);
    const binary = atob(b64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
    }
    return new Blob([bytes], { type: mime });
}
