import JSZip from 'jszip';
import { PDFDocument } from 'pdf-lib';
import { assertNotAborted, CoreError, isCoreError } from '../shared/errors';
import type {
  FailedImageInfo,
  ImageInputItem,
  ImageLayoutOptions,
  ImageNormalizer,
  ImagesToPdfJobOptions,
  ImagesToPdfResult,
  NormalizedImage,
  PdfPartOutput,
} from '../shared/types';
import {
  computePagePlacement,
  DEFAULT_BATCH_SIZE,
  DEFAULT_DESKTOP_OUTPUT_BUDGET_BYTES,
  formatPartFileName,
  QUALITY_PRESETS,
} from './layout';
import { validateImageBytes, validateImageFileMeta } from './validate-image';

function toBlob(source: Blob | Uint8Array, mimeType: string): Blob {
  if (source instanceof Blob) {
    return source;
  }
  const copy = new Uint8Array(source.byteLength);
  copy.set(source);
  return new Blob([copy], { type: mimeType });
}

async function readHeaderBytes(source: Blob | Uint8Array, length = 16): Promise<Uint8Array> {
  if (source instanceof Uint8Array) {
    return source.subarray(0, length);
  }
  const slice = source.slice(0, length);
  return new Uint8Array(await slice.arrayBuffer());
}

async function decodeBitmapWithFallback(
  blob: Blob,
  maxEdge: number,
  fileName: string,
): Promise<ImageBitmap> {
  try {
    return await createImageBitmap(blob, { imageOrientation: 'from-image' });
  } catch {
    // UC-03-E6: Retry decoding with downscale hints for oversized images.
    try {
      return await createImageBitmap(blob, {
        imageOrientation: 'from-image',
        resizeWidth: maxEdge,
        resizeQuality: 'medium',
      });
    } catch {
      throw new CoreError(
        'CORRUPTED',
        `Unable to decode image "${fileName}".`,
        { fileName },
      );
    }
  }
}

async function canvasToJpegBytes(
  canvas: OffscreenCanvas | HTMLCanvasElement,
  quality: number,
): Promise<Uint8Array> {
  if ('convertToBlob' in canvas && typeof canvas.convertToBlob === 'function') {
    const blob = await canvas.convertToBlob({ type: 'image/jpeg', quality });
    return new Uint8Array(await blob.arrayBuffer());
  }

  const htmlCanvas = canvas as HTMLCanvasElement;
  const blob = await new Promise<Blob>((resolve, reject) => {
    htmlCanvas.toBlob(
      (result) => {
        if (result) {
          resolve(result);
        } else {
          reject(new CoreError('CORRUPTED', 'Canvas failed to encode JPEG output.'));
        }
      },
      'image/jpeg',
      quality,
    );
  });
  return new Uint8Array(await blob.arrayBuffer());
}

/**
 * Browser/Worker image normalizer (UC-03):
 * - Validates metadata + magic bytes (rejects HEIC/GIF/0-byte/non-image).
 * - Decodes ONE image at a time with EXIF orientation applied (`imageOrientation: 'from-image'`).
 * - Rotates 0/90/180/270, scales down to `maxEdge`, fills white background, encodes JPEG.
 * - Immediately closes `ImageBitmap` and zeros canvas backing buffer in `finally`.
 */
export const normalizeImageInBrowser: ImageNormalizer = async (
  item: ImageInputItem,
  { quality, maxEdge },
): Promise<NormalizedImage> => {
  validateImageFileMeta(item.name, item.mimeType);
  const headerBytes = await readHeaderBytes(item.source, 16);
  const detectedMime = validateImageBytes(headerBytes, item.name);

  if (typeof createImageBitmap !== 'function') {
    throw new CoreError(
      'OUT_OF_MEMORY',
      'This browser does not support createImageBitmap.',
    );
  }

  const blob = toBlob(item.source, detectedMime);
  const bitmap = await decodeBitmapWithFallback(blob, maxEdge, item.name);

  const scale = Math.min(1, maxEdge / Math.max(bitmap.width, bitmap.height, 1));
  const targetWidth = Math.max(1, Math.round(bitmap.width * scale));
  const targetHeight = Math.max(1, Math.round(bitmap.height * scale));
  const swap = item.rotate % 180 !== 0;
  const canvasWidth = swap ? targetHeight : targetWidth;
  const canvasHeight = swap ? targetWidth : targetHeight;

  let canvas: OffscreenCanvas | HTMLCanvasElement;
  if (typeof OffscreenCanvas !== 'undefined') {
    canvas = new OffscreenCanvas(canvasWidth, canvasHeight);
  } else if (typeof document !== 'undefined') {
    const element = document.createElement('canvas');
    element.width = canvasWidth;
    element.height = canvasHeight;
    canvas = element;
  } else {
    bitmap.close();
    throw new CoreError(
      'OUT_OF_MEMORY',
      'No canvas backend available for image normalization.',
    );
  }

  try {
    const ctx = canvas.getContext('2d') as
      | OffscreenCanvasRenderingContext2D
      | CanvasRenderingContext2D
      | null;
    if (!ctx) {
      throw new CoreError('OUT_OF_MEMORY', 'Unable to acquire 2D canvas context.');
    }

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvasWidth, canvasHeight);
    ctx.translate(canvasWidth / 2, canvasHeight / 2);
    ctx.rotate((item.rotate * Math.PI) / 180);
    ctx.drawImage(bitmap, -targetWidth / 2, -targetHeight / 2, targetWidth, targetHeight);

    const bytes = await canvasToJpegBytes(canvas, quality);
    return {
      bytes,
      format: 'jpeg',
      width: canvasWidth,
      height: canvasHeight,
    };
  } finally {
    bitmap.close();
    canvas.width = 0;
    canvas.height = 0;
  }
};

function yieldToEventLoop(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

function toFailedImageInfo(item: ImageInputItem, error: unknown): FailedImageInfo {
  if (isCoreError(error)) {
    return {
      id: item.id,
      name: item.name,
      code: error.code,
      message: error.message,
    };
  }

  if (error instanceof RangeError) {
    return {
      id: item.id,
      name: item.name,
      code: 'OUT_OF_MEMORY',
      message: error.message,
    };
  }

  return {
    id: item.id,
    name: item.name,
    code: 'CORRUPTED',
    message: error instanceof Error ? error.message : 'Unable to process image.',
  };
}

/**
 * Sequential, batched Images-to-PDF converter with output byte budget splitting (UC-03).
 * Never uses `Promise.all` across images so peak decoding memory stays bounded.
 */
export async function imagesToPdf(
  items: readonly ImageInputItem[],
  options: ImageLayoutOptions,
  jobOptions?: ImagesToPdfJobOptions,
): Promise<ImagesToPdfResult> {
  assertNotAborted(jobOptions?.signal);

  if (items.length === 0) {
    throw new CoreError('NO_IMAGES_SELECTED', 'No images were selected.');
  }

  const preset = QUALITY_PRESETS[options.quality];
  const maxEdge = Math.max(200, options.maxEdge ?? preset.maxEdge);
  const budget = Math.max(
    1,
    options.outputBudgetBytes ?? DEFAULT_DESKTOP_OUTPUT_BUDGET_BYTES,
  );
  const batchSize = Math.max(1, options.batchSize ?? DEFAULT_BATCH_SIZE);
  const normalizer = jobOptions?.normalizer ?? normalizeImageInBrowser;

  const parts: PdfPartOutput[] = [];
  const failedItems: FailedImageInfo[] = [];

  let doc = await PDFDocument.create();
  let usedBytes = 0;
  let totalPages = 0;

  const flushCurrentDoc = async (): Promise<void> => {
    const pageCount = doc.getPageCount();
    if (pageCount === 0) {
      return;
    }

    const pdfBytes = await doc.save();
    const partNumber = parts.length + 1;
    const part: PdfPartOutput = {
      partNumber,
      fileName: formatPartFileName(partNumber),
      pdf: pdfBytes,
      pageCount,
      byteLength: pdfBytes.byteLength,
    };

    parts.push(part);
    await jobOptions?.onPartReady?.(part);

    // Replace document reference so GC can reclaim the previous part's memory.
    doc = await PDFDocument.create();
    usedBytes = 0;
  };

  for (let i = 0; i < items.length; i++) {
    assertNotAborted(jobOptions?.signal);
    const item = items[i]!;

    let normalized: NormalizedImage;
    try {
      normalized = await normalizer(item, {
        quality: preset.jpegQuality,
        maxEdge,
      });
    } catch (error) {
      if (isCoreError(error) && error.code === 'CANCELLED') {
        throw error;
      }

      if (options.skipFailedImages) {
        const failure = toFailedImageInfo(item, error);
        failedItems.push(failure);
        jobOptions?.onImageError?.(failure);
        jobOptions?.onProgress?.(i + 1, items.length);
        continue;
      }

      throw isCoreError(error)
        ? error
        : new CoreError('CORRUPTED', `Failed to process image "${item.name}".`, {
            fileName: item.name,
          });
    }

    if (doc.getPageCount() > 0 && usedBytes + normalized.bytes.byteLength > budget) {
      await flushCurrentDoc();
    }

    const embedded =
      normalized.format === 'png'
        ? await doc.embedPng(normalized.bytes)
        : await doc.embedJpg(normalized.bytes);

    const placement = computePagePlacement(
      normalized.width,
      normalized.height,
      options,
    );
    const page = doc.addPage([placement.pageWidth, placement.pageHeight]);
    page.drawImage(embedded, {
      x: placement.x,
      y: placement.y,
      width: placement.width,
      height: placement.height,
    });

    usedBytes += normalized.bytes.byteLength;
    totalPages += 1;

    jobOptions?.onProgress?.(i + 1, items.length);

    if ((i + 1) % batchSize === 0 && i + 1 < items.length) {
      await yieldToEventLoop();
    }
  }

  assertNotAborted(jobOptions?.signal);
  await flushCurrentDoc();

  if (parts.length === 0) {
    throw new CoreError(
      'CORRUPTED',
      'No valid images could be converted into a PDF.',
    );
  }

  return {
    parts,
    totalPages,
    failedItems,
  };
}

/**
 * Packages multiple generated PDF parts (`part-01.pdf`, `part-02.pdf`, ...)
 * into a single STORE-compressed ZIP archive for fast download.
 */
export async function packagePdfPartsToZip(
  parts: readonly PdfPartOutput[],
): Promise<Uint8Array> {
  if (parts.length === 0) {
    throw new CoreError('NO_IMAGES_SELECTED', 'No PDF parts available to archive.');
  }

  const archive = new JSZip();
  for (const part of parts) {
    archive.file(part.fileName, part.pdf, { compression: 'STORE' });
  }

  return archive.generateAsync({
    type: 'uint8array',
    compression: 'STORE',
  });
}
