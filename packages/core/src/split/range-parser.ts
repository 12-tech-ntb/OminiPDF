import { CoreError } from '../shared/errors';
import type { PageRange } from '../shared/types';

const POSITIVE_INT_PATTERN = /^[1-9]\d*$/;

function assertValidTotalPages(totalPages: number): void {
  if (!Number.isInteger(totalPages) || totalPages < 1) {
    throw new CoreError(
      'INVALID_PAGE_RANGE',
      `Document must have at least 1 page (received ${totalPages}).`,
      { totalPages },
    );
  }
}

function parsePageNumber(raw: string, totalPages: number): number {
  if (!POSITIVE_INT_PATTERN.test(raw)) {
    throw new CoreError(
      'INVALID_PAGE_RANGE',
      `Invalid page number "${raw}".`,
      { token: raw, totalPages },
    );
  }

  const page = Number(raw);
  if (!Number.isSafeInteger(page) || page < 1 || page > totalPages) {
    throw new CoreError(
      'INVALID_PAGE_RANGE',
      `Page ${page} is out of bounds (1-${totalPages}).`,
      { page, totalPages },
    );
  }

  return page;
}

/**
 * Parses a comma-separated page range string such as `"1-3, 5"` into
 * 1-based inclusive `[start, end]` tuples.
 * Preserves segment order and validates `1 <= start <= end <= totalPages`.
 */
export function parsePageRanges(input: string, totalPages: number): PageRange[] {
  const trimmed = input.trim();
  if (trimmed.length === 0) {
    throw new CoreError('NO_PAGES_SELECTED', 'No page range was provided.');
  }

  assertValidTotalPages(totalPages);

  const segments = trimmed.split(',');
  const ranges: PageRange[] = [];

  for (const rawSegment of segments) {
    const segment = rawSegment.trim();
    if (segment.length === 0) {
      throw new CoreError(
        'INVALID_PAGE_RANGE',
        'Empty segment found in page range input.',
        { input },
      );
    }

    const parts = segment.split('-');
    if (parts.length === 1) {
      const page = parsePageNumber(parts[0]!.trim(), totalPages);
      ranges.push([page, page]);
      continue;
    }

    if (parts.length === 2) {
      const start = parsePageNumber(parts[0]!.trim(), totalPages);
      const end = parsePageNumber(parts[1]!.trim(), totalPages);
      if (start > end) {
        throw new CoreError(
          'INVALID_PAGE_RANGE',
          `Invalid range "${segment}": start (${start}) is greater than end (${end}).`,
          { segment, start, end, totalPages },
        );
      }
      ranges.push([start, end]);
      continue;
    }

    throw new CoreError(
      'INVALID_PAGE_RANGE',
      `Invalid page range segment "${segment}".`,
      { segment, totalPages },
    );
  }

  return ranges;
}

export function validatePageRangeTuples(
  ranges: readonly PageRange[],
  totalPages: number,
): PageRange[] {
  if (ranges.length === 0) {
    throw new CoreError('NO_PAGES_SELECTED', 'No page ranges were selected.');
  }

  assertValidTotalPages(totalPages);

  return ranges.map(([start, end]) => {
    if (
      !Number.isInteger(start) ||
      !Number.isInteger(end) ||
      start < 1 ||
      end > totalPages ||
      start > end
    ) {
      throw new CoreError(
        'INVALID_PAGE_RANGE',
        `Invalid page range [${start}, ${end}] for document with ${totalPages} pages.`,
        { start, end, totalPages },
      );
    }
    return [start, end] as const;
  });
}

/**
 * Expands a page range string or tuple array into unique, ascending
 * 1-based page numbers (per UC-02 BR-01).
 */
export function expandPageRanges(
  input: string | readonly PageRange[],
  totalPages: number,
): number[] {
  const ranges =
    typeof input === 'string'
      ? parsePageRanges(input, totalPages)
      : validatePageRangeTuples(input, totalPages);

  const uniquePages = new Set<number>();
  for (const [start, end] of ranges) {
    for (let page = start; page <= end; page++) {
      uniquePages.add(page);
    }
  }

  return Array.from(uniquePages).sort((a, b) => a - b);
}

/**
 * Normalizes a page selection array (unique, ascending, 1-based).
 * Optionally filters out-of-bounds pages when `totalPages` is specified.
 */
export function formatPageSelection(
  pages: readonly number[],
  totalPages?: number,
): string {
  const maxPage = totalPages !== undefined ? totalPages : Number.POSITIVE_INFINITY;
  const uniqueSorted = Array.from(
    new Set(
      pages.filter(
        (page) => Number.isInteger(page) && page >= 1 && page <= maxPage,
      ),
    ),
  ).sort((a, b) => a - b);

  if (uniqueSorted.length === 0) {
    return '';
  }

  const parts: string[] = [];
  let rangeStart = uniqueSorted[0]!;
  let rangeEnd = rangeStart;

  for (let i = 1; i < uniqueSorted.length; i++) {
    const current = uniqueSorted[i]!;
    if (current === rangeEnd + 1) {
      rangeEnd = current;
    } else {
      parts.push(
        rangeStart === rangeEnd ? `${rangeStart}` : `${rangeStart}-${rangeEnd}`,
      );
      rangeStart = current;
      rangeEnd = current;
    }
  }

  parts.push(
    rangeStart === rangeEnd ? `${rangeStart}` : `${rangeStart}-${rangeEnd}`,
  );

  return parts.join(', ');
}

export function selectAllPages(totalPages: number): number[] {
  if (!Number.isInteger(totalPages) || totalPages < 1) {
    return [];
  }
  return Array.from({ length: totalPages }, (_, index) => index + 1);
}

export function selectEvenPages(totalPages: number): number[] {
  if (!Number.isInteger(totalPages) || totalPages < 1) {
    return [];
  }
  const pages: number[] = [];
  for (let page = 2; page <= totalPages; page += 2) {
    pages.push(page);
  }
  return pages;
}

export function selectOddPages(totalPages: number): number[] {
  if (!Number.isInteger(totalPages) || totalPages < 1) {
    return [];
  }
  const pages: number[] = [];
  for (let page = 1; page <= totalPages; page += 2) {
    pages.push(page);
  }
  return pages;
}
