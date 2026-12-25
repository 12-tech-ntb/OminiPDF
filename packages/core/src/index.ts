export const CORE_VERSION = '0.1.0';

export type {
  CompressLevel,
  CompressPdfInspection,
  CompressPdfOptions,
  CompressPdfResult,
  CoreErrorCode,
  EmbeddedImagePayload,
  ExtractPdfResult,
  FailedImageInfo,
  ImageInputItem,
  ImageLayoutOptions,
  ImageMimeType,
  ImageNormalizer,
  ImageQualityPreset,
  ImageRecompressor,
  ImageRotation,
  ImagesToPdfJobOptions,
  ImagesToPdfResult,
  JobOptions,
  NormalizedImage,
  PageMarginPreset,
  PageOrientation,
  PagePlacement,
  PageRange,
  PageRasterizer,
  PageSizePreset,
  PdfPartOutput,
  RasterizedPage,
  RecompressedImageResult,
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

export {
  compareNaturalFileNames,
  computePagePlacement,
  DEFAULT_BATCH_SIZE,
  DEFAULT_DESKTOP_OUTPUT_BUDGET_BYTES,
  DEFAULT_MOBILE_OUTPUT_BUDGET_BYTES,
  detectImageFormatFromBytes,
  estimateImagesPdfSizeBytes,
  formatPartFileName,
  imagesToPdf,
  MARGIN_POINTS,
  normalizeImageInBrowser,
  packagePdfPartsToZip,
  PAGE_SIZE_A4,
  PAGE_SIZE_LETTER,
  QUALITY_PRESETS,
  sortImagesByLastModified,
  sortImagesByName,
  validateImageBytes,
  validateImageFileMeta,
} from './images-to-pdf/index';
export type {
  DetectedImageFormat,
  PagePlacementOptions,
  QualityPresetConfig,
  SortDirection,
} from './images-to-pdf/index';

export {
  buildPdfFromRasterizedPages,
  calculateReductionPercent,
  compress,
  COMPRESS_PRESETS,
  compressPdf,
  inspectPdfForCompression,
  recompressImageInBrowser,
} from './compress/index';
export type { CompressPresetConfig } from './compress/index';
