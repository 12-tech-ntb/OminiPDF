import { PDFDocument } from 'pdf-lib';

/**
 * Creates a valid multi-page PDF where each 1-based page `i` has unique
 * dimensions (width = 200 + i * 10, height = 300 + i * 10) so tests can
 * verify exact page identity after splitting.
 */
export async function createSamplePdf(pageCount: number): Promise<Uint8Array> {
  const doc = await PDFDocument.create();

  for (let pageNumber = 1; pageNumber <= pageCount; pageNumber++) {
    doc.addPage([200 + pageNumber * 10, 300 + pageNumber * 10]);
  }

  return doc.save();
}

export function expectedPageWidth(pageNumber: number): number {
  return 200 + pageNumber * 10;
}

export function expectedPageHeight(pageNumber: number): number {
  return 300 + pageNumber * 10;
}

export function createCorruptedPdfBytes(): Uint8Array {
  return new TextEncoder().encode('%PDF-1.7\nnot-valid-xref-garbage');
}

export function createNonPdfBytes(): Uint8Array {
  // PNG magic header followed by dummy bytes
  return new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00]);
}

/**
 * Minimal PDF structure containing an `/Encrypt` entry in the trailer
 * so `pdf-lib` reliably throws `EncryptedPDFError`.
 */
export function createEncryptedMockPdfBytes(): Uint8Array {
  const pdf = [
    '%PDF-1.4',
    '1 0 obj',
    '<< /Type /Catalog /Pages 2 0 R >>',
    'endobj',
    '2 0 obj',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    'endobj',
    '3 0 obj',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 200 200] >>',
    'endobj',
    '4 0 obj',
    '<< /Filter /Standard /V 1 /R 2 /O (abc) /U (def) /P -4 >>',
    'endobj',
    'trailer',
    '<< /Size 5 /Root 1 0 R /Encrypt 4 0 R >>',
    '%%EOF',
  ].join('\n');

  return new TextEncoder().encode(pdf);
}
