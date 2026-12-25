import { AD_SLOT_HEIGHT, AD_SLOT_MAX_WIDTH } from "@/lib/monetization";

interface AdSlotPlaceholderProps {
  label: string;
  placeholder: string;
}

/**
 * AdSense-compliant reserved slot (NFR-AD01..04):
 * - Fixed minimum height to prevent layout shift (CLS).
 * - Explicit visible label.
 * - Placed strictly below editorial content, well away from interactive tool buttons.
 */
export function AdSlotPlaceholder({
  label,
  placeholder,
}: AdSlotPlaceholderProps) {
  return (
    <aside
      aria-label={label}
      className="mx-auto mt-16 flex flex-col items-center border-t border-gray-200 pt-8"
    >
      <span className="mb-2 text-[11px] font-medium text-[#64748b]">
        {label}
      </span>
      <div
        className="flex w-full items-center justify-center rounded-xl border border-dashed border-gray-300 bg-white px-4 text-center text-xs text-[#64748b]"
        style={{
          maxWidth: `${AD_SLOT_MAX_WIDTH}px`,
          minHeight: `${AD_SLOT_HEIGHT}px`,
        }}
      >
        {placeholder}
      </div>
    </aside>
  );
}
