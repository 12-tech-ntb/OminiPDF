import { CoreError } from "@omnipdf/core";
import type {
  DocumentInitParameters,
  PDFDocumentProxy,
  RenderTask,
} from "pdfjs-dist/types/src/display/api";

const PDFJS_WORKER_SRC = "/pdf.worker.min.mjs";
const MAX_CONCURRENT_RENDERS = 3;

type SafeDocumentInitParameters = DocumentInitParameters & {
  isEvalSupported?: boolean;
};

interface QueuedRenderJob {
  cancelled: boolean;
  start: () => Promise<void>;
  abort: () => void;
}

export interface RasterizedPageBuffer {
  jpegBuffer: ArrayBuffer;
  pageWidth: number;
  pageHeight: number;
}

export interface PdfRenderHandle {
  pageCount: number;
  renderThumbnail: (
    pageNumber: number,
    canvas: HTMLCanvasElement,
    targetWidth: number,
    signal: AbortSignal,
  ) => Promise<void>;
  rasterizePageToJpeg: (
    pageNumber: number,
    dpi: number,
    quality: number,
    signal: AbortSignal,
  ) => Promise<RasterizedPageBuffer>;
  destroy: () => Promise<void>;
}

function mapPdfJsError(error: unknown): CoreError {
  if (error instanceof CoreError) {
    return error;
  }

  if (error instanceof RangeError) {
    return new CoreError("OUT_OF_MEMORY", error.message);
  }

  const name =
    typeof error === "object" && error !== null && "name" in error
      ? String((error as { name: unknown }).name)
      : "";
  const message = error instanceof Error ? error.message : String(error);

  if (name === "PasswordException" || /password/i.test(message)) {
    return new CoreError(
      "PASSWORD_REQUIRED",
      "PDF is encrypted and requires a password.",
    );
  }

  return new CoreError("CORRUPTED", message || "Unable to read PDF file.");
}

export async function openPdfForThumbnails(
  pdfBytes: Uint8Array,
): Promise<PdfRenderHandle> {
  if (typeof window === "undefined") {
    throw new Error("PDF rendering is only supported in the browser.");
  }

  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = PDFJS_WORKER_SRC;

  const initParams: SafeDocumentInitParameters = {
    data: pdfBytes.slice(),
    // NFR-S06: disable dynamic eval inside PDF.js for untrusted documents.
    isEvalSupported: false,
    // Keep rendering in the main thread canvas pipeline so only pdf.worker.min.mjs needs hosting.
    disableWorkerRendering: true,
    useWorkerFetch: false,
    stopAtErrors: false,
  };

  let loadingTask: ReturnType<typeof pdfjs.getDocument>;
  let doc: PDFDocumentProxy;
  try {
    loadingTask = pdfjs.getDocument(initParams);
    doc = await loadingTask.promise;
  } catch (error) {
    throw mapPdfJsError(error);
  }

  let destroyed = false;
  let activeCount = 0;
  const queue: QueuedRenderJob[] = [];

  const pumpQueue = () => {
    while (activeCount < MAX_CONCURRENT_RENDERS && queue.length > 0 && !destroyed) {
      const next = queue.shift();
      if (!next || next.cancelled) {
        continue;
      }

      activeCount += 1;
      void next.start().finally(() => {
        activeCount -= 1;
        pumpQueue();
      });
    }
  };

  const renderThumbnail = (
    pageNumber: number,
    canvas: HTMLCanvasElement,
    targetWidth: number,
    signal: AbortSignal,
  ): Promise<void> => {
    if (destroyed || signal.aborted) {
      return Promise.resolve();
    }

    return new Promise<void>((resolve, reject) => {
      let activeTask: RenderTask | null = null;
      let finished = false;

      const finish = (fn: () => void) => {
        if (finished) {
          return;
        }
        finished = true;
        signal.removeEventListener("abort", onAbort);
        fn();
      };

      const job: QueuedRenderJob = {
        cancelled: false,
        abort: () => {
          job.cancelled = true;
          if (activeTask) {
            try {
              activeTask.cancel();
            } catch {
              // Ignore cancellation errors if already completed.
            }
          }
          finish(resolve);
        },
        start: async () => {
          if (job.cancelled || destroyed || signal.aborted) {
            finish(resolve);
            return;
          }

          let page: Awaited<ReturnType<PDFDocumentProxy["getPage"]>> | null = null;
          try {
            page = await doc.getPage(pageNumber);
            if (job.cancelled || destroyed || signal.aborted) {
              finish(resolve);
              return;
            }

            const baseViewport = page.getViewport({ scale: 1 });
            const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
            const scale = (targetWidth / Math.max(baseViewport.width, 1)) * dpr;
            const viewport = page.getViewport({ scale });

            canvas.width = Math.max(1, Math.floor(viewport.width));
            canvas.height = Math.max(1, Math.floor(viewport.height));

            activeTask = page.render({
              canvas,
              viewport,
              background: "#ffffff",
            });
            await activeTask.promise;
            finish(resolve);
          } catch (error) {
            const name =
              typeof error === "object" && error !== null && "name" in error
                ? String((error as { name: unknown }).name)
                : "";
            if (
              name === "RenderingCancelledException" ||
              job.cancelled ||
              destroyed ||
              signal.aborted
            ) {
              finish(resolve);
              return;
            }
            finish(() => reject(error));
          } finally {
            activeTask = null;
            page?.cleanup();
          }
        },
      };

      const onAbort = () => {
        job.abort();
      };

      signal.addEventListener("abort", onAbort, { once: true });
      queue.push(job);
      pumpQueue();
    });
  };

  const destroy = async (): Promise<void> => {
    if (destroyed) {
      return;
    }
    destroyed = true;

    while (queue.length > 0) {
      queue.shift()?.abort();
    }

    try {
      await loadingTask.destroy();
    } catch {
      // Ignore cleanup errors during teardown.
    }
  };

  const rasterizePageToJpeg = async (
    pageNumber: number,
    dpi: number,
    quality: number,
    signal: AbortSignal,
  ): Promise<RasterizedPageBuffer> => {
    if (destroyed || signal.aborted) {
      throw new CoreError("CANCELLED", "Operation was cancelled.");
    }

    const page = await doc.getPage(pageNumber);
    const canvas = document.createElement("canvas");
    let activeTask: RenderTask | null = null;

    const onAbort = () => {
      try {
        activeTask?.cancel();
      } catch {
        // Ignore cancellation errors if already completed.
      }
    };
    signal.addEventListener("abort", onAbort, { once: true });

    try {
      const baseViewport = page.getViewport({ scale: 1 });
      const scale = dpi / 72;
      const viewport = page.getViewport({ scale });

      canvas.width = Math.max(1, Math.floor(viewport.width));
      canvas.height = Math.max(1, Math.floor(viewport.height));

      activeTask = page.render({
        canvas,
        viewport,
        background: "#ffffff",
      });
      await activeTask.promise;

      if (destroyed || signal.aborted) {
        throw new CoreError("CANCELLED", "Operation was cancelled.");
      }

      const blob = await new Promise<Blob | null>((resolve) => {
        canvas.toBlob((result) => resolve(result), "image/jpeg", quality);
      });
      if (!blob) {
        throw new CoreError("CORRUPTED", "Failed to rasterize PDF page.");
      }

      return {
        jpegBuffer: await blob.arrayBuffer(),
        pageWidth: baseViewport.width,
        pageHeight: baseViewport.height,
      };
    } catch (error) {
      if (signal.aborted || destroyed) {
        throw new CoreError("CANCELLED", "Operation was cancelled.");
      }
      throw mapPdfJsError(error);
    } finally {
      signal.removeEventListener("abort", onAbort);
      activeTask = null;
      canvas.width = 0;
      canvas.height = 0;
      page.cleanup();
    }
  };

  return {
    pageCount: doc.numPages,
    renderThumbnail,
    rasterizePageToJpeg,
    destroy,
  };
}
