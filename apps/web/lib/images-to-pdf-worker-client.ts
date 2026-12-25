import {
  CoreError,
  type FailedImageInfo,
  type ImageLayoutOptions,
} from "@omnipdf/core";
import type {
  ImagesToPdfWorkerRequest,
  ImagesToPdfWorkerResponse,
  ImagesToPdfWorkerResultPayload,
  WorkerImageEntry,
} from "@/workers/images-to-pdf-worker.types";

export interface ImagesToPdfWorkerJob {
  promise: Promise<ImagesToPdfWorkerResultPayload>;
  cancel: () => void;
}

let jobCounter = 0;

export function runImagesToPdfInWorker(
  items: WorkerImageEntry[],
  layout: ImageLayoutOptions,
  callbacks?: {
    onProgress?: (done: number, total: number) => void;
    onImageError?: (failure: FailedImageInfo) => void;
  },
): ImagesToPdfWorkerJob {
  const jobId = `img2pdf-${Date.now()}-${++jobCounter}`;
  const worker = new Worker(
    new URL("../workers/images-to-pdf.worker.ts", import.meta.url),
    { type: "module" },
  );

  let settled = false;
  let rejectFn: ((reason?: unknown) => void) | null = null;

  const cleanup = () => {
    worker.onmessage = null;
    worker.onerror = null;
    worker.onmessageerror = null;
    worker.terminate();
  };

  const promise = new Promise<ImagesToPdfWorkerResultPayload>(
    (resolve, reject) => {
      rejectFn = reject;

      worker.onmessage = (event: MessageEvent<ImagesToPdfWorkerResponse>) => {
        const data = event.data;
        if (data.id !== jobId || settled) {
          return;
        }

        if (data.type === "progress") {
          callbacks?.onProgress?.(data.done, data.total);
          return;
        }

        if (data.type === "image-error") {
          callbacks?.onImageError?.(data.failure);
          return;
        }

        settled = true;
        cleanup();

        if (data.type === "result") {
          resolve(data.payload);
          return;
        }

        if (data.code === "UNKNOWN") {
          reject(new Error(data.message));
          return;
        }

        reject(new CoreError(data.code, data.message));
      };

      worker.onerror = (event) => {
        if (settled) {
          return;
        }
        settled = true;
        cleanup();
        const message = event.message || "Images-to-PDF worker crashed.";
        reject(
          /memory|allocation/i.test(message)
            ? new CoreError("OUT_OF_MEMORY", message)
            : new CoreError("CORRUPTED", message),
        );
      };

      worker.onmessageerror = () => {
        if (settled) {
          return;
        }
        settled = true;
        cleanup();
        reject(new CoreError("CORRUPTED", "Failed to transfer worker message."));
      };

      const request: ImagesToPdfWorkerRequest = {
        id: jobId,
        items,
        layout,
        packageZipIfMultiple: true,
      };
      worker.postMessage(request);
    },
  );

  const cancel = () => {
    if (settled) {
      return;
    }
    settled = true;
    cleanup();
    rejectFn?.(new CoreError("CANCELLED", "Operation was cancelled."));
  };

  return { promise, cancel };
}
