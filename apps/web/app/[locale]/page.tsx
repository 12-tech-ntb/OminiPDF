import { notFound } from "next/navigation";
import { getDictionary, isValidLocale } from "@/lib/i18n";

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
  const tools = [
    dict.home.tools.compress,
    dict.home.tools.split,
    dict.home.tools.imagesToPdf,
    dict.home.tools.edit,
  ];

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
      <section className="mx-auto max-w-3xl text-center">
        <p className="inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-300">
          {dict.brand.privacyBadge}
        </p>
        <h1 className="mt-5 text-3xl font-bold tracking-tight text-zinc-900 sm:text-4xl dark:text-zinc-100">
          {dict.home.heroTitle}
        </h1>
        <p className="mt-4 text-base leading-7 text-zinc-600 dark:text-zinc-400">
          {dict.home.heroSubtitle}
        </p>
      </section>

      <section
        aria-label={dict.brand.name}
        className="mt-12 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
      >
        {tools.map((tool) => (
          <article
            key={tool.slug}
            className="flex flex-col justify-between rounded-xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900"
          >
            <div>
              <span className="inline-block rounded bg-zinc-100 px-2 py-0.5 text-xs font-medium text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                {tool.status}
              </span>
              <h2 className="mt-3 text-lg font-semibold text-zinc-900 dark:text-zinc-100">
                {tool.title}
              </h2>
              <p className="mt-2 text-sm leading-6 text-zinc-600 dark:text-zinc-400">
                {tool.description}
              </p>
            </div>
            <p className="mt-4 font-mono text-xs text-zinc-500 dark:text-zinc-500">
              /{locale}/{tool.slug}
            </p>
          </article>
        ))}
      </section>
    </div>
  );
}
