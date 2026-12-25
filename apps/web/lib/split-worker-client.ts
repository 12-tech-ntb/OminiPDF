import { CoreError, type SplitPdfRequest } from "@omnipdf/core";
import type {
  SplitWorkerRequest,
  SplitWorkerResponse,
  SplitWorkerResultPayload,
} from "@/workers/split-worker.types";

export interface SplitWorkerJob {
  promise: Promise<SplitWorkerResultPayload>;
  cancel: () => void;
}

let jobCounter = 0;

export function runSplitInWorker(
  pdfBytes: Uint8Array,
  request: SplitPdfRequest,
  onProgress?: (done: number, total: number) => void,
): SplitWorkerJob {
  const jobId = `split-${Date.now()}-${++jobCounter}`;
  const worker = new Worker(
    new URL("../workers/split.worker.ts", import.meta.url),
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

  const promise = new Promise<SplitWorkerResultPayload>((resolve, reject) => {
    rejectFn = reject;

    worker.onmessage = (event: MessageEvent<SplitWorkerResponse>) => {
      const data = event.data;
      if (data.id !== jobId || settled) {
        return;
      }

      if (data.type === "progress") {
        onProgress?.(data.done, data.total);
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
      const message = event.message || "PDF worker crashed.";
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

    // Clone so the caller's Uint8Array stays intact after cancellation or re-runs.
    const transferable = pdfBytes.slice().buffer;
    const payload: SplitWorkerRequest = {
      id: jobId,
      pdfBuffer: transferable,
      request,
    };

    worker.postMessage(payload, [transferable]);
  });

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
