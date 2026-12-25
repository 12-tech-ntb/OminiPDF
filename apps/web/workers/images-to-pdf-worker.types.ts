import type {
  CoreErrorCode,
  FailedImageInfo,
  ImageLayoutOptions,
  ImageRotation,
} from "@omnipdf/core";

export interface WorkerImageEntry {
  id: string;
  name: string;
  mimeType: string;
  lastModified: number;
  rotate: ImageRotation;
  file: File;
}

export interface ImagesToPdfWorkerRequest {
  id: string;
  items: WorkerImageEntry[];
  layout: ImageLayoutOptions;
  packageZipIfMultiple: boolean;
}

export interface WorkerPdfPartPayload {
  partNumber: number;
  fileName: string;
  pageCount: number;
  buffer: ArrayBuffer;
}

export interface ImagesToPdfWorkerResultPayload {
  parts: WorkerPdfPartPayload[];
  zipBuffer?: ArrayBuffer;
  totalPages: number;
  failedItems: FailedImageInfo[];
}

export type ImagesToPdfWorkerResponse =
  | {
      type: "progress";
      id: string;
      done: number;
      total: number;
    }
  | {
      type: "image-error";
      id: string;
      failure: FailedImageInfo;
    }
  | {
      type: "result";
      id: string;
      payload: ImagesToPdfWorkerResultPayload;
    }
  | {
      type: "error";
      id: string;
      code: CoreErrorCode | "UNKNOWN";
      message: string;
    };
