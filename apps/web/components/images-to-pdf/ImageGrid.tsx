"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  closestCenter,
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import {
  rectSortingStrategy,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useVirtualizer } from "@tanstack/react-virtual";
import type { ImageRotation } from "@omnipdf/core";
import { formatMessage, type Dictionary } from "@/lib/i18n";

const ESTIMATED_ROW_HEIGHT = 256;
const ROW_GAP = 14;

export interface ImageGridItem {
  id: string;
  name: string;
  size: number;
  lastModified: number;
  rotate: ImageRotation;
  thumbUrl: string | null;
  errorMessage: string | null;
}

interface SortableImageTileProps {
  item: ImageGridItem;
  index: number;
  totalCount: number;
  labels: Dictionary["imagesToPdfPage"]["grid"];
  onRotate: (id: string) => void;
  onRemove: (id: string) => void;
  onMove: (id: string, delta: -1 | 1) => void;
}

function ImageCardBody({
  item,
  index,
  labels,
  onRotate,
  onRemove,
  onMove,
  totalCount,
  isOverlay,
}: {
  item: ImageGridItem;
  index: number;
  totalCount: number;
  labels: Dictionary["imagesToPdfPage"]["grid"];
  onRotate?: (id: string) => void;
  onRemove?: (id: string) => void;
  onMove?: (id: string, delta: -1 | 1) => void;
  isOverlay?: boolean;
}) {
  const pageLabel = formatMessage(labels.pageBadge, { n: index + 1 });

  return (
    <div
      className={`flex h-full flex-col rounded-xl border bg-white p-2.5 shadow-xs ${
        item.errorMessage
          ? "border-[#fca5a5] bg-[#fef2f2]"
          : isOverlay
            ? "border-[#f59e0b] shadow-lg"
            : "border-gray-200 hover:border-gray-300"
      }`}
    >
      <div className="relative flex aspect-[3/4] w-full items-center justify-center overflow-hidden rounded-lg border border-gray-100 bg-[#f8f9fc]">
        {item.thumbUrl ? (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={item.thumbUrl}
            alt={item.name}
            draggable={false}
            className="max-h-full max-w-full object-contain transition-transform duration-150"
            style={{ transform: `rotate(${item.rotate}deg)` }}
          />
        ) : (
          <span className="px-2 text-center text-xs text-[#64748b]">
            {item.errorMessage ? labels.errorBadge : labels.loadingThumb}
          </span>
        )}

        <span className="absolute left-1.5 top-1.5 rounded-md bg-[#16161a]/80 px-1.5 py-0.5 text-[10px] font-bold text-white">
          {pageLabel}
        </span>

        {item.rotate !== 0 && (
          <span className="absolute bottom-1.5 left-1.5 rounded bg-white/90 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#33333b] shadow-xs">
            {item.rotate}°
          </span>
        )}

        {item.errorMessage && (
          <span
            title={item.errorMessage}
            className="absolute right-1.5 top-1.5 rounded-md bg-[#dc2626] px-1.5 py-0.5 text-[10px] font-bold text-white"
          >
            {labels.errorBadge}
          </span>
        )}
      </div>

      <p
        title={item.name}
        className="mt-2 truncate text-xs font-medium text-[#33333b]"
      >
        {item.name}
      </p>

      {!isOverlay && onRotate && onRemove && onMove && (
        <div
          className="mt-2 flex items-center justify-between gap-1"
          onPointerDown={(event) => event.stopPropagation()}
        >
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onMove(item.id, -1)}
              disabled={index === 0}
              aria-label={labels.moveEarlier}
              title={labels.moveEarlier}
              className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-gray-200 bg-white text-xs text-[#33333b] transition-colors hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-35"
            >
              ←
            </button>
            <button
              type="button"
              onClick={() => onMove(item.id, 1)}
              disabled={index === totalCount - 1}
              aria-label={labels.moveLater}
              title={labels.moveLater}
              className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-gray-200 bg-white text-xs text-[#33333b] transition-colors hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-35"
            >
              →
            </button>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onRotate(item.id)}
              aria-label={labels.rotateButton}
              title={labels.rotateButton}
              className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-gray-200 bg-white text-xs font-bold text-[#33333b] transition-colors hover:border-[#f59e0b] hover:text-[#d97706]"
            >
              ↻
            </button>
            <button
              type="button"
              onClick={() => onRemove(item.id)}
              aria-label={labels.removeButton}
              title={labels.removeButton}
              className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-gray-200 bg-white text-xs font-bold text-[#64748b] transition-colors hover:border-[#fecaca] hover:bg-[#fef2f2] hover:text-[#dc2626]"
            >
              ×
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function SortableImageTile({
  item,
  index,
  totalCount,
  labels,
  onRotate,
  onRemove,
  onMove,
}: SortableImageTileProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: item.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.35 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      className="cursor-grab touch-none active:cursor-grabbing"
    >
      <ImageCardBody
        item={item}
        index={index}
        totalCount={totalCount}
        labels={labels}
        onRotate={onRotate}
        onRemove={onRemove}
        onMove={onMove}
      />
    </div>
  );
}

interface ImageGridProps {
  items: ImageGridItem[];
  labels: Dictionary["imagesToPdfPage"]["grid"];
  onReorder: (activeId: string, overId: string) => void;
  onRotate: (id: string) => void;
  onRemove: (id: string) => void;
  onMove: (id: string, delta: -1 | 1) => void;
}

export function ImageGrid({
  items,
  labels,
  onReorder,
  onRotate,
  onRemove,
  onMove,
}: ImageGridProps) {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const [columns, setColumns] = useState(3);
  const [activeId, setActiveId] = useState<string | null>(null);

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

    return () => observer.disconnect();
  }, []);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const itemIds = useMemo(() => items.map((item) => item.id), [items]);
  const rowCount = Math.ceil(items.length / columns);

  const rowVirtualizer = useVirtualizer({
    count: rowCount,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => ESTIMATED_ROW_HEIGHT,
    overscan: 2,
    gap: ROW_GAP,
  });

  const activeItemIndex = activeId
    ? items.findIndex((item) => item.id === activeId)
    : -1;
  const activeItem = activeItemIndex >= 0 ? items[activeItemIndex] : null;

  const handleDragStart = (event: DragStartEvent) => {
    setActiveId(String(event.active.id));
  };

  const handleDragEnd = (event: DragEndEvent) => {
    setActiveId(null);
    const { active, over } = event;
    if (over && active.id !== over.id) {
      onReorder(String(active.id), String(over.id));
    }
  };

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      onDragCancel={() => setActiveId(null)}
    >
      <SortableContext items={itemIds} strategy={rectSortingStrategy}>
        <div
          ref={scrollRef}
          role="region"
          aria-label={labels.ariaLabel}
          tabIndex={0}
          className="thumb-scroll h-[480px] overflow-y-auto rounded-xl border border-gray-200 bg-[#eceef4] p-3 sm:h-[580px]"
        >
          <div
            className="relative w-full"
            style={{ height: `${rowVirtualizer.getTotalSize()}px` }}
          >
            {rowVirtualizer.getVirtualItems().map((virtualRow) => {
              const startIndex = virtualRow.index * columns;
              const rowItems = items.slice(startIndex, startIndex + columns);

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
                  {rowItems.map((item, offset) => (
                    <SortableImageTile
                      key={item.id}
                      item={item}
                      index={startIndex + offset}
                      totalCount={items.length}
                      labels={labels}
                      onRotate={onRotate}
                      onRemove={onRemove}
                      onMove={onMove}
                    />
                  ))}
                </div>
              );
            })}
          </div>
        </div>
      </SortableContext>

      <DragOverlay>
        {activeItem ? (
          <div className="w-[176px]">
            <ImageCardBody
              item={activeItem}
              index={activeItemIndex}
              totalCount={items.length}
              labels={labels}
              isOverlay
            />
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}
