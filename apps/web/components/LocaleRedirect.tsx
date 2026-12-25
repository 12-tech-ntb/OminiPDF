"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  DEFAULT_LOCALE,
  isValidLocale,
  LOCALE_STORAGE_KEY,
} from "@/lib/i18n";

export function LocaleRedirect() {
  const router = useRouter();

  useEffect(() => {
    let targetLocale = DEFAULT_LOCALE;
    try {
      const saved = window.localStorage.getItem(LOCALE_STORAGE_KEY);
      if (saved && isValidLocale(saved)) {
        targetLocale = saved;
      }
    } catch {
      // Fallback to default locale when localStorage is unavailable.
    }

    router.replace(`/${targetLocale}`);
  }, [router]);

  return null;
}
