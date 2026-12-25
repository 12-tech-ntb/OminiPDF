"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  getLocalizedPath,
  LOCALE_STORAGE_KEY,
  SUPPORTED_LOCALES,
  type Locale,
} from "@/lib/i18n";

interface LanguageSwitcherProps {
  currentLocale: Locale;
  label: string;
}

export function LanguageSwitcher({
  currentLocale,
  label,
}: LanguageSwitcherProps) {
  const pathname = usePathname() || `/${currentLocale}`;

  const handleSelect = (locale: Locale) => {
    try {
      window.localStorage.setItem(LOCALE_STORAGE_KEY, locale);
    } catch {
      // Ignore storage errors in restricted browsing contexts.
    }
  };

  return (
    <div
      role="group"
      aria-label={label}
      className="inline-flex items-center rounded-lg border border-gray-200 bg-[#f1f3f7] p-0.5 text-xs font-bold"
    >
      {SUPPORTED_LOCALES.map((locale) => {
        const isActive = locale === currentLocale;
        const targetHref = getLocalizedPath(pathname, locale);

        return (
          <Link
            key={locale}
            href={targetHref}
            onClick={() => handleSelect(locale)}
            aria-current={isActive ? "page" : undefined}
            className={`rounded-md px-2.5 py-1 uppercase transition-colors ${
              isActive
                ? "bg-[#e5322d] text-white shadow-xs"
                : "text-[#475569] hover:text-[#16161a]"
            }`}
          >
            {locale}
          </Link>
        );
      })}
    </div>
  );
}
