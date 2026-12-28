/**
 * Pure TypeScript GIF89a encoder with transparency and LZW compression.
 * Designed for client-side Slack / Misskey animated emoji generation without external dependencies.
 */

export interface GifFrameInput {
    rgba: Uint8ClampedArray;
    delayMs: number;
}

export interface GifEncodeOptions {
    width: number;
    height: number;
    frames: GifFrameInput[];
    loopCount?: number; // 0 = infinite loop
    dither?: boolean; // Floyd-Steinberg dithering (default: true)
}

interface ColorBox {
    colors: Array<{ r: number; g: number; b: number; count: number }>;
}

function quantizeFrame(
    rgba: Uint8ClampedArray,
    width: number,
    height: number,
    maxColors: number,
    dither = true,
): {
    palette: Uint8Array;
    indices: Uint8Array;
    hasTransparency: boolean;
    transparentIndex: number;
} {
    const pixelCount = Math.floor(rgba.length / 4);
    const hasTransparency = (() => {
        for (let i = 3; i < rgba.length; i += 4) {
            if (rgba[i] < 128) return true;
        }
        return false;
    })();

    const transparentIndex = hasTransparency ? 0 : -1;
    const paletteCapacity = hasTransparency ? Math.min(255, maxColors) : Math.min(256, maxColors);

    // 5-bit per channel (32x32x32 = 32768 buckets) histogram
    const histogram = new Map<number, { r: number; g: number; b: number; count: number }>();
    for (let p = 0; p < pixelCount; p++) {
        const offset = p * 4;
        if (rgba[offset + 3] < 128) continue;
        const r = rgba[offset];
        const g = rgba[offset + 1];
        const b = rgba[offset + 2];
        const key = ((r >> 3) << 10) | ((g >> 3) << 5) | (b >> 3);
        const existing = histogram.get(key);
        if (existing) {
            existing.r += r;
            existing.g += g;
            existing.b += b;
            existing.count += 1;
        } else {
            histogram.set(key, { r, g, b, count: 1 });
        }
    }

    const uniqueColors = Array.from(histogram.values()).map((entry) => ({
        r: Math.round(entry.r / entry.count),
        g: Math.round(entry.g / entry.count),
        b: Math.round(entry.b / entry.count),
        count: entry.count,
    }));

    const boxes: ColorBox[] = uniqueColors.length > 0 ? [{ colors: uniqueColors }] : [];

    while (boxes.length < paletteCapacity && boxes.length > 0) {
        let splitIdx = -1;
        let maxRange = -1;
        let splitChannel: "r" | "g" | "b" = "r";

        for (let i = 0; i < boxes.length; i++) {
            const cols = boxes[i].colors;
            if (cols.length < 2) continue;
            let minR = 255, maxR = 0, minG = 255, maxG = 0, minB = 255, maxB = 0;
            for (const c of cols) {
                if (c.r < minR) minR = c.r;
                if (c.r > maxR) maxR = c.r;
                if (c.g < minG) minG = c.g;
                if (c.g > maxG) maxG = c.g;
                if (c.b < minB) minB = c.b;
                if (c.b > maxB) maxB = c.b;
            }
            const rangeR = maxR - minR;
            const rangeG = maxG - minG;
            const rangeB = maxB - minB;
            const range = Math.max(rangeR, rangeG, rangeB);
            if (range > maxRange) {
                maxRange = range;
                splitIdx = i;
                splitChannel = range === rangeR ? "r" : range === rangeG ? "g" : "b";
            }
        }

        if (splitIdx === -1 || maxRange <= 0) break;

        const box = boxes[splitIdx];
        box.colors.sort((a, b) => a[splitChannel] - b[splitChannel]);
        const mid = Math.floor(box.colors.length / 2);
        const left = box.colors.slice(0, mid);
        const right = box.colors.slice(mid);
        if (left.length === 0 || right.length === 0) break;
        boxes.splice(splitIdx, 1, { colors: left }, { colors: right });
    }

    // GIF color table size must be a power of 2 (256 entries -> 768 bytes)
    const palette = new Uint8Array(256 * 3);
    const paletteRgb: Array<[number, number, number]> = [];

    if (hasTransparency) {
        paletteRgb.push([0, 0, 0]);
    }

    for (const box of boxes) {
        let sumR = 0, sumG = 0, sumB = 0, total = 0;
        for (const c of box.colors) {
            sumR += c.r * c.count;
            sumG += c.g * c.count;
            sumB += c.b * c.count;
            total += c.count;
        }
        const idx = paletteRgb.length;
        if (idx >= 256) break;
        const avgR = total > 0 ? Math.round(sumR / total) : 0;
        const avgG = total > 0 ? Math.round(sumG / total) : 0;
        const avgB = total > 0 ? Math.round(sumB / total) : 0;
        paletteRgb.push([avgR, avgG, avgB]);
        palette[idx * 3] = avgR;
        palette[idx * 3 + 1] = avgG;
        palette[idx * 3 + 2] = avgB;
    }

    if (paletteRgb.length === 0) {
        paletteRgb.push([0, 0, 0]);
    }

    const startSearchIdx = hasTransparency ? 1 : 0;
    const lookupCache = new Map<number, number>();
    const indices = new Uint8Array(pixelCount);

    const findNearestIndex = (r: number, g: number, b: number): number => {
        const cr = r < 0 ? 0 : r > 255 ? 255 : Math.round(r);
        const cg = g < 0 ? 0 : g > 255 ? 255 : Math.round(g);
        const cb = b < 0 ? 0 : b > 255 ? 255 : Math.round(b);
        const key = ((cr >> 2) << 12) | ((cg >> 2) << 6) | (cb >> 2);
        const cached = lookupCache.get(key);
        if (cached !== undefined) return cached;

        let bestIdx = startSearchIdx < paletteRgb.length ? startSearchIdx : 0;
        let bestDist = Number.POSITIVE_INFINITY;
        for (let i = startSearchIdx; i < paletteRgb.length; i++) {
            const [pr, pg, pb] = paletteRgb[i];
            const dr = cr - pr;
            const dg = cg - pg;
            const db = cb - pb;
            // 知覚重み付き色差（人間の視覚感度に合わせて階調飛びを抑制）
            const dist = 2 * dr * dr + 4 * dg * dg + 3 * db * db;
            if (dist < bestDist) {
                bestDist = dist;
                bestIdx = i;
                if (dist === 0) break;
            }
        }
        lookupCache.set(key, bestIdx);
        return bestIdx;
    };

    if (dither && width > 0 && height > 0) {
        const errBuf = new Float32Array(pixelCount * 3);
        for (let y = 0; y < height; y++) {
            for (let x = 0; x < width; x++) {
                const p = y * width + x;
                const offset = p * 4;
                if (rgba[offset + 3] < 128) {
                    indices[p] = 0;
                    continue;
                }
                const eOff = p * 3;
                const r = Math.min(255, Math.max(0, rgba[offset] + errBuf[eOff]));
                const g = Math.min(255, Math.max(0, rgba[offset + 1] + errBuf[eOff + 1]));
                const b = Math.min(255, Math.max(0, rgba[offset + 2] + errBuf[eOff + 2]));

                const bestIdx = findNearestIndex(r, g, b);
                indices[p] = bestIdx;

                const [pr, pg, pb] = paletteRgb[bestIdx];
                const er = r - pr;
                const eg = g - pg;
                const eb = b - pb;

                const distribute = (nx: number, ny: number, factor: number) => {
                    if (nx < 0 || nx >= width || ny >= height) return;
                    const np = ny * width + nx;
                    if (rgba[np * 4 + 3] < 128) return;
                    const ne = np * 3;
                    errBuf[ne] += er * factor;
                    errBuf[ne + 1] += eg * factor;
                    errBuf[ne + 2] += eb * factor;
                };

                distribute(x + 1, y, 7 / 16);
                distribute(x - 1, y + 1, 3 / 16);
                distribute(x, y + 1, 5 / 16);
                distribute(x + 1, y + 1, 1 / 16);
            }
        }
    } else {
        for (let p = 0; p < pixelCount; p++) {
            const offset = p * 4;
            if (rgba[offset + 3] < 128) {
                indices[p] = 0;
                continue;
            }
            indices[p] = findNearestIndex(rgba[offset], rgba[offset + 1], rgba[offset + 2]);
        }
    }

    return { palette, indices, hasTransparency, transparentIndex };
}

function lzwEncode(indices: Uint8Array, minCodeSize = 8): Uint8Array {
    const clearCode = 1 << minCodeSize;
    const eoiCode = clearCode + 1;
    const out: number[] = [];

    let bitBuffer = 0;
    let bitCount = 0;

    const writeBits = (code: number, size: number) => {
        bitBuffer |= code << bitCount;
        bitCount += size;
        while (bitCount >= 8) {
            out.push(bitBuffer & 0xff);
            bitBuffer >>= 8;
            bitCount -= 8;
        }
    };

    let codeSize = minCodeSize + 1;
    let nextCode = eoiCode + 1;
    // Map keyed by (prefix << 8) | suffix
    let dict = new Map<number, number>();

    const resetDict = () => {
        dict = new Map<number, number>();
        codeSize = minCodeSize + 1;
        nextCode = eoiCode + 1;
    };

    writeBits(clearCode, codeSize);

    if (indices.length === 0) {
        writeBits(eoiCode, codeSize);
        if (bitCount > 0) out.push(bitBuffer & 0xff);
        return new Uint8Array(out);
    }

    let prefix = indices[0];
    for (let i = 1; i < indices.length; i++) {
        const suffix = indices[i];
        const key = (prefix << 8) | suffix;
        const found = dict.get(key);
        if (found !== undefined) {
            prefix = found;
        } else {
            writeBits(prefix, codeSize);
            if (nextCode < 4096) {
                dict.set(key, nextCode);
                if (nextCode === (1 << codeSize) && codeSize < 12) {
                    codeSize++;
                }
                nextCode++;
            } else {
                writeBits(clearCode, codeSize);
                resetDict();
            }
            prefix = suffix;
        }
    }

    writeBits(prefix, codeSize);
    writeBits(eoiCode, codeSize);
    if (bitCount > 0) {
        out.push(bitBuffer & 0xff);
    }

    return new Uint8Array(out);
}

export function encodeGif(options: GifEncodeOptions): Uint8Array {
    const width = Math.max(1, Math.min(1024, Math.floor(Number.isFinite(options.width) ? options.width : 128)));
    const height = Math.max(1, Math.min(1024, Math.floor(Number.isFinite(options.height) ? options.height : 128)));
    const loopCount = Math.max(0, Math.min(65535, Math.floor(Number.isFinite(options.loopCount ?? 0) ? (options.loopCount ?? 0) : 0)));

    if (!options.frames || options.frames.length === 0) {
        throw new Error("GIF encoding requires at least one frame.");
    }

    const bytes: number[] = [];
    const pushAscii = (text: string) => {
        for (let i = 0; i < text.length; i++) {
            bytes.push(text.charCodeAt(i) & 0xff);
        }
    };
    const pushUint16LE = (val: number) => {
        bytes.push(val & 0xff, (val >> 8) & 0xff);
    };

    // Header: GIF89a
    pushAscii("GIF89a");

    // Logical Screen Descriptor (no global color table; each frame uses a 256-color local table)
    pushUint16LE(width);
    pushUint16LE(height);
    bytes.push(0x70, 0x00, 0x00);

    // Netscape 2.0 Application Extension for looping (when > 1 frame)
    if (options.frames.length > 1) {
        bytes.push(0x21, 0xff, 0x0b);
        pushAscii("NETSCAPE2.0");
        bytes.push(0x03, 0x01);
        pushUint16LE(loopCount);
        bytes.push(0x00);
    }

    const expectedRgbaLen = width * height * 4;
    for (const frame of options.frames) {
        const rgba =
            frame.rgba.length === expectedRgbaLen
                ? frame.rgba
                : (() => {
                      const padded = new Uint8ClampedArray(expectedRgbaLen);
                      padded.set(frame.rgba.subarray(0, expectedRgbaLen));
                      return padded;
                  })();

        const { palette, indices, hasTransparency, transparentIndex } = quantizeFrame(
            rgba,
            width,
            height,
            256,
            options.dither !== false,
        );
        const delayCentiseconds = Math.max(
            2,
            Math.min(65535, Math.round((Number.isFinite(frame.delayMs) ? frame.delayMs : 60) / 10)),
        );

        // Graphic Control Extension
        bytes.push(0x21, 0xf9, 0x04);
        // Disposal method 2 (restore to background) + transparent flag
        bytes.push(hasTransparency ? 0x09 : 0x08);
        pushUint16LE(delayCentiseconds);
        bytes.push(hasTransparency ? transparentIndex : 0x00);
        bytes.push(0x00);

        // Image Descriptor
        bytes.push(0x2c);
        pushUint16LE(0);
        pushUint16LE(0);
        pushUint16LE(width);
        pushUint16LE(height);
        // Local Color Table flag = 1, size = 7 (2^(7+1) = 256 colors) -> 0x87
        bytes.push(0x87);

        // Local Color Table (256 * 3 bytes)
        for (let i = 0; i < palette.length; i++) {
            bytes.push(palette[i]);
        }

        // LZW Minimum Code Size = 8
        const minCodeSize = 8;
        bytes.push(minCodeSize);
        const lzwData = lzwEncode(indices, minCodeSize);

        // Write LZW sub-blocks (max 255 bytes each)
        for (let offset = 0; offset < lzwData.length; offset += 255) {
            const chunkLen = Math.min(255, lzwData.length - offset);
            bytes.push(chunkLen);
            for (let j = 0; j < chunkLen; j++) {
                bytes.push(lzwData[offset + j]);
            }
        }
        bytes.push(0x00); // Block Terminator
    }

    // GIF Trailer
    bytes.push(0x3b);

    return new Uint8Array(bytes);
}

export function encodeGifBlob(options: GifEncodeOptions): Blob {
    const data = encodeGif(options);
    const buffer = new ArrayBuffer(data.byteLength);
    new Uint8Array(buffer).set(data);
    return new Blob([buffer], { type: "image/gif" });
}
