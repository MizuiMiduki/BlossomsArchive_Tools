/**
 * ClipboardEvent から画像ファイル一覧を安全に抽出する
 */
export function extractImagesFromClipboardEvent(e: ClipboardEvent): File[] {
    const dt = e.clipboardData;
    if (!dt) return [];

    const images: File[] = [];
    if (dt.items && dt.items.length > 0) {
        for (let i = 0; i < dt.items.length; i++) {
            const item = dt.items[i];
            if (item.kind === "file" && item.type.startsWith("image/")) {
                const file = item.getAsFile();
                if (file) images.push(file);
            }
        }
    }
    if (images.length === 0 && dt.files && dt.files.length > 0) {
        for (let i = 0; i < dt.files.length; i++) {
            const file = dt.files[i];
            if (file.type.startsWith("image/")) {
                images.push(file);
            }
        }
    }
    return images;
}

/**
 * window への画像ペースト (Ctrl+V / Cmd+V) リスナーを登録し、onSettled 用のクリーンアップ関数を返す
 */
export function attachImagePasteListener(
    onImages: (files: File[]) => void,
): () => void {
    if (typeof window === "undefined") {
        return () => {};
    }
    const handler = (e: ClipboardEvent) => {
        const files = extractImagesFromClipboardEvent(e);
        if (files.length > 0) {
            e.preventDefault();
            onImages(files);
        }
    };
    window.addEventListener("paste", handler);
    return () => {
        window.removeEventListener("paste", handler);
    };
}
