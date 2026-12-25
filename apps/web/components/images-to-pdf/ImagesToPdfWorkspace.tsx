"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type KeyboardEvent,
} from "react";
import { arrayMove } from "@dnd-kit/sortable";
import {
  CoreError,
  DEFAULT_DESKTOP_OUTPUT_BUDGET_BYTES,
  DEFAULT_MOBILE_OUTPUT_BUDGET_BYTES,
  estimateImagesPdfSizeBytes,
  isCoreError,
  sortImagesByLastModified,
  sortImagesByName,
  type CoreErrorCode,
  type ImageLayoutOptions,
  type ImageQualityPreset,
  type ImageRotation,
  type PageMarginPreset,
  type PageOrientation,
  type PageSizePreset,
} from "@omnipdf/core";
import {
  ImageGrid,
  type ImageGridItem,
} from "@/components/images-to-pdf/ImageGrid";
import {
  ImagesToPdfResultPanel,
  type GeneratedPartDownload,
  type ImagesToPdfResultInfo,
} from "@/components/images-to-pdf/ImagesToPdfResultPanel";
import { formatMessage, type Dictionary, type Locale } from "@/lib/i18n";
import {
  createImageThumbnailUrl,
  validateIncomingImageFile,
} from "@/lib/image-thumbnails";
import {
  runImagesToPdfInWorker,
  type ImagesToPdfWorkerJob,
} from "@/lib/images-to-pdf-worker-client";

const THUMB_BATCH_SIZE = 6;

type WorkspacePhase = "idle" | "ready" | "processing" | "result";

interface RejectedFileNotice {
  name: string;
  code: CoreErrorCode;
}

interface ImagesToPdfWorkspaceProps {
  locale: Locale;
  dict: Dictionary;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) {
    return `${bytes} B`;
  }
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function nextRotation(current: ImageRotation): ImageRotation {
  return ((current + 90) % 360) as ImageRotation;
}

function getErrorMessage(
  error: unknown,
  errorDict: Dictionary["errors"],
): string {
  if (isCoreError(error)) {
    return errorDict[error.code] ?? errorDict.UNKNOWN;
  }
  if (error instanceof RangeError) {
    return errorDict.OUT_OF_MEMORY;
  }
  return errorDict.UNKNOWN;
}

let imageIdCounter = 0;

export function ImagesToPdfWorkspace({
  locale,
  dict,
}: ImagesToPdfWorkspaceProps) {
  const pageDict = dict.imagesToPdfPage;
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const filesMapRef = useRef<Map<string, File>>(new Map());
  const thumbUrlsRef = useRef<Set<string>>(new Set());
  const resultUrlsRef = useRef<string[]>([]);
  const activeJobRef = useRef<ImagesToPdfWorkerJob | null>(null);
  const thumbQueueTokenRef = useRef(0);

  const [phase, setPhase] = useState<WorkspacePhase>("idle");
  const [isDragging, setIsDragging] = useState(false);
  const [items, setItems] = useState<ImageGridItem[]>([]);
  const [rejectedFiles, setRejectedFiles] = useState<RejectedFileNotice[]>([]);
  const [workerError, setWorkerError] = useState<string | null>(null);
  const [thumbProgress, setThumbProgress] = useState<{
    done: number;
    total: number;
  } | null>(null);

  const [pageSize, setPageSize] = useState<PageSizePreset>("a4");
  const [orientation, setOrientation] = useState<PageOrientation>("auto");
  const [margin, setMargin] = useState<PageMarginPreset>("small");
  const [quality, setQuality] = useState<ImageQualityPreset>("balanced");
  const [skipFailedImages, setSkipFailedImages] = useState(true);

  const [isMobileDevice, setIsMobileDevice] = useState(false);
  const [progress, setProgress] = useState({ done: 0, total: 0 });
  const [result, setResult] = useState<ImagesToPdfResultInfo | null>(null);

  useEffect(() => {
    const checkViewport = () => {
      setIsMobileDevice(window.innerWidth < 768);
    };
    checkViewport();
    window.addEventListener("resize", checkViewport);
    return () => window.removeEventListener("resize", checkViewport);
  }, []);

  const revokeResultUrls = useCallback(() => {
    for (const url of resultUrlsRef.current) {
      URL.revokeObjectURL(url);
    }
    resultUrlsRef.current = [];
  }, []);

  const revokeAllThumbUrls = useCallback(() => {
    for (const url of thumbUrlsRef.current) {
      URL.revokeObjectURL(url);
    }
    thumbUrlsRef.current.clear();
  }, []);

  const cancelActiveJob = useCallback(() => {
    if (activeJobRef.current) {
      const job = activeJobRef.current;
      activeJobRef.current = null;
      job.cancel();
    }
  }, []);

  useEffect(() => {
    const filesMap = filesMapRef.current;
    return () => {
      thumbQueueTokenRef.current += 1;
      cancelActiveJob();
      revokeResultUrls();
      revokeAllThumbUrls();
      filesMap.clear();
    };
  }, [cancelActiveJob, revokeAllThumbUrls, revokeResultUrls]);

  const generateThumbnailsInBatches = useCallback(
    async (entries: Array<{ id: string; file: File }>, token: number) => {
      let done = 0;
      const total = entries.length;
      setThumbProgress({ done: 0, total });

      for (let i = 0; i < entries.length; i++) {
        if (thumbQueueTokenRef.current !== token) {
          return;
        }

        const entry = entries[i]!;
        try {
          const url = await createImageThumbnailUrl(entry.file, 200);
          if (thumbQueueTokenRef.current !== token) {
            URL.revokeObjectURL(url);
            return;
          }
          thumbUrlsRef.current.add(url);
          setItems((previous) =>
            previous.map((item) =>
              item.id === entry.id ? { ...item, thumbUrl: url } : item,
            ),
          );
        } catch {
          if (thumbQueueTokenRef.current !== token) {
            return;
          }
          setItems((previous) =>
            previous.map((item) =>
              item.id === entry.id
                ? { ...item, errorMessage: dict.errors.CORRUPTED }
                : item,
            ),
          );
        }

        done += 1;
        setThumbProgress({ done, total });

        if (done % THUMB_BATCH_SIZE === 0 && done < total) {
          await new Promise<void>((resolve) => setTimeout(resolve, 0));
        }
      }

      if (thumbQueueTokenRef.current === token) {
        setThumbProgress(null);
      }
    },
    [dict.errors.CORRUPTED],
  );

  const handleFiles = useCallback(
    async (fileList: FileList | File[]) => {
      const files = Array.from(fileList);
      if (files.length === 0) {
        return;
      }

      setWorkerError(null);
      const accepted: ImageGridItem[] = [];
      const toThumb: Array<{ id: string; file: File }> = [];
      const rejected: RejectedFileNotice[] = [];

      for (const file of files) {
        const validation = await validateIncomingImageFile(file);
        if (!validation.ok) {
          rejected.push({ name: file.name, code: validation.code });
          continue;
        }

        const id = `img-${Date.now()}-${++imageIdCounter}`;
        filesMapRef.current.set(id, file);
        accepted.push({
          id,
          name: file.name,
          size: file.size,
          lastModified: file.lastModified || 0,
          rotate: 0,
          thumbUrl: null,
          errorMessage: null,
        });
        toThumb.push({ id, file });
      }

      if (rejected.length > 0) {
        setRejectedFiles((previous) => [...previous, ...rejected]);
      }

      if (accepted.length > 0) {
        setItems((previous) => [...previous, ...accepted]);
        setPhase("ready");
        const token = ++thumbQueueTokenRef.current;
        void generateThumbnailsInBatches(toThumb, token);
      }
    },
    [generateThumbnailsInBatches],
  );

  const onFileInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    if (event.target.files) {
      void handleFiles(event.target.files);
    }
    event.target.value = "";
  };

  const onDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    if (event.dataTransfer.files) {
      void handleFiles(event.dataTransfer.files);
    }
  };

  const onDropzoneKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      fileInputRef.current?.click();
    }
  };

  const handleRotate = useCallback((id: string) => {
    setItems((previous) =>
      previous.map((item) =>
        item.id === id ? { ...item, rotate: nextRotation(item.rotate) } : item,
      ),
    );
  }, []);

  const handleRemove = useCallback((id: string) => {
    filesMapRef.current.delete(id);
    setItems((previous) => {
      const target = previous.find((item) => item.id === id);
      if (target?.thumbUrl) {
        URL.revokeObjectURL(target.thumbUrl);
        thumbUrlsRef.current.delete(target.thumbUrl);
      }
      const next = previous.filter((item) => item.id !== id);
      if (next.length === 0) {
        setPhase("idle");
      }
      return next;
    });
  }, []);

  const handleReorder = useCallback((activeId: string, overId: string) => {
    setItems((previous) => {
      const oldIndex = previous.findIndex((item) => item.id === activeId);
      const newIndex = previous.findIndex((item) => item.id === overId);
      if (oldIndex < 0 || newIndex < 0 || oldIndex === newIndex) {
        return previous;
      }
      return arrayMove(previous, oldIndex, newIndex);
    });
  }, []);

  const handleMove = useCallback((id: string, delta: -1 | 1) => {
    setItems((previous) => {
      const oldIndex = previous.findIndex((item) => item.id === id);
      const newIndex = oldIndex + delta;
      if (oldIndex < 0 || newIndex < 0 || newIndex >= previous.length) {
        return previous;
      }
      return arrayMove(previous, oldIndex, newIndex);
    });
  }, []);

  const handleClearAll = useCallback(() => {
    thumbQueueTokenRef.current += 1;
    cancelActiveJob();
    revokeResultUrls();
    revokeAllThumbUrls();
    filesMapRef.current.clear();

    setItems([]);
    setRejectedFiles([]);
    setWorkerError(null);
    setThumbProgress(null);
    setProgress({ done: 0, total: 0 });
    setResult(null);
    setPhase("idle");
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }, [cancelActiveJob, revokeAllThumbUrls, revokeResultUrls]);

  const totalSourceBytes = useMemo(
    () => items.reduce((sum, item) => sum + item.size, 0),
    [items],
  );

  const outputBudgetBytes = isMobileDevice
    ? DEFAULT_MOBILE_OUTPUT_BUDGET_BYTES
    : DEFAULT_DESKTOP_OUTPUT_BUDGET_BYTES;

  const estimatedBytes = useMemo(
    () => estimateImagesPdfSizeBytes(totalSourceBytes, quality),
    [quality, totalSourceBytes],
  );

  const exceedsBudget = estimatedBytes > outputBudgetBytes;

  const handleCreatePdf = async () => {
    if (items.length === 0) {
      return;
    }

    revokeResultUrls();
    setWorkerError(null);
    setProgress({ done: 0, total: items.length });
    setPhase("processing");

    const workerEntries = items
      .map((item) => {
        const file = filesMapRef.current.get(item.id);
        if (!file) {
          return null;
        }
        return {
          id: item.id,
          name: item.name,
          mimeType: file.type,
          lastModified: item.lastModified,
          rotate: item.rotate,
          file,
        };
      })
      .filter((entry): entry is NonNullable<typeof entry> => entry !== null);

    const layout: ImageLayoutOptions = {
      pageSize,
      orientation,
      margin,
      quality,
      outputBudgetBytes,
      skipFailedImages,
    };

    const job = runImagesToPdfInWorker(workerEntries, layout, {
      onProgress: (done, total) => setProgress({ done, total }),
      onImageError: (failure) => {
        setItems((previous) =>
          previous.map((item) =>
            item.id === failure.id
              ? { ...item, errorMessage: failure.message }
              : item,
          ),
        );
      },
    });
    activeJobRef.current = job;

    try {
      const output = await job.promise;
      if (activeJobRef.current === job) {
        activeJobRef.current = null;
      }

      const generatedUrls: string[] = [];
      const parts: GeneratedPartDownload[] = output.parts.map((part) => {
        const blob = new Blob([part.buffer], { type: "application/pdf" });
        const objectUrl = URL.createObjectURL(blob);
        generatedUrls.push(objectUrl);
        return {
          partNumber: part.partNumber,
          fileName: part.fileName,
          pageCount: part.pageCount,
          sizeBytes: part.buffer.byteLength,
          objectUrl,
        };
      });

      let zipUrl: string | null = null;
      if (output.zipBuffer) {
        const zipBlob = new Blob([output.zipBuffer], { type: "application/zip" });
        zipUrl = URL.createObjectURL(zipBlob);
        generatedUrls.push(zipUrl);
      }

      resultUrlsRef.current = generatedUrls;
      const totalSizeBytes = parts.reduce((sum, part) => sum + part.sizeBytes, 0);

      setResult({
        parts,
        zipUrl,
        zipFileName: "omnipdf-images-parts.zip",
        totalPages: output.totalPages,
        totalSizeBytes,
        failedItems: output.failedItems,
      });
      setPhase("result");
    } catch (error) {
      if (activeJobRef.current === job) {
        activeJobRef.current = null;
      }

      if (error instanceof CoreError && error.code === "CANCELLED") {
        setPhase("ready");
        return;
      }

      setWorkerError(getErrorMessage(error, dict.errors));
      setPhase("ready");
    }
  };

  const handleCancelProcessing = () => {
    cancelActiveJob();
    setPhase("ready");
  };

  const handleAdjust = () => {
    revokeResultUrls();
    setResult(null);
    setWorkerError(null);
    setPhase("ready");
  };

  const progressPercent =
    progress.total > 0
      ? Math.min(100, Math.round((progress.done / progress.total) * 100))
      : 0;

  return (
    <div className="space-y-6">
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
        onChange={onFileInputChange}
        className="sr-only"
        aria-label={pageDict.dropzone.button}
      />

      {rejectedFiles.length > 0 && (
        <div
          role="alert"
          className="flex items-start justify-between gap-4 rounded-xl border border-[#fecaca] bg-[#fef2f2] px-4 py-3 text-xs text-[#dc2626]"
        >
          <div className="space-y-1">
            <p className="font-semibold">{pageDict.alerts.rejectedHeading}</p>
            <ul className="list-disc space-y-0.5 pl-4">
              {rejectedFiles.map((entry, idx) => (
                <li key={`${entry.name}-${idx}`}>
                  <span className="font-semibold">{entry.name}</span> —{" "}
                  {dict.errors[entry.code] ?? dict.errors.UNKNOWN}
                </li>
              ))}
            </ul>
          </div>
          <button
            type="button"
            onClick={() => setRejectedFiles([])}
            className="shrink-0 rounded-md border border-[#fecaca] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#dc2626] hover:bg-[#fef2f2]"
          >
            {pageDict.alerts.dismiss}
          </button>
        </div>
      )}

      {phase === "idle" && (
        <div
          role="button"
          tabIndex={0}
          onClick={() => fileInputRef.current?.click()}
          onKeyDown={onDropzoneKeyDown}
          onDragOver={(event) => {
            event.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={onDrop}
          className={`flex min-h-[300px] cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-14 text-center shadow-xs transition-all ${
            isDragging
              ? "border-[#f59e0b] bg-[#fffbeb]"
              : "border-gray-300 bg-white hover:border-[#fcd34d]"
          }`}
        >
          <span
            aria-hidden="true"
            className="mb-4 inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-[#fffbeb] text-[#f59e0b]"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-7 w-7"
            >
              <rect width="18" height="18" x="3" y="3" rx="2" ry="2" />
              <circle cx="9" cy="9" r="2" />
              <path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21" />
            </svg>
          </span>
          <h2 className="text-xl font-bold text-[#16161a]">
            {isDragging ? pageDict.dropzone.dragging : pageDict.dropzone.title}
          </h2>
          <p className="mt-2 max-w-md text-sm text-[#64748b]">
            {pageDict.dropzone.subtitle}
          </p>
          <span className="mt-6 inline-flex items-center rounded-xl bg-[#e5322d] px-8 py-4 text-base font-bold text-white shadow-lg shadow-[#e5322d]/20 transition-colors hover:bg-[#c8231e]">
            {pageDict.dropzone.button}
          </span>
          <p className="mt-4 text-xs text-[#64748b]">
            {pageDict.dropzone.hint}
          </p>
        </div>
      )}

      {phase === "processing" && (
        <section
          aria-live="polite"
          className="rounded-2xl border border-gray-200 bg-white p-8 shadow-sm sm:p-12"
        >
          <div className="mx-auto max-w-lg text-center">
            <h2 className="text-xl font-bold text-[#16161a]">
              {pageDict.progress.title}
            </h2>
            <p className="mt-2 text-sm text-[#64748b]">
              {progress.total > 0
                ? formatMessage(pageDict.progress.processing, {
                    done: progress.done,
                    total: progress.total,
                  })
                : pageDict.progress.preparing}
            </p>
            <div
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={progressPercent}
              className="mt-5 h-3 w-full overflow-hidden rounded-full bg-gray-200"
            >
              <div
                className="h-full rounded-full transition-[width] duration-150"
                style={{
                  width: `${Math.max(4, progressPercent)}%`,
                  background: "var(--accent-gradient)",
                }}
              />
            </div>
            <p className="mt-2 font-mono text-xs font-semibold text-[#64748b]">
              {progressPercent}%
            </p>
            <button
              type="button"
              onClick={handleCancelProcessing}
              className="mt-6 rounded-xl border border-gray-300 bg-white px-5 py-2.5 text-sm font-semibold text-[#33333b] transition-colors hover:bg-gray-50"
            >
              {pageDict.actions.cancel}
            </button>
          </div>
        </section>
      )}

      {phase === "result" && result && (
        <ImagesToPdfResultPanel
          locale={locale}
          result={result}
          dict={pageDict}
          donateDict={dict.splitPage.donate}
          formatBytes={formatBytes}
          onAdjust={handleAdjust}
          onStartOver={handleClearAll}
        />
      )}

      {phase === "ready" && (
        <div
          className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_340px]"
          onDragOver={(event) => {
            event.preventDefault();
          }}
          onDrop={onDrop}
        >
          <div className="space-y-4">
            {workerError && (
              <div
                role="alert"
                className="rounded-xl border border-[#fecaca] bg-[#fef2f2] px-4 py-3 text-sm text-[#dc2626]"
              >
                {workerError}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gray-200 bg-white px-4 py-3 shadow-xs">
              <div className="text-sm">
                <span className="font-bold text-[#16161a]">
                  {formatMessage(pageDict.toolbar.imageCount, {
                    count: items.length,
                  })}
                </span>
                <span className="ml-2 text-xs text-[#64748b]">
                  {formatMessage(pageDict.toolbar.totalSize, {
                    size: formatBytes(totalSourceBytes),
                  })}
                </span>
                {thumbProgress && (
                  <span className="ml-2 text-xs font-medium text-[#d97706]">
                    {formatMessage(pageDict.toolbar.generatingThumbs, {
                      done: thumbProgress.done,
                      total: thumbProgress.total,
                    })}
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="rounded-lg bg-[#e5322d] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#c8231e]"
                >
                  + {pageDict.dropzone.addMore}
                </button>
                <button
                  type="button"
                  onClick={handleClearAll}
                  className="rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#64748b] transition-colors hover:bg-gray-50 hover:text-[#dc2626]"
                >
                  {pageDict.dropzone.clearAll}
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="mr-1 text-xs font-semibold text-[#64748b]">
                {pageDict.toolbar.sortLabel}:
              </span>
              <button
                type="button"
                onClick={() => setItems((prev) => sortImagesByName(prev, "asc"))}
                className="rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-medium text-[#33333b] hover:border-gray-300 hover:bg-gray-50"
              >
                {pageDict.toolbar.sortNameAsc}
              </button>
              <button
                type="button"
                onClick={() => setItems((prev) => sortImagesByName(prev, "desc"))}
                className="rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-medium text-[#33333b] hover:border-gray-300 hover:bg-gray-50"
              >
                {pageDict.toolbar.sortNameDesc}
              </button>
              <button
                type="button"
                onClick={() =>
                  setItems((prev) => sortImagesByLastModified(prev, "asc"))
                }
                className="rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-medium text-[#33333b] hover:border-gray-300 hover:bg-gray-50"
              >
                {pageDict.toolbar.sortDateAsc}
              </button>
              <button
                type="button"
                onClick={() =>
                  setItems((prev) => sortImagesByLastModified(prev, "desc"))
                }
                className="rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-medium text-[#33333b] hover:border-gray-300 hover:bg-gray-50"
              >
                {pageDict.toolbar.sortDateDesc}
              </button>
            </div>

            <ImageGrid
              items={items}
              labels={pageDict.grid}
              onReorder={handleReorder}
              onRotate={handleRotate}
              onRemove={handleRemove}
              onMove={handleMove}
            />
          </div>

          <aside className="flex flex-col gap-5 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm lg:sticky lg:top-20 lg:self-start">
            <h2 className="text-sm font-bold text-[#16161a]">
              {pageDict.options.heading}
            </h2>

            <div className="space-y-1.5">
              <label
                htmlFor="img2pdf-page-size"
                className="block text-xs font-semibold text-[#33333b]"
              >
                {pageDict.options.pageSize.label}
              </label>
              <select
                id="img2pdf-page-size"
                value={pageSize}
                onChange={(event) =>
                  setPageSize(event.target.value as PageSizePreset)
                }
                className="w-full rounded-xl border border-gray-300 bg-white px-3 py-2 text-sm text-[#16161a]"
              >
                <option value="a4">{pageDict.options.pageSize.a4}</option>
                <option value="letter">{pageDict.options.pageSize.letter}</option>
                <option value="fit">{pageDict.options.pageSize.fit}</option>
              </select>
            </div>

            {pageSize !== "fit" && (
              <div className="space-y-1.5">
                <label
                  htmlFor="img2pdf-orientation"
                  className="block text-xs font-semibold text-[#33333b]"
                >
                  {pageDict.options.orientation.label}
                </label>
                <select
                  id="img2pdf-orientation"
                  value={orientation}
                  onChange={(event) =>
                    setOrientation(event.target.value as PageOrientation)
                  }
                  className="w-full rounded-xl border border-gray-300 bg-white px-3 py-2 text-sm text-[#16161a]"
                >
                  <option value="auto">{pageDict.options.orientation.auto}</option>
                  <option value="portrait">
                    {pageDict.options.orientation.portrait}
                  </option>
                  <option value="landscape">
                    {pageDict.options.orientation.landscape}
                  </option>
                </select>
              </div>
            )}

            <fieldset className="space-y-2">
              <legend className="text-xs font-semibold text-[#33333b]">
                {pageDict.options.margin.label}
              </legend>
              <div className="grid grid-cols-3 gap-2">
                {(["none", "small", "large"] as const).map((preset) => {
                  const active = margin === preset;
                  return (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setMargin(preset)}
                      aria-pressed={active}
                      className={`rounded-lg border px-2 py-2 text-xs font-semibold transition-colors ${
                        active
                          ? "border-[#e5322d] bg-[#fef2f2] text-[#e5322d]"
                          : "border-gray-200 bg-white text-[#33333b] hover:bg-gray-50"
                      }`}
                    >
                      {pageDict.options.margin[preset]}
                    </button>
                  );
                })}
              </div>
            </fieldset>

            <div className="space-y-1.5">
              <label
                htmlFor="img2pdf-quality"
                className="block text-xs font-semibold text-[#33333b]"
              >
                {pageDict.options.quality.label}
              </label>
              <select
                id="img2pdf-quality"
                value={quality}
                onChange={(event) =>
                  setQuality(event.target.value as ImageQualityPreset)
                }
                className="w-full rounded-xl border border-gray-300 bg-white px-3 py-2 text-sm text-[#16161a]"
              >
                <option value="high">{pageDict.options.quality.high}</option>
                <option value="balanced">
                  {pageDict.options.quality.balanced}
                </option>
                <option value="compact">
                  {pageDict.options.quality.compact}
                </option>
              </select>
            </div>

            <div className="rounded-xl border border-gray-200 bg-[#f8f9fc] p-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-[#64748b]">
                  {pageDict.options.estimateLabel}
                </span>
                <span className="font-mono font-bold text-[#16161a]">
                  ~{formatBytes(estimatedBytes)}
                </span>
              </div>
              <p className="mt-1 text-[11px] text-[#64748b]">
                {formatMessage(pageDict.options.budgetLabel, {
                  budget: formatBytes(outputBudgetBytes),
                })}
              </p>
            </div>

            {exceedsBudget && (
              <div
                role="status"
                className="rounded-xl border border-[#fde68a] bg-[#fffbeb] p-3 text-xs leading-5 text-[#b45309]"
              >
                {formatMessage(pageDict.options.multiPartNotice, {
                  budget: formatBytes(outputBudgetBytes),
                })}
              </div>
            )}

            <label className="flex cursor-pointer items-start gap-2 text-xs leading-5 text-[#33333b]">
              <input
                type="checkbox"
                checked={skipFailedImages}
                onChange={(event) => setSkipFailedImages(event.target.checked)}
                className="mt-0.5 accent-[#e5322d]"
              />
              <span>{pageDict.options.skipFailedLabel}</span>
            </label>

            <button
              type="button"
              onClick={() => void handleCreatePdf()}
              disabled={items.length === 0}
              className="w-full rounded-xl bg-[#e5322d] px-5 py-3.5 text-sm font-bold text-white shadow-md shadow-[#e5322d]/20 transition-colors hover:bg-[#c8231e] disabled:cursor-not-allowed disabled:opacity-45"
            >
              {pageDict.actions.createPdf}
            </button>
          </aside>
        </div>
      )}
    </div>
  );
}
