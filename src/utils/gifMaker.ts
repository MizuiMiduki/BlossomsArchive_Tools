import { encodeGifBlob, type GifFrameInput } from "./gifEncoder";

export interface ExtractedGifFrame {
    index: number;
    width: number;
    height: number;
    delayMs: number;
    rgba: Uint8ClampedArray;
}

export function clampGifNumber(
    val: number,
    min: number,
    max: number,
    fallback: number,
): number {
    if (!Number.isFinite(val)) return fallback;
    return Math.max(min, Math.min(max, val));
}

/** 元ファイル名から拡張子を除去して安全なベース名を返す */
export function stripFileExtension(fileName: string, fallback = "animation"): string {
    const trimmed = fileName.trim();
    if (!trimmed) return fallback;
    const base = trimmed.replace(/\.[^/.]+$/, "").trim();
    return base || fallback;
}

export function calcFitDimensions(
    srcW: number,
    srcH: number,
    maxSize: number,
): { width: number; height: number } {
    const safeW = Math.max(1, Number.isFinite(srcW) ? srcW : 320);
    const safeH = Math.max(1, Number.isFinite(srcH) ? srcH : 320);
    const safeMax = clampGifNumber(Math.round(maxSize), 32, 1024, 480);
    const scale = Math.min(1, safeMax / Math.max(safeW, safeH));
    return {
        width: Math.max(2, Math.round(safeW * scale)),
        height: Math.max(2, Math.round(safeH * scale)),
    };
}

export function buildAnimatedGifFromFrames(
    frames: GifFrameInput[],
    width: number,
    height: number,
    delayMs: number,
    loopCount = 0,
    dither = true,
): Blob {
    if (!frames || frames.length === 0) {
        throw new Error("GIFを作成するフレーム画像がありません。");
    }
    const safeDelay = clampGifNumber(Math.round(delayMs), 20, 5000, 120);
    return encodeGifBlob({
        width: clampGifNumber(Math.round(width), 2, 1024, 320),
        height: clampGifNumber(Math.round(height), 2, 1024, 320),
        frames: frames.map((f) => ({ rgba: f.rgba, delayMs: f.delayMs || safeDelay })),
        loopCount: clampGifNumber(Math.round(loopCount), 0, 100, 0),
        dither,
    });
}

function decodeGifLzw(minCodeSize: number, data: Uint8Array, pixelCount: number): Uint8Array {
    const clearCode = 1 << minCodeSize;
    const eoiCode = clearCode + 1;
    let codeSize = minCodeSize + 1;
    let nextCode = eoiCode + 1;
    const maxTable = 4096;

    const prefix = new Int32Array(maxTable);
    const suffix = new Uint8Array(maxTable);
    const stack = new Uint8Array(maxTable);
    const output = new Uint8Array(pixelCount);

    const resetTable = () => {
        codeSize = minCodeSize + 1;
        nextCode = eoiCode + 1;
        for (let i = 0; i < clearCode; i++) {
            prefix[i] = -1;
            suffix[i] = i;
        }
    };
    resetTable();

    let bitBuf = 0;
    let bitCount = 0;
    let bytePos = 0;

    const readCode = (): number => {
        while (bitCount < codeSize && bytePos < data.length) {
            bitBuf |= data[bytePos++] << bitCount;
            bitCount += 8;
        }
        if (bitCount < codeSize) return -1;
        const code = bitBuf & ((1 << codeSize) - 1);
        bitBuf >>= codeSize;
        bitCount -= codeSize;
        return code;
    };

    let outPos = 0;
    let oldCode = -1;
    let firstChar = 0;

    while (outPos < pixelCount) {
        const code = readCode();
        if (code < 0 || code === eoiCode) break;
        if (code === clearCode) {
            resetTable();
            oldCode = -1;
            continue;
        }

        let inCode = code;
        let stackTop = 0;

        if (code >= nextCode) {
            if (oldCode < 0) break;
            stack[stackTop++] = firstChar;
            inCode = oldCode;
        }

        while (inCode >= clearCode && stackTop < maxTable) {
            stack[stackTop++] = suffix[inCode];
            inCode = prefix[inCode];
        }
        if (inCode < 0 || inCode >= maxTable) break;

        firstChar = suffix[inCode];
        stack[stackTop++] = firstChar;

        if (oldCode >= 0 && nextCode < maxTable) {
            prefix[nextCode] = oldCode;
            suffix[nextCode] = firstChar;
            nextCode++;
            if (nextCode === 1 << codeSize && codeSize < 12) {
                codeSize++;
            }
        }
        oldCode = code;

        while (stackTop > 0 && outPos < pixelCount) {
            output[outPos++] = stack[--stackTop];
        }
    }

    return output;
}

/**
 * GIF87a / GIF89a バイナリから各フレームの合成済み RGBA データを抽出する
 */
export function parseGifFrames(bytes: Uint8Array): ExtractedGifFrame[] {
    if (bytes.length < 13) {
        throw new Error("GIFファイルが短すぎます。");
    }
    const header = String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3], bytes[4], bytes[5]);
    if (header !== "GIF87a" && header !== "GIF89a") {
        throw new Error("有効なGIF形式ではありません。");
    }

    const width = bytes[6] | (bytes[7] << 8);
    const height = bytes[8] | (bytes[9] << 8);
    if (width <= 0 || height <= 0 || width > 4096 || height > 4096) {
        throw new Error("GIFの解像度が不正です。");
    }

    const packed = bytes[10];
    const hasGct = (packed & 0x80) !== 0;
    const gctSize = hasGct ? 1 << ((packed & 0x07) + 1) : 0;

    let pos = 13;
    let gct: Uint8Array | null = null;
    if (hasGct) {
        const end = pos + gctSize * 3;
        if (end > bytes.length) throw new Error("GIFカラーテーブルが破損しています。");
        gct = bytes.subarray(pos, end);
        pos = end;
    }

    const readSubBlocks = (): Uint8Array => {
        const chunks: Uint8Array[] = [];
        let total = 0;
        while (pos < bytes.length) {
            const len = bytes[pos++];
            if (len === 0) break;
            const end = Math.min(bytes.length, pos + len);
            chunks.push(bytes.subarray(pos, end));
            total += end - pos;
            pos = end;
        }
        const merged = new Uint8Array(total);
        let offset = 0;
        for (const c of chunks) {
            merged.set(c, offset);
            offset += c.length;
        }
        return merged;
    };

    const canvas = new Uint8ClampedArray(width * height * 4);
    const frames: ExtractedGifFrame[] = [];

    let gceDelayMs = 100;
    let gceHasTrans = false;
    let gceTransIndex = 0;
    let gceDisposal = 0;

    while (pos < bytes.length) {
        const block = bytes[pos++];
        if (block === 0x3b) break; // Trailer

        if (block === 0x21) {
            if (pos >= bytes.length) break;
            const label = bytes[pos++];
            if (label === 0xf9 && pos + 5 <= bytes.length) {
                const blockSize = bytes[pos++];
                if (blockSize === 4 && pos + 4 <= bytes.length) {
                    const flags = bytes[pos];
                    gceDisposal = (flags >> 2) & 0x07;
                    gceHasTrans = (flags & 0x01) !== 0;
                    const delayCs = bytes[pos + 1] | (bytes[pos + 2] << 8);
                    gceDelayMs = Math.max(20, delayCs * 10 || 100);
                    gceTransIndex = bytes[pos + 3];
                }
                pos += blockSize;
                if (pos < bytes.length && bytes[pos] === 0) pos++;
            } else {
                readSubBlocks();
            }
            continue;
        }

        if (block === 0x2c) {
            if (pos + 9 > bytes.length) break;
            const left = bytes[pos] | (bytes[pos + 1] << 8);
            const top = bytes[pos + 2] | (bytes[pos + 3] << 8);
            const fw = bytes[pos + 4] | (bytes[pos + 5] << 8);
            const fh = bytes[pos + 6] | (bytes[pos + 7] << 8);
            const imgPacked = bytes[pos + 8];
            pos += 9;

            const hasLct = (imgPacked & 0x80) !== 0;
            const interlaced = (imgPacked & 0x40) !== 0;
            const lctSize = hasLct ? 1 << ((imgPacked & 0x07) + 1) : 0;

            let colorTable = gct;
            if (hasLct) {
                const end = pos + lctSize * 3;
                if (end > bytes.length) break;
                colorTable = bytes.subarray(pos, end);
                pos = end;
            }
            if (pos >= bytes.length) break;
            const minCodeSize = bytes[pos++];
            const compressed = readSubBlocks();
            const indices = decodeGifLzw(minCodeSize, compressed, fw * fh);

            const prevSnapshot = gceDisposal === 3 ? new Uint8ClampedArray(canvas) : null;

            const interlacePasses = [
                { start: 0, step: 8 },
                { start: 4, step: 8 },
                { start: 2, step: 4 },
                { start: 1, step: 2 },
            ];

            let srcRow = 0;
            const paintRow = (yLocal: number) => {
                const dstY = top + yLocal;
                if (dstY < 0 || dstY >= height) return;
                for (let xLocal = 0; xLocal < fw; xLocal++) {
                    const dstX = left + xLocal;
                    if (dstX < 0 || dstX >= width) continue;
                    const cIdx = indices[srcRow * fw + xLocal];
                    if (gceHasTrans && cIdx === gceTransIndex) continue;
                    if (!colorTable || cIdx * 3 + 2 >= colorTable.length) continue;
                    const p = (dstY * width + dstX) * 4;
                    canvas[p] = colorTable[cIdx * 3];
                    canvas[p + 1] = colorTable[cIdx * 3 + 1];
                    canvas[p + 2] = colorTable[cIdx * 3 + 2];
                    canvas[p + 3] = 255;
                }
            };

            if (interlaced) {
                for (const pass of interlacePasses) {
                    for (let y = pass.start; y < fh; y += pass.step) {
                        paintRow(y);
                        srcRow++;
                    }
                }
            } else {
                for (let y = 0; y < fh; y++) {
                    paintRow(y);
                    srcRow++;
                }
            }

            frames.push({
                index: frames.length,
                width,
                height,
                delayMs: gceDelayMs,
                rgba: new Uint8ClampedArray(canvas),
            });

            if (gceDisposal === 2) {
                for (let y = 0; y < fh; y++) {
                    const dstY = top + y;
                    if (dstY < 0 || dstY >= height) continue;
                    for (let x = 0; x < fw; x++) {
                        const dstX = left + x;
                        if (dstX < 0 || dstX >= width) continue;
                        const p = (dstY * width + dstX) * 4;
                        canvas[p] = 0;
                        canvas[p + 1] = 0;
                        canvas[p + 2] = 0;
                        canvas[p + 3] = 0;
                    }
                }
            } else if (gceDisposal === 3 && prevSnapshot) {
                canvas.set(prevSnapshot);
            }

            gceDelayMs = 100;
            gceHasTrans = false;
            gceTransIndex = 0;
            gceDisposal = 0;
        }
    }

    if (frames.length === 0) {
        throw new Error("GIFからフレームを抽出できませんでした。");
    }
    return frames;
}

/** MP4(H.264) エンコード向けに2の倍数へ丸めた出力サイズを算出する */
export function calcEvenDimensions(
    srcW: number,
    srcH: number,
    maxSize: number,
): { width: number; height: number } {
    const fit = calcFitDimensions(srcW, srcH, clampGifNumber(Math.round(maxSize), 32, 1920, 720));
    const even = (n: number) => Math.max(2, Math.floor(n / 2) * 2);
    return {
        width: even(fit.width),
        height: even(fit.height),
    };
}

/** 動画の長さ・開始位置・上限秒数・FPSからサンプリング時刻(秒)の配列を生成する */
export function sampleVideoTimestamps(
    durationSec: number,
    startSec: number,
    maxDurationSec: number,
    fps: number,
    maxFrames = 120,
): number[] {
    if (!Number.isFinite(durationSec) || durationSec <= 0) return [];
    const safeStart = clampGifNumber(startSec, 0, Math.max(0, durationSec - 0.1), 0);
    const safeLen = clampGifNumber(maxDurationSec, 0.5, 30, 5);
    const safeFps = clampGifNumber(fps, 1, 60, 10);
    const safeCap = Math.max(1, Math.min(600, Math.round(maxFrames)));

    const end = Math.min(durationSec, safeStart + safeLen);
    const span = Math.max(0.1, end - safeStart);
    const step = 1 / safeFps;
    const count = Math.min(safeCap, Math.max(1, Math.floor(span * safeFps)));

    const times: number[] = [];
    for (let i = 0; i < count; i++) {
        const t = Math.min(durationSec - 0.01, safeStart + i * step);
        times.push(Math.max(0, Number(t.toFixed(4))));
    }
    return times;
}

export interface GifToVideoResult {
    blob: Blob;
    extension: "mp4" | "webm";
    width: number;
    height: number;
    totalDurationMs: number;
}

/** GIFの抽出フレーム列をループ回数付きでMP4（非対応環境ではWebM）動画に変換する */
export async function encodeGifFramesToVideo(
    frames: ExtractedGifFrame[],
    options: { maxSize?: number; loopCount?: number } = {},
): Promise<GifToVideoResult> {
    if (!frames || frames.length === 0) {
        throw new Error("変換するGIFフレームがありません。");
    }
    const maxSize = clampGifNumber(Math.round(options.maxSize ?? 720), 64, 1920, 720);
    const loopCount = clampGifNumber(Math.round(options.loopCount ?? 1), 1, 10, 1);
    const { width, height } = calcEvenDimensions(frames[0].width, frames[0].height, maxSize);

    const drawCanvas = document.createElement("canvas");
    drawCanvas.width = width;
    drawCanvas.height = height;
    const drawCtx = drawCanvas.getContext("2d");
    if (!drawCtx) {
        throw new Error("Canvas 2D コンテキストが利用できません。");
    }

    const frameCanvas = document.createElement("canvas");
    frameCanvas.width = frames[0].width;
    frameCanvas.height = frames[0].height;
    const frameCtx = frameCanvas.getContext("2d");
    if (!frameCtx) {
        throw new Error("Canvas 2D コンテキストが利用できません。");
    }

    const repeatedFrames: ExtractedGifFrame[] = [];
    for (let l = 0; l < loopCount; l++) {
        for (const f of frames) repeatedFrames.push(f);
    }
    const totalDurationMs = repeatedFrames.reduce(
        (acc, f) => acc + clampGifNumber(f.delayMs, 20, 5000, 100),
        0,
    );

    // 1. WebCodecs VideoEncoder + mp4-muxer (MP4 / H.264)
    if (typeof VideoEncoder !== "undefined" && typeof VideoFrame !== "undefined") {
        const codecs = ["avc1.42001f", "avc1.4d001f", "avc1.640028"];
        let selectedCodec: string | null = null;
        for (const c of codecs) {
            try {
                const res = await VideoEncoder.isConfigSupported({
                    codec: c,
                    width,
                    height,
                    bitrate: 2_000_000,
                    framerate: 30,
                });
                if (res.supported) {
                    selectedCodec = c;
                    break;
                }
            } catch {
                // try next codec
            }
        }

        if (selectedCodec) {
            const { ArrayBufferTarget, Muxer } = await import("mp4-muxer");
            const target = new ArrayBufferTarget();
            const muxer = new Muxer({
                target,
                video: { codec: "avc", width, height },
                fastStart: "in-memory",
            });

            let encoderError: unknown = null;
            const encoder = new VideoEncoder({
                output: (chunk, meta) => {
                    muxer.addVideoChunk(chunk, meta);
                },
                error: (err) => {
                    encoderError = err;
                },
            });

            encoder.configure({
                codec: selectedCodec,
                width,
                height,
                bitrate: 2_000_000,
                framerate: 30,
            });

            let timestampUs = 0;
            for (let i = 0; i < repeatedFrames.length; i++) {
                if (encoderError) throw encoderError;
                const f = repeatedFrames[i];
                const delayMs = clampGifNumber(f.delayMs, 20, 5000, 100);
                const durationUs = Math.round(delayMs * 1000);

                const imgData = frameCtx.createImageData(f.width, f.height);
                imgData.data.set(f.rgba);
                frameCtx.putImageData(imgData, 0, 0);

                drawCtx.fillStyle = "#000000";
                drawCtx.fillRect(0, 0, width, height);
                drawCtx.drawImage(frameCanvas, 0, 0, width, height);

                const vf = new VideoFrame(drawCanvas, {
                    timestamp: timestampUs,
                    duration: durationUs,
                });
                encoder.encode(vf, { keyFrame: i === 0 || i % 30 === 0 });
                vf.close();
                timestampUs += durationUs;
            }

            await encoder.flush();
            if (encoderError) throw encoderError;
            encoder.close();
            muxer.finalize();

            return {
                blob: new Blob([target.buffer], { type: "video/mp4" }),
                extension: "mp4",
                width,
                height,
                totalDurationMs,
            };
        }
    }

    // 2. Fallback: Canvas captureStream + MediaRecorder (WebM)
    if (typeof MediaRecorder !== "undefined" && typeof drawCanvas.captureStream === "function") {
        const mimeType = MediaRecorder.isTypeSupported("video/webm;codecs=vp9")
            ? "video/webm;codecs=vp9"
            : "video/webm";
        const stream = drawCanvas.captureStream(30);
        const chunks: BlobPart[] = [];
        const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 2_000_000 });
        recorder.ondataavailable = (ev) => {
            if (ev.data && ev.data.size > 0) chunks.push(ev.data);
        };

        const stopped = new Promise<void>((resolve) => {
            recorder.onstop = () => resolve();
        });
        recorder.start();

        for (const f of repeatedFrames) {
            const imgData = frameCtx.createImageData(f.width, f.height);
            imgData.data.set(f.rgba);
            frameCtx.putImageData(imgData, 0, 0);
            drawCtx.fillStyle = "#000000";
            drawCtx.fillRect(0, 0, width, height);
            drawCtx.drawImage(frameCanvas, 0, 0, width, height);
            const delayMs = clampGifNumber(f.delayMs, 20, 5000, 100);
            await new Promise((r) => setTimeout(r, delayMs));
        }

        recorder.stop();
        await stopped;
        return {
            blob: new Blob(chunks, { type: "video/webm" }),
            extension: "webm",
            width,
            height,
            totalDurationMs,
        };
    }

    throw new Error("お使いのブラウザではGIFから動画への変換（WebCodecs / MediaRecorder）に対応していません。");
}
