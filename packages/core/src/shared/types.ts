export type CompressLevel = 'light' | 'balanced' | 'max';

export type CoreErrorCode =
  | 'INVALID_FORMAT'
  | 'CORRUPTED'
  | 'PASSWORD_REQUIRED'
  | 'WRONG_PASSWORD'
  | 'OUT_OF_MEMORY'
  | 'CANCELLED'
  | 'INVALID_PAGE_RANGE'
  | 'NO_PAGES_SELECTED'
  | 'UNSUPPORTED_IMAGE_FORMAT'
  | 'NO_IMAGES_SELECTED';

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

export type ImageMimeType = 'image/jpeg' | 'image/png' | 'image/webp';

export type ImageRotation = 0 | 90 | 180 | 270;

export type PageSizePreset = 'a4' | 'letter' | 'fit';

export type PageOrientation = 'auto' | 'portrait' | 'landscape';

export type PageMarginPreset = 'none' | 'small' | 'large';

export type ImageQualityPreset = 'high' | 'balanced' | 'compact';

export interface ImageLayoutOptions {
  pageSize: PageSizePreset;
  orientation: PageOrientation;
  margin: PageMarginPreset;
  quality: ImageQualityPreset;
  maxEdge?: number;
  outputBudgetBytes?: number;
  batchSize?: number;
  skipFailedImages?: boolean;
}

export interface ImageInputItem {
  id: string;
  name: string;
  mimeType?: string;
  lastModified?: number;
  rotate: ImageRotation;
  source: Blob | Uint8Array;
}

export interface NormalizedImage {
  bytes: Uint8Array;
  format: 'jpeg' | 'png';
  width: number;
  height: number;
}

export type ImageNormalizer = (
  item: ImageInputItem,
  options: { quality: number; maxEdge: number },
) => Promise<NormalizedImage>;

export interface PdfPartOutput {
  partNumber: number;
  fileName: string;
  pdf: Uint8Array;
  pageCount: number;
  byteLength: number;
}

export interface FailedImageInfo {
  id: string;
  name: string;
  code: CoreErrorCode;
  message: string;
}

export interface ImagesToPdfJobOptions extends JobOptions {
  normalizer?: ImageNormalizer;
  onPartReady?: (part: PdfPartOutput) => void | Promise<void>;
  onImageError?: (error: FailedImageInfo) => void;
}

export interface ImagesToPdfResult {
  parts: PdfPartOutput[];
  totalPages: number;
  failedItems: FailedImageInfo[];
}

export interface PagePlacement {
  pageWidth: number;
  pageHeight: number;
  x: number;
  y: number;
  width: number;
  height: number;
}
