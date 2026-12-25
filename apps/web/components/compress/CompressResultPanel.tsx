"use client";

import type { CompressLevel } from "@omnipdf/core";
import type { Dictionary, Locale } from "@/lib/i18n";
import { getDonateChannels } from "@/lib/monetization";

export interface CompressResultInfo {
  objectUrl: string;
  downloadName: string;
  level: CompressLevel;
  originalSize: number;
  compressedSize: number;
  reductionPercent: number;
  alreadyOptimized: boolean;
  pageCount: number;
  imagesRecompressed: number;
}

interface CompressResultPanelProps {
  locale: Locale;
  result: CompressResultInfo;
  dict: Dictionary["compressPage"];
  donateDict: Dictionary["splitPage"]["donate"];
  formatBytes: (bytes: number) => string;
  onTryAnotherLevel: () => void;
  onCompressAnother: () => void;
}

export function CompressResultPanel({
  locale,
  result,
  dict,
  donateDict,
  formatBytes,
  onTryAnotherLevel,
  onCompressAnother,
}: CompressResultPanelProps) {
  const levelName =
    result.level === "light"
      ? dict.levels.light.title
      : result.level === "balanced"
        ? dict.levels.balanced.title
        : dict.levels.max.title;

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
        <span
          className={`inline-flex h-12 w-12 items-center justify-center rounded-full text-xl font-bold ${
            result.alreadyOptimized
              ? "bg-[#f1f3f7] text-[#475569]"
              : "bg-[#dcfce7] text-[#15803d]"
          }`}
        >
          {result.alreadyOptimized ? "i" : "✓"}
        </span>

        <h2 className="mt-4 text-2xl font-extrabold tracking-tight text-[#16161a]">
          {result.alreadyOptimized
            ? dict.result.alreadyOptimizedTitle
            : dict.result.title}
        </h2>
        <p className="mt-2 text-sm leading-6 text-[#64748b]">
          {result.alreadyOptimized
            ? dict.result.alreadyOptimizedSubtitle
            : dict.result.subtitle}
        </p>

        {/* Prominent size comparison banner */}
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3 rounded-xl border border-gray-200 bg-[#f8f9fc] px-5 py-5">
          <span className="font-mono text-lg font-bold text-[#33333b] sm:text-xl">
            {formatBytes(result.originalSize)}
          </span>
          <span aria-hidden="true" className="text-lg text-[#94a3b8]">
            →
          </span>
          <span className="font-mono text-lg font-extrabold text-[#16161a] sm:text-2xl">
            {formatBytes(result.compressedSize)}
          </span>
          {result.alreadyOptimized ? (
            <span className="rounded-full bg-gray-200 px-3 py-1 text-sm font-bold text-[#475569]">
              0%
            </span>
          ) : (
            <span className="rounded-full bg-[#dcfce7] px-3 py-1 text-sm font-extrabold text-[#15803d]">
              -{result.reductionPercent}%
            </span>
          )}
        </div>

        {result.alreadyOptimized && result.level !== "max" && (
          <p className="mt-3 text-xs font-medium text-[#b45309]">
            {dict.result.suggestStrongerLevel}
          </p>
        )}

        <dl className="mt-5 grid grid-cols-3 gap-3 rounded-xl border border-gray-200 bg-white p-4 text-center">
          <div>
            <dt className="text-xs text-[#64748b]">{dict.result.pages}</dt>
            <dd className="mt-1 text-sm font-bold text-[#16161a]">
              {result.pageCount}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[#64748b]">
              {dict.result.imagesOptimized}
            </dt>
            <dd className="mt-1 text-sm font-bold text-[#16161a]">
              {result.imagesRecompressed}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[#64748b]">{dict.result.levelUsed}</dt>
            <dd className="mt-1 text-sm font-bold text-[#16161a]">
              {levelName}
            </dd>
          </div>
        </dl>

        <div className="mt-8 flex flex-col items-center gap-3">
          <a
            href={result.objectUrl}
            download={result.downloadName}
            className="inline-flex w-full items-center justify-center rounded-xl bg-[#e5322d] px-6 py-4 text-base font-bold text-white shadow-lg shadow-[#e5322d]/20 transition-colors hover:bg-[#c8231e] sm:w-auto sm:min-w-[260px]"
          >
            {dict.actions.downloadPdf}
          </a>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <button
              type="button"
              onClick={onTryAnotherLevel}
              className="rounded-lg border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-[#33333b] transition-colors hover:bg-gray-50"
            >
              {dict.actions.tryAnotherLevel}
            </button>
            <button
              type="button"
              onClick={onCompressAnother}
              className="rounded-lg border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-[#64748b] transition-colors hover:bg-gray-50 hover:text-[#16161a]"
            >
              {dict.actions.compressAnother}
            </button>
          </div>
        </div>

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
