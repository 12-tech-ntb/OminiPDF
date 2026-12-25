export type CompressLevel = 'light' | 'balanced' | 'max';

export type CoreErrorCode =
  | 'INVALID_FORMAT'
  | 'CORRUPTED'
  | 'PASSWORD_REQUIRED'
  | 'WRONG_PASSWORD'
  | 'OUT_OF_MEMORY'
  | 'CANCELLED'
  | 'INVALID_PAGE_RANGE'
  | 'NO_PAGES_SELECTED';

export interface JobOptions {
  signal?: AbortSignal;
  onProgress?: (done: number, total: number) => void;
}

/**
 * 1-based inclusive page range `[start, end]`, where `1 <= start <= end <= totalPages`.
 */
export type PageRange = readonly [start: number, end: number];

export type SplitMode = 'extract' | 'each-page' | 'per-range';

export interface ExtractPdfResult {
  pdf: Uint8Array;
  pageCount: number;
  pages: number[];
}

export interface SplitZipOptions extends JobOptions {
  /**
   * Optional file name prefix (defaults to `page` for each-page, `part` for per-range).
   */
  filePrefix?: string;
}

export interface SplitZipResult {
  zip: Uint8Array;
  fileCount: number;
  fileNames: string[];
  exceedsLargePageWarning: boolean;
}

export type SplitPdfRequest =
  | {
      mode: 'extract';
      ranges: string | readonly number[] | readonly PageRange[];
    }
  | {
      mode: 'each-page';
      filePrefix?: string;
    }
  | {
      mode: 'per-range';
      ranges: string | readonly PageRange[];
      filePrefix?: string;
    };

export type SplitPdfResult =
  | ({ mode: 'extract' } & ExtractPdfResult)
  | ({ mode: 'each-page' } & SplitZipResult)
  | ({ mode: 'per-range' } & SplitZipResult);
