import JSZip from 'jszip';
import { PDFDocument } from 'pdf-lib';
import { assertNotAborted, CoreError } from '../shared/errors';
import type {
  ExtractPdfResult,
  JobOptions,
  PageRange,
  SplitPdfRequest,
  SplitPdfResult,
  SplitZipOptions,
  SplitZipResult,
} from '../shared/types';
import { mapPdfLoadError, validatePdfBytes } from '../shared/validate';
import {
  expandPageRanges,
  parsePageRanges,
  validatePageRangeTuples,
} from './range-parser';

/** UC-02 BR-02: warn before splitting PDFs larger than 500 pages into individual files. */
export const SPLIT_ALL_PAGES_WARNING_THRESHOLD = 500;

export function shouldWarnLargeSplit(pageCount: number): boolean {
  return pageCount > SPLIT_ALL_PAGES_WARNING_THRESHOLD;
}

async function loadPdfDocument(bytes: Uint8Array): Promise<PDFDocument> {
  validatePdfBytes(bytes);
  try {
    const doc = await PDFDocument.load(bytes);
    // Access page count during load so malformed PDFs missing a catalog/Pages
    // tree are mapped to CoreError('CORRUPTED') instead of leaking TypeError.
    doc.getPageCount();
    return doc;
  } catch (error) {
    throw mapPdfLoadError(error);
  }
}

async function copyPagesToNewPdf(
  sourceDoc: PDFDocument,
  oneBasedPages: readonly number[],
): Promise<Uint8Array> {
  const targetDoc = await PDFDocument.create();
  const zeroBasedIndices = oneBasedPages.map((page) => page - 1);
  const copiedPages = await targetDoc.copyPages(sourceDoc, zeroBasedIndices);

  for (const page of copiedPages) {
    targetDoc.addPage(page);
  }

  return targetDoc.save();
}

function formatPaddedNumber(value: number, total: number): string {
  const width = Math.max(3, String(total).length);
  return String(value).padStart(width, '0');
}

export async function getPdfPageCount(pdf: Uint8Array): Promise<number> {
  const doc = await loadPdfDocument(pdf);
  return doc.getPageCount();
}

/**
 * SRS §7.4 contract: splits `pdf` into one PDF `Uint8Array` per `[start, end]` range.
 */
export async function split(
  pdf: Uint8Array,
  ranges: readonly PageRange[],
  options?: JobOptions,
): Promise<Uint8Array[]> {
  assertNotAborted(options?.signal);
  const sourceDoc = await loadPdfDocument(pdf);
  const totalPages = sourceDoc.getPageCount();
  const validRanges = validatePageRangeTuples(ranges, totalPages);

  const outputs: Uint8Array[] = [];
  for (let i = 0; i < validRanges.length; i++) {
    assertNotAborted(options?.signal);
    const [start, end] = validRanges[i]!;
    const pageNumbers: number[] = [];
    for (let page = start; page <= end; page++) {
      pageNumbers.push(page);
    }

    outputs.push(await copyPagesToNewPdf(sourceDoc, pageNumbers));
    options?.onProgress?.(i + 1, validRanges.length);
  }

  return outputs;
}

function normalizeSelectedPages(
  selection: string | readonly number[] | readonly PageRange[],
  totalPages: number,
): number[] {
  if (typeof selection === 'string') {
    return expandPageRanges(selection, totalPages);
  }

  if (selection.length === 0) {
    throw new CoreError('NO_PAGES_SELECTED', 'No pages were selected.');
  }

  if (Array.isArray(selection[0])) {
    return expandPageRanges(selection as readonly PageRange[], totalPages);
  }

  const numberList = selection as readonly number[];
  const uniquePages = new Set<number>();
  for (const page of numberList) {
    if (!Number.isInteger(page) || page < 1 || page > totalPages) {
      throw new CoreError(
        'INVALID_PAGE_RANGE',
        `Page ${page} is out of bounds (1-${totalPages}).`,
        { page, totalPages },
      );
    }
    uniquePages.add(page);
  }

  return Array.from(uniquePages).sort((a, b) => a - b);
}

/**
 * Extracts selected pages into a single new PDF (unique, ascending per UC-02 BR-01).
 */
export async function extractPagesToPdf(
  pdf: Uint8Array,
  selection: string | readonly number[] | readonly PageRange[],
  options?: JobOptions,
): Promise<ExtractPdfResult> {
  assertNotAborted(options?.signal);
  const sourceDoc = await loadPdfDocument(pdf);
  const totalPages = sourceDoc.getPageCount();
  const pages = normalizeSelectedPages(selection, totalPages);

  options?.onProgress?.(0, 1);
  assertNotAborted(options?.signal);

  const output = await copyPagesToNewPdf(sourceDoc, pages);
  options?.onProgress?.(1, 1);

  return {
    pdf: output,
    pageCount: pages.length,
    pages,
  };
}

/**
 * UC-02-A1: splits every page of the PDF into individual PDFs (`page-001.pdf`, ...)
 * packaged in a ZIP archive using `STORE` compression for speed.
 */
export async function splitEachPageToZip(
  pdf: Uint8Array,
  options?: SplitZipOptions,
): Promise<SplitZipResult> {
  assertNotAborted(options?.signal);
  const sourceDoc = await loadPdfDocument(pdf);
  const totalPages = sourceDoc.getPageCount();
  const prefix = options?.filePrefix?.trim() || 'page';

  const archive = new JSZip();
  const fileNames: string[] = [];

  for (let pageNumber = 1; pageNumber <= totalPages; pageNumber++) {
    assertNotAborted(options?.signal);
    const fileName = `${prefix}-${formatPaddedNumber(pageNumber, totalPages)}.pdf`;
    const singlePagePdf = await copyPagesToNewPdf(sourceDoc, [pageNumber]);
    archive.file(fileName, singlePagePdf, { compression: 'STORE' });
    fileNames.push(fileName);
    options?.onProgress?.(pageNumber, totalPages);
  }

  assertNotAborted(options?.signal);
  const zipBytes = await archive.generateAsync({
    type: 'uint8array',
    compression: 'STORE',
  });

  return {
    zip: zipBytes,
    fileCount: fileNames.length,
    fileNames,
    exceedsLargePageWarning: shouldWarnLargeSplit(totalPages),
  };
}

/**
 * UC-02-A3: splits each range segment (e.g. `"1-3, 5"` -> 2 PDFs) into a `STORE` ZIP archive.
 */
export async function splitRangesToZip(
  pdf: Uint8Array,
  ranges: string | readonly PageRange[],
  options?: SplitZipOptions,
): Promise<SplitZipResult> {
  assertNotAborted(options?.signal);
  const sourceDoc = await loadPdfDocument(pdf);
  const totalPages = sourceDoc.getPageCount();
  const validRanges =
    typeof ranges === 'string'
      ? parsePageRanges(ranges, totalPages)
      : validatePageRangeTuples(ranges, totalPages);

  const prefix = options?.filePrefix?.trim() || 'part';
  const archive = new JSZip();
  const fileNames: string[] = [];

  for (let i = 0; i < validRanges.length; i++) {
    assertNotAborted(options?.signal);
    const [start, end] = validRanges[i]!;
    const pageNumbers: number[] = [];
    for (let page = start; page <= end; page++) {
      pageNumbers.push(page);
    }

    const rangeLabel = start === end ? `${start}` : `${start}-${end}`;
    const fileName = `${prefix}-${formatPaddedNumber(i + 1, validRanges.length)}-pages-${rangeLabel}.pdf`;
    const rangePdf = await copyPagesToNewPdf(sourceDoc, pageNumbers);
    archive.file(fileName, rangePdf, { compression: 'STORE' });
    fileNames.push(fileName);
    options?.onProgress?.(i + 1, validRanges.length);
  }

  assertNotAborted(options?.signal);
  const zipBytes = await archive.generateAsync({
    type: 'uint8array',
    compression: 'STORE',
  });

  return {
    zip: zipBytes,
    fileCount: fileNames.length,
    fileNames,
    exceedsLargePageWarning: shouldWarnLargeSplit(totalPages),
  };
}

export async function splitPdf(
  pdf: Uint8Array,
  request: SplitPdfRequest,
  options?: JobOptions,
): Promise<SplitPdfResult> {
  if (request.mode === 'extract') {
    const result = await extractPagesToPdf(pdf, request.ranges, options);
    return { mode: 'extract', ...result };
  }

  if (request.mode === 'each-page') {
    const result = await splitEachPageToZip(pdf, {
      ...options,
      filePrefix: request.filePrefix,
    });
    return { mode: 'each-page', ...result };
  }

  const result = await splitRangesToZip(pdf, request.ranges, {
    ...options,
    filePrefix: request.filePrefix,
  });
  return { mode: 'per-range', ...result };
}
