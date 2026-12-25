import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CORE_VERSION } from "@omnipdf/core";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { LocaleSync } from "@/components/LocaleSync";
import {
  getDictionary,
  isValidLocale,
  SUPPORTED_LOCALES,
} from "@/lib/i18n";

export const dynamicParams = false;

export function generateStaticParams() {
  return SUPPORTED_LOCALES.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isValidLocale(locale)) {
    notFound();
  }

  const dict = getDictionary(locale);

  return {
    title: dict.metadata.title,
    description: dict.metadata.description,
    alternates: {
      canonical: `/${locale}`,
      languages: {
        en: "/en",
        vi: "/vi",
        "x-default": "/en",
      },
    },
    openGraph: {
      title: dict.metadata.title,
      description: dict.metadata.description,
      locale: locale === "vi" ? "vi_VN" : "en_US",
      type: "website",
    },
  };
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isValidLocale(locale)) {
    notFound();
  }

  const dict = getDictionary(locale);

  return (
    <div className="flex min-h-screen flex-col">
      <LocaleSync locale={locale} />
      <header className="border-b border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <Link
            href={`/${locale}`}
            className="text-lg font-bold tracking-tight text-zinc-900 dark:text-zinc-100"
          >
            {dict.brand.name}
          </Link>

          <nav
            aria-label={dict.nav.primaryLabel}
            className="hidden items-center gap-6 text-sm font-medium text-zinc-600 md:flex dark:text-zinc-400"
          >
            <span>{dict.nav.compress}</span>
            <span>{dict.nav.split}</span>
            <span>{dict.nav.imagesToPdf}</span>
            <span>{dict.nav.edit}</span>
          </nav>

          <LanguageSwitcher
            currentLocale={locale}
            label={dict.nav.switchLanguage}
          />
        </div>
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-2 px-4 py-6 text-xs text-zinc-600 sm:flex-row sm:items-center sm:justify-between sm:px-6 dark:text-zinc-400">
          <p>{dict.footer.privacyNote}</p>
          <p className="shrink-0 font-mono">
            {dict.brand.name} Core v{CORE_VERSION}
          </p>
        </div>
      </footer>
    </div>
  );
}
