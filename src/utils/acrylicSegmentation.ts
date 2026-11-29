/**
 * ローカルAI（ISNet-ONNX / transformers.js）による前景セグメンテーション推定。
 * 卓上・屋外・背景のボケを問わずキャラクター本体とアクリル輪郭のアルファマット (0..1) を生成する。
 */

export interface AcrylicSegmentationResult {
    /** 0..1 の前景確率（大きいほど被写体本体） */
    data: Float32Array;
    width: number;
    height: number;
}

const ISNET_MODEL_ID = "onnx-community/ISNet-ONNX";

let segPipelinePromise: Promise<unknown> | null = null;
let segInferenceQueue: Promise<unknown> = Promise.resolve();

async function getSegmentationPipeline(onProgress?: (status: string) => void): Promise<unknown> {
    if (segPipelinePromise) return segPipelinePromise;

    segPipelinePromise = (async () => {
        onProgress?.("ローカルAI（ISNet）を読み込み中...");
        const { pipeline, env } = await import("@huggingface/transformers");
        env.allowLocalModels = false;
        env.useBrowserCache = true;

        let device: "webgpu" | "wasm" = "wasm";
        if (typeof navigator !== "undefined" && "gpu" in navigator) {
            try {
                const adapter = await (
                    navigator as unknown as { gpu?: { requestAdapter?: () => Promise<unknown> } }
                ).gpu?.requestAdapter?.();
                if (adapter) device = "webgpu";
            } catch {
                device = "wasm";
            }
        }

        const loadWith = async (dev: "webgpu" | "wasm") =>
            pipeline("background-removal", ISNET_MODEL_ID, {
                device: dev,
                dtype: "q8",
            });

        try {
            return await loadWith(device);
        } catch {
            if (device === "webgpu") {
                return await loadWith("wasm");
            }
            throw new Error("ローカルAIモデルの読み込みに失敗しました");
        }
    })().catch((err) => {
        segPipelinePromise = null;
        throw err;
    });

    return segPipelinePromise;
}

/**
 * Canvas 内の画像からローカルAIで前景アルファマット (0..1) を推定する。
 */
export async function estimateForegroundAlphaFromCanvas(
    canvas: HTMLCanvasElement,
    onProgress?: (status: string) => void,
): Promise<AcrylicSegmentationResult> {
    const run = segInferenceQueue.then(async () => {
        const pipe = (await getSegmentationPipeline(onProgress)) as (
            input: unknown,
        ) => Promise<
            | { data: Uint8ClampedArray | Uint8Array; width: number; height: number; channels: number }
            | Array<{ data: Uint8ClampedArray | Uint8Array; width: number; height: number; channels: number }>
        >;
        onProgress?.("ローカルAIでキャラとアクリル縁を解析中...");
        const { RawImage } = await import("@huggingface/transformers");
        const rawImage = RawImage.fromCanvas(canvas);
        const out = await pipe(rawImage);
        const resultImg = Array.isArray(out) ? out[0] : out;
        if (!resultImg || !resultImg.data) {
            throw new Error("セグメンテーション出力を取得できませんでした");
        }

        const w = resultImg.width;
        const h = resultImg.height;
        const ch = resultImg.channels || 4;
        const total = w * h;
        const data = new Float32Array(total);
        for (let i = 0; i < total; i++) {
            const a = ch === 4 ? resultImg.data[i * 4 + 3] : resultImg.data[i * ch];
            data[i] = Math.max(0, Math.min(1, a / 255));
        }
        return { data, width: w, height: h };
    });

    segInferenceQueue = run.catch(() => {});
    return run;
}
