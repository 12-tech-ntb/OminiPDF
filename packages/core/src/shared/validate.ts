import { CoreError, isCoreError } from './errors';

/** ASCII bytes for "%PDF-" */
export const PDF_MAGIC_BYTES = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d]);

const PDF_MIME_TYPES = new Set(['application/pdf', 'application/x-pdf']);

export function validatePdfFileMeta(fileName: string, mimeType?: string): void {
  const normalizedName = fileName.trim().toLowerCase();
  const hasPdfExtension = normalizedName.endsWith('.pdf');
  const normalizedMime = mimeType?.trim().toLowerCase() ?? '';
  const hasValidMime = normalizedMime === '' || PDF_MIME_TYPES.has(normalizedMime);

  if (!hasPdfExtension || !hasValidMime) {
    throw new CoreError(
      'INVALID_FORMAT',
      `File "${fileName}" is not a valid PDF file.`,
      { fileName, mimeType: normalizedMime || undefined },
    );
  }
}

export function validatePdfBytes(bytes: Uint8Array): void {
  if (bytes.byteLength === 0) {
    throw new CoreError('CORRUPTED', 'PDF file is empty (0 bytes).');
  }

  if (bytes.byteLength < PDF_MAGIC_BYTES.byteLength) {
    throw new CoreError('INVALID_FORMAT', 'Data does not start with a PDF header.');
  }

  for (let i = 0; i < PDF_MAGIC_BYTES.byteLength; i++) {
    if (bytes[i] !== PDF_MAGIC_BYTES[i]) {
      throw new CoreError('INVALID_FORMAT', 'Data does not start with "%PDF-".');
    }
  }
}

export function mapPdfLoadError(error: unknown): CoreError {
  if (isCoreError(error)) {
    return error;
  }

  if (error instanceof RangeError) {
    return new CoreError('OUT_OF_MEMORY', error.message);
  }

  const name =
    error instanceof Error
      ? error.name
      : typeof error === 'object' && error !== null && 'name' in error
        ? String((error as { name: unknown }).name)
        : '';
  const message = error instanceof Error ? error.message : String(error);

  if (name === 'EncryptedPDFError' || /encrypted/i.test(message)) {
    return new CoreError(
      'PASSWORD_REQUIRED',
      'PDF is encrypted and requires a password.',
    );
  }

  return new CoreError('CORRUPTED', message || 'Unable to parse PDF document.');
}
