import { Show, createSignal, onSettled } from "solid-js";
import {
    getMizunaActiveExporter,
    getMizunaIncomingImage,
    initMizunaBridge,
    sendMizunaCancel,
    sendMizunaImageResult,
    useMizunaMode,
} from "../utils/mizunaBridge";

interface MizunaBridgeBannerProps {
    search?: string;
}

export default function MizunaBridgeBanner(props: MizunaBridgeBannerProps) {
    const [isSending, setIsSending] = createSignal(false);
    const [bannerMsg, setBannerMsg] = createSignal("");

    onSettled(() => {
        const cleanup = initMizunaBridge(props.search);
        return cleanup;
    });

    const handleApplyToMizuna = async () => {
        const exporter = getMizunaActiveExporter();
        if (!exporter || isSending()) return;
        setIsSending(true);
        setBannerMsg("");
        try {
            const result = await exporter.exportImage();
            if (!result) {
                setBannerMsg("反映できる画像がありません。編集・変換を実行してからお試しください。");
                return;
            }
            const sent = sendMizunaImageResult(result.blob, result.fileName);
            if (sent) {
                setBannerMsg("Mizuna へ編集画像を送信しました。");
            } else {
                setBannerMsg("Mizuna 側のウィンドウが見つからないか、許可されていないオリジンです。");
            }
        } catch (err) {
            setBannerMsg(err instanceof Error ? err.message : "画像送信に失敗しました。");
        } finally {
            setIsSending(false);
        }
    };

    const handleCancel = () => {
        sendMizunaCancel();
    };

    return (
        <Show when={useMizunaMode()}>
            <section
                aria-label="Mizuna画像連携コントロール"
                class="ba-card ba-stack-2"
                style={{
                    "margin-bottom": "1rem",
                    border: "2px solid var(--ba-primary)",
                }}
            >
                <div class="ba-flex ba-flex-wrap ba-items-center ba-justify-between ba-gap-2">
                    <div class="ba-stack-1">
                        <div class="ba-flex ba-items-center ba-gap-2">
                            <span class="ba-badge ba-badge--primary">Mizuna 連携モード</span>
                            <Show when={getMizunaIncomingImage()}>
                                {(img) => (
                                    <span class="ba-text-xs ba-font-bold">
                                        受信画像: {img().name}
                                    </span>
                                )}
                            </Show>
                        </div>
                        <Show when={!getMizunaIncomingImage()}>
                            <span class="ba-text-xs ba-text-muted">
                                Mizuna からの画像受信を待機中、または下のツールで画像を開いて編集できます。
                            </span>
                        </Show>
                    </div>

                    <div class="ba-flex ba-flex-wrap ba-items-center ba-gap-2">
                        <Show when={getMizunaActiveExporter()}>
                            <button
                                type="button"
                                class="ba-btn ba-btn--primary ba-btn--sm"
                                disabled={isSending()}
                                onClick={() => void handleApplyToMizuna()}
                            >
                                {isSending() ? "送信中..." : "Mizuna に反映（保存して戻る）"}
                            </button>
                        </Show>
                        <button
                            type="button"
                            class="ba-btn ba-btn--outline ba-btn--sm"
                            onClick={handleCancel}
                        >
                            キャンセル
                        </button>
                    </div>
                </div>

                <Show when={bannerMsg()}>
                    <p class="ba-text-xs ba-font-semibold" role="status">
                        {bannerMsg()}
                    </p>
                </Show>
            </section>
        </Show>
    );
}
