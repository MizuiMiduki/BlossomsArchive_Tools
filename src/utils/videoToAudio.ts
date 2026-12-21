export interface WavEncodeOptions {
    mono?: boolean;
    normalize?: boolean;
    fadeInSec?: number;
    fadeOutSec?: number;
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

/**
 * Float32Array チャンネル配列から 16-bit PCM WAV バイト列を生成する
 */
export function encodePcmWavBytes(
    inputChannels: Float32Array[],
    sampleRate: number,
    options: WavEncodeOptions = {},
): Uint8Array {
    if (!inputChannels || inputChannels.length === 0 || inputChannels[0].length === 0) {
        throw new Error("音声データが空です。");
    }

    const safeSr = clampAudioNumber(Math.round(sampleRate), 8000, 192000, 44100);
    const sampleCount = inputChannels[0].length;

    let channels: Float32Array[];
    if (options.mono || inputChannels.length === 1) {
        const mono = new Float32Array(sampleCount);
        const chLen = inputChannels.length;
        for (let i = 0; i < sampleCount; i++) {
            let sum = 0;
            for (let c = 0; c < chLen; c++) {
                sum += inputChannels[c][i] ?? 0;
            }
            mono[i] = sum / chLen;
        }
        channels = [mono];
    } else {
        channels = [
            new Float32Array(inputChannels[0]),
            new Float32Array(inputChannels[1]),
        ];
    }

    const numChannels = channels.length;

    // Fade in / out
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

    // Optional peak normalize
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

    const dataByteLength = sampleCount * numChannels * 2;
    const buffer = new ArrayBuffer(44 + dataByteLength);
    const view = new DataView(buffer);

    const writeAscii = (offset: number, text: string) => {
        for (let i = 0; i < text.length; i++) {
            view.setUint8(offset + i, text.charCodeAt(i));
        }
    };

    writeAscii(0, "RIFF");
    view.setUint32(4, 36 + dataByteLength, true);
    writeAscii(8, "WAVE");
    writeAscii(12, "fmt ");
    view.setUint32(16, 16, true); // PCM chunk size
    view.setUint16(20, 1, true); // PCM format
    view.setUint16(22, numChannels, true);
    view.setUint32(24, safeSr, true);
    view.setUint32(28, safeSr * numChannels * 2, true); // byte rate
    view.setUint16(32, numChannels * 2, true); // block align
    view.setUint16(34, 16, true); // bits per sample
    writeAscii(36, "data");
    view.setUint32(40, dataByteLength, true);

    let offset = 44;
    for (let i = 0; i < sampleCount; i++) {
        for (let c = 0; c < numChannels; c++) {
            const s = Math.max(-1, Math.min(1, channels[c][i] ?? 0));
            const int16 = s < 0 ? Math.round(s * 0x8000) : Math.round(s * 0x7fff);
            view.setInt16(offset, int16, true);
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
