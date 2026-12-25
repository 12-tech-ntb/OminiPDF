import type { CompressLevel, CoreErrorCode } from "@omnipdf/core";

export interface TransferableRasterPage {
  jpegBuffer: ArrayBuffer;
  pageWidth: number;
  pageHeight: number;
}

export type CompressWorkerRequest =
  | {
      type: "compress-pdf";
      id: string;
      pdfBuffer: ArrayBuffer;
      level: "light" | "balanced";
    }
  | {
      type: "assemble-max";
      id: string;
      originalBuffer: ArrayBuffer;
      pages: TransferableRasterPage[];
    };

export interface CompressWorkerResultPayload {
  level: CompressLevel;
  buffer: ArrayBuffer;
  originalSize: number;
  compressedSize: number;
  reductionPercent: number;
  alreadyOptimized: boolean;
  pageCount: number;
  imagesRecompressed: number;
}

export type CompressWorkerResponse =
  | {
      type: "progress";
      id: string;
      done: number;
      total: number;
    }
  | {
      type: "result";
      id: string;
      payload: CompressWorkerResultPayload;
    }
  | {
      type: "error";
      id: string;
      code: CoreErrorCode | "UNKNOWN";
      message: string;
    };
