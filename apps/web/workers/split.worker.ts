/// <reference lib="webworker" />

import { isCoreError, splitPdf, type CoreErrorCode } from "@omnipdf/core";
import type {
  SplitWorkerRequest,
  SplitWorkerResponse,
} from "./split-worker.types";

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
  async (event: MessageEvent<SplitWorkerRequest>) => {
    const { id, pdfBuffer, request } = event.data;

    try {
      const pdfBytes = new Uint8Array(pdfBuffer);
      const output = await splitPdf(pdfBytes, request, {
        onProgress: (done, total) => {
          const message: SplitWorkerResponse = {
            type: "progress",
            id,
            done,
            total,
          };
          workerScope.postMessage(message);
        },
      });

      if (output.mode === "extract") {
        const buffer = toTransferableArrayBuffer(output.pdf);
        const message: SplitWorkerResponse = {
          type: "result",
          id,
          payload: {
            mode: "extract",
            buffer,
            pageCount: output.pageCount,
            pages: output.pages,
          },
        };
        workerScope.postMessage(message, [buffer]);
        return;
      }

      const buffer = toTransferableArrayBuffer(output.zip);
      const message: SplitWorkerResponse = {
        type: "result",
        id,
        payload: {
          mode: output.mode,
          buffer,
          fileCount: output.fileCount,
          fileNames: output.fileNames,
          exceedsLargePageWarning: output.exceedsLargePageWarning,
        },
      };
      workerScope.postMessage(message, [buffer]);
    } catch (error) {
      let code: CoreErrorCode | "UNKNOWN" = "UNKNOWN";
      let message = "Unexpected worker error.";

      if (isCoreError(error)) {
        code = error.code;
        message = error.message;
      } else if (error instanceof RangeError) {
        code = "OUT_OF_MEMORY";
        message = error.message;
      } else if (error instanceof Error) {
        message = error.message;
      }

      const errorResponse: SplitWorkerResponse = {
        type: "error",
        id,
        code,
        message,
      };
      workerScope.postMessage(errorResponse);
    }
  },
);
