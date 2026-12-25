import { CoreError } from '../shared/errors';
import type { ImageMimeType } from '../shared/types';

export type DetectedImageFormat = 'jpeg' | 'png' | 'webp' | 'gif' | 'heic' | 'unknown';

const SUPPORTED_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.webp']);
const UNSUPPORTED_EXTENSIONS = new Set(['.heic', '.heif', '.gif']);
const SUPPORTED_MIME_TYPES = new Set<string>(['image/jpeg', 'image/png', 'image/webp']);
const UNSUPPORTED_MIME_TYPES = new Set<string>([
  'image/heic',
  'image/heif',
  'image/heic-sequence',
  'image/heif-sequence',
  'image/gif',
]);

const HEIC_BRANDS = new Set(['heic', 'heix', 'hevc', 'hevx', 'heim', 'heis', 'mif1', 'msf1']);

function readAscii(bytes: Uint8Array, start: number, length: number): string {
  if (bytes.byteLength < start + length) {
    return '';
  }
  let result = '';
  for (let i = start; i < start + length; i++) {
    result += String.fromCharCode(bytes[i]!);
  }
  return result;
}

export function detectImageFormatFromBytes(bytes: Uint8Array): DetectedImageFormat {
  // JPEG: FF D8 FF
  if (
    bytes.byteLength >= 3 &&
    bytes[0] === 0xff &&
    bytes[1] === 0xd8 &&
    bytes[2] === 0xff
  ) {
    return 'jpeg';
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes.byteLength >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return 'png';
  }

  // WebP: RIFF....WEBP
  if (
    bytes.byteLength >= 12 &&
    readAscii(bytes, 0, 4) === 'RIFF' &&
    readAscii(bytes, 8, 4) === 'WEBP'
  ) {
    return 'webp';
  }

  // GIF: GIF87a / GIF89a
  if (bytes.byteLength >= 6) {
    const header = readAscii(bytes, 0, 6);
    if (header === 'GIF87a' || header === 'GIF89a') {
      return 'gif';
    }
  }

  // HEIC / HEIF: ISO BMFF "ftyp" box at offset 4
  if (bytes.byteLength >= 12 && readAscii(bytes, 4, 4) === 'ftyp') {
    const majorBrand = readAscii(bytes, 8, 4).toLowerCase();
    if (HEIC_BRANDS.has(majorBrand)) {
      return 'heic';
    }
  }

  return 'unknown';
}

function getFileExtension(fileName: string): string {
  const normalized = fileName.trim().toLowerCase();
  const dotIndex = normalized.lastIndexOf('.');
  if (dotIndex === -1) {
    return '';
  }
  return normalized.slice(dotIndex);
}

export function validateImageFileMeta(fileName: string, mimeType?: string): void {
  const ext = getFileExtension(fileName);
  const normalizedMime = mimeType?.trim().toLowerCase() ?? '';

  if (UNSUPPORTED_EXTENSIONS.has(ext) || UNSUPPORTED_MIME_TYPES.has(normalizedMime)) {
    const detectedFormat =
      ext === '.gif' || normalizedMime === 'image/gif' ? 'gif' : 'heic';
    throw new CoreError(
      'UNSUPPORTED_IMAGE_FORMAT',
      `File "${fileName}" uses an unsupported format (${detectedFormat.toUpperCase()}). Please convert it to JPG or PNG.`,
      { fileName, mimeType: normalizedMime || undefined, detectedFormat },
    );
  }

  const hasValidExt = SUPPORTED_EXTENSIONS.has(ext);
  const hasValidMime = normalizedMime === '' || SUPPORTED_MIME_TYPES.has(normalizedMime);

  if (!hasValidExt || !hasValidMime) {
    throw new CoreError(
      'INVALID_FORMAT',
      `File "${fileName}" is not a supported JPG, PNG, or WebP image.`,
      { fileName, mimeType: normalizedMime || undefined },
    );
  }
}

export function validateImageBytes(
  bytes: Uint8Array,
  fileName?: string,
): ImageMimeType {
  if (bytes.byteLength === 0) {
    throw new CoreError(
      'CORRUPTED',
      fileName ? `Image "${fileName}" is empty (0 bytes).` : 'Image file is empty (0 bytes).',
      fileName ? { fileName } : undefined,
    );
  }

  const format = detectImageFormatFromBytes(bytes);

  if (format === 'gif' || format === 'heic') {
    throw new CoreError(
      'UNSUPPORTED_IMAGE_FORMAT',
      fileName
        ? `Image "${fileName}" is ${format.toUpperCase()}, which is not supported yet. Please convert it to JPG or PNG.`
        : `${format.toUpperCase()} format is not supported yet. Please convert it to JPG or PNG.`,
      { fileName, detectedFormat: format },
    );
  }

  if (format === 'jpeg') {
    return 'image/jpeg';
  }
  if (format === 'png') {
    return 'image/png';
  }
  if (format === 'webp') {
    return 'image/webp';
  }

  throw new CoreError(
    'INVALID_FORMAT',
    fileName
      ? `File "${fileName}" is not a valid JPG, PNG, or WebP image.`
      : 'Data is not a valid JPG, PNG, or WebP image.',
    fileName ? { fileName } : undefined,
  );
}
