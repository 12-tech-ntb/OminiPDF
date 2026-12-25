"use client";

import Link from "next/link";
import { useState } from "react";
import type { Dictionary, Locale } from "@/lib/i18n";

type ToolCategory = "all" | "optimize" | "organize" | "convert" | "edit";

interface HomeToolsCatalogProps {
  locale: Locale;
  dict: Dictionary["home"];
  compressHref: string;
  splitHref: string;
  imagesHref: string;
}

function SplitIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-6 w-6"
      aria-hidden="true"
    >
      <circle cx="6" cy="6" r="3" />
      <circle cx="6" cy="18" r="3" />
      <path d="M20 4 8.12 15.88" />
      <path d="M14.47 14.48 20 20" />
      <path d="M8.12 8.12 12 12" />
    </svg>
  );
}

function CompressIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-6 w-6"
      aria-hidden="true"
    >
      <path d="M4 14h6v6" />
      <path d="M20 10h-6V4" />
      <path d="m14 10 7-7" />
      <path d="m3 21 7-7" />
    </svg>
  );
}

function ImagesIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-6 w-6"
      aria-hidden="true"
    >
      <rect width="18" height="18" x="3" y="3" rx="2" ry="2" />
      <circle cx="9" cy="9" r="2" />
      <path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21" />
    </svg>
  );
}

function EditIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-6 w-6"
      aria-hidden="true"
    >
      <path d="M12 20h9" />
      <path d="M16.376 3.622a1 1 0 0 1 3.002 3.002L7.368 18.635a2 2 0 0 1-.855.506l-2.872.838a.5.5 0 0 1-.62-.62l.838-2.872a2 2 0 0 1 .506-.854z" />
    </svg>
  );
}

export function HomeToolsCatalog({
  locale,
  dict,
  compressHref,
  splitHref,
  imagesHref,
}: HomeToolsCatalogProps) {
  const [activeCategory, setActiveCategory] = useState<ToolCategory>("all");

  const categories: { id: ToolCategory; label: string }[] = [
    { id: "all", label: dict.categories.all },
    { id: "optimize", label: dict.categories.optimize },
    { id: "organize", label: dict.categories.organize },
    { id: "convert", label: dict.categories.convert },
    { id: "edit", label: dict.categories.edit },
  ];

  const tools = [
    {
      key: "split",
      category: "organize" as const,
      tool: dict.tools.split,
      href: splitHref,
      iconBg: "#ef4444",
      icon: <SplitIcon />,
      isReady: true,
    },
    {
      key: "compress",
      category: "optimize" as const,
      tool: dict.tools.compress,
      href: compressHref,
      iconBg: "#22c55e",
      icon: <CompressIcon />,
      isReady: true,
    },
    {
      key: "imagesToPdf",
      category: "convert" as const,
      tool: dict.tools.imagesToPdf,
      href: imagesHref,
      iconBg: "#f59e0b",
      icon: <ImagesIcon />,
      isReady: true,
    },
    {
      key: "edit",
      category: "edit" as const,
      tool: dict.tools.edit,
      href: null as string | null,
      iconBg: "#a855f7",
      icon: <EditIcon />,
      isReady: false,
    },
  ];

  const visibleTools =
    activeCategory === "all"
      ? tools
      : tools.filter((item) => item.category === activeCategory);

  return (
    <div className="mt-8">
      <div
        role="group"
        aria-label={dict.categories.filterAriaLabel}
        className="flex flex-wrap items-center justify-center gap-2"
      >
        {categories.map((category) => {
          const isActive = activeCategory === category.id;
          return (
            <button
              key={category.id}
              type="button"
              onClick={() => setActiveCategory(category.id)}
              aria-pressed={isActive}
              className={`rounded-full border px-4 py-1.5 text-sm font-medium transition-colors ${
                isActive
                  ? "border-[#16161a] bg-[#16161a] text-white shadow-xs"
                  : "border-gray-200 bg-white text-[#33333b] hover:border-gray-300 hover:bg-gray-50"
              }`}
            >
              {category.label}
            </button>
          );
        })}
      </div>

      <section className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {visibleTools.map(({ key, tool, href, iconBg, icon, isReady }) => {
          const cardBody = (
            <>
              <div>
                <div className="flex items-start justify-between gap-3">
                  <span
                    className="inline-flex h-12 w-12 items-center justify-center rounded-xl text-white shadow-xs"
                    style={{ backgroundColor: iconBg }}
                  >
                    {icon}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      isReady
                        ? "bg-[#dcfce7] text-[#15803d]"
                        : "bg-[#f1f3f7] text-[#64748b]"
                    }`}
                  >
                    {tool.status}
                  </span>
                </div>

                <h2 className="mt-4 text-lg font-bold text-[#16161a]">
                  {tool.title}
                </h2>
                <p className="mt-1.5 text-sm leading-6 text-[#64748b]">
                  {tool.description}
                </p>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-gray-100 pt-3.5 text-xs">
                <span className="font-mono text-[#94a3b8]">
                  /{locale}/{tool.slug}
                </span>
                {isReady && (
                  <span className="font-bold text-[#e5322d]">
                    {dict.openTool}
                  </span>
                )}
              </div>
            </>
          );

          if (href) {
            return (
              <Link
                key={key}
                href={href}
                className="group flex flex-col justify-between rounded-xl border border-gray-200 bg-white p-6 shadow-xs transition-all duration-150 hover:-translate-y-0.5 hover:border-[#fecaca] hover:shadow-md"
              >
                {cardBody}
              </Link>
            );
          }

          return (
            <article
              key={key}
              className="flex flex-col justify-between rounded-xl border border-gray-200 bg-white p-6 shadow-xs transition-all duration-150 hover:-translate-y-0.5 hover:shadow-md"
            >
              {cardBody}
            </article>
          );
        })}
      </section>
    </div>
  );
}
