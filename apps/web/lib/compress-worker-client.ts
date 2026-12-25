import {
  COMPRESS_PRESETS,
  CoreError,
  type CompressLevel,
} from "@omnipdf/core";
import type { PdfRenderHandle } from "@/lib/pdf-renderer";
import type {
  CompressWorkerRequest,
  CompressWorkerResponse,
  CompressWorkerResultPayload,
  TransferableRasterPage,
} from "@/workers/compress-worker.types";

export interface CompressWorkerJob {
  promise: Promise<CompressWorkerResultPayload>;
  cancel: () => void;
}

export type CompressProgressStage = "optimizing" | "rasterizing" | "assembling";

let jobCounter = 0;

function sendWorkerJob(
  request: CompressWorkerRequest,
  transferables: ArrayBuffer[],
  onProgress?: (stage: CompressProgressStage, done: number, total: number) => void,
): CompressWorkerJob {
  const worker = new Worker(
    new URL("../workers/compress.worker.ts", import.meta.url),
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

  const promise = new Promise<CompressWorkerResultPayload>((resolve, reject) => {
    rejectFn = reject;

    worker.onmessage = (event: MessageEvent<CompressWorkerResponse>) => {
      const data = event.data;
      if (data.id !== request.id || settled) {
        return;
      }

      if (data.type === "progress") {
        onProgress?.("optimizing", data.done, data.total);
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
      const message = event.message || "Compression worker crashed.";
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

    worker.postMessage(request, transferables);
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

export function runCompressInWorker(
  pdfBytes: Uint8Array,
  level: CompressLevel,
  pdfHandle: PdfRenderHandle | null,
  onProgress?: (stage: CompressProgressStage, done: number, total: number) => void,
): CompressWorkerJob {
  const jobId = `compress-${Date.now()}-${++jobCounter}`;

  if (level !== "max") {
    const pdfBuffer = pdfBytes.slice().buffer;
    return sendWorkerJob(
      {
        type: "compress-pdf",
        id: jobId,
        pdfBuffer,
        level,
      },
      [pdfBuffer],
      onProgress,
    );
  }

  // Max mode: rasterize each page via self-hosted pdfjs-dist, then assemble in Worker.
  const controller = new AbortController();
  let activeWorkerJob: CompressWorkerJob | null = null;
  let cancelled = false;

  const promise = (async (): Promise<CompressWorkerResultPayload> => {
    if (!pdfHandle) {
      throw new CoreError("CORRUPTED", "PDF preview handle is unavailable.");
    }

    const preset = COMPRESS_PRESETS.max;
    const dpi = preset.rasterDpi ?? 105;
    const quality = preset.rasterQuality ?? 0.55;
    const totalPages = pdfHandle.pageCount;
    const rasterPages: TransferableRasterPage[] = [];

    for (let pageNumber = 1; pageNumber <= totalPages; pageNumber++) {
      if (cancelled || controller.signal.aborted) {
        throw new CoreError("CANCELLED", "Operation was cancelled.");
      }

      const rasterPage = await pdfHandle.rasterizePageToJpeg(
        pageNumber,
        dpi,
        quality,
        controller.signal,
      );
      rasterPages.push(rasterPage);
      onProgress?.("rasterizing", pageNumber, totalPages);
    }

    if (cancelled || controller.signal.aborted) {
      throw new CoreError("CANCELLED", "Operation was cancelled.");
    }

    onProgress?.("assembling", totalPages, totalPages);
    const originalBuffer = pdfBytes.slice().buffer;
    const transferables: ArrayBuffer[] = [
      originalBuffer,
      ...rasterPages.map((page) => page.jpegBuffer),
    ];

    activeWorkerJob = sendWorkerJob(
      {
        type: "assemble-max",
        id: jobId,
        originalBuffer,
        pages: rasterPages,
      },
      transferables,
    );

    return activeWorkerJob.promise;
  })();

  const cancel = () => {
    cancelled = true;
    controller.abort();
    activeWorkerJob?.cancel();
  };

  return { promise, cancel };
}
