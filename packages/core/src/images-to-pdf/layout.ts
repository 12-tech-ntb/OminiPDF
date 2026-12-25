import type {
  ImageLayoutOptions,
  ImageQualityPreset,
  PageMarginPreset,
  PagePlacement,
} from '../shared/types';

/** UC-03 BR-01: Standard page dimensions in PDF points (72 pt = 1 inch). */
export const PAGE_SIZE_A4 = { width: 595.28, height: 841.89 } as const;
export const PAGE_SIZE_LETTER = { width: 612, height: 792 } as const;

export const MARGIN_POINTS: Record<PageMarginPreset, number> = {
  none: 0,
  small: 24,
  large: 56,
};

export interface QualityPresetConfig {
  jpegQuality: number;
  maxEdge: number;
  estimateFactor: number;
}

export const QUALITY_PRESETS: Record<ImageQualityPreset, QualityPresetConfig> = {
  high: { jpegQuality: 0.92, maxEdge: 3000, estimateFactor: 0.95 },
  balanced: { jpegQuality: 0.82, maxEdge: 2480, estimateFactor: 0.65 },
  compact: { jpegQuality: 0.68, maxEdge: 1600, estimateFactor: 0.42 },
};

export const DEFAULT_BATCH_SIZE = 10;
export const DEFAULT_MOBILE_OUTPUT_BUDGET_BYTES = 150 * 1024 * 1024;
export const DEFAULT_DESKTOP_OUTPUT_BUDGET_BYTES = 400 * 1024 * 1024;

export type PagePlacementOptions = Pick<
  ImageLayoutOptions,
  'pageSize' | 'orientation' | 'margin'
>;

/**
 * Computes PDF page dimensions and centered image placement preserving aspect ratio
 * within the margin box (UC-03 BR-01 & BR-02).
 */
export function computePagePlacement(
  imageWidth: number,
  imageHeight: number,
  options: PagePlacementOptions,
): PagePlacement {
  const safeWidth = Math.max(1, imageWidth);
  const safeHeight = Math.max(1, imageHeight);
  const margin = MARGIN_POINTS[options.margin];

  if (options.pageSize === 'fit') {
    return {
      pageWidth: safeWidth + margin * 2,
      pageHeight: safeHeight + margin * 2,
      x: margin,
      y: margin,
      width: safeWidth,
      height: safeHeight,
    };
  }

  const base = options.pageSize === 'a4' ? PAGE_SIZE_A4 : PAGE_SIZE_LETTER;
  const shouldBeLandscape =
    options.orientation === 'landscape' ||
    (options.orientation === 'auto' && safeWidth > safeHeight);

  const pageWidth = shouldBeLandscape ? base.height : base.width;
  const pageHeight = shouldBeLandscape ? base.width : base.height;

  const innerWidth = Math.max(1, pageWidth - margin * 2);
  const innerHeight = Math.max(1, pageHeight - margin * 2);

  const scale = Math.min(innerWidth / safeWidth, innerHeight / safeHeight);
  const drawWidth = safeWidth * scale;
  const drawHeight = safeHeight * scale;

  return {
    pageWidth,
    pageHeight,
    x: (pageWidth - drawWidth) / 2,
    y: (pageHeight - drawHeight) / 2,
    width: drawWidth,
    height: drawHeight,
  };
}

export function estimateImagesPdfSizeBytes(
  totalSourceBytes: number,
  quality: ImageQualityPreset,
): number {
  if (totalSourceBytes <= 0) {
    return 0;
  }
  const preset = QUALITY_PRESETS[quality];
  return Math.max(1024, Math.round(totalSourceBytes * preset.estimateFactor));
}

export function formatPartFileName(partNumber: number, totalParts?: number): string {
  const minWidth = Math.max(2, totalParts !== undefined ? String(totalParts).length : 2);
  return `part-${String(partNumber).padStart(minWidth, '0')}.pdf`;
}
