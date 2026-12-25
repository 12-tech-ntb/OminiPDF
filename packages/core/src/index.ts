export const CORE_VERSION = '0.1.0';

export type {
  CompressLevel,
  CoreErrorCode,
  ExtractPdfResult,
  JobOptions,
  PageRange,
  SplitMode,
  SplitPdfRequest,
  SplitPdfResult,
  SplitZipOptions,
  SplitZipResult,
} from './shared/types';

export { assertNotAborted, CoreError, isCoreError } from './shared/errors';

export {
  mapPdfLoadError,
  PDF_MAGIC_BYTES,
  validatePdfBytes,
  validatePdfFileMeta,
} from './shared/validate';

export {
  expandPageRanges,
  extractPagesToPdf,
  formatPageSelection,
  getPdfPageCount,
  parsePageRanges,
  selectAllPages,
  selectEvenPages,
  selectOddPages,
  shouldWarnLargeSplit,
  split,
  SPLIT_ALL_PAGES_WARNING_THRESHOLD,
  splitEachPageToZip,
  splitPdf,
  splitRangesToZip,
  validatePageRangeTuples,
} from './split/index';
