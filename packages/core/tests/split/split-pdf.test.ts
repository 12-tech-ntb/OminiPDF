import JSZip from 'jszip';
import { PDFDocument } from 'pdf-lib';
import { describe, expect, it, vi } from 'vitest';
import {
  CoreError,
  extractPagesToPdf,
  getPdfPageCount,
  shouldWarnLargeSplit,
  split,
  SPLIT_ALL_PAGES_WARNING_THRESHOLD,
  splitEachPageToZip,
  splitPdf,
  splitRangesToZip,
  validatePdfFileMeta,
} from '../../src';
import {
  createCorruptedPdfBytes,
  createEncryptedMockPdfBytes,
  createNonPdfBytes,
  createSamplePdf,
  expectedPageWidth,
} from '../fixtures/pdf-factory';

describe('UC-02 Split PDF', () => {
  it('reads page count from a valid PDF', async () => {
    const pdf10 = await createSamplePdf(10);
    await expect(getPdfPageCount(pdf10)).resolves.toBe(10);
  });

  it('AC-01: extracts "1-3, 5" from a 10-page PDF into a 4-page PDF without mutating source', async () => {
    const pdf10 = await createSamplePdf(10);
    const sourceSnapshot = pdf10.slice();

    const result = await extractPagesToPdf(pdf10, '1-3, 5');

    expect(result.pageCount).toBe(4);
    expect(result.pages).toEqual([1, 2, 3, 5]);
    expect(pdf10).toEqual(sourceSnapshot);

    const outDoc = await PDFDocument.load(result.pdf);
    expect(outDoc.getPageCount()).toBe(4);
    expect(outDoc.getPages().map((page) => Math.round(page.getWidth()))).toEqual([
      expectedPageWidth(1),
      expectedPageWidth(2),
      expectedPageWidth(3),
      expectedPageWidth(5),
    ]);
  });

  it('BR-01: deduplicates and sorts overlapping/out-of-order selections ascending', async () => {
    const pdf10 = await createSamplePdf(10);

    const result = await extractPagesToPdf(pdf10, '5, 1-3, 2');

    expect(result.pageCount).toBe(4);
    expect(result.pages).toEqual([1, 2, 3, 5]);

    const outDoc = await PDFDocument.load(result.pdf);
    expect(outDoc.getPages().map((page) => Math.round(page.getWidth()))).toEqual([
      expectedPageWidth(1),
      expectedPageWidth(2),
      expectedPageWidth(3),
      expectedPageWidth(5),
    ]);
  });

  it('AC-02 & UC-02-A1: splits a 10-page PDF into a STORE-compressed ZIP with 10 individual PDFs', async () => {
    const pdf10 = await createSamplePdf(10);
    const onProgress = vi.fn();

    const result = await splitEachPageToZip(pdf10, { onProgress });

    expect(result.fileCount).toBe(10);
    expect(result.exceedsLargePageWarning).toBe(false);
    expect(result.fileNames).toEqual([
      'page-001.pdf',
      'page-002.pdf',
      'page-003.pdf',
      'page-004.pdf',
      'page-005.pdf',
      'page-006.pdf',
      'page-007.pdf',
      'page-008.pdf',
      'page-009.pdf',
      'page-010.pdf',
    ]);

    // Verify ZIP local file header compression method is STORE (0x0000) at byte offset 8..9
    expect(result.zip[0]).toBe(0x50); // 'P'
    expect(result.zip[1]).toBe(0x4b); // 'K'
    expect(result.zip[8]).toBe(0x00);
    expect(result.zip[9]).toBe(0x00);

    const loadedZip = await JSZip.loadAsync(result.zip);
    const zipEntries = Object.keys(loadedZip.files).sort();
    expect(zipEntries).toEqual(result.fileNames);

    for (let pageNumber = 1; pageNumber <= 10; pageNumber++) {
      const entry = loadedZip.file(result.fileNames[pageNumber - 1]!);
      expect(entry).not.toBeNull();
      const pageBytes = await entry!.async('uint8array');
      const pageDoc = await PDFDocument.load(pageBytes);
      expect(pageDoc.getPageCount()).toBe(1);
      expect(Math.round(pageDoc.getPage(0).getWidth())).toBe(
        expectedPageWidth(pageNumber),
      );
    }

    expect(onProgress).toHaveBeenCalledTimes(10);
    expect(onProgress).toHaveBeenLastCalledWith(10, 10);
  });

  it('UC-02-A3: splits "1-3, 5" into 2 PDFs inside a ZIP archive', async () => {
    const pdf10 = await createSamplePdf(10);

    const result = await splitRangesToZip(pdf10, '1-3, 5');

    expect(result.fileCount).toBe(2);
    expect(result.fileNames).toHaveLength(2);

    const loadedZip = await JSZip.loadAsync(result.zip);
    const firstBytes = await loadedZip.file(result.fileNames[0]!)!.async('uint8array');
    const secondBytes = await loadedZip.file(result.fileNames[1]!)!.async('uint8array');

    const firstDoc = await PDFDocument.load(firstBytes);
    const secondDoc = await PDFDocument.load(secondBytes);

    expect(firstDoc.getPageCount()).toBe(3);
    expect(firstDoc.getPages().map((page) => Math.round(page.getWidth()))).toEqual([
      expectedPageWidth(1),
      expectedPageWidth(2),
      expectedPageWidth(3),
    ]);

    expect(secondDoc.getPageCount()).toBe(1);
    expect(Math.round(secondDoc.getPage(0).getWidth())).toBe(expectedPageWidth(5));
  });

  it('SRS §7.4 contract: split(pdf, ranges, options) returns one PDF per range and reports progress', async () => {
    const pdf10 = await createSamplePdf(10);
    const onProgress = vi.fn();

    const outputs = await split(
      pdf10,
      [
        [1, 3],
        [5, 5],
      ],
      { onProgress },
    );

    expect(outputs).toHaveLength(2);

    const doc1 = await PDFDocument.load(outputs[0]!);
    const doc2 = await PDFDocument.load(outputs[1]!);

    expect(doc1.getPageCount()).toBe(3);
    expect(doc2.getPageCount()).toBe(1);
    expect(onProgress).toHaveBeenNthCalledWith(1, 1, 2);
    expect(onProgress).toHaveBeenNthCalledWith(2, 2, 2);
  });

  it('supports high-level splitPdf discriminated modes', async () => {
    const pdf10 = await createSamplePdf(10);

    const extractResult = await splitPdf(pdf10, {
      mode: 'extract',
      ranges: '1-2, 10',
    });
    expect(extractResult.mode).toBe('extract');
    if (extractResult.mode === 'extract') {
      expect(extractResult.pageCount).toBe(3);
    }

    const eachResult = await splitPdf(pdf10, { mode: 'each-page' });
    expect(eachResult.mode).toBe('each-page');
    if (eachResult.mode === 'each-page') {
      expect(eachResult.fileCount).toBe(10);
    }

    const rangesZipResult = await splitPdf(pdf10, {
      mode: 'per-range',
      ranges: '1-3, 5',
    });
    expect(rangesZipResult.mode).toBe('per-range');
    if (rangesZipResult.mode === 'per-range') {
      expect(rangesZipResult.fileCount).toBe(2);
    }
  });

  it('throws CANCELLED when AbortSignal is already aborted', async () => {
    const pdf10 = await createSamplePdf(10);
    const controller = new AbortController();
    controller.abort();

    await expect(
      extractPagesToPdf(pdf10, '1-2', { signal: controller.signal }),
    ).rejects.toMatchObject({
      name: 'CoreError',
      code: 'CANCELLED',
    });
  });

  it('BR-02: exposes 500-page warning threshold', () => {
    expect(SPLIT_ALL_PAGES_WARNING_THRESHOLD).toBe(500);
    expect(shouldWarnLargeSplit(500)).toBe(false);
    expect(shouldWarnLargeSplit(501)).toBe(true);
  });

  it('UC-02-E1: rejects non-PDF bytes and invalid file metadata with INVALID_FORMAT', async () => {
    expect(() => validatePdfFileMeta('notes.txt', 'text/plain')).toThrow(CoreError);
    try {
      validatePdfFileMeta('notes.txt', 'text/plain');
    } catch (error) {
      expect((error as CoreError).code).toBe('INVALID_FORMAT');
    }

    expect(() => validatePdfFileMeta('doc.pdf', 'application/pdf')).not.toThrow();

    await expect(getPdfPageCount(createNonPdfBytes())).rejects.toMatchObject({
      name: 'CoreError',
      code: 'INVALID_FORMAT',
    });
  });

  it('UC-02-E2: rejects empty and corrupted PDFs with CORRUPTED', async () => {
    await expect(getPdfPageCount(new Uint8Array(0))).rejects.toMatchObject({
      name: 'CoreError',
      code: 'CORRUPTED',
    });

    await expect(getPdfPageCount(createCorruptedPdfBytes())).rejects.toMatchObject({
      name: 'CoreError',
      code: 'CORRUPTED',
    });
  });

  it('UC-02-E5: maps encrypted PDFs to PASSWORD_REQUIRED', async () => {
    const encryptedBytes = createEncryptedMockPdfBytes();

    await expect(getPdfPageCount(encryptedBytes)).rejects.toMatchObject({
      name: 'CoreError',
      code: 'PASSWORD_REQUIRED',
    });
  });

  it('UC-02-E6 & E7: rejects invalid or empty ranges during split operations', async () => {
    const pdf10 = await createSamplePdf(10);

    await expect(extractPagesToPdf(pdf10, '5-2')).rejects.toMatchObject({
      name: 'CoreError',
      code: 'INVALID_PAGE_RANGE',
    });

    await expect(extractPagesToPdf(pdf10, '')).rejects.toMatchObject({
      name: 'CoreError',
      code: 'NO_PAGES_SELECTED',
    });

    await expect(extractPagesToPdf(pdf10, [])).rejects.toMatchObject({
      name: 'CoreError',
      code: 'NO_PAGES_SELECTED',
    });
  });
});
