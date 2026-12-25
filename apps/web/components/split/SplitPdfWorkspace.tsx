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
import {
  CoreError,
  expandPageRanges,
  formatPageSelection,
  isCoreError,
  parsePageRanges,
  selectAllPages,
  selectEvenPages,
  selectOddPages,
  shouldWarnLargeSplit,
  validatePdfBytes,
  validatePdfFileMeta,
  type CoreErrorCode,
  type SplitMode,
  type SplitPdfRequest,
} from "@omnipdf/core";
import { PdfThumbnailGrid } from "@/components/split/PdfThumbnailGrid";
import {
  SplitResultPanel,
  type SplitResultInfo,
} from "@/components/split/SplitResultPanel";
import { formatMessage, type Dictionary, type Locale } from "@/lib/i18n";
import {
  openPdfForThumbnails,
  type PdfRenderHandle,
} from "@/lib/pdf-renderer";
import {
  runSplitInWorker,
  type SplitWorkerJob,
} from "@/lib/split-worker-client";

const MOBILE_WARN_BYTES = 100 * 1024 * 1024;
const DESKTOP_WARN_BYTES = 300 * 1024 * 1024;

type WorkspacePhase =
  | "idle"
  | "loading"
  | "ready"
  | "processing"
  | "result"
  | "error";

interface SplitPdfWorkspaceProps {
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

function getDownloadBaseName(fileName: string): string {
  const withoutExt = fileName.replace(/\.pdf$/i, "").trim();
  const sanitized = withoutExt.replace(/[\\/:*?"<>|]+/g, "_");
  return sanitized || "document";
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

export function SplitPdfWorkspace({ locale, dict }: SplitPdfWorkspaceProps) {
  const splitDict = dict.splitPage;
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const pdfHandleRef = useRef<PdfRenderHandle | null>(null);
  const activeJobRef = useRef<SplitWorkerJob | null>(null);
  const objectUrlRef = useRef<string | null>(null);
  const sourceBytesRef = useRef<Uint8Array | null>(null);

  const [phase, setPhase] = useState<WorkspacePhase>("idle");
  const [isDragging, setIsDragging] = useState(false);
  const [fileName, setFileName] = useState("");
  const [fileSize, setFileSize] = useState(0);
  const [pdfHandle, setPdfHandle] = useState<PdfRenderHandle | null>(null);
  const [largeFileWarning, setLargeFileWarning] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [mode, setMode] = useState<SplitMode>("extract");
  const [rangeText, setRangeText] = useState("");
  const [selectedPages, setSelectedPages] = useState<Set<number>>(
    () => new Set(),
  );
  const [confirmLargeSplit, setConfirmLargeSplit] = useState(false);

  const [progress, setProgress] = useState({ done: 0, total: 0 });
  const [result, setResult] = useState<SplitResultInfo | null>(null);

  const revokeObjectUrl = useCallback(() => {
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
  }, []);

  const destroyPdfHandle = useCallback(() => {
    if (pdfHandleRef.current) {
      const handle = pdfHandleRef.current;
      pdfHandleRef.current = null;
      void handle.destroy();
    }
  }, []);

  const cancelActiveJob = useCallback(() => {
    if (activeJobRef.current) {
      const job = activeJobRef.current;
      activeJobRef.current = null;
      job.cancel();
    }
  }, []);

  const resetAll = useCallback(() => {
    cancelActiveJob();
    revokeObjectUrl();
    destroyPdfHandle();
    sourceBytesRef.current = null;

    setPhase("idle");
    setFileName("");
    setFileSize(0);
    setPdfHandle(null);
    setLargeFileWarning(null);
    setLoadError(null);
    setMode("extract");
    setRangeText("");
    setSelectedPages(new Set());
    setConfirmLargeSplit(false);
    setProgress({ done: 0, total: 0 });
    setResult(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }, [cancelActiveJob, destroyPdfHandle, revokeObjectUrl]);

  useEffect(() => {
    return () => {
      cancelActiveJob();
      revokeObjectUrl();
      destroyPdfHandle();
      sourceBytesRef.current = null;
    };
  }, [cancelActiveJob, destroyPdfHandle, revokeObjectUrl]);

  const handleFile = useCallback(
    async (file: File) => {
      cancelActiveJob();
      revokeObjectUrl();
      destroyPdfHandle();
      setResult(null);
      setLoadError(null);
      setLargeFileWarning(null);
      setConfirmLargeSplit(false);
      setPhase("loading");

      try {
        validatePdfFileMeta(file.name, file.type);

        const isMobile =
          typeof window !== "undefined" && window.innerWidth < 768;
        const threshold = isMobile ? MOBILE_WARN_BYTES : DESKTOP_WARN_BYTES;
        if (file.size > threshold) {
          setLargeFileWarning(
            formatMessage(splitDict.warnings.largeFileSize, {
              size: formatBytes(file.size),
              threshold: isMobile ? "100 MB" : "300 MB",
            }),
          );
        }

        const buffer = await file.arrayBuffer();
        const bytes = new Uint8Array(buffer);
        validatePdfBytes(bytes);

        const handle = await openPdfForThumbnails(bytes);
        sourceBytesRef.current = bytes;
        pdfHandleRef.current = handle;

        setFileName(file.name);
        setFileSize(file.size);
        setPdfHandle(handle);
        setMode("extract");
        setSelectedPages(new Set());
        setRangeText("");
        setPhase("ready");
      } catch (error) {
        sourceBytesRef.current = null;
        setPdfHandle(null);
        setLoadError(getErrorMessage(error, dict.errors));
        setPhase("error");
      }
    },
    [
      cancelActiveJob,
      destroyPdfHandle,
      dict.errors,
      revokeObjectUrl,
      splitDict.warnings.largeFileSize,
    ],
  );

  const onFileInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      void handleFile(file);
    }
    event.target.value = "";
  };

  const onDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    const file = event.dataTransfer.files?.[0];
    if (file) {
      void handleFile(file);
    }
  };

  const onDropzoneKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      fileInputRef.current?.click();
    }
  };

  const pageCount = pdfHandle?.pageCount ?? 0;

  const rangeValidation = useMemo<{
    errorCode: CoreErrorCode | null;
    rangeCount: number;
    pageTotal: number;
  }>(() => {
    if (mode === "each-page") {
      return { errorCode: null, rangeCount: pageCount, pageTotal: pageCount };
    }

    if (pageCount < 1) {
      return { errorCode: "NO_PAGES_SELECTED", rangeCount: 0, pageTotal: 0 };
    }

    try {
      const ranges = parsePageRanges(rangeText, pageCount);
      const expanded = expandPageRanges(ranges, pageCount);
      return {
        errorCode: null,
        rangeCount: ranges.length,
        pageTotal: expanded.length,
      };
    } catch (error) {
      if (isCoreError(error)) {
        return { errorCode: error.code, rangeCount: 0, pageTotal: 0 };
      }
      return { errorCode: "INVALID_PAGE_RANGE", rangeCount: 0, pageTotal: 0 };
    }
  }, [mode, pageCount, rangeText]);

  const handleRangeTextChange = (nextValue: string) => {
    setRangeText(nextValue);

    if (pageCount < 1 || nextValue.trim().length === 0) {
      setSelectedPages(new Set());
      return;
    }

    try {
      const expanded = expandPageRanges(nextValue, pageCount);
      setSelectedPages(new Set(expanded));
    } catch {
      // Keep the current thumbnail highlight until input becomes valid again.
    }
  };

  const applySelection = useCallback(
    (pages: number[]) => {
      setSelectedPages(new Set(pages));
      setRangeText(formatPageSelection(pages, pageCount));
    },
    [pageCount],
  );

  const handleTogglePage = useCallback(
    (pageNumber: number) => {
      const next = new Set(selectedPages);
      if (next.has(pageNumber)) {
        next.delete(pageNumber);
      } else {
        next.add(pageNumber);
      }
      const sorted = Array.from(next).sort((a, b) => a - b);
      setSelectedPages(next);
      setRangeText(formatPageSelection(sorted, pageCount));
    },
    [pageCount, selectedPages],
  );

  const needsLargeSplitConfirmation =
    mode === "each-page" && shouldWarnLargeSplit(pageCount);

  const canSubmit =
    phase === "ready" &&
    pdfHandle !== null &&
    rangeValidation.errorCode === null &&
    (!needsLargeSplitConfirmation || confirmLargeSplit);

  const handleSplit = async () => {
    const sourceBytes = sourceBytesRef.current;
    if (!sourceBytes || !canSubmit) {
      return;
    }

    revokeObjectUrl();
    setLoadError(null);
    setProgress({ done: 0, total: pageCount });
    setPhase("processing");

    let request: SplitPdfRequest;
    if (mode === "each-page") {
      request = { mode: "each-page" };
    } else if (mode === "per-range") {
      request = { mode: "per-range", ranges: rangeText };
    } else {
      request = { mode: "extract", ranges: rangeText };
    }

    const job = runSplitInWorker(sourceBytes, request, (done, total) => {
      setProgress({ done, total });
    });
    activeJobRef.current = job;

    try {
      const output = await job.promise;
      if (activeJobRef.current === job) {
        activeJobRef.current = null;
      }

      const baseName = getDownloadBaseName(fileName);
      if (output.mode === "extract") {
        const blob = new Blob([output.buffer], { type: "application/pdf" });
        const url = URL.createObjectURL(blob);
        objectUrlRef.current = url;
        setResult({
          objectUrl: url,
          downloadName: `${baseName}-split.pdf`,
          format: "PDF",
          originalSizeBytes: fileSize,
          outputSizeBytes: output.buffer.byteLength,
          countLabel: "pages",
          countValue: output.pageCount,
        });
      } else {
        const blob = new Blob([output.buffer], { type: "application/zip" });
        const url = URL.createObjectURL(blob);
        objectUrlRef.current = url;
        setResult({
          objectUrl: url,
          downloadName: `${baseName}-pages.zip`,
          format: "ZIP",
          originalSizeBytes: fileSize,
          outputSizeBytes: output.buffer.byteLength,
          countLabel: "files",
          countValue: output.fileCount,
        });
      }

      setPhase("result");
    } catch (error) {
      if (activeJobRef.current === job) {
        activeJobRef.current = null;
      }

      if (error instanceof CoreError && error.code === "CANCELLED") {
        setPhase("ready");
        return;
      }

      setLoadError(getErrorMessage(error, dict.errors));
      setPhase("ready");
    }
  };

  const handleCancelProcessing = () => {
    cancelActiveJob();
    setPhase("ready");
  };

  const handleAdjustRanges = () => {
    revokeObjectUrl();
    setResult(null);
    setLoadError(null);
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
        accept=".pdf,application/pdf"
        onChange={onFileInputChange}
        className="sr-only"
        aria-label={splitDict.dropzone.button}
      />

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
              ? "border-[#f87171] bg-[#fef2f2]"
              : "border-gray-300 bg-white hover:border-[#fca5a5]"
          }`}
        >
          <span
            aria-hidden="true"
            className="mb-4 inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-[#fef2f2] text-2xl font-semibold text-[#e5322d]"
          >
            ⬒
          </span>
          <h2 className="text-xl font-bold text-[#16161a]">
            {isDragging ? splitDict.dropzone.dragging : splitDict.dropzone.title}
          </h2>
          <p className="mt-2 max-w-md text-sm text-[#64748b]">
            {splitDict.dropzone.subtitle}
          </p>
          <span className="mt-6 inline-flex items-center rounded-xl bg-[#e5322d] px-8 py-4 text-base font-bold text-white shadow-lg shadow-[#e5322d]/20 transition-colors hover:bg-[#c8231e]">
            {splitDict.dropzone.button}
          </span>
          <p className="mt-4 text-xs text-[#64748b]">
            {splitDict.dropzone.hint}
          </p>
        </div>
      )}

      {phase === "loading" && (
        <section
          aria-live="polite"
          className="flex min-h-[240px] flex-col items-center justify-center rounded-2xl border border-gray-200 bg-white p-8 text-center shadow-xs"
        >
          <div className="h-9 w-9 animate-spin rounded-full border-3 border-gray-200 border-t-[#e5322d]" />
          <h2 className="mt-4 text-base font-semibold text-[#16161a]">
            {splitDict.loading.title}
          </h2>
          <p className="mt-1 text-sm text-[#64748b]">
            {splitDict.loading.subtitle}
          </p>
        </section>
      )}

      {phase === "error" && (
        <section
          role="alert"
          className="rounded-2xl border border-[#fecaca] bg-[#fef2f2] p-8 text-center"
        >
          <p className="text-sm font-semibold text-[#dc2626]">
            {loadError ?? dict.errors.UNKNOWN}
          </p>
          <button
            type="button"
            onClick={resetAll}
            className="mt-5 rounded-xl bg-[#16161a] px-5 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90"
          >
            {splitDict.actions.retry}
          </button>
        </section>
      )}

      {phase === "processing" && (
        <section
          aria-live="polite"
          className="rounded-2xl border border-gray-200 bg-white p-8 shadow-sm sm:p-12"
        >
          <div className="mx-auto max-w-lg text-center">
            <h2 className="text-xl font-bold text-[#16161a]">
              {splitDict.progress.title}
            </h2>
            <p className="mt-2 text-sm text-[#64748b]">
              {progress.total > 0
                ? formatMessage(splitDict.progress.processing, {
                    done: progress.done,
                    total: progress.total,
                  })
                : splitDict.progress.preparing}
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
              {splitDict.actions.cancel}
            </button>
          </div>
        </section>
      )}

      {phase === "result" && result && (
        <SplitResultPanel
          locale={locale}
          result={result}
          dict={splitDict}
          formatBytes={formatBytes}
          onAdjustRanges={handleAdjustRanges}
          onSplitAnother={resetAll}
        />
      )}

      {phase === "ready" && pdfHandle && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="space-y-4">
            {largeFileWarning && (
              <div
                role="status"
                className="rounded-xl border border-[#fde68a] bg-[#fffbeb] px-4 py-3 text-xs leading-5 text-[#b45309]"
              >
                {largeFileWarning}
              </div>
            )}

            {loadError && (
              <div
                role="alert"
                className="rounded-xl border border-[#fecaca] bg-[#fef2f2] px-4 py-3 text-sm text-[#dc2626]"
              >
                {loadError}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gray-200 bg-white px-4 py-3 shadow-xs">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-[#16161a]">
                  {fileName}
                </p>
                <p className="text-xs text-[#64748b]">
                  {formatMessage(splitDict.fileBar.pages, { count: pageCount })}
                  {" • "}
                  {formatMessage(splitDict.fileBar.fileSize, {
                    size: formatBytes(fileSize),
                  })}
                  {mode !== "each-page" && (
                    <>
                      {" • "}
                      {formatMessage(splitDict.fileBar.selectedCount, {
                        count: selectedPages.size,
                      })}
                    </>
                  )}
                </p>
              </div>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="shrink-0 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#33333b] transition-colors hover:bg-gray-50"
              >
                {splitDict.dropzone.changeFile}
              </button>
            </div>

            {mode !== "each-page" && (
              <div className="flex flex-wrap items-center gap-2">
                <span className="mr-1 text-xs font-semibold text-[#64748b]">
                  {splitDict.quickSelect.label}:
                </span>
                <button
                  type="button"
                  onClick={() => applySelection(selectAllPages(pageCount))}
                  className="rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-medium text-[#33333b] hover:border-gray-300 hover:bg-gray-50"
                >
                  {splitDict.quickSelect.all}
                </button>
                <button
                  type="button"
                  onClick={() => applySelection([])}
                  className="rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-medium text-[#33333b] hover:border-gray-300 hover:bg-gray-50"
                >
                  {splitDict.quickSelect.clear}
                </button>
                <button
                  type="button"
                  onClick={() => applySelection(selectEvenPages(pageCount))}
                  className="rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-medium text-[#33333b] hover:border-gray-300 hover:bg-gray-50"
                >
                  {splitDict.quickSelect.even}
                </button>
                <button
                  type="button"
                  onClick={() => applySelection(selectOddPages(pageCount))}
                  className="rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-medium text-[#33333b] hover:border-gray-300 hover:bg-gray-50"
                >
                  {splitDict.quickSelect.odd}
                </button>
              </div>
            )}

            <PdfThumbnailGrid
              pdfHandle={pdfHandle}
              selectedPages={selectedPages}
              readOnly={mode === "each-page"}
              onTogglePage={handleTogglePage}
              labels={splitDict.thumbnails}
            />
          </div>

          <aside className="flex flex-col gap-5 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm lg:sticky lg:top-20 lg:self-start">
            <fieldset className="space-y-2.5">
              <legend className="text-sm font-bold text-[#16161a]">
                {splitDict.modes.label}
              </legend>

              {(
                [
                  { id: "extract", copy: splitDict.modes.extract },
                  { id: "each-page", copy: splitDict.modes.eachPage },
                  { id: "per-range", copy: splitDict.modes.perRange },
                ] as const
              ).map((item) => {
                const active = mode === item.id;
                return (
                  <label
                    key={item.id}
                    className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition-colors ${
                      active
                        ? "border-[#e5322d] bg-[#fef2f2]"
                        : "border-gray-200 bg-white hover:border-gray-300"
                    }`}
                  >
                    <input
                      type="radio"
                      name="split-mode"
                      value={item.id}
                      checked={active}
                      onChange={() => {
                        setMode(item.id);
                        setConfirmLargeSplit(false);
                      }}
                      className="mt-1 accent-[#e5322d]"
                    />
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold text-[#16161a]">
                        {item.copy.title}
                      </span>
                      <span className="mt-0.5 block text-xs leading-5 text-[#64748b]">
                        {item.copy.description}
                      </span>
                    </span>
                  </label>
                );
              })}
            </fieldset>

            {mode !== "each-page" ? (
              <div className="space-y-2">
                <label
                  htmlFor="split-page-ranges"
                  className="block text-sm font-bold text-[#16161a]"
                >
                  {splitDict.rangeInput.label}
                </label>
                <input
                  id="split-page-ranges"
                  type="text"
                  value={rangeText}
                  onChange={(event) => handleRangeTextChange(event.target.value)}
                  placeholder={splitDict.rangeInput.placeholder}
                  aria-invalid={rangeValidation.errorCode !== null}
                  aria-describedby="split-page-ranges-help split-page-ranges-status"
                  className="w-full rounded-xl border border-gray-300 bg-white px-3.5 py-2.5 font-mono text-sm text-[#16161a] placeholder:text-[#94a3b8]"
                />
                <p
                  id="split-page-ranges-help"
                  className="text-xs leading-5 text-[#64748b]"
                >
                  {splitDict.rangeInput.helper}
                </p>

                <div
                  id="split-page-ranges-status"
                  aria-live="polite"
                  className="text-xs font-medium"
                >
                  {rangeValidation.errorCode ? (
                    <p className="text-[#dc2626]">
                      {dict.errors[rangeValidation.errorCode]}
                    </p>
                  ) : mode === "extract" ? (
                    <p className="text-[#15803d]">
                      {formatMessage(splitDict.rangeInput.previewPdf, {
                        count: rangeValidation.pageTotal,
                      })}
                    </p>
                  ) : (
                    <p className="text-[#15803d]">
                      {formatMessage(splitDict.rangeInput.previewZip, {
                        count: rangeValidation.rangeCount,
                      })}
                    </p>
                  )}
                </div>
              </div>
            ) : (
              <p className="rounded-xl border border-gray-200 bg-[#f8f9fc] p-3 text-xs leading-5 text-[#64748b]">
                {formatMessage(splitDict.rangeInput.eachPageNote, {
                  count: pageCount,
                })}
              </p>
            )}

            {needsLargeSplitConfirmation && (
              <div className="space-y-2 rounded-xl border border-[#fde68a] bg-[#fffbeb] p-3 text-xs leading-5 text-[#b45309]">
                <p>
                  {formatMessage(splitDict.warnings.largePageSplit, {
                    count: pageCount,
                  })}
                </p>
                <label className="flex cursor-pointer items-start gap-2 font-medium">
                  <input
                    type="checkbox"
                    checked={confirmLargeSplit}
                    onChange={(event) => setConfirmLargeSplit(event.target.checked)}
                    className="mt-0.5 accent-[#e5322d]"
                  />
                  <span>{splitDict.warnings.largePageSplitConfirm}</span>
                </label>
              </div>
            )}

            <button
              type="button"
              onClick={() => void handleSplit()}
              disabled={!canSubmit}
              className="w-full rounded-xl bg-[#e5322d] px-5 py-3.5 text-sm font-bold text-white shadow-md shadow-[#e5322d]/20 transition-colors hover:bg-[#c8231e] disabled:cursor-not-allowed disabled:opacity-45"
            >
              {splitDict.actions.splitButton}
            </button>
          </aside>
        </div>
      )}
    </div>
  );
}
