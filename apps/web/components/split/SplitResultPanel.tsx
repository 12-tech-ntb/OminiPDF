"use client";

import type { Dictionary, Locale } from "@/lib/i18n";
import { getDonateChannels } from "@/lib/monetization";

export interface SplitResultInfo {
  objectUrl: string;
  downloadName: string;
  format: "PDF" | "ZIP";
  originalSizeBytes: number;
  outputSizeBytes: number;
  countLabel: "pages" | "files";
  countValue: number;
}

interface SplitResultPanelProps {
  locale: Locale;
  result: SplitResultInfo;
  dict: Dictionary["splitPage"];
  formatBytes: (bytes: number) => string;
  onAdjustRanges: () => void;
  onSplitAnother: () => void;
}

export function SplitResultPanel({
  locale,
  result,
  dict,
  formatBytes,
  onAdjustRanges,
  onSplitAnother,
}: SplitResultPanelProps) {
  const channels = getDonateChannels(locale);
  const labelMap = {
    momo: dict.donate.momoQr,
    bmc: dict.donate.buyMeACoffee,
    paypal: dict.donate.paypal,
  } as const;
  const hasConfiguredChannel = channels.some((channel) => channel.href !== null);

  return (
    <section
      aria-live="polite"
      className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm sm:p-10"
    >
      <div className="mx-auto max-w-xl text-center">
        <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-[#dcfce7] text-xl font-bold text-[#15803d]">
          ✓
        </span>
        <h2 className="mt-4 text-2xl font-extrabold tracking-tight text-[#16161a]">
          {dict.result.title}
        </h2>
        <p className="mt-2 text-sm leading-6 text-[#64748b]">
          {dict.result.subtitle}
        </p>

        <dl className="mt-6 grid grid-cols-2 gap-3 rounded-xl border border-gray-200 bg-[#f8f9fc] p-4 text-left sm:grid-cols-4">
          <div>
            <dt className="text-xs text-[#64748b]">
              {dict.result.originalSize}
            </dt>
            <dd className="mt-1 text-sm font-bold text-[#16161a]">
              {formatBytes(result.originalSizeBytes)}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[#64748b]">
              {dict.result.outputSize}
            </dt>
            <dd className="mt-1 text-sm font-bold text-[#16161a]">
              {formatBytes(result.outputSizeBytes)}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[#64748b]">
              {result.countLabel === "pages"
                ? dict.result.pagesExported
                : dict.result.filesInZip}
            </dt>
            <dd className="mt-1 text-sm font-bold text-[#16161a]">
              {result.countValue}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[#64748b]">
              {dict.result.outputFormat}
            </dt>
            <dd className="mt-1 text-sm font-bold text-[#16161a]">
              {result.format}
            </dd>
          </div>
        </dl>

        <div className="mt-8 flex flex-col items-center gap-3">
          <a
            href={result.objectUrl}
            download={result.downloadName}
            className="inline-flex w-full items-center justify-center rounded-xl bg-[#e5322d] px-6 py-4 text-base font-bold text-white shadow-lg shadow-[#e5322d]/20 transition-colors hover:bg-[#c8231e] sm:w-auto sm:min-w-[260px]"
          >
            {result.format === "PDF"
              ? dict.actions.downloadPdf
              : dict.actions.downloadZip}
          </a>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <button
              type="button"
              onClick={onAdjustRanges}
              className="rounded-lg border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-[#33333b] transition-colors hover:bg-gray-50"
            >
              {dict.actions.adjustRanges}
            </button>
            <button
              type="button"
              onClick={onSplitAnother}
              className="rounded-lg border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-[#64748b] transition-colors hover:bg-gray-50 hover:text-[#16161a]"
            >
              {dict.actions.splitAnother}
            </button>
          </div>
        </div>

        <div className="mt-10 border-t border-gray-200 pt-6">
          <h3 className="text-sm font-semibold text-[#16161a]">
            {dict.donate.heading}
          </h3>
          <p className="mt-1 text-xs text-[#64748b]">
            {dict.donate.description}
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
              {dict.donate.placeholderNotice}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
