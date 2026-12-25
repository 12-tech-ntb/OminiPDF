"use client";

import { useEffect, useRef, useState } from "react";
import { useVirtualizer } from "@tanstack/react-virtual";
import { formatMessage, type Dictionary } from "@/lib/i18n";
import type { PdfRenderHandle } from "@/lib/pdf-renderer";

const THUMBNAIL_WIDTH = 176;
const ESTIMATED_ROW_HEIGHT = 252;
const ROW_GAP = 14;

interface PdfThumbnailTileProps {
  pageNumber: number;
  pdfHandle: PdfRenderHandle;
  isSelected: boolean;
  readOnly: boolean;
  onTogglePage: (pageNumber: number) => void;
  labels: Dictionary["splitPage"]["thumbnails"];
}

function PdfThumbnailTile({
  pageNumber,
  pdfHandle,
  isSelected,
  readOnly,
  onTogglePage,
  labels,
}: PdfThumbnailTileProps) {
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
      .renderThumbnail(pageNumber, canvas, THUMBNAIL_WIDTH, controller.signal)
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
      // Immediately release backing bitmap memory when scrolled out of view or unmounted.
      canvas.width = 0;
      canvas.height = 0;
    };
  }, [pageNumber, pdfHandle]);

  const pageLabel = formatMessage(labels.pageLabel, { n: pageNumber });

  const innerContent = (
    <>
      <div className="relative flex aspect-[3/4] w-full items-center justify-center overflow-hidden rounded-md border border-gray-200 bg-white">
        <canvas
          ref={canvasRef}
          className={`h-full w-full object-contain transition-opacity ${
            status === "ready" ? "opacity-100" : "opacity-0"
          }`}
          aria-hidden="true"
        />

        {status === "loading" && (
          <span className="absolute inset-0 flex items-center justify-center bg-[#f1f3f7] text-xs text-[#64748b]">
            {labels.loading}
          </span>
        )}

        {status === "error" && (
          <span className="absolute inset-0 flex items-center justify-center bg-[#f1f3f7] px-2 text-center text-xs text-[#64748b]">
            {labels.renderError}
          </span>
        )}

        {readOnly ? (
          <span className="absolute right-1.5 top-1.5 rounded bg-[#e5322d] px-1.5 py-0.5 text-[10px] font-semibold text-white">
            {labels.allIncludedBadge}
          </span>
        ) : isSelected ? (
          <span
            aria-hidden="true"
            className="absolute right-1.5 top-1.5 inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#e5322d] text-xs font-bold text-white shadow-sm"
          >
            ✓
          </span>
        ) : (
          <span
            aria-hidden="true"
            className="absolute right-1.5 top-1.5 h-5 w-5 rounded-full border border-gray-300 bg-white/90"
          />
        )}
      </div>

      <span className="mt-2 block text-center text-xs font-medium text-[#33333b]">
        {pageLabel}
      </span>
    </>
  );

  if (readOnly) {
    return (
      <div
        className="flex flex-col rounded-lg border border-gray-200 bg-white p-2 shadow-xs"
        aria-label={pageLabel}
      >
        {innerContent}
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={() => onTogglePage(pageNumber)}
      aria-pressed={isSelected}
      aria-label={`${pageLabel}${isSelected ? ` (${labels.selected})` : ""}`}
      className={`flex w-full flex-col rounded-lg border p-2 text-left shadow-xs transition-colors ${
        isSelected
          ? "border-[#e5322d] bg-[#fef2f2] ring-1 ring-[#e5322d]"
          : "border-gray-200 bg-white hover:border-gray-300"
      }`}
    >
      {innerContent}
    </button>
  );
}

interface PdfThumbnailGridProps {
  pdfHandle: PdfRenderHandle;
  selectedPages: ReadonlySet<number>;
  readOnly: boolean;
  onTogglePage: (pageNumber: number) => void;
  labels: Dictionary["splitPage"]["thumbnails"];
}

export function PdfThumbnailGrid({
  pdfHandle,
  selectedPages,
  readOnly,
  onTogglePage,
  labels,
}: PdfThumbnailGridProps) {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const [columns, setColumns] = useState(3);

  useEffect(() => {
    const container = scrollRef.current;
    if (!container) {
      return;
    }

    const updateColumns = (width: number) => {
      if (width >= 760) {
        setColumns(4);
      } else if (width >= 480) {
        setColumns(3);
      } else {
        setColumns(2);
      }
    };

    updateColumns(container.clientWidth);

    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (entry) {
        updateColumns(entry.contentRect.width);
      }
    });
    observer.observe(container);

    return () => {
      observer.disconnect();
    };
  }, []);

  const rowCount = Math.ceil(pdfHandle.pageCount / columns);

  const rowVirtualizer = useVirtualizer({
    count: rowCount,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => ESTIMATED_ROW_HEIGHT,
    overscan: 2,
    gap: ROW_GAP,
  });

  const virtualRows = rowVirtualizer.getVirtualItems();

  return (
    <div
      ref={scrollRef}
      role="region"
      aria-label={labels.gridAriaLabel}
      tabIndex={0}
      className="thumb-scroll h-[480px] overflow-y-auto rounded-xl border border-gray-200 bg-[#eceef4] p-3 sm:h-[580px]"
    >
      <div
        className="relative w-full"
        style={{ height: `${rowVirtualizer.getTotalSize()}px` }}
      >
        {virtualRows.map((virtualRow) => {
          const startPage = virtualRow.index * columns + 1;
          const endPage = Math.min(startPage + columns - 1, pdfHandle.pageCount);
          const pagesInRow: number[] = [];
          for (let page = startPage; page <= endPage; page++) {
            pagesInRow.push(page);
          }

          return (
            <div
              key={virtualRow.key}
              data-index={virtualRow.index}
              ref={rowVirtualizer.measureElement}
              className="absolute left-0 top-0 grid w-full gap-3"
              style={{
                transform: `translateY(${virtualRow.start}px)`,
                gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
              }}
            >
              {pagesInRow.map((pageNumber) => (
                <PdfThumbnailTile
                  key={pageNumber}
                  pageNumber={pageNumber}
                  pdfHandle={pdfHandle}
                  isSelected={selectedPages.has(pageNumber)}
                  readOnly={readOnly}
                  onTogglePage={onTogglePage}
                  labels={labels}
                />
              ))}
            </div>
          );
        })}
      </div>
    </div>
  );
}
