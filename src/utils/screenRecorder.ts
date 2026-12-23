export type RecorderMimeChoice = {
    mimeType: string;
    extension: "mp4" | "webm";
    label: string;
};

const MIME_CANDIDATES: ReadonlyArray<RecorderMimeChoice> = [
    { mimeType: "video/mp4;codecs=avc1,mp4a.40.2", extension: "mp4", label: "MP4 (H.264)" },
    { mimeType: "video/mp4", extension: "mp4", label: "MP4" },
    { mimeType: "video/webm;codecs=vp9,opus", extension: "webm", label: "WebM (VP9)" },
    { mimeType: "video/webm;codecs=vp8,opus", extension: "webm", label: "WebM (VP8)" },
    { mimeType: "video/webm", extension: "webm", label: "WebM" },
];

export function selectSupportedRecorderMime(
    isTypeSupported?: (mime: string) => boolean,
): RecorderMimeChoice {
    const checker =
        isTypeSupported ??
        (typeof MediaRecorder !== "undefined" && typeof MediaRecorder.isTypeSupported === "function"
            ? (m: string) => MediaRecorder.isTypeSupported(m)
            : () => false);

    for (const candidate of MIME_CANDIDATES) {
        try {
            if (checker(candidate.mimeType)) {
                return candidate;
            }
        } catch {
            // ignore unsupported probe
        }
    }
    return { mimeType: "", extension: "webm", label: "WebM" };
}

export function formatRecordingDuration(totalSeconds: number): string {
    if (!Number.isFinite(totalSeconds) || totalSeconds < 0) return "00:00";
    const s = Math.floor(totalSeconds);
    const hrs = Math.floor(s / 3600);
    const mins = Math.floor((s % 3600) / 60);
    const secs = s % 60;
    const mm = String(mins).padStart(2, "0");
    const ss = String(secs).padStart(2, "0");
    return hrs > 0 ? `${String(hrs).padStart(2, "0")}:${mm}:${ss}` : `${mm}:${ss}`;
}

export function buildRecordingFileName(extension: "mp4" | "webm", now = new Date()): string {
    const yyyy = now.getFullYear();
    const mm = String(now.getMonth() + 1).padStart(2, "0");
    const dd = String(now.getDate()).padStart(2, "0");
    const hh = String(now.getHours()).padStart(2, "0");
    const mi = String(now.getMinutes()).padStart(2, "0");
    return `screen-recording-${yyyy}${mm}${dd}-${hh}${mi}.${extension}`;
}
