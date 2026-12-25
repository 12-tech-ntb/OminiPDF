"use client";

import type { FailedImageInfo } from "@omnipdf/core";
import { formatMessage, type Dictionary, type Locale } from "@/lib/i18n";
import { getDonateChannels } from "@/lib/monetization";

export interface GeneratedPartDownload {
  partNumber: number;
  fileName: string;
  pageCount: number;
  sizeBytes: number;
  objectUrl: string;
}

export interface ImagesToPdfResultInfo {
  parts: GeneratedPartDownload[];
  zipUrl: string | null;
  zipFileName: string;
  totalPages: number;
  totalSizeBytes: number;
  failedItems: FailedImageInfo[];
}

interface ImagesToPdfResultPanelProps {
  locale: Locale;
  result: ImagesToPdfResultInfo;
  dict: Dictionary["imagesToPdfPage"];
  donateDict: Dictionary["splitPage"]["donate"];
  formatBytes: (bytes: number) => string;
  onAdjust: () => void;
  onStartOver: () => void;
}

export function ImagesToPdfResultPanel({
  locale,
  result,
  dict,
  donateDict,
  formatBytes,
  onAdjust,
  onStartOver,
}: ImagesToPdfResultPanelProps) {
  const isMultiPart = result.parts.length > 1;
  const primaryHref = isMultiPart
    ? result.zipUrl ?? result.parts[0]!.objectUrl
    : result.parts[0]!.objectUrl;
  const primaryDownload = isMultiPart
    ? result.zipFileName
    : result.parts[0]!.fileName;

  const channels = getDonateChannels(locale);
  const labelMap = {
    momo: donateDict.momoQr,
    bmc: donateDict.buyMeACoffee,
    paypal: donateDict.paypal,
  } as const;
  const hasConfiguredChannel = channels.some((channel) => channel.href !== null);

  return (
    <section
      aria-live="polite"
      className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm sm:p-10"
    >
      <div className="mx-auto max-w-2xl text-center">
        <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-[#dcfce7] text-xl font-bold text-[#15803d]">
          ✓
        </span>
        <h2 className="mt-4 text-2xl font-extrabold tracking-tight text-[#16161a]">
          {dict.result.title}
        </h2>
        <p className="mt-2 text-sm leading-6 text-[#64748b]">
          {isMultiPart
            ? formatMessage(dict.result.multiPartSubtitle, {
                count: result.parts.length,
              })
            : dict.result.subtitle}
        </p>

        <dl className="mt-6 grid grid-cols-2 gap-3 rounded-xl border border-gray-200 bg-[#f8f9fc] p-4 text-left sm:grid-cols-4">
          <div>
            <dt className="text-xs text-[#64748b]">{dict.result.totalPages}</dt>
            <dd className="mt-1 text-sm font-bold text-[#16161a]">
              {result.totalPages}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[#64748b]">{dict.result.partsCreated}</dt>
            <dd className="mt-1 text-sm font-bold text-[#16161a]">
              {result.parts.length}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[#64748b]">{dict.result.outputSize}</dt>
            <dd className="mt-1 text-sm font-bold text-[#16161a]">
              {formatBytes(result.totalSizeBytes)}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[#64748b]">{dict.result.skippedCount}</dt>
            <dd className="mt-1 text-sm font-bold text-[#16161a]">
              {result.failedItems.length}
            </dd>
          </div>
        </dl>

        <div className="mt-8 flex flex-col items-center gap-3">
          <a
            href={primaryHref}
            download={primaryDownload}
            className="inline-flex w-full items-center justify-center rounded-xl bg-[#e5322d] px-6 py-4 text-base font-bold text-white shadow-lg shadow-[#e5322d]/20 transition-colors hover:bg-[#c8231e] sm:w-auto sm:min-w-[280px]"
          >
            {isMultiPart ? dict.actions.downloadAllZip : dict.actions.downloadPdf}
          </a>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <button
              type="button"
              onClick={onAdjust}
              className="rounded-lg border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-[#33333b] transition-colors hover:bg-gray-50"
            >
              {dict.actions.adjustImages}
            </button>
            <button
              type="button"
              onClick={onStartOver}
              className="rounded-lg border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-[#64748b] transition-colors hover:bg-gray-50 hover:text-[#16161a]"
            >
              {dict.actions.startOver}
            </button>
          </div>
        </div>

        {isMultiPart && (
          <div className="mt-8 rounded-xl border border-gray-200 bg-[#f8f9fc] p-4 text-left">
            <h3 className="text-xs font-bold uppercase tracking-wide text-[#64748b]">
              {dict.result.partsListHeading}
            </h3>
            <ul className="mt-3 divide-y divide-gray-200">
              {result.parts.map((part) => (
                <li
                  key={part.partNumber}
                  className="flex items-center justify-between gap-3 py-2.5 text-sm"
                >
                  <div className="min-w-0">
                    <p className="truncate font-mono font-semibold text-[#16161a]">
                      {part.fileName}
                    </p>
                    <p className="text-xs text-[#64748b]">
                      {formatMessage(dict.result.partPages, { count: part.pageCount })}
                      {" • "}
                      {formatBytes(part.sizeBytes)}
                    </p>
                  </div>
                  <a
                    href={part.objectUrl}
                    download={part.fileName}
                    className="shrink-0 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#e5322d] transition-colors hover:border-[#fecaca] hover:bg-[#fef2f2]"
                  >
                    {dict.actions.downloadPart}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        )}

        {result.failedItems.length > 0 && (
          <div className="mt-6 rounded-xl border border-[#fde68a] bg-[#fffbeb] p-4 text-left text-xs text-[#b45309]">
            <p className="font-semibold">
              {formatMessage(dict.alerts.failedDuringBuild, {
                count: result.failedItems.length,
              })}
            </p>
            <ul className="mt-2 list-disc space-y-1 pl-5">
              {result.failedItems.map((failed) => (
                <li key={failed.id}>
                  <span className="font-semibold">{failed.name}</span> —{" "}
                  {failed.message}
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="mt-10 border-t border-gray-200 pt-6">
          <h3 className="text-sm font-semibold text-[#16161a]">
            {donateDict.heading}
          </h3>
          <p className="mt-1 text-xs text-[#64748b]">
            {donateDict.description}
          </p>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
            {channels.map((channel) =>
              channel.href ? (
                <a
                  key={channel.id}
                  href={channel.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-lg border border-gray-200 bg-[#f8f9fc] px-3.5 py-2 text-xs font-semibold text-[#33333b] transition-colors hover:border-[#e5322d] hover:text-[#e5322d]"
                >
                  {labelMap[channel.id]}
                </a>
              ) : (
                <span
                  key={channel.id}
                  className="rounded-lg border border-dashed border-gray-300 bg-[#f8f9fc] px-3.5 py-2 text-xs font-medium text-[#64748b]"
                >
                  {labelMap[channel.id]}
                </span>
              ),
            )}
          </div>
          {!hasConfiguredChannel && (
            <p className="mt-2 text-[11px] text-[#64748b]">
              {donateDict.placeholderNotice}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
