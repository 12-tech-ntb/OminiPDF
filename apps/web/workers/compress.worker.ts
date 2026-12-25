/// <reference lib="webworker" />

import {
  compressPdf,
  isCoreError,
  type CoreErrorCode,
} from "@omnipdf/core";
import type {
  CompressWorkerRequest,
  CompressWorkerResponse,
} from "./compress-worker.types";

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
  async (event: MessageEvent<CompressWorkerRequest>) => {
    const data = event.data;

    try {
      const result =
        data.type === "compress-pdf"
          ? await compressPdf(new Uint8Array(data.pdfBuffer), data.level, {
              onProgress: (done, total) => {
                const progressMsg: CompressWorkerResponse = {
                  type: "progress",
                  id: data.id,
                  done,
                  total,
                };
                workerScope.postMessage(progressMsg);
              },
            })
          : await compressPdf(new Uint8Array(data.originalBuffer), "max", {
              preRasterizedPages: data.pages.map((page) => ({
                jpegBytes: new Uint8Array(page.jpegBuffer),
                pageWidth: page.pageWidth,
                pageHeight: page.pageHeight,
              })),
            });

      const buffer = toTransferableArrayBuffer(result.pdf);
      const response: CompressWorkerResponse = {
        type: "result",
        id: data.id,
        payload: {
          level: result.level,
          buffer,
          originalSize: result.originalSize,
          compressedSize: result.compressedSize,
          reductionPercent: result.reductionPercent,
          alreadyOptimized: result.alreadyOptimized,
          pageCount: result.pageCount,
          imagesRecompressed: result.imagesRecompressed,
        },
      };
      workerScope.postMessage(response, [buffer]);
    } catch (error) {
      let code: CoreErrorCode | "UNKNOWN" = "UNKNOWN";
      let message = "Unexpected compression worker error.";

      if (isCoreError(error)) {
        code = error.code;
        message = error.message;
      } else if (error instanceof RangeError) {
        code = "OUT_OF_MEMORY";
        message = error.message;
      } else if (error instanceof Error) {
        message = error.message;
      }

      const errorResponse: CompressWorkerResponse = {
        type: "error",
        id: data.id,
        code,
        message,
      };
      workerScope.postMessage(errorResponse);
    }
  },
);
