import { SITE_URL } from "../routes";

export interface SnsShareLink {
    id: "x" | "bluesky" | "misskey" | "threads" | "mastodon";
    label: string;
    href: string;
}

export function buildSnsShareLinks(text: string, pagePath: string): SnsShareLink[] {
    const pageUrl = `${SITE_URL}${pagePath}`;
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
