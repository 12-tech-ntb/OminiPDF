import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AdSlotPlaceholder } from "@/components/split/AdSlotPlaceholder";
import { SplitPdfWorkspace } from "@/components/split/SplitPdfWorkspace";
import {
  getDictionary,
  getSplitToolPath,
  isSplitToolSlug,
  isValidLocale,
  SUPPORTED_LOCALES,
  TOOL_SLUGS,
} from "@/lib/i18n";

export const dynamicParams = false;

export function generateStaticParams() {
  return SUPPORTED_LOCALES.map((locale) => ({
    locale,
    tool: TOOL_SLUGS.split[locale],
  }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; tool: string }>;
}): Promise<Metadata> {
  const { locale, tool } = await params;
  if (!isValidLocale(locale) || !isSplitToolSlug(locale, tool)) {
    notFound();
  }

  const dict = getDictionary(locale);

  return {
    title: dict.splitPage.metadata.title,
    description: dict.splitPage.metadata.description,
    alternates: {
      canonical: getSplitToolPath(locale),
      languages: {
        en: getSplitToolPath("en"),
        vi: getSplitToolPath("vi"),
        "x-default": getSplitToolPath("en"),
      },
    },
    openGraph: {
      title: dict.splitPage.metadata.title,
      description: dict.splitPage.metadata.description,
      locale: locale === "vi" ? "vi_VN" : "en_US",
      type: "website",
    },
  };
}

export default async function SplitToolPage({
  params,
}: {
  params: Promise<{ locale: string; tool: string }>;
}) {
  const { locale, tool } = await params;
  if (!isValidLocale(locale) || !isSplitToolSlug(locale, tool)) {
    notFound();
  }

  const dict = getDictionary(locale);
  const splitDict = dict.splitPage;

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebApplication",
        name: `${dict.brand.name} — ${splitDict.heading}`,
        applicationCategory: "UtilitiesApplication",
        operatingSystem: "Any",
        offers: {
          "@type": "Offer",
          price: "0",
          priceCurrency: "USD",
        },
        description: splitDict.metadata.description,
        inLanguage: locale,
      },
      {
        "@type": "FAQPage",
        mainEntity: splitDict.seo.faqs.map((item) => ({
          "@type": "Question",
          name: item.question,
          acceptedAnswer: {
            "@type": "Answer",
            text: item.answer,
          },
        })),
      },
    ],
  };

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <nav aria-label="Breadcrumb" className="mb-4 text-xs text-[#64748b]">
        <ol className="flex items-center gap-2">
          <li>
            <Link
              href={`/${locale}`}
              className="hover:text-[#e5322d] hover:underline"
            >
              {splitDict.breadcrumbHome}
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li className="font-semibold text-[#16161a]">
            {splitDict.heading}
          </li>
        </ol>
      </nav>

      <header className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-2xl">
          <h1 className="text-3xl font-extrabold tracking-tight text-[#16161a] sm:text-4xl">
            {splitDict.heading}
          </h1>
          <p className="mt-2 text-sm leading-6 text-[#64748b] sm:text-base">
            {splitDict.subheading}
          </p>
        </div>
        <span className="inline-flex w-fit items-center rounded-full border border-[#bbf7d0] bg-[#dcfce7] px-3 py-1 text-xs font-semibold text-[#15803d]">
          {splitDict.privacyBadge}
        </span>
      </header>

      <SplitPdfWorkspace locale={locale} dict={dict} />

      <section className="mt-16 border-t border-gray-200 pt-12">
        <h2 className="text-xl font-bold text-[#16161a]">
          {splitDict.seo.howToTitle}
        </h2>
        <ol className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3">
          {splitDict.seo.steps.map((step, index) => (
            <li
              key={step.title}
              className="rounded-xl border border-gray-200 bg-white p-5 shadow-xs"
            >
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-[#fef2f2] text-xs font-bold text-[#e5322d]">
                {index + 1}
              </span>
              <h3 className="mt-3 text-base font-semibold text-[#16161a]">
                {step.title}
              </h3>
              <p className="mt-1.5 text-sm leading-6 text-[#64748b]">
                {step.description}
              </p>
            </li>
          ))}
        </ol>
      </section>

      <section className="mt-12">
        <h2 className="text-xl font-bold text-[#16161a]">
          {splitDict.seo.faqTitle}
        </h2>
        <div className="mt-5 divide-y divide-gray-200 rounded-xl border border-gray-200 bg-white shadow-xs">
          {splitDict.seo.faqs.map((item) => (
            <details key={item.question} className="group p-5">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-semibold text-[#16161a]">
                <span>{item.question}</span>
                <span
                  aria-hidden="true"
                  className="text-[#64748b] transition-transform group-open:rotate-180"
                >
                  ▾
                </span>
              </summary>
              <p className="mt-2.5 text-sm leading-6 text-[#33333b]">
                {item.answer}
              </p>
            </details>
          ))}
        </div>
      </section>

      <AdSlotPlaceholder
        label={splitDict.ad.label}
        placeholder={splitDict.ad.placeholder}
      />
    </div>
  );
}
