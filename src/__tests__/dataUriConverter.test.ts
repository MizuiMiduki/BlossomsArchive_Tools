import { describe, it, expect } from "vitest";
import {
    dataUriToBlob,
    formatCssBackgroundSnippet,
    formatHtmlImgSnippet,
    isSafeImageDataUri,
} from "../utils/dataUriConverter";

describe("dataUriConverter", () => {
    it("安全な画像Data URIのみ許可し、text/htmlやjavascriptを拒否すること", () => {
        const pngData = "data:image/png;base64,iVBORw0KGgo=";
        expect(isSafeImageDataUri(pngData)).toBe(true);
        expect(isSafeImageDataUri("data:text/html;base64,PHNjcmlwdD4=")).toBe(false);
        expect(isSafeImageDataUri("javascript:alert(1)")).toBe(false);

        expect(formatCssBackgroundSnippet(pngData)).toContain("background-image: url(");
        expect(formatHtmlImgSnippet(pngData, 'a"b<c>')).toBe(
            `<img src="${pngData}" alt="abc" />`,
        );
        expect(dataUriToBlob(pngData)?.type).toBe("image/png");
    });
});
