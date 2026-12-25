import {
  decodePDFRawStream,
  PDFDict,
  PDFDocument,
  PDFName,
  PDFNumber,
  PDFRawStream,
  type PDFRef,
} from 'pdf-lib';
import { assertNotAborted, CoreError } from '../shared/errors';
import type {
  CompressLevel,
  CompressPdfInspection,
  CompressPdfOptions,
  CompressPdfResult,
  EmbeddedImagePayload,
  JobOptions,
  RasterizedPage,
} from '../shared/types';
import { mapPdfLoadError, validatePdfBytes } from '../shared/validate';
import { calculateReductionPercent, COMPRESS_PRESETS } from './compress-config';
import { recompressImageInBrowser } from './recompress-image';

const MIN_STREAM_BYTES_TO_COMPRESS = 64;

function isImageStream(dict: PDFDict): boolean {
  const subtype = dict.get(PDFName.of('Subtype'));
  return subtype === PDFName.of('Image');
}

function isSignatureDict(dict: PDFDict): boolean {
  const type = dict.get(PDFName.of('Type'));
  const fieldType = dict.get(PDFName.of('FT'));
  return (
    type === PDFName.of('Sig') ||
    fieldType === PDFName.of('Sig') ||
    dict.has(PDFName.of('ByteRange'))
  );
}

async function loadPdfDocument(bytes: Uint8Array): Promise<PDFDocument> {
  validatePdfBytes(bytes);
  try {
    const doc = await PDFDocument.load(bytes, { updateMetadata: false });
    doc.getPageCount();
    return doc;
  } catch (error) {
    throw mapPdfLoadError(error);
  }
}

export async function inspectPdfForCompression(
  pdf: Uint8Array,
): Promise<CompressPdfInspection> {
  const doc = await loadPdfDocument(pdf);
  let hasDigitalSignature = false;
  let embeddedImageCount = 0;

  for (const [, obj] of doc.context.enumerateIndirectObjects()) {
    if (obj instanceof PDFRawStream) {
      if (isImageStream(obj.dict)) {
        embeddedImageCount += 1;
      }
    } else if (obj instanceof PDFDict) {
      if (isSignatureDict(obj)) {
        hasDigitalSignature = true;
      }
    }
  }

  return {
    pageCount: doc.getPageCount(),
    byteLength: pdf.byteLength,
    hasDigitalSignature,
    embeddedImageCount,
  };
}

function getNumericEntry(dict: PDFDict, key: string): number | null {
  const obj = dict.get(PDFName.of(key));
  if (obj instanceof PDFNumber) {
    return obj.asNumber();
  }
  return null;
}

function extractImagePayload(stream: PDFRawStream): EmbeddedImagePayload | null {
  const dict = stream.dict;

  // Skip masks / soft-masked images to preserve transparency safely.
  if (dict.has(PDFName.of('SMask')) || dict.has(PDFName.of('Mask'))) {
    return null;
  }
  const imageMask = dict.get(PDFName.of('ImageMask'));
  if (imageMask && imageMask.toString() === 'true') {
    return null;
  }

  const width = getNumericEntry(dict, 'Width');
  const height = getNumericEntry(dict, 'Height');
  if (!width || !height || width < 1 || height < 1) {
    return null;
  }

  const filter = dict.get(PDFName.of('Filter'));
  if (filter === PDFName.of('DCTDecode')) {
    return {
      kind: 'jpeg',
      bytes: stream.contents,
      width,
      height,
    };
  }

  if (filter === PDFName.of('FlateDecode')) {
    const bpc = getNumericEntry(dict, 'BitsPerComponent') ?? 8;
    if (bpc !== 8) {
      return null;
    }

    const colorSpace = dict.get(PDFName.of('ColorSpace'));
    let channels: 1 | 3 | null = null;
    if (colorSpace === PDFName.of('DeviceRGB')) {
      channels = 3;
    } else if (colorSpace === PDFName.of('DeviceGray')) {
      channels = 1;
    }

    if (!channels) {
      return null;
    }

    try {
      const decoded = decodePDFRawStream(stream).decode();
      if (decoded.byteLength < width * height * channels) {
        return null;
      }
      return {
        kind: 'raw-pixels',
        pixels: decoded,
        width,
        height,
        channels,
      };
    } catch {
      return null;
    }
  }

  return null;
}

function optimizeStreamsAndMetadata(
  doc: PDFDocument,
  stripMetadata: boolean,
): void {
  if (stripMetadata && doc.catalog.has(PDFName.of('Metadata'))) {
    const metadataEntry = doc.catalog.get(PDFName.of('Metadata'));
    doc.catalog.delete(PDFName.of('Metadata'));
    if (metadataEntry && 'objectNumber' in metadataEntry) {
      doc.context.delete(metadataEntry as PDFRef);
    }
  }

  const entries = doc.context.enumerateIndirectObjects();
  for (const [ref, obj] of entries) {
    if (!(obj instanceof PDFRawStream)) {
      continue;
    }
    if (isImageStream(obj.dict)) {
      continue;
    }
    if (obj.dict.has(PDFName.of('Filter'))) {
      continue;
    }
    if (obj.contents.byteLength < MIN_STREAM_BYTES_TO_COMPRESS) {
      continue;
    }

    const compressedStream = doc.context.flateStream(obj.contents);
    if (compressedStream.contents.byteLength < obj.contents.byteLength) {
      const updatedDict = obj.dict.clone(doc.context);
      updatedDict.set(PDFName.of('Filter'), PDFName.of('FlateDecode'));
      updatedDict.set(
        PDFName.of('Length'),
        PDFNumber.of(compressedStream.contents.byteLength),
      );
      doc.context.assign(ref, PDFRawStream.of(updatedDict, compressedStream.contents));
    }
  }
}

export async function buildPdfFromRasterizedPages(
  pages: readonly RasterizedPage[],
  options?: JobOptions,
): Promise<Uint8Array> {
  assertNotAborted(options?.signal);
  if (pages.length === 0) {
    throw new CoreError('CORRUPTED', 'No rasterized pages provided.');
  }

  const doc = await PDFDocument.create({ updateMetadata: false });
  for (let i = 0; i < pages.length; i++) {
    assertNotAborted(options?.signal);
    const pageInfo = pages[i]!;
    const embedded = await doc.embedJpg(pageInfo.jpegBytes);
    const page = doc.addPage([pageInfo.pageWidth, pageInfo.pageHeight]);
    page.drawImage(embedded, {
      x: 0,
      y: 0,
      width: pageInfo.pageWidth,
      height: pageInfo.pageHeight,
    });
    options?.onProgress?.(i + 1, pages.length);
  }

  assertNotAborted(options?.signal);
  return doc.save({
    useObjectStreams: true,
    objectsPerTick: Infinity,
    updateFieldAppearances: false,
  });
}

function finalizeResult(
  originalPdf: Uint8Array,
  candidatePdf: Uint8Array,
  level: CompressLevel,
  pageCount: number,
  imagesRecompressed: number,
): CompressPdfResult {
  const originalSize = originalPdf.byteLength;
  const compressedSize = candidatePdf.byteLength;

  if (compressedSize >= originalSize) {
    return {
      pdf: originalPdf.slice(),
      level,
      originalSize,
      compressedSize: originalSize,
      reductionPercent: 0,
      alreadyOptimized: true,
      pageCount,
      imagesRecompressed: 0,
    };
  }

  return {
    pdf: candidatePdf,
    level,
    originalSize,
    compressedSize,
    reductionPercent: calculateReductionPercent(originalSize, compressedSize),
    alreadyOptimized: false,
    pageCount,
    imagesRecompressed,
  };
}

/**
 * Compresses a PDF completely client-side using 3 strategies per SRS §4.1:
 * - `light`: structural optimization (strip metadata, compress raw streams, object streams).
 * - `balanced`: `light` + embedded image recompression preserving selectable text.
 * - `max`: rebuilds PDF from rasterized JPEG pages (loses selectable text/links/forms).
 */
export async function compressPdf(
  pdf: Uint8Array,
  level: CompressLevel,
  options?: CompressPdfOptions,
): Promise<CompressPdfResult> {
  assertNotAborted(options?.signal);
  const preset = COMPRESS_PRESETS[level];
  const sourceDoc = await loadPdfDocument(pdf);
  const pageCount = sourceDoc.getPageCount();

  if (level === 'max') {
    let rasterPages: readonly RasterizedPage[];
    if (options?.preRasterizedPages) {
      rasterPages = options.preRasterizedPages;
    } else if (options?.pageRasterizer) {
      rasterPages = await options.pageRasterizer(pdf, {
        dpi: preset.rasterDpi ?? 105,
        quality: preset.rasterQuality ?? 0.55,
        signal: options.signal,
        onProgress: options.onProgress,
      });
    } else {
      throw new CoreError(
        'CORRUPTED',
        'Max compression requires a pageRasterizer or preRasterizedPages.',
      );
    }

    assertNotAborted(options?.signal);
    const rebuiltBytes = await buildPdfFromRasterizedPages(rasterPages, {
      signal: options?.signal,
    });

    const verifiedDoc = await loadPdfDocument(rebuiltBytes);
    if (verifiedDoc.getPageCount() !== pageCount) {
      throw new CoreError(
        'CORRUPTED',
        'Compressed PDF page count does not match original document.',
      );
    }

    return finalizeResult(pdf, rebuiltBytes, level, pageCount, pageCount);
  }

  let imagesRecompressed = 0;

  if (preset.recompressImages) {
    const recompressor = options?.imageRecompressor ?? recompressImageInBrowser;
    const imageEntries: Array<{ ref: PDFRef; stream: PDFRawStream }> = [];

    for (const [ref, obj] of sourceDoc.context.enumerateIndirectObjects()) {
      if (obj instanceof PDFRawStream && isImageStream(obj.dict)) {
        imageEntries.push({ ref, stream: obj });
      }
    }

    const totalWork = Math.max(1, imageEntries.length + 1);
    for (let i = 0; i < imageEntries.length; i++) {
      assertNotAborted(options?.signal);
      const entry = imageEntries[i]!;
      const payload = extractImagePayload(entry.stream);

      if (payload) {
        const recompressed = await recompressor(payload, {
          quality: preset.imageQuality ?? 0.72,
          maxEdge: preset.imageMaxEdge ?? 1400,
        });

        if (
          recompressed &&
          recompressed.bytes.byteLength < entry.stream.contents.byteLength
        ) {
          const newDict = sourceDoc.context.obj({
            Type: 'XObject',
            Subtype: 'Image',
            Width: recompressed.width,
            Height: recompressed.height,
            ColorSpace: 'DeviceRGB',
            BitsPerComponent: 8,
            Filter: 'DCTDecode',
            Length: recompressed.bytes.byteLength,
          });
          sourceDoc.context.assign(
            entry.ref,
            PDFRawStream.of(newDict, recompressed.bytes),
          );
          imagesRecompressed += 1;
        }
      }

      options?.onProgress?.(i + 1, totalWork);
    }

    optimizeStreamsAndMetadata(sourceDoc, options?.stripMetadata ?? preset.stripMetadata);
    assertNotAborted(options?.signal);
    const savedBytes = await sourceDoc.save({
      useObjectStreams: true,
      objectsPerTick: Infinity,
      updateFieldAppearances: false,
    });
    options?.onProgress?.(totalWork, totalWork);

    const verifiedDoc = await loadPdfDocument(savedBytes);
    if (verifiedDoc.getPageCount() !== pageCount) {
      throw new CoreError(
        'CORRUPTED',
        'Compressed PDF page count does not match original document.',
      );
    }

    return finalizeResult(pdf, savedBytes, level, pageCount, imagesRecompressed);
  }

  // Light mode
  options?.onProgress?.(0, 1);
  optimizeStreamsAndMetadata(sourceDoc, options?.stripMetadata ?? preset.stripMetadata);
  assertNotAborted(options?.signal);

  const savedBytes = await sourceDoc.save({
    useObjectStreams: true,
    objectsPerTick: Infinity,
    updateFieldAppearances: false,
  });
  options?.onProgress?.(1, 1);

  const verifiedDoc = await loadPdfDocument(savedBytes);
  if (verifiedDoc.getPageCount() !== pageCount) {
    throw new CoreError(
      'CORRUPTED',
      'Compressed PDF page count does not match original document.',
    );
  }

  return finalizeResult(pdf, savedBytes, level, pageCount, 0);
}

/**
 * SRS §7.4 contract wrapper returning compressed PDF bytes directly.
 */
export async function compress(
  pdf: Uint8Array,
  level: CompressLevel,
  options?: JobOptions,
): Promise<Uint8Array> {
  const result = await compressPdf(pdf, level, options);
  return result.pdf;
}
