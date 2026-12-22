import { describe, it, expect, vi } from "vitest";
import {
    extractImagesFromClipboardEvent,
    attachImagePasteListener,
} from "../utils/pasteImage";

describe("pasteImage utility", () => {
    it("extractImagesFromClipboardEvent がクリップボードの画像ファイルを抽出すること", () => {
        const pngFile = new File(["png"], "clip.png", { type: "image/png" });
        const txtFile = new File(["txt"], "note.txt", { type: "text/plain" });
        const fakeEvent = {
            clipboardData: {
                items: [
                    { kind: "file", type: "text/plain", getAsFile: () => txtFile },
                    { kind: "file", type: "image/png", getAsFile: () => pngFile },
                ],
                files: [],
            },
        } as unknown as ClipboardEvent;

        const result = extractImagesFromClipboardEvent(fakeEvent);
        expect(result).toEqual([pngFile]);
    });

    it("attachImagePasteListener が paste イベントを捕捉し解除関数で停止できること", () => {
        const onImages = vi.fn();
        const detach = attachImagePasteListener(onImages);
        const pngFile = new File(["png"], "screen.png", { type: "image/png" });

        const ev = new Event("paste", { cancelable: true }) as ClipboardEvent;
        Object.defineProperty(ev, "clipboardData", {
            value: {
                items: [{ kind: "file", type: "image/png", getAsFile: () => pngFile }],
                files: [],
            },
        });
        window.dispatchEvent(ev);
        expect(onImages).toHaveBeenCalledTimes(1);
        expect(onImages).toHaveBeenCalledWith([pngFile]);

        detach();
        window.dispatchEvent(ev);
        expect(onImages).toHaveBeenCalledTimes(1);
    });
});
