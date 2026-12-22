export type AudioOutputFormat = "mp3" | "wav" | "m4a" | "aiff";

export interface AudioFormatOption {
    id: AudioOutputFormat;
    label: string;
    ext: string;
    mime: string;
    note: string;
}

export const AUDIO_FORMAT_OPTIONS: AudioFormatOption[] = [
    { id: "mp3", label: "MP3", ext: "mp3", mime: "audio/mpeg", note: "汎用・軽量 (192kbps)" },
    { id: "wav", label: "WAV", ext: "wav", mime: "audio/wav", note: "無圧縮・高音質 (PCM)" },
    { id: "m4a", label: "M4A", ext: "m4a", mime: "audio/mp4", note: "Apple / SNS向け (AAC)" },
    { id: "aiff", label: "AIFF", ext: "aiff", mime: "audio/aiff", note: "Mac / DAW向け (無圧縮)" },
];

export interface WavEncodeOptions {
    mono?: boolean;
    normalize?: boolean;
    fadeInSec?: number;
    fadeOutSec?: number;
    trimStartSec?: number;
    trimEndSec?: number;
}

export function getTrimmedDurationSec(
    totalSec: number,
    trimStartSec = 0,
    trimEndSec?: number,
): number {
    const safeTotal = Math.max(0, Number.isFinite(totalSec) ? totalSec : 0);
    const start = clampAudioNumber(trimStartSec, 0, safeTotal, 0);
    const end =
        trimEndSec !== undefined && Number.isFinite(trimEndSec)
            ? clampAudioNumber(trimEndSec, start, safeTotal, safeTotal)
            : safeTotal;
    return Math.max(0, end - start);
}

export function clampAudioNumber(
    val: number,
    min: number,
    max: number,
    fallback: number,
): number {
    if (!Number.isFinite(val)) return fallback;
    return Math.max(min, Math.min(max, val));
}

export function formatAudioDuration(seconds: number): string {
    if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
    const total = Math.floor(seconds);
    const mins = Math.floor(total / 60);
    const secs = total % 60;
    return `${mins}:${secs.toString().padStart(2, "0")}`;
}

export function estimateWavBytes(
    durationSec: number,
    sampleRate: number,
    channels: number,
): number {
    const safeDur = Math.max(0, Number.isFinite(durationSec) ? durationSec : 0);
    const safeSr = Math.max(8000, Math.round(Number.isFinite(sampleRate) ? sampleRate : 44100));
    const safeCh = Math.max(1, Math.min(2, Math.round(Number.isFinite(channels) ? channels : 2)));
    return 44 + Math.round(safeDur * safeSr) * safeCh * 2;
}

export function estimateAudioBytes(
    format: AudioOutputFormat,
    durationSec: number,
    sampleRate: number,
    channels: number,
): number {
    const safeDur = Math.max(0, Number.isFinite(durationSec) ? durationSec : 0);
    if (format === "mp3" || format === "m4a") {
        // 192 kbps = 24,000 bytes/sec
        return Math.round(safeDur * 24_000) + 4096;
    }
    if (format === "aiff") {
        return estimateWavBytes(safeDur, sampleRate, channels) + 10;
    }
    return estimateWavBytes(safeDur, sampleRate, channels);
}

/**
 * モノラル変換・フェード・音量ノーマライズを適用した Float32Array チャンネル配列を返す
 */
export function prepareAudioChannels(
    inputChannels: Float32Array[],
    sampleRate: number,
    options: WavEncodeOptions = {},
): { channels: Float32Array[]; sampleRate: number; sampleCount: number } {
    if (!inputChannels || inputChannels.length === 0 || inputChannels[0].length === 0) {
        throw new Error("音声データが空です。");
    }

    const safeSr = clampAudioNumber(Math.round(sampleRate), 8000, 192000, 44100);
    const rawCount = inputChannels[0].length;
    const startSample = Math.max(
        0,
        Math.min(rawCount - 1, Math.round(clampAudioNumber(options.trimStartSec ?? 0, 0, rawCount / safeSr, 0) * safeSr)),
    );
    const endSample =
        options.trimEndSec !== undefined && Number.isFinite(options.trimEndSec) && options.trimEndSec > 0
            ? Math.max(
                  startSample + 1,
                  Math.min(rawCount, Math.round(options.trimEndSec * safeSr)),
              )
            : rawCount;
    const sampleCount = Math.max(1, endSample - startSample);

    let channels: Float32Array[];
    if (options.mono || inputChannels.length === 1) {
        const mono = new Float32Array(sampleCount);
        const chLen = inputChannels.length;
        for (let i = 0; i < sampleCount; i++) {
            let sum = 0;
            for (let c = 0; c < chLen; c++) {
                sum += inputChannels[c][startSample + i] ?? 0;
            }
            mono[i] = sum / chLen;
        }
        channels = [mono];
    } else {
        channels = [
            new Float32Array(inputChannels[0].subarray(startSample, endSample)),
            new Float32Array(inputChannels[1].subarray(startSample, endSample)),
        ];
    }

    const fadeInSamples = Math.min(
        sampleCount,
        Math.round(clampAudioNumber(options.fadeInSec ?? 0, 0, 10, 0) * safeSr),
    );
    const fadeOutSamples = Math.min(
        sampleCount,
        Math.round(clampAudioNumber(options.fadeOutSec ?? 0, 0, 10, 0) * safeSr),
    );

    for (const ch of channels) {
        for (let i = 0; i < fadeInSamples; i++) {
            ch[i] *= i / fadeInSamples;
        }
        for (let i = 0; i < fadeOutSamples; i++) {
            const idx = sampleCount - 1 - i;
            if (idx >= 0) {
                ch[idx] *= i / fadeOutSamples;
            }
        }
    }

    if (options.normalize) {
        let peak = 0;
        for (const ch of channels) {
            for (let i = 0; i < sampleCount; i++) {
                const abs = Math.abs(ch[i]);
                if (abs > peak) peak = abs;
            }
        }
        if (peak > 0.0001 && peak < 0.99) {
            const gain = 0.98 / peak;
            for (const ch of channels) {
                for (let i = 0; i < sampleCount; i++) {
                    ch[i] *= gain;
                }
            }
        }
    }

    return { channels, sampleRate: safeSr, sampleCount };
}

function floatToInt16(sample: number): number {
    const s = Math.max(-1, Math.min(1, sample));
    return s < 0 ? Math.round(s * 0x8000) : Math.round(s * 0x7fff);
}

function writeAscii(view: DataView, offset: number, text: string): void {
    for (let i = 0; i < text.length; i++) {
        view.setUint8(offset + i, text.charCodeAt(i));
    }
}

/**
 * Float32Array チャンネル配列から 16-bit PCM WAV バイト列を生成する
 */
export function encodePcmWavBytes(
    inputChannels: Float32Array[],
    sampleRate: number,
    options: WavEncodeOptions = {},
): Uint8Array {
    const { channels, sampleRate: safeSr, sampleCount } = prepareAudioChannels(
        inputChannels,
        sampleRate,
        options,
    );
    const numChannels = channels.length;
    const dataByteLength = sampleCount * numChannels * 2;
    const buffer = new ArrayBuffer(44 + dataByteLength);
    const view = new DataView(buffer);

    writeAscii(view, 0, "RIFF");
    view.setUint32(4, 36 + dataByteLength, true);
    writeAscii(view, 8, "WAVE");
    writeAscii(view, 12, "fmt ");
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, numChannels, true);
    view.setUint32(24, safeSr, true);
    view.setUint32(28, safeSr * numChannels * 2, true);
    view.setUint16(32, numChannels * 2, true);
    view.setUint16(34, 16, true);
    writeAscii(view, 36, "data");
    view.setUint32(40, dataByteLength, true);

    let offset = 44;
    for (let i = 0; i < sampleCount; i++) {
        for (let c = 0; c < numChannels; c++) {
            view.setInt16(offset, floatToInt16(channels[c][i] ?? 0), true);
            offset += 2;
        }
    }

    return new Uint8Array(buffer);
}

export function encodePcmWavBlob(
    channels: Float32Array[],
    sampleRate: number,
    options: WavEncodeOptions = {},
): Blob {
    const bytes = encodePcmWavBytes(channels, sampleRate, options);
    const buf = new ArrayBuffer(bytes.byteLength);
    new Uint8Array(buf).set(bytes);
    return new Blob([buf], { type: "audio/wav" });
}

function writeIeeeExtended80(view: DataView, offset: number, val: number): void {
    // 80-bit big-endian IEEE 754 extended float for AIFF COMM chunk sampleRate
    let n = Math.abs(val);
    if (n === 0 || !Number.isFinite(n)) {
        for (let i = 0; i < 10; i++) view.setUint8(offset + i, 0);
        return;
    }
    let exp = Math.floor(Math.log2(n));
    let mant = n / Math.pow(2, exp);
    if (mant >= 2) {
        mant /= 2;
        exp += 1;
    }
    const biasedExp = exp + 16383;
    const hi32 = Math.floor(mant * 0x80000000) >>> 0;
    const lo32 = Math.floor((mant * 0x80000000 - hi32) * 0x100000000) >>> 0;
    view.setUint16(offset, biasedExp & 0x7fff, false);
    view.setUint32(offset + 2, hi32, false);
    view.setUint32(offset + 6, lo32, false);
}

/**
 * Float32Array チャンネル配列から 16-bit Big-Endian PCM AIFF バイト列を生成する
 */
export function encodePcmAiffBytes(
    inputChannels: Float32Array[],
    sampleRate: number,
    options: WavEncodeOptions = {},
): Uint8Array {
    const { channels, sampleRate: safeSr, sampleCount } = prepareAudioChannels(
        inputChannels,
        sampleRate,
        options,
    );
    const numChannels = channels.length;
    const pcmByteLength = sampleCount * numChannels * 2;
    const ssndDataSize = 8 + pcmByteLength;
    const totalSize = 12 + 26 + 8 + ssndDataSize;
    const buffer = new ArrayBuffer(totalSize);
    const view = new DataView(buffer);

    writeAscii(view, 0, "FORM");
    view.setUint32(4, totalSize - 8, false);
    writeAscii(view, 8, "AIFF");

    writeAscii(view, 12, "COMM");
    view.setUint32(16, 18, false);
    view.setUint16(20, numChannels, false);
    view.setUint32(22, sampleCount, false);
    view.setUint16(26, 16, false);
    writeIeeeExtended80(view, 28, safeSr);

    writeAscii(view, 38, "SSND");
    view.setUint32(42, ssndDataSize, false);
    view.setUint32(46, 0, false); // offset
    view.setUint32(50, 0, false); // blockSize

    let offset = 54;
    for (let i = 0; i < sampleCount; i++) {
        for (let c = 0; c < numChannels; c++) {
            view.setInt16(offset, floatToInt16(channels[c][i] ?? 0), false);
            offset += 2;
        }
    }

    return new Uint8Array(buffer);
}

export function encodePcmAiffBlob(
    channels: Float32Array[],
    sampleRate: number,
    options: WavEncodeOptions = {},
): Blob {
    const bytes = encodePcmAiffBytes(channels, sampleRate, options);
    const buf = new ArrayBuffer(bytes.byteLength);
    new Uint8Array(buf).set(bytes);
    return new Blob([buf], { type: "audio/aiff" });
}

/**
 * MP3 (192kbps) エンコード (@breezystack/lamejs を必要時のみ遅延読み込み)
 */
export async function encodeMp3Blob(
    inputChannels: Float32Array[],
    sampleRate: number,
    options: WavEncodeOptions = {},
): Promise<Blob> {
    const { channels, sampleRate: safeSr, sampleCount } = prepareAudioChannels(
        inputChannels,
        sampleRate,
        options,
    );
    const numChannels = channels.length;
    const { Mp3Encoder } = await import("@breezystack/lamejs");
    const encoder = new Mp3Encoder(numChannels, safeSr, 192);

    const toInt16Array = (arr: Float32Array): Int16Array => {
        const out = new Int16Array(arr.length);
        for (let i = 0; i < arr.length; i++) {
            out[i] = floatToInt16(arr[i]);
        }
        return out;
    };

    const left = toInt16Array(channels[0]);
    const right = numChannels > 1 ? toInt16Array(channels[1]) : undefined;

    const chunks: Uint8Array[] = [];
    const blockSize = 1152;
    for (let i = 0; i < sampleCount; i += blockSize) {
        const leftChunk = left.subarray(i, i + blockSize);
        const mp3buf = right
            ? encoder.encodeBuffer(leftChunk, right.subarray(i, i + blockSize))
            : encoder.encodeBuffer(leftChunk);
        if (mp3buf.length > 0) {
            chunks.push(new Uint8Array(mp3buf));
        }
    }
    const endBuf = encoder.flush();
    if (endBuf.length > 0) {
        chunks.push(new Uint8Array(endBuf));
    }

    const parts = chunks.map((c) => {
        const ab = new ArrayBuffer(c.byteLength);
        new Uint8Array(ab).set(c);
        return ab;
    });
    return new Blob(parts, { type: "audio/mpeg" });
}

export async function isM4aEncodingSupported(
    channels = 2,
    sampleRate = 44100,
): Promise<boolean> {
    if (typeof AudioEncoder === "undefined" || typeof AudioData === "undefined") {
        return false;
    }
    try {
        const support = await AudioEncoder.isConfigSupported({
            codec: "mp4a.40.2",
            numberOfChannels: Math.max(1, Math.min(2, channels)),
            sampleRate: clampAudioNumber(Math.round(sampleRate), 8000, 96000, 44100),
            bitrate: 192_000,
        });
        return Boolean(support.supported);
    } catch {
        return false;
    }
}

/**
 * M4A (AAC-LC in MP4 container) エンコード (WebCodecs AudioEncoder + mp4-muxer)
 */
export async function encodeM4aBlob(
    inputChannels: Float32Array[],
    sampleRate: number,
    options: WavEncodeOptions = {},
): Promise<Blob> {
    if (typeof AudioEncoder === "undefined" || typeof AudioData === "undefined") {
        throw new Error("お使いのブラウザは M4A (WebCodecs AudioEncoder) に対応していません。MP3 または WAV をお試しください。");
    }

    const { channels, sampleRate: safeSr, sampleCount } = prepareAudioChannels(
        inputChannels,
        sampleRate,
        options,
    );
    const numChannels = channels.length;

    const support = await AudioEncoder.isConfigSupported({
        codec: "mp4a.40.2",
        numberOfChannels: numChannels,
        sampleRate: safeSr,
        bitrate: 192_000,
    });
    if (!support.supported) {
        throw new Error("この端末・ブラウザでは AAC (M4A) エンコードがサポートされていません。MP3 または WAV をお試しください。");
    }

    const { ArrayBufferTarget, Muxer } = await import("mp4-muxer");
    const target = new ArrayBufferTarget();
    const muxer = new Muxer({
        target,
        audio: {
            codec: "aac",
            numberOfChannels: numChannels,
            sampleRate: safeSr,
        },
        fastStart: "in-memory",
    });

    let encoderError: Error | null = null;
    const encoder = new AudioEncoder({
        output: (chunk, meta) => muxer.addAudioChunk(chunk, meta),
        error: (err) => {
            encoderError = err instanceof Error ? err : new Error(String(err));
        },
    });
    encoder.configure({
        codec: "mp4a.40.2",
        numberOfChannels: numChannels,
        sampleRate: safeSr,
        bitrate: 192_000,
    });

    const chunkFrames = 4096;
    for (let offset = 0; offset < sampleCount; offset += chunkFrames) {
        if (encoderError) throw encoderError;
        const frames = Math.min(chunkFrames, sampleCount - offset);
        const planar = new Float32Array(frames * numChannels);
        for (let c = 0; c < numChannels; c++) {
            planar.set(channels[c].subarray(offset, offset + frames), c * frames);
        }
        const timestampUs = Math.round((offset / safeSr) * 1_000_000);
        const audioData = new AudioData({
            format: "f32-planar",
            sampleRate: safeSr,
            numberOfFrames: frames,
            numberOfChannels: numChannels,
            timestamp: timestampUs,
            data: planar,
        });
        encoder.encode(audioData);
        audioData.close();
    }

    await encoder.flush();
    encoder.close();
    if (encoderError) throw encoderError;

    muxer.finalize();
    return new Blob([target.buffer], { type: "audio/mp4" });
}

export async function encodeAudioByFormat(
    format: AudioOutputFormat,
    inputChannels: Float32Array[],
    sampleRate: number,
    options: WavEncodeOptions = {},
): Promise<Blob> {
    if (format === "mp3") {
        return encodeMp3Blob(inputChannels, sampleRate, options);
    }
    if (format === "m4a") {
        return encodeM4aBlob(inputChannels, sampleRate, options);
    }
    if (format === "aiff") {
        return encodePcmAiffBlob(inputChannels, sampleRate, options);
    }
    return encodePcmWavBlob(inputChannels, sampleRate, options);
}
