/// <reference lib="webworker" />

import {
  imagesToPdf,
  isCoreError,
  packagePdfPartsToZip,
  type CoreErrorCode,
} from "@omnipdf/core";
import type {
  ImagesToPdfWorkerRequest,
  ImagesToPdfWorkerResponse,
  WorkerPdfPartPayload,
} from "./images-to-pdf-worker.types";

const workerScope = self as DedicatedWorkerGlobalScope;

function toTransferableArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  if (
    bytes.buffer instanceof ArrayBuffer &&
    bytes.byteOffset === 0 &&
    bytes.byteLength === bytes.buffer.byteLength
  ) {
    return bytes.buffer;
  }

  return bytes.slice().buffer;
}

workerScope.addEventListener(
  "message",
  async (event: MessageEvent<ImagesToPdfWorkerRequest>) => {
    const { id, items, layout, packageZipIfMultiple } = event.data;

    try {
      const result = await imagesToPdf(
        items.map((item) => ({
          id: item.id,
          name: item.name,
          mimeType: item.mimeType,
          lastModified: item.lastModified,
          rotate: item.rotate,
          source: item.file,
        })),
        layout,
        {
          onProgress: (done, total) => {
            const progressMsg: ImagesToPdfWorkerResponse = {
              type: "progress",
              id,
              done,
              total,
            };
            workerScope.postMessage(progressMsg);
          },
          onImageError: (failure) => {
            const errorMsg: ImagesToPdfWorkerResponse = {
              type: "image-error",
              id,
              failure,
            };
            workerScope.postMessage(errorMsg);
          },
        },
      );

      let zipBuffer: ArrayBuffer | undefined;
      if (packageZipIfMultiple && result.parts.length > 1) {
        const zipBytes = await packagePdfPartsToZip(result.parts);
        zipBuffer = toTransferableArrayBuffer(zipBytes);
      }

      const transferables: ArrayBuffer[] = [];
      const partPayloads: WorkerPdfPartPayload[] = result.parts.map((part) => {
        const buffer = toTransferableArrayBuffer(part.pdf);
        transferables.push(buffer);
        return {
          partNumber: part.partNumber,
          fileName: part.fileName,
          pageCount: part.pageCount,
          buffer,
        };
      });

      if (zipBuffer) {
        transferables.push(zipBuffer);
      }

      const response: ImagesToPdfWorkerResponse = {
        type: "result",
        id,
        payload: {
          parts: partPayloads,
          zipBuffer,
          totalPages: result.totalPages,
          failedItems: result.failedItems,
        },
      };

      workerScope.postMessage(response, transferables);
    } catch (error) {
      let code: CoreErrorCode | "UNKNOWN" = "UNKNOWN";
      let message = "Unexpected images-to-pdf worker error.";

      if (isCoreError(error)) {
        code = error.code;
        message = error.message;
      } else if (error instanceof RangeError) {
        code = "OUT_OF_MEMORY";
        message = error.message;
      } else if (error instanceof Error) {
        message = error.message;
      }

      const errorResponse: ImagesToPdfWorkerResponse = {
        type: "error",
        id,
        code,
        message,
      };
      workerScope.postMessage(errorResponse);
    }
  },
);
