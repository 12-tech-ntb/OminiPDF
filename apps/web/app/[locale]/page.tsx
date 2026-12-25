import { notFound } from "next/navigation";
import { HomeToolsCatalog } from "@/components/HomeToolsCatalog";
import {
  getCompressToolPath,
  getDictionary,
  getImagesToPdfToolPath,
  getSplitToolPath,
  isValidLocale,
} from "@/lib/i18n";

export default async function LocalizedHomePage({
  params,
}: {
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
    <div className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
      <section className="mx-auto max-w-3xl text-center">
        <p className="inline-flex items-center rounded-full border border-[#bbf7d0] bg-[#dcfce7] px-3 py-1 text-xs font-semibold text-[#15803d]">
          {dict.brand.privacyBadge}
        </p>
        <h1 className="mt-5 text-3xl font-extrabold tracking-tight text-[#16161a] sm:text-5xl sm:leading-tight">
          {dict.home.heroTitle}
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-base leading-7 text-[#64748b] sm:text-lg">
          {dict.home.heroSubtitle}
        </p>
      </section>

      <HomeToolsCatalog
        locale={locale}
        dict={dict.home}
        compressHref={compressHref}
        splitHref={splitHref}
        imagesHref={imagesHref}
      />
    </div>
  );
}
