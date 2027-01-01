export interface StrippedJpegResult {
    cleanedBytes: Uint8Array;
    removedSegments: number;
    isJpeg: boolean;
}

/**
 * JPEG バイナリから APP1(Exif/XMP)〜APP15・COM セグメントを無劣化で除去する
 */
export function stripMetadataFromJpegBytes(bytes: Uint8Array): StrippedJpegResult {
    if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) {
        return { cleanedBytes: bytes, removedSegments: 0, isJpeg: false };
    }

    const chunks: Uint8Array[] = [bytes.slice(0, 2)]; // SOI
    let offset = 2;
    let removedSegments = 0;

    while (offset < bytes.length - 1) {
        if (bytes[offset] !== 0xff) {
            chunks.push(bytes.slice(offset));
            break;
        }
        // Skip padding 0xFF bytes
        while (offset < bytes.length && bytes[offset] === 0xff) {
            offset += 1;
        }
        if (offset >= bytes.length) break;

        const marker = bytes[offset];
        offset += 1;

        // Start of Scan (0xDA) or End of Image (0xD9): copy remainder verbatim
        if (marker === 0xda || marker === 0xd9) {
            chunks.push(new Uint8Array([0xff, marker]));
            if (offset < bytes.length) {
                chunks.push(bytes.slice(offset));
            }
            break;
        }

        // Standalone markers (RST0-RST7, TEM)
        if ((marker >= 0xd0 && marker <= 0xd7) || marker === 0x01) {
            chunks.push(new Uint8Array([0xff, marker]));
            continue;
        }

        if (offset + 1 >= bytes.length) break;
        const segLen = (bytes[offset] << 8) | bytes[offset + 1];
        if (segLen < 2 || offset + segLen > bytes.length) {
            chunks.push(new Uint8Array([0xff, marker]));
            chunks.push(bytes.slice(offset));
            break;
        }

        // Strip APP1..APP15 (0xE1..0xEF) and COM (0xFE); keep APP0 (0xE0 JFIF) and image tables
        const shouldStrip = (marker >= 0xe1 && marker <= 0xef) || marker === 0xfe;
        if (shouldStrip) {
            removedSegments += 1;
        } else {
            chunks.push(new Uint8Array([0xff, marker]));
            chunks.push(bytes.slice(offset, offset + segLen));
        }
        offset += segLen;
    }

    let totalLen = 0;
    for (const c of chunks) totalLen += c.byteLength;
    const out = new Uint8Array(totalLen);
    let pos = 0;
    for (const c of chunks) {
        out.set(c, pos);
        pos += c.byteLength;
    }

    return {
        cleanedBytes: out,
        removedSegments,
        isJpeg: true,
    };
}
