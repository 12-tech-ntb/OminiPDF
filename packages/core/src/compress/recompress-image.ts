import type {
  EmbeddedImagePayload,
  ImageRecompressor,
  RecompressedImageResult,
} from '../shared/types';

function createCanvas(width: number, height: number): OffscreenCanvas | HTMLCanvasElement | null {
  if (typeof OffscreenCanvas !== 'undefined') {
    return new OffscreenCanvas(width, height);
  }
  if (typeof document !== 'undefined') {
    const element = document.createElement('canvas');
    element.width = width;
    element.height = height;
    return element;
  }
  return null;
}

async function encodeCanvasToJpeg(
  canvas: OffscreenCanvas | HTMLCanvasElement,
  quality: number,
): Promise<Uint8Array | null> {
  if ('convertToBlob' in canvas && typeof canvas.convertToBlob === 'function') {
    const blob = await canvas.convertToBlob({ type: 'image/jpeg', quality });
    return new Uint8Array(await blob.arrayBuffer());
  }

  const htmlCanvas = canvas as HTMLCanvasElement;
  const blob = await new Promise<Blob | null>((resolve) => {
    htmlCanvas.toBlob((result) => resolve(result), 'image/jpeg', quality);
  });
  if (!blob) {
    return null;
  }
  return new Uint8Array(await blob.arrayBuffer());
}

/**
 * Browser / Web Worker embedded-image recompressor for UC-01 `balanced` mode.
 * Safely releases `ImageBitmap` and canvas backing memory immediately after each image.
 * Returns `null` when canvas/bitmap APIs are unavailable so compression gracefully falls back.
 */
export const recompressImageInBrowser: ImageRecompressor = async (
  payload: EmbeddedImagePayload,
  { quality, maxEdge },
): Promise<RecompressedImageResult | null> => {
  if (payload.width < 1 || payload.height < 1) {
    return null;
  }

  const scale = Math.min(1, maxEdge / Math.max(payload.width, payload.height));
  const targetWidth = Math.max(1, Math.round(payload.width * scale));
  const targetHeight = Math.max(1, Math.round(payload.height * scale));

  if (payload.kind === 'jpeg') {
    if (typeof createImageBitmap !== 'function') {
      return null;
    }

    const copy = new Uint8Array(payload.bytes.byteLength);
    copy.set(payload.bytes);
    const blob = new Blob([copy], { type: 'image/jpeg' });
    let bitmap: ImageBitmap | null = null;
    const canvas = createCanvas(targetWidth, targetHeight);
    if (!canvas) {
      return null;
    }

    try {
      bitmap = await createImageBitmap(blob);
      const ctx = canvas.getContext('2d') as
        | OffscreenCanvasRenderingContext2D
        | CanvasRenderingContext2D
        | null;
      if (!ctx) {
        return null;
      }

      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, targetWidth, targetHeight);
      ctx.drawImage(bitmap, 0, 0, targetWidth, targetHeight);

      const bytes = await encodeCanvasToJpeg(canvas, quality);
      if (!bytes) {
        return null;
      }

      return {
        bytes,
        width: targetWidth,
        height: targetHeight,
        format: 'jpeg',
      };
    } catch {
      return null;
    } finally {
      bitmap?.close();
      canvas.width = 0;
      canvas.height = 0;
    }
  }

  // raw-pixels (8-bpc DeviceRGB or DeviceGray decoded from FlateDecode stream)
  const expectedLength = payload.width * payload.height * payload.channels;
  if (payload.pixels.byteLength < expectedLength || typeof ImageData === 'undefined') {
    return null;
  }

  const sourceCanvas = createCanvas(payload.width, payload.height);
  const targetCanvas = createCanvas(targetWidth, targetHeight);
  if (!sourceCanvas || !targetCanvas) {
    if (sourceCanvas) {
      sourceCanvas.width = 0;
      sourceCanvas.height = 0;
    }
    if (targetCanvas) {
      targetCanvas.width = 0;
      targetCanvas.height = 0;
    }
    return null;
  }

  try {
    const srcCtx = sourceCanvas.getContext('2d') as
      | OffscreenCanvasRenderingContext2D
      | CanvasRenderingContext2D
      | null;
    const dstCtx = targetCanvas.getContext('2d') as
      | OffscreenCanvasRenderingContext2D
      | CanvasRenderingContext2D
      | null;
    if (!srcCtx || !dstCtx) {
      return null;
    }

    const rgba = new Uint8ClampedArray(payload.width * payload.height * 4);
    const totalPixels = payload.width * payload.height;
    if (payload.channels === 3) {
      for (let i = 0; i < totalPixels; i++) {
        rgba[i * 4] = payload.pixels[i * 3]!;
        rgba[i * 4 + 1] = payload.pixels[i * 3 + 1]!;
        rgba[i * 4 + 2] = payload.pixels[i * 3 + 2]!;
        rgba[i * 4 + 3] = 255;
      }
    } else {
      for (let i = 0; i < totalPixels; i++) {
        const gray = payload.pixels[i]!;
        rgba[i * 4] = gray;
        rgba[i * 4 + 1] = gray;
        rgba[i * 4 + 2] = gray;
        rgba[i * 4 + 3] = 255;
      }
    }

    srcCtx.putImageData(new ImageData(rgba, payload.width, payload.height), 0, 0);
    dstCtx.fillStyle = '#ffffff';
    dstCtx.fillRect(0, 0, targetWidth, targetHeight);
    dstCtx.drawImage(sourceCanvas, 0, 0, targetWidth, targetHeight);

    const bytes = await encodeCanvasToJpeg(targetCanvas, quality);
    if (!bytes) {
      return null;
    }

    return {
      bytes,
      width: targetWidth,
      height: targetHeight,
      format: 'jpeg',
    };
  } catch {
    return null;
  } finally {
    sourceCanvas.width = 0;
    sourceCanvas.height = 0;
    targetCanvas.width = 0;
    targetCanvas.height = 0;
  }
};
