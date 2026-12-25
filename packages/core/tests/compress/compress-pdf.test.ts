import { PDFDocument, PDFName, StandardFonts } from 'pdf-lib';
import { describe, expect, it, vi } from 'vitest';
import {
  buildPdfFromRasterizedPages,
  calculateReductionPercent,
  compress,
  COMPRESS_PRESETS,
  compressPdf,
  inspectPdfForCompression,
} from '../../src';
import { createSamplePngBytes } from '../fixtures/image-factory';
import {
  createCorruptedPdfBytes,
  createEncryptedMockPdfBytes,
  createNonPdfBytes,
  createSamplePdf,
} from '../fixtures/pdf-factory';

/**
 * Tiny valid 1x1 JPEG bytes (for deterministic Node tests where canvas isn't available).
 */
function createTinyJpegBytes(): Uint8Array {
  return new Uint8Array([
    0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01,
    0x01, 0x01, 0x00, 0x48, 0x00, 0x48, 0x00, 0x00, 0xff, 0xdb, 0x00, 0x43,
    0x00, 0x03, 0x02, 0x02, 0x03, 0x02, 0x02, 0x03, 0x03, 0x03, 0x03, 0x04,
    0x03, 0x03, 0x04, 0x05, 0x08, 0x05, 0x05, 0x04, 0x04, 0x05, 0x0a, 0x07,
    0x07, 0x06, 0x08, 0x0c, 0x0a, 0x0c, 0x0c, 0x0b, 0x0a, 0x0b, 0x0b, 0x0d,
    0x0e, 0x12, 0x10, 0x0d, 0x0e, 0x11, 0x0e, 0x0b, 0x0b, 0x10, 0x16, 0x10,
    0x11, 0x13, 0x14, 0x15, 0x15, 0x15, 0x0c, 0x0f, 0x17, 0x18, 0x16, 0x14,
    0x18, 0x12, 0x14, 0x15, 0x14, 0xff, 0xc0, 0x00, 0x0b, 0x08, 0x00, 0x01,
    0x00, 0x01, 0x01, 0x01, 0x11, 0x00, 0xff, 0xc4, 0x00, 0x14, 0x00, 0x01,
    0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00,
    0x00, 0x00, 0x00, 0x09, 0xff, 0xc4, 0x00, 0x14, 0x10, 0x01, 0x00, 0x00,
    0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00,
    0x00, 0x00, 0xff, 0xda, 0x00, 0x08, 0x01, 0x01, 0x00, 0x00, 0x3f, 0x00,
    0xd2, 0xcf, 0x20, 0xff, 0xd9,
  ]);
}

async function createBloatedPdfWithMetadata(): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const page = doc.addPage([595, 842]);
  const font = await doc.embedFont(StandardFonts.Helvetica);
  page.drawText('OmniPDF Compression Test', { x: 40, y: 780, size: 16, font });

  const repeatedText = 'A'.repeat(20000);
  const rawMetaStream = doc.context.stream(new TextEncoder().encode(repeatedText), {
    Type: PDFName.of('Metadata'),
    Subtype: PDFName.of('XML'),
  });
  doc.catalog.set(PDFName.of('Metadata'), doc.context.register(rawMetaStream));

  const rawExtraStream = doc.context.stream(
    new TextEncoder().encode('OmniPDF redundant uncompressed stream '.repeat(400)),
  );
  doc.context.register(rawExtraStream);

  return doc.save({ useObjectStreams: false });
}

async function createPdfWithEmbeddedLargeRawImage(): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const page = doc.addPage([595, 842]);
  const font = await doc.embedFont(StandardFonts.Helvetica);
  page.drawText('Selectable heading text preserved in balanced mode', {
    x: 40,
    y: 780,
    size: 14,
    font,
  });

  // 120x120 uncompressed-like RGB image (43,200 bytes raw pixels, FlateDecode with noisy bytes)
  const width = 120;
  const height = 120;
  const rawPixels = new Uint8Array(width * height * 3);
  for (let i = 0; i < rawPixels.length; i++) {
    rawPixels[i] = (i * 73 + (i % 19) * 17) & 0xff;
  }

  const imageStream = doc.context.flateStream(rawPixels, {
    Type: PDFName.of('XObject'),
    Subtype: PDFName.of('Image'),
    Width: width,
    Height: height,
    ColorSpace: PDFName.of('DeviceRGB'),
    BitsPerComponent: 8,
  });
  const imageRef = doc.context.register(imageStream);
  page.node.setXObject(PDFName.of('Im1'), imageRef);

  return doc.save({ useObjectStreams: false });
}

async function createPdfWithDigitalSignatureField(): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.addPage([595, 842]);
  const sigDict = doc.context.obj({
    Type: 'Sig',
    Filter: 'Adobe.PPKLite',
    SubFilter: 'adbe.pkcs7.detached',
  });
  doc.context.register(sigDict);
  return doc.save();
}

describe('calculateReductionPercent', () => {
  it('returns accurate positive percentage rounded to 1 decimal', () => {
    expect(calculateReductionPercent(1000, 400)).toBe(60);
    expect(calculateReductionPercent(4800, 1920)).toBe(60);
    expect(calculateReductionPercent(1000, 666)).toBe(33.4);
  });

  it('never returns negative values when compressed >= original', () => {
    expect(calculateReductionPercent(1000, 1000)).toBe(0);
    expect(calculateReductionPercent(1000, 1200)).toBe(0);
    expect(calculateReductionPercent(0, 50)).toBe(0);
  });
});

describe('inspectPdfForCompression', () => {
  it('reports page count, byte length, image count, and signature flag', async () => {
    const imgPdf = await createPdfWithEmbeddedLargeRawImage();
    const info = await inspectPdfForCompression(imgPdf);

    expect(info.pageCount).toBe(1);
    expect(info.byteLength).toBe(imgPdf.byteLength);
    expect(info.embeddedImageCount).toBe(1);
    expect(info.hasDigitalSignature).toBe(false);
  });

  it('detects digital signature objects (UC-01-E6)', async () => {
    const signedPdf = await createPdfWithDigitalSignatureField();
    const info = await inspectPdfForCompression(signedPdf);

    expect(info.hasDigitalSignature).toBe(true);
  });

  it('validates input format, corruption, and encryption', async () => {
    await expect(inspectPdfForCompression(createNonPdfBytes())).rejects.toMatchObject({
      name: 'CoreError',
      code: 'INVALID_FORMAT',
    });
    await expect(inspectPdfForCompression(new Uint8Array(0))).rejects.toMatchObject({
      name: 'CoreError',
      code: 'CORRUPTED',
    });
    await expect(
      inspectPdfForCompression(createCorruptedPdfBytes()),
    ).rejects.toMatchObject({
      name: 'CoreError',
      code: 'CORRUPTED',
    });
    await expect(
      inspectPdfForCompression(createEncryptedMockPdfBytes()),
    ).rejects.toMatchObject({
      name: 'CoreError',
      code: 'PASSWORD_REQUIRED',
    });
  });
});

describe('UC-01 compressPdf', () => {
  it('exposes presets for light, balanced, and max levels', () => {
    expect(COMPRESS_PRESETS.light.recompressImages).toBe(false);
    expect(COMPRESS_PRESETS.balanced.recompressImages).toBe(true);
    expect(COMPRESS_PRESETS.max.rasterizePages).toBe(true);
  });

  it('light: strips bloated metadata and compresses uncompressed streams while preserving page count', async () => {
    const source = await createBloatedPdfWithMetadata();
    const snapshot = source.slice();

    const result = await compressPdf(source, 'light');

    expect(source).toEqual(snapshot); // BR-01: source never mutated
    expect(result.level).toBe('light');
    expect(result.alreadyOptimized).toBe(false);
    expect(result.compressedSize).toBeLessThan(result.originalSize);
    expect(result.reductionPercent).toBeGreaterThan(0);
    expect(result.pageCount).toBe(1);

    const reloaded = await PDFDocument.load(result.pdf);
    expect(reloaded.getPageCount()).toBe(1);
  });

  it('balanced (AC-01): recompresses embedded images when smaller and preserves page count', async () => {
    const source = await createPdfWithEmbeddedLargeRawImage();
    const tinyJpeg = createTinyJpegBytes();
    const onProgress = vi.fn();

    const result = await compressPdf(source, 'balanced', {
      onProgress,
      imageRecompressor: async (payload) => {
        expect(payload.kind).toBe('raw-pixels');
        return {
          bytes: tinyJpeg,
          width: payload.width,
          height: payload.height,
          format: 'jpeg',
        };
      },
    });

    expect(result.level).toBe('balanced');
    expect(result.imagesRecompressed).toBe(1);
    expect(result.alreadyOptimized).toBe(false);
    expect(result.compressedSize).toBeLessThan(result.originalSize);
    expect(result.reductionPercent).toBeGreaterThan(0);
    expect(result.pageCount).toBe(1);
    expect(onProgress).toHaveBeenCalled();

    const reloaded = await PDFDocument.load(result.pdf);
    expect(reloaded.getPageCount()).toBe(1);
  });

  it('balanced: skips replacing an image when recompressed bytes are not smaller', async () => {
    const doc = await PDFDocument.create();
    const page = doc.addPage([400, 400]);
    const png = await doc.embedPng(createSamplePngBytes(4, 4));
    page.drawImage(png, { x: 0, y: 0, width: 100, height: 100 });
    const source = await doc.save();

    const hugeBytes = new Uint8Array(source.byteLength + 5000);
    const result = await compressPdf(source, 'balanced', {
      imageRecompressor: async (payload) => ({
        bytes: hugeBytes,
        width: payload.width,
        height: payload.height,
        format: 'jpeg',
      }),
    });

    expect(result.imagesRecompressed).toBe(0);
    expect(result.alreadyOptimized).toBe(true);
    expect(result.reductionPercent).toBe(0);
    expect(result.compressedSize).toBe(result.originalSize);
  });

  it('max: rebuilds PDF from rasterized pages preserving page count and dimensions', async () => {
    const source = await createBloatedPdfWithMetadata();
    const tinyJpeg = createTinyJpegBytes();

    const result = await compressPdf(source, 'max', {
      pageRasterizer: async (_bytes, options) => {
        options.onProgress?.(1, 1);
        return [{ jpegBytes: tinyJpeg, pageWidth: 595, pageHeight: 842 }];
      },
    });

    expect(result.level).toBe('max');
    expect(result.pageCount).toBe(1);
    expect(result.alreadyOptimized).toBe(false);
    expect(result.compressedSize).toBeLessThan(result.originalSize);

    const reloaded = await PDFDocument.load(result.pdf);
    expect(reloaded.getPageCount()).toBe(1);
    expect(Math.round(reloaded.getPage(0).getWidth())).toBe(595);
    expect(Math.round(reloaded.getPage(0).getHeight())).toBe(842);
  });

  it('buildPdfFromRasterizedPages preserves multiple pages cleanly', async () => {
    const tinyJpeg = createTinyJpegBytes();
    const output = await buildPdfFromRasterizedPages([
      { jpegBytes: tinyJpeg, pageWidth: 595, pageHeight: 842 },
      { jpegBytes: tinyJpeg, pageWidth: 612, pageHeight: 792 },
    ]);

    const doc = await PDFDocument.load(output);
    expect(doc.getPageCount()).toBe(2);
    expect(Math.round(doc.getPage(1).getWidth())).toBe(612);
  });

  it('UC-01-A2: returns original bytes and reductionPercent=0 when already optimized', async () => {
    const tinySource = await createSamplePdf(1);
    const result = await compressPdf(tinySource, 'light');

    expect(result.alreadyOptimized).toBe(true);
    expect(result.reductionPercent).toBe(0);
    expect(result.compressedSize).toBe(tinySource.byteLength);
    expect(result.pdf).toEqual(tinySource);
  });

  it('SRS §7.4 contract: compress(pdf, level, options) returns Uint8Array', async () => {
    const source = await createBloatedPdfWithMetadata();
    const output = await compress(source, 'light');

    expect(output).toBeInstanceOf(Uint8Array);
    const reloaded = await PDFDocument.load(output);
    expect(reloaded.getPageCount()).toBe(1);
  });

  it('throws CANCELLED when AbortSignal is already aborted', async () => {
    const source = await createSamplePdf(2);
    const controller = new AbortController();
    controller.abort();

    await expect(
      compressPdf(source, 'light', { signal: controller.signal }),
    ).rejects.toMatchObject({
      name: 'CoreError',
      code: 'CANCELLED',
    });
  });
});
