import type { CoreErrorCode, SplitPdfRequest } from "@omnipdf/core";

export interface SplitWorkerRequest {
  id: string;
  pdfBuffer: ArrayBuffer;
  request: SplitPdfRequest;
}

export type SplitWorkerResultPayload =
  | {
      mode: "extract";
      buffer: ArrayBuffer;
      pageCount: number;
      pages: number[];
    }
  | {
      mode: "each-page" | "per-range";
      buffer: ArrayBuffer;
      fileCount: number;
      fileNames: string[];
      exceedsLargePageWarning: boolean;
    };

export type SplitWorkerResponse =
  | {
      type: "progress";
      id: string;
      done: number;
      total: number;
    }
  | {
      type: "result";
      id: string;
      payload: SplitWorkerResultPayload;
    }
  | {
      type: "error";
      id: string;
      code: CoreErrorCode | "UNKNOWN";
      message: string;
    };
