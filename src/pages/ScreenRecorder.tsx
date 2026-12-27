import { createSignal, createMemo, onSettled, Show } from "solid-js";
import { SimpleToolLayout, SnsShareIconBar } from "../components/SimpleToolLayout";
import ToolIcon from "../components/ToolIcon";
import { animatePop, playPageEntrance } from "../utils/animations";
import { usePageI18n } from "../i18n/index";
import { buildSnsShareLinks, downloadBlobAsFile } from "../utils/snsShare";
import { trackEvent } from "../utils/analytics";
import {
    selectSupportedRecorderMime,
    formatRecordingDuration,
    buildRecordingFileName,
} from "../utils/screenRecorder";

export default function ScreenRecorder() {
    const { title, description } = usePageI18n("/screen-recorder", {
        defaultTitle: "ブラウザ画面録画（無料・透かしなし）",
        defaultDescription:
            "ソフトのインストール不要でPC画面・ブラウザタブ・ウィンドウを録画し、透かしなしでMP4/WebM動画として保存できる無料ツールです。マイク音声の同時録音にも対応し、サーバー送信なしで完結します。",
    });

    let containerRef: HTMLDivElement | undefined;
    let videoPreviewRef: HTMLVideoElement | undefined;
    let recorder: MediaRecorder | null = null;
    let activeStream: MediaStream | null = null;
    let timerId: number | undefined;

    const [includeSystemAudio, setIncludeSystemAudio] = createSignal<boolean>(true);
    const [includeMic, setIncludeMic] = createSignal<boolean>(false);
    const [isRecording, setIsRecording] = createSignal<boolean>(false);
    const [elapsedSec, setElapsedSec] = createSignal<number>(0);
    const [recordedBlob, setRecordedBlob] = createSignal<Blob | null>(null);
    const [recordedUrl, setRecordedUrl] = createSignal<string>("");
    const [outputExt, setOutputExt] = createSignal<"mp4" | "webm">("webm");
    const [statusMessage, setStatusMessage] = createSignal<string>(
        "「録画を開始する」を押して、録画したい画面・ウィンドウ・タブを選択してください。",
    );

    const shareLinks = createMemo(() =>
        buildSnsShareLinks(`${title()} | BlossomsArchive Tools`, "/screen-recorder/"),
    );

    const stopMediaTracks = () => {
        if (timerId !== undefined) {
            window.clearInterval(timerId);
            timerId = undefined;
        }
        if (activeStream) {
            for (const track of activeStream.getTracks()) {
                track.stop();
            }
            activeStream = null;
        }
    };

    onSettled(() => {
        if (containerRef) playPageEntrance(containerRef, ".ba-card");
        return () => {
            if (recorder && recorder.state !== "inactive") {
                recorder.stop();
            }
            stopMediaTracks();
            if (recordedUrl().startsWith("blob:")) {
                URL.revokeObjectURL(recordedUrl());
            }
        };
    });

    const startRecording = async () => {
        if (isRecording()) return;
        if (
            typeof navigator === "undefined" ||
            !navigator.mediaDevices ||
            typeof navigator.mediaDevices.getDisplayMedia !== "function"
        ) {
            setStatusMessage(
                "お使いのブラウザ環境は画面録画（getDisplayMedia）に対応していません。PCの Chrome / Edge / Safari でお試しください。",
            );
            return;
        }

        try {
            const displayStream = await navigator.mediaDevices.getDisplayMedia({
                video: true,
                audio: includeSystemAudio(),
            });

            const tracks = [...displayStream.getTracks()];
            if (includeMic() && navigator.mediaDevices.getUserMedia) {
                try {
                    const micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
                    for (const t of micStream.getAudioTracks()) {
                        tracks.push(t);
                    }
                } catch {
                    setStatusMessage("マイクの取得に失敗したため、画面のみで録画を開始します。");
                }
            }

            const combined = new MediaStream(tracks);
            activeStream = combined;

            const mimeChoice = selectSupportedRecorderMime();
            setOutputExt(mimeChoice.extension);

            const chunks: BlobPart[] = [];
            recorder = mimeChoice.mimeType
                ? new MediaRecorder(combined, { mimeType: mimeChoice.mimeType })
                : new MediaRecorder(combined);

            recorder.ondataavailable = (ev) => {
                if (ev.data && ev.data.size > 0) {
                    chunks.push(ev.data);
                }
            };

            recorder.onstop = () => {
                stopMediaTracks();
                setIsRecording(false);
                if (chunks.length > 0) {
                    const blob = new Blob(chunks, {
                        type: mimeChoice.mimeType || "video/webm",
                    });
                    if (recordedUrl().startsWith("blob:")) {
                        URL.revokeObjectURL(recordedUrl());
                    }
                    const nextUrl = URL.createObjectURL(blob);
                    setRecordedBlob(blob);
                    setRecordedUrl(nextUrl);
                    setStatusMessage(
                        `録画が完了しました（${formatRecordingDuration(elapsedSec())} / ${(blob.size / (1024 * 1024)).toFixed(2)} MB）。`,
                    );
                }
            };

            // ユーザーがブラウザの「共有を停止」を押した時も自動で録画終了
            const videoTrack = displayStream.getVideoTracks()[0];
            if (videoTrack) {
                videoTrack.onended = () => {
                    if (recorder && recorder.state !== "inactive") {
                        recorder.stop();
                    }
                };
            }

            if (recordedUrl().startsWith("blob:")) {
                URL.revokeObjectURL(recordedUrl());
                setRecordedUrl("");
            }
            setRecordedBlob(null);
            setElapsedSec(0);
            setIsRecording(true);
            setStatusMessage("録画中です...");
            recorder.start(1000);
            timerId = window.setInterval(() => {
                setElapsedSec((prev) => prev + 1);
            }, 1000);
        } catch {
            stopMediaTracks();
            setIsRecording(false);
            setStatusMessage("画面録画がキャンセルされたか、権限が許可されませんでした。");
        }
    };

    const stopRecording = () => {
        if (recorder && recorder.state !== "inactive") {
            recorder.stop();
        }
    };

    const handleDownload = (e: MouseEvent) => {
        const blob = recordedBlob();
        if (!blob) return;
        animatePop(e.currentTarget as HTMLElement);
        downloadBlobAsFile(blob, buildRecordingFileName(outputExt()));
        trackEvent("tool_download", { tool: "/screen-recorder", format: outputExt() });
    };

    return (
        <SimpleToolLayout
            containerRef={(el) => {
                containerRef = el;
            }}
            title={title()}
            description={description()}
            toolPath="/screen-recorder"
            nextActions={[
                { label: "動画を圧縮・軽量化する", href: "/video-compressor/" },
                { label: "動画をトリミング編集する", href: "/video-editor/" },
                { label: "動画から音声を抽出する", href: "/video-to-audio/" },
            ]}
            preview={
                <div class="ba-card">
                    <div class="ba-card-body ba-stack-4">
                        <div
                            style={{
                                display: "flex",
                                "align-items": "center",
                                "justify-content": "space-between",
                                padding: "0.75rem",
                                "border-radius": "var(--ba-radius-sm)",
                                "background-color": "var(--ba-surface-2)",
                                border: "1px solid var(--ba-border)",
                            }}
                        >
                            <span class="ba-text-xs ba-font-semibold">
                                {isRecording() ? "● 録画中" : recordedBlob() ? "録画完了" : "待機中"}
                            </span>
                            <span class="ba-mono ba-text-base ba-font-semibold">
                                {formatRecordingDuration(elapsedSec())}
                            </span>
                        </div>

                        <Show when={recordedUrl()}>
                            <video
                                ref={videoPreviewRef}
                                src={recordedUrl()}
                                controls
                                style={{
                                    width: "100%",
                                    "max-height": "280px",
                                    "border-radius": "var(--ba-radius-sm)",
                                    "background-color": "#000000",
                                }}
                            />
                        </Show>

                        <div style={{ display: "flex", "flex-wrap": "wrap", gap: "0.5rem" }}>
                            <Show
                                when={!isRecording()}
                                fallback={
                                    <button
                                        type="button"
                                        class="ba-btn ba-btn--primary"
                                        style={{ flex: "1 1 160px" }}
                                        onClick={stopRecording}
                                    >
                                        録画を停止する
                                    </button>
                                }
                            >
                                <button
                                    type="button"
                                    class="ba-btn ba-btn--primary"
                                    style={{ flex: "1 1 160px" }}
                                    onClick={() => void startRecording()}
                                >
                                    <ToolIcon name="video" class="ba-icon-sm" />
                                    録画を開始する
                                </button>
                            </Show>

                            <Show when={recordedBlob()}>
                                <button
                                    type="button"
                                    class="ba-btn ba-btn--outline"
                                    style={{ flex: "1 1 160px" }}
                                    onClick={handleDownload}
                                >
                                    <ToolIcon name="download" class="ba-icon-sm" />
                                    動画を保存 (.{outputExt()})
                                </button>
                            </Show>
                        </div>

                        <div
                            role="status"
                            aria-live="polite"
                            class="ba-text-xs"
                            style={{ color: "var(--ba-text-muted)" }}
                        >
                            {statusMessage()}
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
                        toolname: "record_browser_screen",
                        tooldescription: "ブラウザの画面・ウィンドウ・タブを音声付きで録画し動画保存する",
                    } as Record<string, string>)}
                    onSubmit={(e) => e.preventDefault()}
                    class="ba-card"
                >
                    <div class="ba-card-body ba-stack-4">
                        <h2 class="ba-text-sm ba-font-semibold">
                            録画設定（透かしなし・時間無制限）
                        </h2>
                        <label style={{ display: "flex", "align-items": "center", gap: "0.5rem", cursor: "pointer" }}>
                            <input
                                type="checkbox"
                                checked={includeSystemAudio()}
                                disabled={isRecording()}
                                onChange={(e) => setIncludeSystemAudio(e.currentTarget.checked)}
                            />
                            <span class="ba-text-xs">タブ・システム音声を録音する</span>
                        </label>
                        <label style={{ display: "flex", "align-items": "center", gap: "0.5rem", cursor: "pointer" }}>
                            <input
                                type="checkbox"
                                checked={includeMic()}
                                disabled={isRecording()}
                                onChange={(e) => setIncludeMic(e.currentTarget.checked)}
                            />
                            <span class="ba-text-xs">マイク音声を同時に録音する</span>
                        </label>
                    </div>
                </form>
            }
        />
    );
}
