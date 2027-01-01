export interface TrimRange {
    startSec: number;
    endSec: number;
}

export function clampTrimRange(
    startSec: number,
    endSec: number,
    durationSec: number,
): TrimRange {
    const dur = Number.isFinite(durationSec) && durationSec > 0 ? durationSec : 0;
    const rawStart = Number.isFinite(startSec) ? Math.max(0, startSec) : 0;
    const rawEnd = Number.isFinite(endSec) ? Math.max(0, endSec) : dur;
    const start = Math.min(dur, rawStart);
    const end = Math.min(dur, Math.max(start, rawEnd));
    return { startSec: start, endSec: end };
}

export function formatAudioTime(seconds: number): string {
    if (!Number.isFinite(seconds) || seconds < 0) return "00:00.0";
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${String(mins).padStart(2, "0")}:${secs.toFixed(1).padStart(4, "0")}`;
}

function writeAscii(view: DataView, offset: number, text: string) {
    for (let i = 0; i < text.length; i++) {
        view.setUint8(offset + i, text.charCodeAt(i));
    }
}

export function encodePcmChannelsToWav(
    channels: Float32Array[],
    sampleRate: number,
): Uint8Array {
    const numChannels = Math.max(1, channels.length);
    const safeRate = Number.isFinite(sampleRate) && sampleRate > 0 ? Math.round(sampleRate) : 44100;
    const numSamples = channels[0]?.length ?? 0;
    const bytesPerSample = 2;
    const dataSize = numSamples * numChannels * bytesPerSample;
    const buffer = new ArrayBuffer(44 + dataSize);
    const view = new DataView(buffer);

    writeAscii(view, 0, "RIFF");
    view.setUint32(4, 36 + dataSize, true);
    writeAscii(view, 8, "WAVE");
    writeAscii(view, 12, "fmt ");
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true); // PCM
    view.setUint16(22, numChannels, true);
    view.setUint32(24, safeRate, true);
    view.setUint32(28, safeRate * numChannels * bytesPerSample, true);
    view.setUint16(32, numChannels * bytesPerSample, true);
    view.setUint16(34, 16, true);
    writeAscii(view, 36, "data");
    view.setUint32(40, dataSize, true);

    let offset = 44;
    for (let i = 0; i < numSamples; i++) {
        for (let ch = 0; ch < numChannels; ch++) {
            const sample = Math.max(-1, Math.min(1, channels[ch]?.[i] ?? 0));
            const intSample = sample < 0 ? sample * 0x8000 : sample * 0x7fff;
            view.setInt16(offset, Math.round(intSample), true);
            offset += 2;
        }
    }

    return new Uint8Array(buffer);
}

export function sliceAudioBufferToWavBlob(
    audioBuffer: AudioBuffer,
    startSec: number,
    endSec: number,
): Blob {
    const range = clampTrimRange(startSec, endSec, audioBuffer.duration);
    const startIdx = Math.floor(range.startSec * audioBuffer.sampleRate);
    const endIdx = Math.max(startIdx, Math.floor(range.endSec * audioBuffer.sampleRate));
    const channels: Float32Array[] = [];
    for (let ch = 0; ch < audioBuffer.numberOfChannels; ch++) {
        channels.push(audioBuffer.getChannelData(ch).slice(startIdx, endIdx));
    }
    const wavBytes = encodePcmChannelsToWav(channels, audioBuffer.sampleRate);
    const buf = new ArrayBuffer(wavBytes.byteLength);
    new Uint8Array(buf).set(wavBytes);
    return new Blob([buf], { type: "audio/wav" });
}
