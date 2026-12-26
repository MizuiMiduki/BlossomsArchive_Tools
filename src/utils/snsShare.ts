import { SITE_URL } from "../routes";

export interface SnsShareLink {
    id: "x" | "bluesky" | "misskey" | "threads" | "mastodon";
    label: string;
    href: string;
}

export function buildSnsShareLinks(text: string, pagePath: string): SnsShareLink[] {
    const normalizedPath = pagePath
        ? pagePath.startsWith("/")
            ? pagePath
            : `/${pagePath}`
        : "/";
    const canonicalPath =
        normalizedPath === "/" || normalizedPath.endsWith("/")
            ? normalizedPath
            : `${normalizedPath}/`;
    const pageUrl = `${SITE_URL}${canonicalPath}`;
    const combinedText = `${text}\n${pageUrl}`;
    const encodedText = encodeURIComponent(text);
    const encodedCombined = encodeURIComponent(combinedText);
    const encodedUrl = encodeURIComponent(pageUrl);

    return [
        {
            id: "x",
            label: "Xでシェア",
            href: `https://twitter.com/intent/tweet?text=${encodedText}&url=${encodedUrl}`,
        },
        {
            id: "bluesky",
            label: "Blueskyでシェア",
            href: `https://bsky.app/intent/compose?text=${encodedCombined}`,
        },
        {
            id: "misskey",
            label: "Misskeyでシェア",
            href: `https://misskey-hub.net/share/?text=${encodedText}&url=${encodedUrl}`,
        },
        {
            id: "threads",
            label: "Threadsでシェア",
            href: `https://www.threads.net/intent/post?text=${encodedCombined}`,
        },
        {
            id: "mastodon",
            label: "Mastodonでシェア",
            href: `https://toot.kytta.dev/?text=${encodedCombined}`,
        },
    ];
}

export async function shareOrCopyPngBlob(
    blob: Blob,
    fileName: string,
    shareTitle: string,
    shareText: string,
): Promise<"shared" | "copied" | "unsupported"> {
    const file = new File([blob], fileName, { type: "image/png" });
    if (
        typeof navigator !== "undefined" &&
        typeof navigator.share === "function" &&
        typeof navigator.canShare === "function" &&
        navigator.canShare({ files: [file] })
    ) {
        await navigator.share({
            title: shareTitle,
            text: shareText,
            files: [file],
        });
        return "shared";
    }

    if (
        typeof navigator !== "undefined" &&
        navigator.clipboard &&
        typeof navigator.clipboard.write === "function" &&
        typeof ClipboardItem !== "undefined"
    ) {
        await navigator.clipboard.write([
            new ClipboardItem({ "image/png": blob }),
        ]);
        return "copied";
    }

    return "unsupported";
}

const DOWNLOAD_ANCHOR_CLEANUP_MS = 1000;
const DOWNLOAD_BLOB_REVOKE_MS = 60_000;

/**
 * 既存の安全な blob: / data: URL を DOM 接続済み <a> 要素経由でダウンロードする（2回目以降やスマホでも確実に動作させる）
 */
export function downloadUrlAsFile(url: string, fileName: string): void {
    if (!url || (!url.startsWith("blob:") && !url.startsWith("data:"))) {
        throw new Error("安全なダウンロードURLではありません。");
    }
    const a = document.createElement("a");
    a.href = url;
    a.download = fileName;
    a.rel = "noopener noreferrer";
    a.style.display = "none";
    document.body.appendChild(a);
    a.click();
    window.setTimeout(() => {
        a.remove();
    }, DOWNLOAD_ANCHOR_CLEANUP_MS);
}

/**
 * Blob を DOM 接続済み <a> 要素経由で安全にダウンロードする（2回目以降・スマホブラウザでも確実に動作させる）
 */
export function downloadBlobAsFile(blob: Blob, fileName: string): void {
    const url = URL.createObjectURL(blob);
    if (!url.startsWith("blob:")) {
        URL.revokeObjectURL(url);
        throw new Error("安全なオブジェクトURLを生成できませんでした。");
    }
    downloadUrlAsFile(url, fileName);
    window.setTimeout(() => {
        URL.revokeObjectURL(url);
    }, DOWNLOAD_BLOB_REVOKE_MS);
}
