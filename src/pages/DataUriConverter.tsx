import { createMemo, createSignal, onSettled, Show } from "solid-js";
import { SimpleToolLayout, SnsShareIconBar } from "../components/SimpleToolLayout";
import { usePageI18n } from "../i18n/index";
import { trackEvent } from "../utils/analytics";
import { playPageEntrance } from "../utils/animations";
import {
    dataUriToBlob,
    formatCssBackgroundSnippet,
    formatHtmlImgSnippet,
    isSafeImageDataUri,
} from "../utils/dataUriConverter";
import { buildSnsShareLinks, downloadBlobAsFile } from "../utils/snsShare";

export default function DataUriConverter() {
    let containerRef: HTMLDivElement | undefined;
    let fileInputRef: HTMLInputElement | undefined;

    const { title, description } = usePageI18n("/data-uri", {
        defaultTitle: "画像 Base64 Data URI 変換ツール",
        defaultDescription:
            "PNG・JPEG・SVG画像をHTML/CSS埋め込み用のBase64 Data URIへ相互変換し、CSSコードコピーやData URIからの画像プレビュー・保存ができる無料開発ツールです。",
    });

    const [dataUri, setDataUri] = createSignal("");
    const [copiedType, setCopiedType] = createSignal<"" | "raw" | "css" | "html">("");
    const [errorMessage, setErrorMessage] = createSignal("");

    onSettled(() => {
        if (containerRef) playPageEntrance(containerRef);
    });

    const isSafePreview = createMemo(() => isSafeImageDataUri(dataUri()));

    const handleFile = (file: File | undefined) => {
        if (!file || !file.type.startsWith("image/")) return;
        setErrorMessage("");
        const reader = new FileReader();
        reader.onload = () => {
            const res = typeof reader.result === "string" ? reader.result : "";
            if (isSafeImageDataUri(res)) {
                setDataUri(res);
                trackEvent("tool_execute", { tool: "data-uri" });
            } else {
                setErrorMessage("対応していない画像データ形式です。");
            }
        };
        reader.readAsDataURL(file);
    };

    const copySnippet = async (kind: "raw" | "css" | "html") => {
        const uri = dataUri().trim();
        if (!isSafeImageDataUri(uri)) return;
        const text =
            kind === "css"
                ? formatCssBackgroundSnippet(uri)
                : kind === "html"
                  ? formatHtmlImgSnippet(uri)
                  : uri;
        try {
            await navigator.clipboard.writeText(text);
            setCopiedType(kind);
            trackEvent("tool_copy", { tool: "data-uri", kind });
            window.setTimeout(() => setCopiedType(""), 1600);
        } catch {
            // ignore
        }
    };

    const handleDownloadImage = () => {
        const blob = dataUriToBlob(dataUri().trim());
        if (!blob) return;
        const ext = blob.type.includes("svg")
            ? "svg"
            : blob.type.includes("jpeg")
              ? "jpg"
              : blob.type.includes("webp")
                ? "webp"
                : "png";
        downloadBlobAsFile(blob, `decoded-image.${ext}`);
    };

    const shareLinks = createMemo(() =>
        buildSnsShareLinks(`${title()} | BlossomsArchive Tools`, "/data-uri/"),
    );

    return (
        <SimpleToolLayout
            containerRef={(el) => {
                containerRef = el;
            }}
            toolPath="/data-uri"
            title={title()}
            description={description()}
            mobileOrder="controls-first"
            nextActions={[
                { label: "Base64・URL・JWTエンコード", href: "/encoder-decoder/" },
                { label: "SVG圧縮・PNG/JPEG変換", href: "/svg-converter/" },
                { label: "CSS グラデーション・Shadow生成", href: "/css-generator/" },
            ]}
            preview={
                <section class="ba-card" aria-label="Data URIプレビューとコード出力">
                    <div class="ba-card-body ba-stack-4">
                        <Show
                            when={isSafePreview()}
                            fallback={
                                <div class="ba-surface-muted ba-text-center ba-text-xs ba-text-muted" style={{ padding: "2rem", "border-radius": "var(--ba-radius-sm)" }}>
                                    画像を選択するか、有効な <code>data:image/...;base64,...</code> を貼り付けるとここにプレビューが表示されます。
                                </div>
                            }
                        >
                            <div class="ba-surface-muted ba-flex ba-items-center ba-justify-center" style={{ padding: "1rem", "border-radius": "var(--ba-radius-sm)" }}>
                                <img
                                    src={dataUri().trim()}
                                    alt="Data URI画像プレビュー"
                                    style={{ "max-width": "100%", "max-height": "220px", "object-fit": "contain" }}
                                />
                            </div>
                        </Show>

                        <div class="ba-flex ba-flex-wrap ba-gap-2 ba-items-center">
                            <button
                                type="button"
                                class="ba-btn ba-btn--primary ba-btn--sm"
                                disabled={!isSafePreview()}
                                onClick={() => void copySnippet("raw")}
                            >
                                {copiedType() === "raw" ? "コピー済" : "Data URIコピー"}
                            </button>
                            <button
                                type="button"
                                class="ba-btn ba-btn--outline ba-btn--sm"
                                disabled={!isSafePreview()}
                                onClick={() => void copySnippet("css")}
                            >
                                {copiedType() === "css" ? "コピー済" : "CSS url()コピー"}
                            </button>
                            <button
                                type="button"
                                class="ba-btn ba-btn--outline ba-btn--sm"
                                disabled={!isSafePreview()}
                                onClick={() => void copySnippet("html")}
                            >
                                {copiedType() === "html" ? "コピー済" : "imgタグコピー"}
                            </button>
                            <button
                                type="button"
                                class="ba-btn ba-btn--outline ba-btn--sm"
                                disabled={!isSafePreview()}
                                onClick={handleDownloadImage}
                            >
                                画像として保存
                            </button>
                            <SnsShareIconBar links={shareLinks()} />
                        </div>
                    </div>
                </section>
            }
            controls={
                <section class="ba-card" aria-label="画像ファイル選択またはData URI入力">
                    <div class="ba-card-body ba-stack-4">
                        <input
                            ref={fileInputRef}
                            type="file"
                            accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml"
                            style={{ display: "none" }}
                            aria-label="Data URIに変換する画像ファイルを選択"
                            onChange={(e) => handleFile(e.currentTarget.files?.[0])}
                        />

                        <button
                            type="button"
                            class="ba-btn ba-btn--primary ba-btn--block"
                            onClick={() => fileInputRef?.click()}
                        >
                            画像ファイルを選択してData URI化
                        </button>

                        <div class="ba-field">
                            <label class="ba-label" for="data-uri-textarea">
                                Data URI 文字列（双方向編集・貼り付け対応）
                            </label>
                            <textarea
                                id="data-uri-textarea"
                                class="ba-textarea ba-mono ba-text-xs"
                                style={{ height: "10rem" }}
                                value={dataUri()}
                                onInput={(e) => {
                                    setErrorMessage("");
                                    setDataUri(e.currentTarget.value);
                                }}
                                placeholder="data:image/png;base64,..."
                            />
                        </div>

                        <Show when={errorMessage()}>
                            <p class="ba-text-xs ba-text-danger" role="alert" style={{ margin: 0 }}>
                                {errorMessage()}
                            </p>
                        </Show>
                    </div>
                </section>
            }
        />
    );
}
