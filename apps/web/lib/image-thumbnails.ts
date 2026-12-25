import {
  isCoreError,
  validateImageBytes,
  validateImageFileMeta,
  type CoreErrorCode,
} from "@omnipdf/core";

export type ImageValidationOutcome =
  | { ok: true }
  | { ok: false; code: CoreErrorCode; message: string };

/**
 * Validates image extension, MIME type, and first 16 magic bytes without decoding
 * or reading the entire file into memory.
 */
export async function validateIncomingImageFile(
  file: File,
): Promise<ImageValidationOutcome> {
  try {
    validateImageFileMeta(file.name, file.type);
    const header = new Uint8Array(await file.slice(0, 16).arrayBuffer());
    validateImageBytes(header, file.name);
    return { ok: true };
  } catch (error) {
    if (isCoreError(error)) {
      return { ok: false, code: error.code, message: error.message };
    }
    return { ok: false, code: "CORRUPTED", message: "Unable to read image file." };
  }
}

/**
 * Generates a lightweight thumbnail Object URL (max edge ~200 px) with EXIF
 * orientation applied, releasing `ImageBitmap` and canvas backing buffer immediately.
 */
export async function createImageThumbnailUrl(
  file: File,
  maxEdge = 200,
): Promise<string> {
  const bitmap = await createImageBitmap(file, {
    imageOrientation: "from-image",
  });
  const scale = Math.min(1, maxEdge / Math.max(bitmap.width, bitmap.height, 1));
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));

  let canvas: OffscreenCanvas | HTMLCanvasElement;
  if (typeof OffscreenCanvas !== "undefined") {
    canvas = new OffscreenCanvas(width, height);
  } else {
    const element = document.createElement("canvas");
    element.width = width;
    element.height = height;
    canvas = element;
  }

  try {
    const ctx = canvas.getContext("2d") as
      | OffscreenCanvasRenderingContext2D
      | CanvasRenderingContext2D
      | null;
    if (!ctx) {
      throw new Error("Could not acquire 2D canvas context.");
    }

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(bitmap, 0, 0, width, height);

    let blob: Blob;
    if ("convertToBlob" in canvas && typeof canvas.convertToBlob === "function") {
      blob = await canvas.convertToBlob({ type: "image/jpeg", quality: 0.72 });
    } else {
      const htmlCanvas = canvas as HTMLCanvasElement;
      blob = await new Promise<Blob>((resolve, reject) => {
        htmlCanvas.toBlob(
          (result) => {
            if (result) {
              resolve(result);
            } else {
              reject(new Error("Thumbnail encoding failed."));
            }
          },
          "image/jpeg",
          0.72,
        );
      });
    }

    return URL.createObjectURL(blob);
  } finally {
    bitmap.close();
    canvas.width = 0;
    canvas.height = 0;
  }
}
