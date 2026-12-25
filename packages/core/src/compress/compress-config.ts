import type { CompressLevel } from '../shared/types';

export interface CompressPresetConfig {
  stripMetadata: boolean;
  compressUncompressedStreams: boolean;
  recompressImages: boolean;
  imageQuality?: number;
  imageMaxEdge?: number;
  rasterizePages: boolean;
  rasterDpi?: number;
  rasterQuality?: number;
}

export const COMPRESS_PRESETS: Record<CompressLevel, CompressPresetConfig> = {
  light: {
    stripMetadata: true,
    compressUncompressedStreams: true,
    recompressImages: false,
    rasterizePages: false,
  },
  balanced: {
    stripMetadata: true,
    compressUncompressedStreams: true,
    recompressImages: true,
    imageQuality: 0.72,
    imageMaxEdge: 1400,
    rasterizePages: false,
  },
  max: {
    stripMetadata: true,
    compressUncompressedStreams: true,
    recompressImages: false,
    rasterizePages: true,
    rasterDpi: 105,
    rasterQuality: 0.55,
  },
};

/**
 * Calculates percentage reduction rounded to 1 decimal place.
 * Never returns a negative value (returns 0 when compressed >= original).
 */
export function calculateReductionPercent(
  originalSize: number,
  compressedSize: number,
): number {
  if (originalSize <= 0 || compressedSize >= originalSize) {
    return 0;
  }
  return Number((((originalSize - compressedSize) / originalSize) * 100).toFixed(1));
}
