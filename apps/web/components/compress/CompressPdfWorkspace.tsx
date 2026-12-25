"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type KeyboardEvent,
} from "react";
import {
  CoreError,
  inspectPdfForCompression,
  isCoreError,
  validatePdfBytes,
  validatePdfFileMeta,
  type CompressLevel,
  type CompressPdfInspection,
} from "@omnipdf/core";
import {
  CompressResultPanel,
  type CompressResultInfo,
} from "@/components/compress/CompressResultPanel";
import {
  runCompressInWorker,
  type CompressProgressStage,
  type CompressWorkerJob,
} from "@/lib/compress-worker-client";
import { formatMessage, type Dictionary, type Locale } from "@/lib/i18n";
import {
  openPdfForThumbnails,
  type PdfRenderHandle,
} from "@/lib/pdf-renderer";

const MOBILE_WARN_BYTES = 100 * 1024 * 1024;
const DESKTOP_WARN_BYTES = 300 * 1024 * 1024;

type WorkspacePhase =
  | "idle"
  | "loading"
  | "ready"
  | "processing"
  | "result"
  | "error";

interface CompressPdfWorkspaceProps {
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

function FirstPagePreview({
  pdfHandle,
  label,
  unavailableLabel,
}: {
  pdfHandle: PdfRenderHandle;
  label: string;
  unavailableLabel: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }

    const controller = new AbortController();
    let active = true;

    void pdfHandle
      .renderThumbnail(1, canvas, 240, controller.signal)
      .then(() => {
        if (active && !controller.signal.aborted) {
          setStatus("ready");
        }
      })
      .catch(() => {
        if (active && !controller.signal.aborted) {
          setStatus("error");
        }
      });

    return () => {
      active = false;
      controller.abort();
      canvas.width = 0;
      canvas.height = 0;
    };
  }, [pdfHandle]);

  return (
    <div className="mx-auto flex w-full max-w-[260px] flex-col items-center">
      <div className="relative flex aspect-[3/4] w-full items-center justify-center overflow-hidden rounded-xl border border-gray-200 bg-white shadow-xs">
        <canvas
          ref={canvasRef}
          className={`h-full w-full object-contain transition-opacity ${
            status === "ready" ? "opacity-100" : "opacity-0"
          }`}
          aria-hidden="true"
        />
        {status === "loading" && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#f1f3f7]">
            <div className="h-7 w-7 animate-spin rounded-full border-3 border-gray-200 border-t-[#22c55e]" />
          </div>
        )}
        {status === "error" && (
          <span className="absolute inset-0 flex items-center justify-center bg-[#f1f3f7] px-3 text-center text-xs text-[#64748b]">
            {unavailableLabel}
          </span>
        )}
      </div>
      <span className="mt-2.5 text-xs font-medium text-[#64748b]">{label}</span>
    </div>
  );
}

export function CompressPdfWorkspace({
  locale,
  dict,
}: CompressPdfWorkspaceProps) {
  const pageDict = dict.compressPage;
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const sourceBytesRef = useRef<Uint8Array | null>(null);
  const pdfHandleRef = useRef<PdfRenderHandle | null>(null);
  const activeJobRef = useRef<CompressWorkerJob | null>(null);
  const objectUrlRef = useRef<string | null>(null);

  const [phase, setPhase] = useState<WorkspacePhase>("idle");
  const [isDragging, setIsDragging] = useState(false);
  const [fileName, setFileName] = useState("");
  const [inspection, setInspection] = useState<CompressPdfInspection | null>(
    null,
  );
  const [pdfHandle, setPdfHandle] = useState<PdfRenderHandle | null>(null);
  const [largeFileWarning, setLargeFileWarning] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [level, setLevel] = useState<CompressLevel>("balanced");
  const [confirmMaxLoss, setConfirmMaxLoss] = useState(false);
  const [confirmSignatureLoss, setConfirmSignatureLoss] = useState(false);

  const [progress, setProgress] = useState<{
    stage: CompressProgressStage;
    done: number;
    total: number;
  }>({ stage: "optimizing", done: 0, total: 0 });
  const [result, setResult] = useState<CompressResultInfo | null>(null);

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
    setInspection(null);
    setPdfHandle(null);
    setLargeFileWarning(null);
    setLoadError(null);
    setLevel("balanced");
    setConfirmMaxLoss(false);
    setConfirmSignatureLoss(false);
    setProgress({ stage: "optimizing", done: 0, total: 0 });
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
      setConfirmMaxLoss(false);
      setConfirmSignatureLoss(false);
      setPhase("loading");

      try {
        validatePdfFileMeta(file.name, file.type);

        const isMobile =
          typeof window !== "undefined" && window.innerWidth < 768;
        const threshold = isMobile ? MOBILE_WARN_BYTES : DESKTOP_WARN_BYTES;
        if (file.size > threshold) {
          setLargeFileWarning(
            formatMessage(pageDict.warnings.largeFileSize, {
              size: formatBytes(file.size),
              threshold: isMobile ? "100 MB" : "300 MB",
            }),
          );
        }

        const buffer = await file.arrayBuffer();
        const bytes = new Uint8Array(buffer);
        validatePdfBytes(bytes);

        const [info, handle] = await Promise.all([
          inspectPdfForCompression(bytes),
          openPdfForThumbnails(bytes),
        ]);

        sourceBytesRef.current = bytes;
        pdfHandleRef.current = handle;

        setFileName(file.name);
        setInspection(info);
        setPdfHandle(handle);
        setLevel("balanced");
        setPhase("ready");
      } catch (error) {
        sourceBytesRef.current = null;
        setPdfHandle(null);
        setInspection(null);
        setLoadError(getErrorMessage(error, dict.errors));
        setPhase("error");
      }
    },
    [
      cancelActiveJob,
      destroyPdfHandle,
      dict.errors,
      pageDict.warnings.largeFileSize,
      revokeObjectUrl,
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

  const needsMaxConfirmation = level === "max";
  const needsSignatureConfirmation = inspection?.hasDigitalSignature === true;

  const canCompress =
    phase === "ready" &&
    inspection !== null &&
    (!needsMaxConfirmation || confirmMaxLoss) &&
    (!needsSignatureConfirmation || confirmSignatureLoss);

  const handleCompress = async () => {
    const sourceBytes = sourceBytesRef.current;
    if (!sourceBytes || !canCompress) {
      return;
    }

    revokeObjectUrl();
    setLoadError(null);
    setProgress({
      stage: level === "max" ? "rasterizing" : "optimizing",
      done: 0,
      total: inspection?.pageCount ?? 0,
    });
    setPhase("processing");

    const job = runCompressInWorker(
      sourceBytes,
      level,
      pdfHandleRef.current,
      (stage, done, total) => {
        setProgress({ stage, done, total });
      },
    );
    activeJobRef.current = job;

    try {
      const output = await job.promise;
      if (activeJobRef.current === job) {
        activeJobRef.current = null;
      }

      const blob = new Blob([output.buffer], { type: "application/pdf" });
      const objectUrl = URL.createObjectURL(blob);
      objectUrlRef.current = objectUrl;

      const baseName = getDownloadBaseName(fileName);
      setResult({
        objectUrl,
        downloadName: `${baseName}-compressed.pdf`,
        level: output.level,
        originalSize: output.originalSize,
        compressedSize: output.compressedSize,
        reductionPercent: output.reductionPercent,
        alreadyOptimized: output.alreadyOptimized,
        pageCount: output.pageCount,
        imagesRecompressed: output.imagesRecompressed,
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

      setLoadError(getErrorMessage(error, dict.errors));
      setPhase("ready");
    }
  };

  const handleCancelProcessing = () => {
    cancelActiveJob();
    setPhase("ready");
  };

  const handleTryAnotherLevel = () => {
    revokeObjectUrl();
    setResult(null);
    setLoadError(null);
    setPhase("ready");
  };

  const progressPercent =
    progress.total > 0
      ? Math.min(100, Math.round((progress.done / progress.total) * 100))
      : 0;

  const progressLabel =
    progress.total === 0
      ? pageDict.progress.preparing
      : progress.stage === "rasterizing"
        ? formatMessage(pageDict.progress.rasterizing, {
            done: progress.done,
            total: progress.total,
          })
        : progress.stage === "assembling"
          ? pageDict.progress.assembling
          : formatMessage(pageDict.progress.optimizing, {
              done: progress.done,
              total: progress.total,
            });

  const levelCards: Array<{
    id: CompressLevel;
    copy: Dictionary["compressPage"]["levels"]["light"];
    recommended?: boolean;
  }> = [
    { id: "light", copy: pageDict.levels.light },
    { id: "balanced", copy: pageDict.levels.balanced, recommended: true },
    { id: "max", copy: pageDict.levels.max },
  ];

  return (
    <div className="space-y-6">
      <input
        ref={fileInputRef}
        type="file"
        accept=".pdf,application/pdf"
        onChange={onFileInputChange}
        className="sr-only"
        aria-label={pageDict.dropzone.button}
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
              ? "border-[#22c55e] bg-[#f0fdf4]"
              : "border-gray-300 bg-white hover:border-[#86efac]"
          }`}
        >
          <span
            aria-hidden="true"
            className="mb-4 inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-[#dcfce7] text-[#15803d]"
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
              <path d="M4 14h6v6" />
              <path d="M20 10h-6V4" />
              <path d="m14 10 7-7" />
              <path d="m3 21 7-7" />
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

      {phase === "loading" && (
        <section
          aria-live="polite"
          className="flex min-h-[240px] flex-col items-center justify-center rounded-2xl border border-gray-200 bg-white p-8 text-center shadow-xs"
        >
          <div className="h-9 w-9 animate-spin rounded-full border-3 border-gray-200 border-t-[#22c55e]" />
          <h2 className="mt-4 text-base font-semibold text-[#16161a]">
            {pageDict.loading.title}
          </h2>
          <p className="mt-1 text-sm text-[#64748b]">
            {pageDict.loading.subtitle}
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
            {pageDict.actions.retry}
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
              {pageDict.progress.title}
            </h2>
            <p className="mt-2 text-sm text-[#64748b]">{progressLabel}</p>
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
        <CompressResultPanel
          locale={locale}
          result={result}
          dict={pageDict}
          donateDict={dict.splitPage.donate}
          formatBytes={formatBytes}
          onTryAnotherLevel={handleTryAnotherLevel}
          onCompressAnother={resetAll}
        />
      )}

      {phase === "ready" && inspection && pdfHandle && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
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

            <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 pb-4">
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-[#16161a]">
                    {fileName}
                  </p>
                  <p className="mt-0.5 text-xs text-[#64748b]">
                    {formatMessage(pageDict.fileBar.pages, {
                      count: inspection.pageCount,
                    })}
                    {" • "}
                    {formatMessage(pageDict.fileBar.fileSize, {
                      size: formatBytes(inspection.byteLength),
                    })}
                    {" • "}
                    {formatMessage(pageDict.fileBar.images, {
                      count: inspection.embeddedImageCount,
                    })}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="shrink-0 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#33333b] transition-colors hover:bg-gray-50"
                >
                  {pageDict.dropzone.changeFile}
                </button>
              </div>

              <div className="mt-6">
                <FirstPagePreview
                  pdfHandle={pdfHandle}
                  label={pageDict.fileBar.previewLabel}
                  unavailableLabel={pageDict.fileBar.previewUnavailable}
                />
              </div>
            </div>
          </div>

          <aside className="flex flex-col gap-5 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm lg:sticky lg:top-20 lg:self-start">
            <fieldset className="space-y-3">
              <legend className="text-sm font-bold text-[#16161a]">
                {pageDict.levels.heading}
              </legend>

              {levelCards.map((item) => {
                const active = level === item.id;
                return (
                  <label
                    key={item.id}
                    className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition-colors ${
                      active
                        ? "border-[#e5322d] bg-[#fef2f2]"
                        : "border-gray-200 bg-white hover:border-gray-300"
                    }`}
                  >
                    <input
                      type="radio"
                      name="compress-level"
                      value={item.id}
                      checked={active}
                      onChange={() => {
                        setLevel(item.id);
                        setConfirmMaxLoss(false);
                      }}
                      className="mt-1 accent-[#e5322d]"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold text-[#16161a]">
                          {item.copy.title}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                            item.recommended
                              ? "bg-[#dcfce7] text-[#15803d]"
                              : "bg-[#f1f3f7] text-[#64748b]"
                          }`}
                        >
                          {item.recommended
                            ? pageDict.levels.recommended
                            : item.copy.badge}
                        </span>
                      </span>
                      <span className="mt-1 block text-xs leading-5 text-[#64748b]">
                        {item.copy.description}
                      </span>
                    </span>
                  </label>
                );
              })}
            </fieldset>

            {needsMaxConfirmation && (
              <div className="space-y-2 rounded-xl border border-[#fde68a] bg-[#fffbeb] p-3.5 text-xs leading-5 text-[#b45309]">
                <p className="font-bold">{pageDict.warnings.maxModeTitle}</p>
                <p>{pageDict.warnings.maxModeWarning}</p>
                <label className="flex cursor-pointer items-start gap-2 font-medium">
                  <input
                    type="checkbox"
                    checked={confirmMaxLoss}
                    onChange={(event) => setConfirmMaxLoss(event.target.checked)}
                    className="mt-0.5 accent-[#e5322d]"
                  />
                  <span>{pageDict.warnings.maxModeConfirm}</span>
                </label>
              </div>
            )}

            {needsSignatureConfirmation && (
              <div className="space-y-2 rounded-xl border border-[#fde68a] bg-[#fffbeb] p-3.5 text-xs leading-5 text-[#b45309]">
                <p>{pageDict.warnings.digitalSignature}</p>
                <label className="flex cursor-pointer items-start gap-2 font-medium">
                  <input
                    type="checkbox"
                    checked={confirmSignatureLoss}
                    onChange={(event) =>
                      setConfirmSignatureLoss(event.target.checked)
                    }
                    className="mt-0.5 accent-[#e5322d]"
                  />
                  <span>{pageDict.warnings.digitalSignatureConfirm}</span>
                </label>
              </div>
            )}

            <button
              type="button"
              onClick={() => void handleCompress()}
              disabled={!canCompress}
              className="w-full rounded-xl bg-[#e5322d] px-5 py-3.5 text-sm font-bold text-white shadow-md shadow-[#e5322d]/20 transition-colors hover:bg-[#c8231e] disabled:cursor-not-allowed disabled:opacity-45"
            >
              {pageDict.actions.compressButton}
            </button>
          </aside>
        </div>
      )}
    </div>
  );
}
