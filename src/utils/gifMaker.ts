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
