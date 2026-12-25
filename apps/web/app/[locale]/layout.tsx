import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CORE_VERSION } from "@omnipdf/core";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { LocaleSync } from "@/components/LocaleSync";
import {
  getCompressToolPath,
  getDictionary,
  getImagesToPdfToolPath,
  getSplitToolPath,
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
  const compressHref = getCompressToolPath(locale);
  const splitHref = getSplitToolPath(locale);
  const imagesHref = getImagesToPdfToolPath(locale);

  return (
    <div className="flex min-h-screen flex-col bg-[#f5f5fa] text-[#16161a]">
      <LocaleSync locale={locale} />
      <header className="sticky top-0 z-30 h-16 border-b border-gray-200 bg-white shadow-xs">
        <div className="mx-auto flex h-full w-full max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-8">
            <Link
              href={`/${locale}`}
              className="flex shrink-0 items-center gap-2.5 text-xl font-extrabold tracking-tight text-[#16161a]"
            >
              <Image
                src="/logo.png"
                alt="OmniPDF"
                width={34}
                height={34}
                className="h-8 w-8 object-contain sm:h-9 sm:w-9"
                priority
              />
              <span>{dict.brand.name}</span>
            </Link>

            <nav
              aria-label={dict.nav.primaryLabel}
              className="hidden items-center gap-5 text-xs font-bold uppercase tracking-wide md:flex"
            >
              <Link
                href={compressHref}
                className="rounded-md px-2 py-1.5 text-[#16161a] transition-colors hover:bg-[#fef2f2] hover:text-[#e5322d]"
              >
                {dict.nav.compress}
              </Link>
              <Link
                href={splitHref}
                className="rounded-md px-2 py-1.5 text-[#16161a] transition-colors hover:bg-[#fef2f2] hover:text-[#e5322d]"
              >
                {dict.nav.split}
              </Link>
              <Link
                href={imagesHref}
                className="rounded-md px-2 py-1.5 text-[#16161a] transition-colors hover:bg-[#fef2f2] hover:text-[#e5322d]"
              >
                {dict.nav.imagesToPdf}
              </Link>
              <span className="cursor-default text-[#94a3b8]">
                {dict.nav.edit}
              </span>
            </nav>
          </div>

          <LanguageSwitcher
            currentLocale={locale}
            label={dict.nav.switchLanguage}
          />
        </div>
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-gray-200 bg-white">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-2 px-4 py-6 text-xs text-[#64748b] sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>{dict.footer.privacyNote}</p>
          <p className="shrink-0 font-mono text-[#64748b]">
            {dict.brand.name} Core v{CORE_VERSION}
          </p>
        </div>
      </footer>
    </div>
  );
}
