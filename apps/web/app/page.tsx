import Link from "next/link";
import { LocaleRedirect } from "@/components/LocaleRedirect";

export default function RootPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 px-6 text-center">
      <LocaleRedirect />
      <h1 className="text-3xl font-semibold tracking-tight">OmniPDF</h1>
      <p className="max-w-md text-sm text-zinc-600 dark:text-zinc-400">
        100% client-side PDF tools. Choose your preferred language:
      </p>
      <nav aria-label="Language selection" className="flex gap-4">
        <Link
          href="/en"
          className="rounded-lg bg-zinc-900 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-zinc-700 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300"
        >
          English (/en)
        </Link>
        <Link
          href="/vi"
          className="rounded-lg border border-zinc-300 px-5 py-2.5 text-sm font-medium text-zinc-900 transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-100 dark:hover:bg-zinc-900"
        >
          Tiếng Việt (/vi)
        </Link>
      </nav>
    </main>
  );
}
