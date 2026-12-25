"use client";

import Link from "next/link";
import { LOCALE_STORAGE_KEY, SUPPORTED_LOCALES, type Locale } from "@/lib/i18n";

interface LanguageSwitcherProps {
  currentLocale: Locale;
  label: string;
}

export function LanguageSwitcher({
  currentLocale,
  label,
}: LanguageSwitcherProps) {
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
      className="inline-flex items-center rounded-md border border-zinc-200 bg-zinc-50 p-0.5 text-xs font-semibold dark:border-zinc-800 dark:bg-zinc-900"
    >
      {SUPPORTED_LOCALES.map((locale) => {
        const isActive = locale === currentLocale;
        return (
          <Link
            key={locale}
            href={`/${locale}`}
            onClick={() => handleSelect(locale)}
            aria-current={isActive ? "page" : undefined}
            className={`rounded px-2.5 py-1 uppercase transition-colors ${
              isActive
                ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900"
                : "text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
            }`}
          >
            {locale}
          </Link>
        );
      })}
    </div>
  );
}
