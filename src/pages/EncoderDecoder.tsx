import { createSignal, createMemo, createEffect, onSettled, For } from "solid-js";
import { SimpleToolLayout, SnsShareIconBar } from "../components/SimpleToolLayout";
import { animatePop, playPageEntrance } from "../utils/animations";
import { usePageI18n } from "../i18n/index";
import { buildSnsShareLinks } from "../utils/snsShare";
import {
    convertAllEncodings,
    computeHashes,
    decodeJwtToken,
    convertTimestampInput,
    type HashResult,
} from "../utils/encoderDecoder";

export default function EncoderDecoder() {
    const { title, description } = usePageI18n("/encoder-decoder", {
        defaultTitle: "URLエンコード / Base64 / ハッシュ一括変換",
        defaultDescription:
            "URLエンコード・デコード、Base64（UTF-8/URL-Safe）、HTMLエスケープ、Hex、SHA-1/SHA-256/SHA-384/SHA-512ハッシュ値をブラウザ完結で一括変換・コピーできる無料開発者ツールです。",
    });

    let containerRef: HTMLDivElement | undefined;

    const [inputText, setInputText] = createSignal<string>(
        "https://tools.blossomsarchive.com/?q=日本語テスト",
    );
    const [urlSafeBase64, setUrlSafeBase64] = createSignal<boolean>(false);
    const [encodeUrlAsComponent, setEncodeUrlAsComponent] = createSignal<boolean>(true);
    const [uppercaseHash, setUppercaseHash] = createSignal<boolean>(false);
    const [hashes, setHashes] = createSignal<HashResult>({
        sha1: "",
        sha256: "",
        sha384: "",
        sha512: "",
    });
    const [copiedLabel, setCopiedLabel] = createSignal<string>("");

    const encoded = createMemo(() =>
        convertAllEncodings(inputText(), {
            urlSafeBase64: urlSafeBase64(),
            encodeUrlAsComponent: encodeUrlAsComponent(),
        }),
    );

    const shareLinks = createMemo(() =>
        buildSnsShareLinks(`${title()} | BlossomsArchive Tools`, "/encoder-decoder/"),
    );

    onSettled(() => {
        if (containerRef) playPageEntrance(containerRef, ".ba-card");
        return () => {};
    });

    let hashSerial = 0;

    createEffect(
        () => ({ text: inputText(), upper: uppercaseHash() }),
        (deps) => {
            const id = ++hashSerial;
            void computeHashes(deps.text, deps.upper).then((res) => {
                if (id === hashSerial) {
                    setHashes(res);
                }
            });
        },
    );

    const copyValue = async (label: string, value: string, e: MouseEvent) => {
        if (!value) return;
        animatePop(e.currentTarget as HTMLElement);
        try {
            await navigator.clipboard?.writeText(value);
            setCopiedLabel(`${label} をコピーしました。`);
        } catch {
            setCopiedLabel("クリップボードへのコピーに失敗しました。");
        }
    };

    const outputRows = createMemo(() => {
        const res = encoded();
        const h = hashes();
        const jwt = decodeJwtToken(inputText());
        const ts = convertTimestampInput(inputText());
        const rows: Array<{ label: string; value: string; error: string | null }> = [
            { label: "URL エンコード", value: res.urlEncoded, error: null },
            { label: "URL デコード", value: res.urlDecoded, error: res.urlDecodeError },
            { label: "Base64 エンコード", value: res.base64Encoded, error: null },
            { label: "Base64 デコード", value: res.base64Decoded, error: res.base64DecodeError },
            { label: "HTML エスケープ", value: res.htmlEncoded, error: null },
            { label: "HTML アンエスケープ", value: res.htmlDecoded, error: null },
            { label: "Hex (16進数)", value: res.hexEncoded, error: null },
            { label: "Hex デコード", value: res.hexDecoded, error: res.hexDecodeError },
            { label: "SHA-256", value: h.sha256, error: null },
            { label: "SHA-512", value: h.sha512, error: null },
            { label: "SHA-1", value: h.sha1, error: null },
        ];
        if (ts.isoUtc) {
            rows.unshift(
                { label: "Unix秒 / ミリ秒", value: `${ts.unixSeconds} / ${ts.unixMillis}`, error: null },
                { label: "日時 (JST / UTC)", value: `${ts.jstString} | ${ts.isoUtc}`, error: null },
            );
        }
        if (jwt.isJwt) {
            rows.unshift(
                { label: "JWT Payload", value: jwt.payloadJson, error: jwt.error },
                { label: "JWT Header", value: jwt.headerJson, error: jwt.error },
            );
        }
        return rows;
    });

    return (
        <SimpleToolLayout
            containerRef={(el) => {
                containerRef = el;
            }}
            title={title()}
            description={description()}
            mobileOrder="controls-first"
            toolPath="/encoder-decoder"
            nextActions={[
                { label: "文字コード変換", href: "/charset-converter/" },
                { label: "JSON整形・検証", href: "/json-formatter/" },
                { label: "正規表現テスター", href: "/regex-tester/" },
            ]}
            preview={
                <div class="ba-card">
                    <div class="ba-card-body ba-stack-3">
                        <div style={{ display: "flex", "justify-content": "space-between", "align-items": "center" }}>
                            <h2 class="ba-text-sm ba-font-semibold">変換・ハッシュ結果一覧</h2>
                            <span class="ba-text-xs" style={{ color: "var(--ba-text-muted)" }}>
                                {copiedLabel()}
                            </span>
                        </div>

                        <div style={{ display: "flex", "flex-direction": "column", gap: "0.6rem" }}>
                            <For each={outputRows()}>
                                {(row) => (
                                    <div
                                        style={{
                                            padding: "0.65rem 0.75rem",
                                            "border-radius": "var(--ba-radius-sm)",
                                            "background-color": "var(--ba-surface-2)",
                                            border: "1px solid var(--ba-border)",
                                            display: "flex",
                                            "flex-direction": "column",
                                            gap: "0.35rem",
                                        }}
                                    >
                                        <div
                                            style={{
                                                display: "flex",
                                                "justify-content": "space-between",
                                                "align-items": "center",
                                                gap: "0.5rem",
                                            }}
                                        >
                                            <span class="ba-text-xs ba-font-semibold">{row.label}</span>
                                            <button
                                                type="button"
                                                class="ba-btn ba-btn--xs ba-btn--outline"
                                                disabled={!row.value}
                                                onClick={(e) => void copyValue(row.label, row.value, e)}
                                            >
                                                {row.label}をコピー
                                            </button>
                                        </div>
                                        <code
                                            class="ba-text-xs"
                                            style={{
                                                "word-break": "break-all",
                                                color: row.error ? "var(--ba-text-muted)" : "inherit",
                                            }}
                                        >
                                            {row.error ?? (row.value || "（空）")}
                                        </code>
                                    </div>
                                )}
                            </For>
                        </div>

                        <div style={{ display: "flex", "justify-content": "flex-end" }}>
                            <SnsShareIconBar links={shareLinks()} />
                        </div>
                    </div>
                </div>
            }
            controls={
                <form
                    {...({
                        toolname: "encode_decode_hash_text",
                        tooldescription: "文字列をURLエンコード・Base64・HTML・Hex・SHAハッシュへ一括変換",
                    } as Record<string, string>)}
                    onSubmit={(e) => e.preventDefault()}
                    class="ba-card"
                >
                    <div class="ba-card-body ba-stack-4">
                        <div class="ba-stack-2">
                            <label for="encoder-input-textarea" class="ba-text-sm ba-font-semibold">
                                変換元テキスト（入力と同時に全項目へ反映）
                            </label>
                            <textarea
                                id="encoder-input-textarea"
                                rows={6}
                                value={inputText()}
                                onInput={(e) => setInputText(e.currentTarget.value)}
                                class="ba-textarea"
                                placeholder="エンコード・デコード・ハッシュ化したいテキストを入力..."
                                style={{ width: "100%", "font-family": "monospace" }}
                            />
                            <div style={{ display: "flex", "flex-wrap": "wrap", gap: "0.4rem" }}>
                                <button
                                    type="button"
                                    class="ba-btn ba-btn--xs ba-btn--outline"
                                    onClick={() => setInputText("")}
                                >
                                    クリア
                                </button>
                                <button
                                    type="button"
                                    class="ba-btn ba-btn--xs ba-btn--outline"
                                    onClick={() => setInputText(encoded().urlEncoded)}
                                >
                                    URLエンコード結果を入力へ反映
                                </button>
                                <button
                                    type="button"
                                    class="ba-btn ba-btn--xs ba-btn--outline"
                                    onClick={() => setInputText(encoded().base64Encoded)}
                                >
                                    Base64結果を入力へ反映
                                </button>
                            </div>
                        </div>

                        <details class="ba-details" open>
                            <summary class="ba-text-sm ba-font-semibold">
                                変換オプション
                            </summary>
                            <div class="ba-stack-2" style={{ "margin-top": "0.75rem" }}>
                                <label style={{ display: "flex", "align-items": "center", gap: "0.5rem" }}>
                                    <input
                                        type="checkbox"
                                        checked={encodeUrlAsComponent()}
                                        onChange={(e) =>
                                            setEncodeUrlAsComponent(e.currentTarget.checked)
                                        }
                                    />
                                    <span class="ba-text-xs">
                                        encodeURIComponent を使用（記号もすべてエンコード）
                                    </span>
                                </label>
                                <label style={{ display: "flex", "align-items": "center", gap: "0.5rem" }}>
                                    <input
                                        type="checkbox"
                                        checked={urlSafeBase64()}
                                        onChange={(e) => setUrlSafeBase64(e.currentTarget.checked)}
                                    />
                                    <span class="ba-text-xs">
                                        URL-Safe Base64（+/= を置換・パディング省略）
                                    </span>
                                </label>
                                <label style={{ display: "flex", "align-items": "center", gap: "0.5rem" }}>
                                    <input
                                        type="checkbox"
                                        checked={uppercaseHash()}
                                        onChange={(e) => setUppercaseHash(e.currentTarget.checked)}
                                    />
                                    <span class="ba-text-xs">
                                        SHAハッシュ値を大文字（A-F）で出力
                                    </span>
                                </label>
                            </div>
                        </details>
                    </div>
                </form>
            }
        />
    );
}
