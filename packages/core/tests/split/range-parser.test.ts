import { describe, expect, it } from 'vitest';
import {
  CoreError,
  expandPageRanges,
  formatPageSelection,
  parsePageRanges,
  selectAllPages,
  selectEvenPages,
  selectOddPages,
} from '../../src';

describe('parsePageRanges', () => {
  it('parses AC-01 syntax "1-3, 5" on a 10-page document', () => {
    expect(parsePageRanges('1-3, 5', 10)).toEqual([
      [1, 3],
      [5, 5],
    ]);
  });

  it('handles extra whitespace around separators and hyphens', () => {
    expect(parsePageRanges('  1 - 3 ,  5  ,  8 ', 10)).toEqual([
      [1, 3],
      [5, 5],
      [8, 8],
    ]);
  });

  it('parses single boundary pages "1" and "10"', () => {
    expect(parsePageRanges('1', 10)).toEqual([[1, 1]]);
    expect(parsePageRanges('10', 10)).toEqual([[10, 10]]);
  });

  it('throws NO_PAGES_SELECTED for empty or whitespace-only input (UC-02-E7)', () => {
    for (const input of ['', '   ', '\t\n']) {
      expect(() => parsePageRanges(input, 10)).toThrow(CoreError);
      try {
        parsePageRanges(input, 10);
      } catch (error) {
        expect(error).toBeInstanceOf(CoreError);
        expect((error as CoreError).code).toBe('NO_PAGES_SELECTED');
      }
    }
  });

  it.each([
    '0',
    '0-3',
    '5-2',
    'abc',
    '1-abc',
    '1,,3',
    ',1',
    '1,',
    '1-2-3',
    '1.5',
    '-1',
    '11',
    '8-12',
  ])('throws INVALID_PAGE_RANGE for invalid input "%s" (UC-02-E6)', (input) => {
    try {
      parsePageRanges(input, 10);
      expect.unreachable(`Expected "${input}" to throw INVALID_PAGE_RANGE`);
    } catch (error) {
      expect(error).toBeInstanceOf(CoreError);
      expect((error as CoreError).code).toBe('INVALID_PAGE_RANGE');
    }
  });

  it('throws INVALID_PAGE_RANGE when totalPages is 0 or negative', () => {
    try {
      parsePageRanges('1', 0);
      expect.unreachable('Expected totalPages = 0 to throw');
    } catch (error) {
      expect(error).toBeInstanceOf(CoreError);
      expect((error as CoreError).code).toBe('INVALID_PAGE_RANGE');
    }
  });
});

describe('expandPageRanges', () => {
  it('expands "1-3, 5" to [1, 2, 3, 5] (AC-01)', () => {
    expect(expandPageRanges('1-3, 5', 10)).toEqual([1, 2, 3, 5]);
  });

  it('deduplicates and sorts pages ascending (BR-01)', () => {
    expect(expandPageRanges('5, 1-3, 2-4, 5', 10)).toEqual([1, 2, 3, 4, 5]);
  });

  it('expands tuple PageRange[] input and enforces BR-01', () => {
    expect(
      expandPageRanges(
        [
          [5, 5],
          [1, 3],
          [2, 4],
        ],
        10,
      ),
    ).toEqual([1, 2, 3, 4, 5]);
  });

  it('throws NO_PAGES_SELECTED for empty range array', () => {
    try {
      expandPageRanges([], 10);
      expect.unreachable('Expected empty range array to throw');
    } catch (error) {
      expect(error).toBeInstanceOf(CoreError);
      expect((error as CoreError).code).toBe('NO_PAGES_SELECTED');
    }
  });
});

describe('quick selection helpers (UC-02-A2)', () => {
  it('selects all, even, and odd pages for a 5-page document', () => {
    expect(selectAllPages(5)).toEqual([1, 2, 3, 4, 5]);
    expect(selectEvenPages(5)).toEqual([2, 4]);
    expect(selectOddPages(5)).toEqual([1, 3, 5]);
  });

  it('returns empty arrays when totalPages <= 0', () => {
    expect(selectAllPages(0)).toEqual([]);
    expect(selectEvenPages(0)).toEqual([]);
    expect(selectOddPages(0)).toEqual([]);
  });
});

describe('formatPageSelection', () => {
  it('deduplicates, sorts, and collapses consecutive pages', () => {
    expect(formatPageSelection([5, 1, 2, 3, 7, 8, 9, 2])).toBe('1-3, 5, 7-9');
  });

  it('returns empty string for empty selection', () => {
    expect(formatPageSelection([])).toBe('');
  });

  it('filters out-of-bounds pages when totalPages is provided', () => {
    expect(formatPageSelection([0, 1, 2, 11], 10)).toBe('1-2');
  });
});
