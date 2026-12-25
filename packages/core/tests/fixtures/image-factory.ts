import { deflateSync } from 'node:zlib';

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    crc = CRC_TABLE[(crc ^ bytes[i]!) & 0xff]! ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function writeU32BE(value: number): Uint8Array {
  return new Uint8Array([
    (value >>> 24) & 0xff,
    (value >>> 16) & 0xff,
    (value >>> 8) & 0xff,
    value & 0xff,
  ]);
}

function createPngChunk(type: string, data: Uint8Array): Uint8Array {
  const typeBytes = new TextEncoder().encode(type);
  const crcInput = new Uint8Array(typeBytes.length + data.length);
  crcInput.set(typeBytes, 0);
  crcInput.set(data, typeBytes.length);

  const chunk = new Uint8Array(4 + typeBytes.length + data.length + 4);
  chunk.set(writeU32BE(data.length), 0);
  chunk.set(typeBytes, 4);
  chunk.set(data, 4 + typeBytes.length);
  chunk.set(writeU32BE(crc32(crcInput)), 4 + typeBytes.length + data.length);
  return chunk;
}

/**
 * Generates a real, valid RGB PNG buffer of exact `(width, height)` dimensions
 * so `pdf-lib`'s `embedPng` works directly in Node/Vitest without canvas.
 */
export function createSamplePngBytes(
  width: number,
  height: number,
  rgb: readonly [number, number, number] = [229, 50, 45],
): Uint8Array {
  const signature = new Uint8Array([
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
  ]);

  const ihdrData = new Uint8Array(13);
  ihdrData.set(writeU32BE(width), 0);
  ihdrData.set(writeU32BE(height), 4);
  ihdrData[8] = 8; // bit depth
  ihdrData[9] = 2; // color type RGB
  ihdrData[10] = 0; // compression
  ihdrData[11] = 0; // filter
  ihdrData[12] = 0; // interlace

  const stride = 1 + width * 3;
  const raw = new Uint8Array(stride * height);
  for (let y = 0; y < height; y++) {
    const rowStart = y * stride;
    raw[rowStart] = 0; // filter type None
    for (let x = 0; x < width; x++) {
      const px = rowStart + 1 + x * 3;
      raw[px] = rgb[0];
      raw[px + 1] = rgb[1];
      raw[px + 2] = rgb[2];
    }
  }

  const compressed = new Uint8Array(deflateSync(raw));
  const ihdr = createPngChunk('IHDR', ihdrData);
  const idat = createPngChunk('IDAT', compressed);
  const iend = createPngChunk('IEND', new Uint8Array(0));

  const output = new Uint8Array(
    signature.length + ihdr.length + idat.length + iend.length,
  );
  let offset = 0;
  output.set(signature, offset);
  offset += signature.length;
  output.set(ihdr, offset);
  offset += ihdr.length;
  output.set(idat, offset);
  offset += idat.length;
  output.set(iend, offset);
  return output;
}

export function createJpegHeaderBytes(): Uint8Array {
  return new Uint8Array([
    0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01,
  ]);
}

export function createWebpHeaderBytes(): Uint8Array {
  return new Uint8Array([
    0x52, 0x49, 0x46, 0x46, // RIFF
    0x24, 0x00, 0x00, 0x00, // size
    0x57, 0x45, 0x42, 0x50, // WEBP
    0x56, 0x50, 0x38, 0x20, // VP8
  ]);
}

export function createGifHeaderBytes(): Uint8Array {
  return new TextEncoder().encode('GIF89a\x01\x00\x01\x00\x00\x00\x00;');
}

export function createHeicHeaderBytes(): Uint8Array {
  // ISO BMFF box: length(20) + "ftyp" + "heic" + minor_version + compatible
  return new Uint8Array([
    0x00, 0x00, 0x00, 0x14,
    0x66, 0x74, 0x79, 0x70, // ftyp
    0x68, 0x65, 0x69, 0x63, // heic
    0x00, 0x00, 0x00, 0x00,
    0x6d, 0x69, 0x66, 0x31,
  ]);
}

export function createPlainTextBytes(): Uint8Array {
  return new TextEncoder().encode('Hello, this is not an image file.');
}
