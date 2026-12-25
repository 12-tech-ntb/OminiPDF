import JSZip from 'jszip';
import { PDFDocument } from 'pdf-lib';
import { describe, expect, it, vi } from 'vitest';
import {
  CoreError,
  imagesToPdf,
  packagePdfPartsToZip,
  type ImageInputItem,
  type ImageNormalizer,
} from '../../src';
import {
  createPlainTextBytes,
  createSamplePngBytes,
} from '../fixtures/image-factory';

function makePngNormalizer(): ImageNormalizer {
  const dimensionMap: Record<string, [number, number]> = {
    '1': [120, 80],
    '2': [90, 150],
    '3': [200, 100],
    '4': [160, 120],
  };

  return async (item) => {
    if (!(item.source instanceof Uint8Array)) {
      throw new CoreError('CORRUPTED', 'Expected Uint8Array source in test.');
    }
    const [width, height] = dimensionMap[item.id] ?? [100, 100];
    const swap = item.rotate % 180 !== 0;
    return {
      bytes: item.source,
      format: 'png',
      width: swap ? height : width,
      height: swap ? width : height,
    };
  };
}

describe('imagesToPdf (UC-03)', () => {
  it('AC-03: creates a single PDF matching exact input order and rotation', async () => {
    const items: ImageInputItem[] = [
      { id: '1', name: 'first.png', mimeType: 'image/png', rotate: 0, source: createSamplePngBytes(120, 80) },
      { id: '2', name: 'second.png', mimeType: 'image/png', rotate: 90, source: createSamplePngBytes(90, 150) },
      { id: '3', name: 'third.png', mimeType: 'image/png', rotate: 0, source: createSamplePngBytes(200, 100) },
    ];
    const onProgress = vi.fn();

    const result = await imagesToPdf(
      items,
      {
        pageSize: 'fit',
        orientation: 'auto',
        margin: 'none',
        quality: 'balanced',
      },
      {
        normalizer: makePngNormalizer(),
        onProgress,
      },
    );

    expect(result.parts).toHaveLength(1);
    expect(result.totalPages).toBe(3);
    expect(result.failedItems).toEqual([]);
    expect(result.parts[0]!.fileName).toBe('part-01.pdf');

    const doc = await PDFDocument.load(result.parts[0]!.pdf);
    expect(doc.getPageCount()).toBe(3);
    expect(
      doc.getPages().map((page) => [Math.round(page.getWidth()), Math.round(page.getHeight())]),
    ).toEqual([
      [120, 80],
      [150, 90], // rotated 90°
      [200, 100],
    ]);

    expect(onProgress).toHaveBeenCalledTimes(3);
    expect(onProgress).toHaveBeenNthCalledWith(1, 1, 3);
    expect(onProgress).toHaveBeenNthCalledWith(3, 3, 3);
  });

  it('UC-03-A3: splits output into part-01.pdf, part-02.pdf... when outputBudgetBytes is exceeded', async () => {
    const img1 = createSamplePngBytes(120, 80);
    const img2 = createSamplePngBytes(90, 150);
    const img3 = createSamplePngBytes(200, 100);
    const items: ImageInputItem[] = [
      { id: '1', name: '1.png', mimeType: 'image/png', rotate: 0, source: img1 },
      { id: '2', name: '2.png', mimeType: 'image/png', rotate: 0, source: img2 },
      { id: '3', name: '3.png', mimeType: 'image/png', rotate: 0, source: img3 },
    ];
    const tinyBudget = Math.max(img1.byteLength, img2.byteLength, img3.byteLength);

    const onPartReady = vi.fn();
    const result = await imagesToPdf(
      items,
      {
        pageSize: 'fit',
        orientation: 'auto',
        margin: 'none',
        quality: 'balanced',
        outputBudgetBytes: tinyBudget,
        batchSize: 1,
      },
      {
        normalizer: makePngNormalizer(),
        onPartReady,
      },
    );

    expect(result.parts.length).toBeGreaterThanOrEqual(2);
    expect(result.totalPages).toBe(3);
    expect(onPartReady).toHaveBeenCalledTimes(result.parts.length);
    expect(result.parts[0]!.fileName).toBe('part-01.pdf');
    expect(result.parts[1]!.fileName).toBe('part-02.pdf');

    let countedPages = 0;
    for (const part of result.parts) {
      const doc = await PDFDocument.load(part.pdf);
      expect(doc.getPageCount()).toBe(part.pageCount);
      countedPages += doc.getPageCount();
    }
    expect(countedPages).toBe(3);

    const zipBytes = await packagePdfPartsToZip(result.parts);
    const loadedZip = await JSZip.loadAsync(zipBytes);
    expect(Object.keys(loadedZip.files).sort()).toEqual(
      result.parts.map((part) => part.fileName).sort(),
    );
  });

  it('UC-03-E5: skips broken images when skipFailedImages is true without aborting valid images', async () => {
    const items: ImageInputItem[] = [
      { id: '1', name: 'good-1.png', mimeType: 'image/png', rotate: 0, source: createSamplePngBytes(120, 80) },
      { id: 'bad', name: 'broken.png', mimeType: 'image/png', rotate: 0, source: createPlainTextBytes() },
      { id: '3', name: 'good-2.png', mimeType: 'image/png', rotate: 0, source: createSamplePngBytes(200, 100) },
    ];
    const onImageError = vi.fn();
    const baseNormalizer = makePngNormalizer();

    const result = await imagesToPdf(
      items,
      {
        pageSize: 'fit',
        orientation: 'auto',
        margin: 'none',
        quality: 'balanced',
        skipFailedImages: true,
      },
      {
        normalizer: async (item, opts) => {
          if (item.id === 'bad') {
            throw new CoreError('CORRUPTED', 'Cannot decode broken.png');
          }
          return baseNormalizer(item, opts);
        },
        onImageError,
      },
    );

    expect(result.totalPages).toBe(2);
    expect(result.failedItems).toHaveLength(1);
    expect(result.failedItems[0]).toMatchObject({
      id: 'bad',
      name: 'broken.png',
      code: 'CORRUPTED',
    });
    expect(onImageError).toHaveBeenCalledTimes(1);
  });

  it('throws NO_IMAGES_SELECTED when items array is empty', async () => {
    await expect(
      imagesToPdf([], {
        pageSize: 'a4',
        orientation: 'auto',
        margin: 'small',
        quality: 'balanced',
      }),
    ).rejects.toMatchObject({
      name: 'CoreError',
      code: 'NO_IMAGES_SELECTED',
    });
  });

  it('throws CANCELLED when AbortSignal is already aborted', async () => {
    const controller = new AbortController();
    controller.abort();

    await expect(
      imagesToPdf(
        [{ id: '1', name: 'a.png', mimeType: 'image/png', rotate: 0, source: createSamplePngBytes(10, 10) }],
        {
          pageSize: 'a4',
          orientation: 'auto',
          margin: 'none',
          quality: 'balanced',
        },
        {
          signal: controller.signal,
          normalizer: makePngNormalizer(),
        },
      ),
    ).rejects.toMatchObject({
      name: 'CoreError',
      code: 'CANCELLED',
    });
  });
});
