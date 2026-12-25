import en from "@/messages/en.json";
import vi from "@/messages/vi.json";

export const SUPPORTED_LOCALES = ["en", "vi"] as const;
export type Locale = (typeof SUPPORTED_LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "en";
export const LOCALE_STORAGE_KEY = "omnipdf.locale";

export const TOOL_SLUGS = {
  compress: {
    en: "compress-pdf",
    vi: "nen-pdf",
  },
  split: {
    en: "split-pdf",
    vi: "cat-pdf",
  },
  imagesToPdf: {
    en: "images-to-pdf",
    vi: "anh-sang-pdf",
  },
} as const;

export type ToolKind = "compress" | "split" | "images-to-pdf";

export type Dictionary = typeof en;

type PartialRecord<T> = {
  [K in keyof T]?: T[K] extends Record<string, unknown>
    ? PartialRecord<T[K]>
    : T[K];
};

function mergeDictionary<T extends Record<string, unknown>>(
  base: T,
  override: PartialRecord<T>,
): T {
  const result: Record<string, unknown> = { ...base };

  for (const key of Object.keys(base)) {
    const baseValue = base[key];
    const overrideValue = override[key as keyof T];

    if (
      overrideValue !== undefined &&
      overrideValue !== null &&
      typeof baseValue === "object" &&
      !Array.isArray(baseValue) &&
      typeof overrideValue === "object" &&
      !Array.isArray(overrideValue)
    ) {
      result[key] = mergeDictionary(
        baseValue as Record<string, unknown>,
        overrideValue as PartialRecord<Record<string, unknown>>,
      );
    } else if (overrideValue !== undefined) {
      result[key] = overrideValue;
    }
  }

  return result as T;
}

const dictionaries: Record<Locale, Dictionary> = {
  en,
  vi: mergeDictionary(en, vi),
};

export function isValidLocale(value: string): value is Locale {
  return SUPPORTED_LOCALES.includes(value as Locale);
}

export function getAlternateLocale(locale: Locale): Locale {
  return locale === "en" ? "vi" : "en";
}

export function getDictionary(locale: Locale): Dictionary {
  return dictionaries[locale] ?? dictionaries[DEFAULT_LOCALE];
}

export function getCompressToolPath(locale: Locale): string {
  return `/${locale}/${TOOL_SLUGS.compress[locale]}`;
}

export function getSplitToolPath(locale: Locale): string {
  return `/${locale}/${TOOL_SLUGS.split[locale]}`;
}

export function getImagesToPdfToolPath(locale: Locale): string {
  return `/${locale}/${TOOL_SLUGS.imagesToPdf[locale]}`;
}

export function isCompressToolSlug(locale: Locale, slug: string): boolean {
  return TOOL_SLUGS.compress[locale] === slug;
}

export function isSplitToolSlug(locale: Locale, slug: string): boolean {
  return TOOL_SLUGS.split[locale] === slug;
}

export function isImagesToPdfToolSlug(locale: Locale, slug: string): boolean {
  return TOOL_SLUGS.imagesToPdf[locale] === slug;
}

export function resolveToolKind(locale: Locale, slug: string): ToolKind | null {
  if (isCompressToolSlug(locale, slug)) {
    return "compress";
  }
  if (isSplitToolSlug(locale, slug)) {
    return "split";
  }
  if (isImagesToPdfToolSlug(locale, slug)) {
    return "images-to-pdf";
  }
  return null;
}

export function getToolPath(locale: Locale, kind: ToolKind): string {
  if (kind === "compress") {
    return getCompressToolPath(locale);
  }
  if (kind === "split") {
    return getSplitToolPath(locale);
  }
  return getImagesToPdfToolPath(locale);
}

export function getLocalizedPath(pathname: string, targetLocale: Locale): string {
  const segments = pathname.split("/").filter(Boolean);
  const currentLocale = segments[0];
  const toolSlug = segments[1];

  if (currentLocale && isValidLocale(currentLocale) && toolSlug) {
    const kind = resolveToolKind(currentLocale, toolSlug);
    if (kind) {
      return getToolPath(targetLocale, kind);
    }
  }

  return `/${targetLocale}`;
}

export function formatMessage(
  template: string,
  values: Record<string, string | number>,
): string {
  let result = template;
  for (const [key, value] of Object.entries(values)) {
    result = result.replaceAll(`{${key}}`, String(value));
  }
  return result;
}
